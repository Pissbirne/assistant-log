"""Einrichtung: eine Instanz, Optionen für Aufbewahrung."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigFlow, OptionsFlow
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResult

from .const import DOMAIN


class AssistantLogConfigFlow(ConfigFlow, domain=DOMAIN):
    """Ein Archiv pro Installation."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=None)
        return self.async_create_entry(title="Assistant Log", data={})

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return AssistantLogOptionsFlow()


class AssistantLogOptionsFlow(OptionsFlow):
    """Aufbewahrungsdauer und – ausdrücklich – der Import eines fremden Archivs."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        import voluptuous as vol

        if user_input is not None:
            return self.async_create_entry(title="", data=user_input)
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Optional(
                        "retention_days",
                        default=int(self.config_entry.options.get("retention_days", 90)),
                    ): vol.All(vol.Coerce(int), vol.Range(min=0, max=3650)),
                    vol.Optional(
                        "import_legacy",
                        default=bool(self.config_entry.options.get("import_legacy", False)),
                    ): bool,
                }
            ),
        )
