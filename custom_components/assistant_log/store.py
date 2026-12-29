"""Dauerhaftes Archiv der Assist-Gespräche.

Basiert auf `voice_logs` von Olli Sulopuisto (MIT). Änderungen gegenüber dem
Original: Löschen mit Tombstones (damit der Sekunden-Poll gelöschte Turns nicht
zurückholt), Löschen aller Einträge, einmaliger Import des alten Archivs.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN, LEGACY_STORE_PATTERN, UPDATED_EVENT
from .history import history_page

_LOGGER = logging.getLogger(__name__)

STORE_VERSION = 1


def _cutoff(retention_days: int) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=max(0, retention_days))


def _created_at(record: dict[str, Any]) -> datetime | None:
    raw = str(record.get("created_at") or "")
    if not raw:
        return None
    try:
        parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


class TranscriptStore:
    """Alle abgeschlossenen Text-Turns; die Oberfläche blättert darüber."""

    def __init__(self, hass: HomeAssistant, entry_id: str) -> None:
        self.hass = hass
        self.entry_id = entry_id
        self._store = Store(hass, STORE_VERSION, f"{DOMAIN}_{entry_id}_transcripts")
        self._write_lock = asyncio.Lock()
        self.records: list[dict[str, Any]] = []
        self.deleted_ids: set[str] = set()
        self.active_turn: dict[str, Any] | None = None
        self.active_updated = ""
        self.retention_days = 90
        self.legacy_imported = False
        self.updated_at = ""

    # ---------- Laden / Speichern ----------
    async def async_load(self) -> None:
        data = await self._store.async_load()
        if not isinstance(data, dict):
            return
        records = data.get("records", [])
        self.records = records if isinstance(records, list) else []
        self.updated_at = str(data.get("updated_at", ""))
        deleted = data.get("deleted_ids", [])
        self.deleted_ids = {str(item) for item in deleted} if isinstance(deleted, list) else set()
        self.legacy_imported = bool(data.get("legacy_imported", False))

    async def _async_save(self) -> None:
        self.updated_at = datetime.now().astimezone().isoformat(timespec="microseconds")
        await self._store.async_save(
            {
                "records": self.records,
                "updated_at": self.updated_at,
                "deleted_ids": sorted(self.deleted_ids),
                "legacy_imported": self.legacy_imported,
            }
        )
        self._fire_updated()

    def _fire_updated(self) -> None:
        self.hass.bus.async_fire(UPDATED_EVENT, {"entry_id": self.entry_id})

    # ---------- Zugriff ----------
    @property
    def latest(self) -> dict[str, Any] | None:
        return self.records[0] if self.records else None

    def page(
        self,
        *,
        query: str = "",
        include_hidden: bool = False,
        offset: int = 0,
        limit: int = 20,
    ) -> dict[str, Any]:
        return history_page(
            self.records,
            query=query,
            include_hidden=include_hidden,
            offset=offset,
            limit=limit,
        )

    # ---------- Schreiben ----------
    async def async_add(self, turn: dict[str, Any]) -> bool:
        """Einen abgeschlossenen Lauf genau einmal ablegen."""
        run_id = str(turn.get("run_id") or turn.get("id") or "")
        if not run_id or not turn.get("finished"):
            return False
        if run_id in self.deleted_ids:
            # Vom Nutzer gelöscht: der Poll darf ihn nicht zurückholen.
            return False
        async with self._write_lock:
            existing = next((r for r in self.records if r.get("run_id") == run_id), None)
            if existing is not None:
                if "actions" in existing:
                    return False
                existing["actions"] = turn.get("actions", [])
                existing.setdefault("debug", {})["tool_names"] = turn.get("debug", {}).get("tool_names", [])
                await self._async_save()
                return True
            record = {**turn, "id": run_id, "run_id": run_id, "hidden": False}
            self.records.insert(0, record)
            self._prune_records()
            await self._async_save()
        return True

    async def async_set_hidden(self, conversation_id: str, hidden: bool) -> bool:
        async with self._write_lock:
            record = next((r for r in self.records if r.get("id") == conversation_id), None)
            if record is None or bool(record.get("hidden")) == hidden:
                return False
            record["hidden"] = hidden
            await self._async_save()
        return True

    async def async_delete(self, conversation_id: str) -> bool:
        """Einen Turn endgültig entfernen und als gelöscht merken."""
        async with self._write_lock:
            keep = [r for r in self.records if str(r.get("id")) != conversation_id]
            removed = len(self.records) - len(keep)
            if not removed:
                return False
            self.records = keep
            self.deleted_ids.add(str(conversation_id))
            await self._async_save()
        return True

    async def async_delete_all(self) -> int:
        """Das gesamte Archiv leeren (alle IDs als gelöscht merken)."""
        async with self._write_lock:
            removed = len(self.records)
            if not removed:
                return 0
            self.deleted_ids.update(str(r.get("id")) for r in self.records)
            self.records = []
            await self._async_save()
        return removed

    async def async_set_active(self, turn: dict[str, Any] | None) -> bool:
        if turn == self.active_turn:
            return False
        self.active_turn = turn
        self.active_updated = datetime.now().astimezone().isoformat(timespec="microseconds")
        self._fire_updated()
        return True

    # ---------- Aufräumen / Migration ----------
    def _legacy_records(self) -> tuple[list[dict[str, Any]], set[str]]:
        """Altes voice_logs-Archiv lesen – blockierend, läuft im Executor."""
        storage_dir = Path(self.hass.config.path(".storage"))
        found: list[dict[str, Any]] = []
        deleted: set[str] = set()
        if not storage_dir.is_dir():
            return found, deleted
        for path in sorted(storage_dir.glob(LEGACY_STORE_PATTERN)):
            try:
                payload = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            data = payload.get("data") or {}
            records = data.get("records") or []
            if isinstance(records, list):
                for record in records:
                    if not isinstance(record, dict):
                        continue
                    run_id = str(record.get("id") or record.get("run_id") or "")
                    if run_id:
                        found.append({**record, "id": run_id, "run_id": run_id})
            raw_deleted = data.get("deleted_ids") or []
            if isinstance(raw_deleted, list):
                deleted.update(str(item) for item in raw_deleted)
        return found, deleted

    def _prune_records(self) -> bool:
        cutoff = _cutoff(self.retention_days)
        keep: list[dict[str, Any]] = []
        for record in self.records:
            created = _created_at(record)
            if created is not None and created < cutoff:
                self.deleted_ids.add(str(record.get("id") or ""))
                continue
            keep.append(record)
        if len(keep) == len(self.records):
            return False
        self.records = keep
        return True

    async def async_prune(self) -> None:
        async with self._write_lock:
            if self._prune_records():
                await self._async_save()

    async def async_import_legacy(self) -> int:
        """Altes Archiv der Integration voice_logs einmalig übernehmen.

        Liest Dateien einer **fremden** Integration, deshalb nur, wenn ein
        Administrator das in den Optionen ausdrücklich verlangt hat. Dateizugriff
        läuft im Executor, damit der Event-Loop nicht blockiert.
        """
        if self.legacy_imported or self.records:
            return 0
        imported, deleted = await self.hass.async_add_executor_job(self._legacy_records)
        self.deleted_ids.update(deleted)
        imported = [r for r in imported if r["id"] not in self.deleted_ids]
        if not imported:
            return 0
        imported.sort(key=lambda r: str(r.get("created_at") or ""), reverse=True)
        async with self._write_lock:
            self.records = imported
            self.legacy_imported = True
            await self._async_save()
        _LOGGER.info("Assistant Log: %s Einträge aus voice_logs übernommen", len(imported))
        return len(imported)
