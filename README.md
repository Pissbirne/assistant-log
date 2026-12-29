# Assistant Log

Records the conversations of Home Assistant's Assist pipeline, stores them locally and
ships a dashboard card for browsing them — search, hide, delete.

Everything comes in **one** integration: no second repository, no Lovelace resource entry,
no dependency on other custom integrations. After installing, the card appears in the
dashboard card picker.

![Conversation log card](screenshots/card.png)

![Hide and delete menu](screenshots/menu.png)

## Features

- **Archive every Assist run** — question, answer, spoken-to satellite and the actions that
  were executed (`light.turn_on`, scripts, intents)
- **Dashboard card** shows question and answer as chat bubbles, with timestamps and action chips
- **Search**, hide and restore conversations, delete single entries or the whole archive
- **Deletion sticks**: deleted runs are remembered, so the capture loop cannot bring them back
- **Retention**: configure how many days to keep (default 90, `0` = unlimited)
- **Live**: new conversations appear without reloading the page
- **Localised UI**: German and English, following the user's Home Assistant language
- No cloud, no external service. Data stays in your instance.

## Installation

### HACS (custom repository)

1. HACS → Integrations → ⋮ → *Custom repositories*
2. Add `https://github.com/Pissbirne/assistant-log` as type **Integration**
3. Install **Assistant Log**, restart Home Assistant
4. Settings → Devices & Services → *Add integration* → **Assistant Log**
5. Add the card `custom:assistant-log-card` to any dashboard

### Manual

Copy `custom_components/assistant_log` into your `config/custom_components` folder and
restart Home Assistant.

## Card options

```yaml
type: custom:assistant-log-card
title: Conversation log   # optional, defaults to the UI language
page_size: 20             # entries per page
show_actions: true         # show executed actions as chips
show_hidden: false         # start with hidden conversations visible
allow_delete: true         # show the menu (hide/delete) and the "delete all" button
```

## Services

| Service | Purpose |
| --- | --- |
| `assistant_log.hide_conversation` | Hide a conversation without deleting it |
| `assistant_log.restore_conversation` | Show a hidden conversation again |
| `assistant_log.delete_turn` | Delete one conversation permanently |
| `assistant_log.delete_all` | Delete the whole archive permanently |

All four take `conversation_id` (except `delete_all`) and require an administrator.

## Access

The archive holds what everybody in the house said to Assist, so reading it is **admin only**:
`assistant_log/history/list` and `assistant_log/updated/subscribe` require an administrator,
and so do the four services. Home Assistant itself only shows the underlying pipeline data to
administrators. The card shows a short note instead of the list for other users.

## Where the data lives

`/config/.storage/assistant_log_<entry_id>_transcripts` — a plain JSON file inside your
Home Assistant configuration. Conversations are stored **unencrypted**, like the rest of
Home Assistant's storage. Deleting is final; there is no trash bin.

## Migrating from `voice-logs` (optional)

The integration does **not** touch other integrations' storage by default. If you still have
the old `voice-logs` archive and want it carried over, enable
*Import the voice-logs archive once* in the integration options. That is an explicit
administrator decision: it reads the files of another integration from the configuration
folder, runs once on the next start, and never again afterwards.

## How it works

Home Assistant does not publish Assist conversations on the event bus. This integration
therefore reads the read-only debug buffer of `assist_pipeline`, exactly like the
`voice-logs` integration it was derived from. That is an internal interface: it does not
modify anything, but a future Home Assistant release could change it. The parsing lives in
its own module (`history.py`) so it can be adapted quickly.

## Credits

The parsing of pipeline runs is derived from
[`voice-logs`](https://github.com/ollisulopuisto/voice-logs) by Olli Sulopuisto (MIT licence).
Thanks for the groundwork.

## Licence

MIT — see [LICENSE](LICENSE).
