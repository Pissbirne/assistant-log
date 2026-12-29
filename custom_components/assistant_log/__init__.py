"""assistant_log — eigenes Archiv der Assist-Gespräche samt Karte.

Aufnahme, Ablage und Oberfläche in einer Integration: HACS installiert eine
Integration, die Karte erscheint dadurch automatisch im Dashboard-Picker.
Die Aufnahme-Logik stammt aus `voice_logs` (MIT, Olli Sulopuisto).
"""

from __future__ import annotations

import json
import logging
from pathlib import Path

import voluptuous as vol
from aiohttp import web

from homeassistant.components import websocket_api
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import HomeAssistantView
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import CARD_FILENAME, CARD_URL, DATA_COORDINATORS, DATA_STORES, DOMAIN, UPDATED_EVENT
from .coordinator import AssistHistoryCoordinator
from .store import TranscriptStore

_LOGGER = logging.getLogger(__name__)

PLATFORMS: list[str] = []
CARD_DIRECTORY = Path(__file__).parent / "www"

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

SERVICE_HIDE = "hide_conversation"
SERVICE_RESTORE = "restore_conversation"
SERVICE_DELETE = "delete_turn"
SERVICE_DELETE_ALL = "delete_all"

ID_SCHEMA = vol.Schema({vol.Required("conversation_id"): cv.string})


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    """Karte ohne Cache ausliefern und Dienste registrieren."""
    hass.data.setdefault(DOMAIN, {DATA_STORES: {}, DATA_COORDINATORS: {}})
    hass.http.register_view(AssistantLogCardView(CARD_DIRECTORY / CARD_FILENAME))
    version = await hass.async_add_executor_job(_manifest_version)
    add_extra_js_url(hass, f"{CARD_URL}?v={version}")

    websocket_api.async_register_command(hass, websocket_history)
    websocket_api.async_register_command(hass, websocket_subscribe)
    return True


class AssistantLogCardView(HomeAssistantView):
    """Liefert die Karte immer frisch aus (kein Browser-Cache)."""

    name = f"{DOMAIN}:card"
    requires_auth = False

    def __init__(self, path: Path) -> None:
        self.url = CARD_URL
        self._path = path

    async def get(self, request: web.Request) -> web.StreamResponse:
        return web.FileResponse(
            self._path,
            headers={
                "Content-Type": "application/javascript; charset=utf-8",
                "Cache-Control": "no-cache, must-revalidate, max-age=0",
            },
        )


def _manifest_version() -> str:
    try:
        return str(json.loads((Path(__file__).parent / "manifest.json").read_text())["version"])
    except Exception:  # pragma: no cover
        return "0"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    domain_data = hass.data.setdefault(DOMAIN, {DATA_STORES: {}, DATA_COORDINATORS: {}})
    store = TranscriptStore(hass, entry.entry_id)
    store.retention_days = int(entry.options.get("retention_days", 90))
    await store.async_load()
    # Fremde Ablage: nur auf ausdrückliche Admin-Entscheidung (Standard: aus).
    if entry.options.get("import_legacy", False):
        await store.async_import_legacy()
    await store.async_prune()

    coordinator = AssistHistoryCoordinator(hass, store)
    domain_data[DATA_STORES][entry.entry_id] = store
    domain_data[DATA_COORDINATORS][entry.entry_id] = coordinator
    await coordinator.async_start(entry)

    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    _register_services(hass)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    domain_data = hass.data.get(DOMAIN, {})
    domain_data.get(DATA_STORES, {}).pop(entry.entry_id, None)
    domain_data.get(DATA_COORDINATORS, {}).pop(entry.entry_id, None)
    for service in (SERVICE_HIDE, SERVICE_RESTORE, SERVICE_DELETE, SERVICE_DELETE_ALL):
        hass.services.async_remove(DOMAIN, service)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    store = hass.data.get(DOMAIN, {}).get(DATA_STORES, {}).get(entry.entry_id)
    if store is None:
        return
    store.retention_days = int(entry.options.get("retention_days", 90))
    await store.async_prune()


def _get_store(hass: HomeAssistant) -> TranscriptStore:
    stores = hass.data.get(DOMAIN, {}).get(DATA_STORES, {})
    if not stores:
        raise HomeAssistantError("Assistant Log ist nicht eingerichtet")
    return next(iter(stores.values()))


async def _require_admin(hass: HomeAssistant, call: ServiceCall) -> None:
    """Löschen nur für Administratoren (Automationen haben keinen Nutzer)."""
    user_id = call.context.user_id
    if user_id is None:
        return
    user = await hass.auth.async_get_user(user_id)
    if user is None or not user.is_admin:
        raise HomeAssistantError("Nur Administratoren dürfen das Sprachprotokoll ändern")


def _register_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, SERVICE_DELETE):
        return

    async def handle_hide(call: ServiceCall) -> None:
        await _require_admin(hass, call)
        if not await _get_store(hass).async_set_hidden(call.data["conversation_id"], True):
            raise HomeAssistantError("Eintrag nicht gefunden oder bereits versteckt")

    async def handle_restore(call: ServiceCall) -> None:
        await _require_admin(hass, call)
        if not await _get_store(hass).async_set_hidden(call.data["conversation_id"], False):
            raise HomeAssistantError("Eintrag nicht gefunden oder bereits sichtbar")

    async def handle_delete(call: ServiceCall) -> None:
        await _require_admin(hass, call)
        if not await _get_store(hass).async_delete(call.data["conversation_id"]):
            raise HomeAssistantError(f"Kein Eintrag mit der ID {call.data['conversation_id']}")

    async def handle_delete_all(call: ServiceCall) -> None:
        await _require_admin(hass, call)
        removed = await _get_store(hass).async_delete_all()
        _LOGGER.info("Assistant Log: Archiv geleert (%s Einträge)", removed)

    hass.services.async_register(DOMAIN, SERVICE_HIDE, handle_hide, schema=ID_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_RESTORE, handle_restore, schema=ID_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_DELETE, handle_delete, schema=ID_SCHEMA)
    hass.services.async_register(DOMAIN, SERVICE_DELETE_ALL, handle_delete_all, schema=vol.Schema({}))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/history/list",
        vol.Optional("query", default=""): str,
        vol.Optional("include_hidden", default=False): bool,
        vol.Optional("offset", default=0): int,
        vol.Optional("limit", default=20): int,
    }
)
@callback
def websocket_history(hass: HomeAssistant, connection, msg: dict) -> None:
    """Eine gefilterte Seite des Archivs plus laufenden und letzten Turn.

    Nur für Administratoren: das Archiv enthält die Gespräche aller Haushalts-
    mitglieder, und Home Assistant zeigt diese Debug-Daten selbst nur Admins.
    """
    store = _get_store(hass)
    page = store.page(
        query=msg["query"],
        include_hidden=msg["include_hidden"],
        offset=msg["offset"],
        limit=msg["limit"],
    )
    connection.send_result(
        msg["id"],
        {**page, "active": store.active_turn, "latest": store.latest},
    )


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/updated/subscribe"})
@callback
def websocket_subscribe(hass: HomeAssistant, connection, msg: dict) -> None:
    """Meldet jeder Änderung am Archiv, damit die Karte live nachlädt (nur Admins)."""
    store = _get_store(hass)

    @callback
    def forward(_event) -> None:
        connection.send_message(
            websocket_api.event_message(msg["id"], {"total": len(store.records)})
        )

    connection.subscriptions[msg["id"]] = hass.bus.async_listen(UPDATED_EVENT, forward)
    connection.send_result(msg["id"])
