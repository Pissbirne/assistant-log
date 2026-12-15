"""Konstanten für die Integration assistant_log."""

from __future__ import annotations

DOMAIN = "assistant_log"
UPDATED_EVENT = f"{DOMAIN}_updated"
DATA_STORES = "stores"
DATA_COORDINATORS = "coordinators"

CARD_FILENAME = "assistant-log-card.js"
CARD_URL = f"/{DOMAIN}/{CARD_FILENAME}"

# Archiv der abgelösten Integration voice_logs (nur für den einmaligen Import)
LEGACY_STORE_PATTERN = "voice_logs_*_transcripts"
