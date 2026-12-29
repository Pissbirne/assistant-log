/**
 * assistant-log-card — Gesprächsprotokoll der Assist-Pipeline.
 *
 * Wird von der Integration `assistant_log` selbst ausgeliefert; es muss keine
 * Resource eingetragen werden.
 *
 * type: custom:assistant-log-card
 * title: Sprachprotokoll        (optional)
 * page_size: 20                 (optional)
 * show_actions: true            (optional)
 * show_hidden: false            (optional)
 * allow_delete: true            (optional)
 */

const TYPE = "assistant-log-card";

const STRINGS = {
  de: {
    title: "Sprachprotokoll",
    search: "Suchen …",
    noHits: "Keine Treffer für diese Suche.",
    empty: "Noch keine Unterhaltungen aufgezeichnet.",
    emptyHint: "Sobald du einen Sprachbefehl gibst, erscheint er hier.",
    shown: "Ausgeblendete anzeigen",
    hiddenOnly: "Ausgeblendete ausblenden",
    countOne: "Unterhaltung",
    countMany: "Unterhaltungen",
    more: "Ältere laden",
    loading: "Lädt …",
    deleteAllTitle: "Alle Unterhaltungen löschen",
    deleteAllAsk: (n) => `Wirklich alle ${n} Unterhaltung${n === 1 ? "" : "en"} endgültig löschen? Das lässt sich nicht rückgängig machen.`,
    deleteAllYes: "Ja, alle löschen",
    cancel: "Abbrechen",
    hide: "Ausblenden",
    restore: "Wiederherstellen",
    delete: "Löschen",
    tapHint: "Menü: Ausblenden oder Löschen",
    hiddenTag: "ausgeblendet",
    error: "Verlauf konnte nicht geladen werden",
    noAccess: "Nur Administratoren können das Sprachprotokoll sehen.",
    deleteFailed: "Löschen fehlgeschlagen",
    hideFailed: "Ausblenden fehlgeschlagen",
    live: "läuft gerade",
    justNow: "gerade eben",
    minAgo: (n) => `vor ${n} Min.`,
    hourAgo: (n) => `vor ${n} Std.`,
    yesterday: "gestern",
    daysAgo: (n) => `vor ${n} Tagen`,
  },
  en: {
    title: "Conversation log",
    search: "Search …",
    noHits: "No matches for this search.",
    empty: "No conversations recorded yet.",
    emptyHint: "As soon as you speak a command, it appears here.",
    shown: "Show hidden",
    hiddenOnly: "Hide hidden",
    countOne: "conversation",
    countMany: "conversations",
    more: "Load older",
    loading: "Loading …",
    deleteAllTitle: "Delete all conversations",
    deleteAllAsk: (n) => `Really delete all ${n} conversation${n === 1 ? "" : "s"} permanently? This cannot be undone.`,
    deleteAllYes: "Yes, delete all",
    cancel: "Cancel",
    hide: "Hide",
    restore: "Restore",
    delete: "Delete",
    tapHint: "Menu: hide or delete",
    hiddenTag: "hidden",
    error: "Could not load the log",
    noAccess: "Only administrators can see the conversation log.",
    deleteFailed: "Delete failed",
    hideFailed: "Hide failed",
    live: "running",
    justNow: "just now",
    minAgo: (n) => `${n} min ago`,
    hourAgo: (n) => `${n} h ago`,
    yesterday: "yesterday",
    daysAgo: (n) => `${n} days ago`,
  },
};

const ICONS = {
  voice: "M9,5A4,4 0 0,1 13,9A4,4 0 0,1 9,13A4,4 0 0,1 5,9A4,4 0 0,1 9,5M9,15C11.67,15 17,16.34 17,19V21H1V19C1,16.34 6.33,15 9,15M16.76,5.36C18.78,7.56 18.78,10.61 16.76,12.63L15.08,10.94C15.92,9.76 15.92,8.23 15.08,7.05L16.76,5.36M20.07,2C24,6.05 23.97,12.11 20.07,16L18.44,14.37C21.21,11.19 21.21,6.65 18.44,3.63L20.07,2Z",
  dots: "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
  eyeOff: "M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5Z",
  eye: "M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z",
  sweep: "M15,16H19V18H15V16M15,8H22V10H15V8M15,12H21V14H15V12M11,10V18H5V10H11M13,10H3V18A2,2 0 0,0 5,20H11A2,2 0 0,0 13,18V10M12,4H9V2H3V4H0V6H12V4M14,6V7H12V6H14Z",
  trash: "M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  search: "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
};

const svg = (key, size) =>
  `<svg viewBox="0 0 24 24" width="${size || 18}" height="${size || 18}" fill="currentColor"><path d="${ICONS[key]}"/></svg>`;

const esc = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

class AssistantLogCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = { page_size: 20, show_actions: true, show_hidden: false, allow_delete: true };
    this._items = [];
    this._total = 0;
    this._query = "";
    this._includeHidden = false;
    this._menu = null;      // "id:ask" | "id:menu" | "bulk:ask" | "bulk"
    this._busy = false;
    this._error = "";
    this._unsub = null;
    this._timer = null;

    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("input", (ev) => {
      if (ev.target && ev.target.id === "q") {
        this._query = ev.target.value;
        clearTimeout(this._timer);
        this._timer = setTimeout(() => this._load(true), 280);
      }
    });
    this.shadowRoot.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") this._closeMenus();
    });
  }

  static getStubConfig() {
    return { type: `custom:${TYPE}`, title: "", page_size: 20 };
  }

  setConfig(config) {
    this._config = Object.assign({}, this._config, config || {});
    this._render();
  }

  getCardSize() {
    return 6;
  }

  connectedCallback() {
    if (!this._unsub && this._hass) this._subscribe();
  }

  disconnectedCallback() {
    if (this._unsub) {
      try {
        this._unsub();
      } catch (err) {
        /* Verbindung schon geschlossen */
      }
      this._unsub = null;
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) {
      this._lang = ((hass.locale && hass.locale.language) || "en").toLowerCase().startsWith("de") ? "de" : "en";
      this._render();
      this._subscribe();
      this._load(true);
    }
  }

  _t(key, ...args) {
    const table = STRINGS[this._lang] || STRINGS.en;
    const value = table[key];
    return typeof value === "function" ? value(...args) : value;
  }

  async _subscribe() {
    if (!this._hass || this._unsub) return;
    try {
      this._unsub = await this._hass.connection.subscribeMessage(
        () => this._load(true, true),
        { type: "assistant_log/updated/subscribe" }
      );
    } catch (err) {
      this._unsub = null;
    }
  }

  async _load(reset, quiet) {
    if (!this._hass) return;
    if (!quiet) this._busy = true;
    try {
      const res = await this._hass.connection.sendMessagePromise({
        type: "assistant_log/history/list",
        query: this._query,
        include_hidden: this._includeHidden || this._config.show_hidden === true,
        offset: 0,
        limit: reset ? this._config.page_size : Math.max(this._items.length, this._config.page_size),
      });
      this._items = res.items || [];
      this._total = res.total || 0;
      this._error = "";
    } catch (err) {
      const reason = String((err && err.message) || err || "");
      this._error = /unauthori[sz]ed|admin/i.test(reason) ? this._t("noAccess") : this._t("error");
    }
    if (!quiet) this._busy = false;
    this._render();
  }

  async _more() {
    const res = await this._hass.connection.sendMessagePromise({
      type: "assistant_log/history/list",
      query: this._query,
      include_hidden: this._includeHidden || this._config.show_hidden === true,
      offset: this._items.length,
      limit: this._config.page_size,
    });
    this._items = this._items.concat(res.items || []);
    this._total = res.total || this._total;
    this._render();
  }

  _closeMenus() {
    if (!this._menu) return;
    this._menu = null;
    this._render();
  }

  async _call(service, data) {
    try {
      await this._hass.callService("assistant_log", service, data || {});
      return "";
    } catch (err) {
      return String((err && err.message) || err);
    }
  }

  _onClick(ev) {
    const search = ev.target.closest(".search");
    if (search) {
      const field = this.shadowRoot.getElementById("q");
      if (field) field.focus();
      return;
    }

    const target = ev.target.closest("[data-act]");
    if (!target) {
      this._closeMenus();
      return;
    }
    const act = target.dataset.act;
    const id = target.dataset.id || "";

    if (act === "search") {
      const field = this.shadowRoot.getElementById("q");
      if (field) field.focus();
      return;
    }
    if (act === "hidden") {
      this._includeHidden = !this._includeHidden;
      this._load(true);
      return;
    }
    if (act === "menu") {
      this._menu = this._menu === `${id}:menu` ? null : `${id}:menu`;
      this._render();
      return;
    }
    if (act === "bulk") {
      this._menu = this._menu === "bulk" ? null : "bulk";
      this._render();
      return;
    }
    if (act === "ask-all") {
      this._menu = "bulk:ask";
      this._render();
      return;
    }
    if (act === "do-all") {
      this._menu = null;
      this._render();
      this._call("delete_all").then((err) => {
        if (err) {
          this._error = `${this._t("deleteFailed")}: ${err}`;
          this._render();
        }
        this._load(true);
      });
      return;
    }
    if (act === "cancel") {
      this._menu = null;
      this._render();
      return;
    }
    if (act === "hide" || act === "restore") {
      this._menu = null;
      this._render();
      this._call(act === "hide" ? "hide_conversation" : "restore_conversation", { conversation_id: id }).then((err) => {
        if (err) {
          this._error = `${this._t("hideFailed")}: ${err}`;
          this._render();
        } else {
          this._load(true);
        }
      });
      return;
    }
    if (act === "ask-delete") {
      this._menu = `${id}:ask`;
      this._render();
      return;
    }
    if (act === "do-delete") {
      this._menu = null;
      this._render();
      this._call("delete_turn", { conversation_id: id }).then((err) => {
        if (err) {
          this._error = `${this._t("deleteFailed")}: ${err}`;
          this._render();
        } else {
          this._load(true);
        }
      });
      return;
    }
    if (act === "more") {
      this._more();
      return;
    }
  }

  _time(iso) {
    if (!iso) return "";
    const then = new Date(iso);
    if (isNaN(then)) return "";
    const mins = Math.round((Date.now() - then.getTime()) / 60000);
    if (mins < 1) return this._t("justNow");
    if (mins < 60) return this._t("minAgo", mins);
    const hours = Math.round(mins / 60);
    if (hours < 24) return this._t("hourAgo", hours);
    const days = Math.round(hours / 24);
    if (days === 1) return this._t("yesterday");
    if (days < 30) return this._t("daysAgo", days);
    return then.toLocaleDateString(this._lang === "de" ? "de-DE" : "en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  }

  _actions(item) {
    if (this._config.show_actions === false) return "";
    const seen = [];
    for (const action of item.actions || []) {
      const name = String(action.name || "");
      if (!name || name === "action_done") continue;   // Sammel-Eintrag ohne Aussage
      if (seen.indexOf(name) === -1) seen.push(name);
    }
    if (!seen.length) return "";
    const failed = (item.actions || [])
      .filter((action) => action.status === "failed")
      .map((action) => String(action.name || ""));
    const chips = seen
      .map((name) => `<span class="chip ${failed.indexOf(name) >= 0 ? "bad" : ""}">${esc(name)}</span>`)
      .join("");
    return `<div class="chips">${chips}</div>`;
  }

  _panelStyle() {
    if (this._panel) return this._panel;
    let fg = "rgb(238,242,248)";
    try {
      const probe = document.createElement("span");
      probe.style.color = getComputedStyle(this).getPropertyValue("--primary-text-color") || "";
      this.shadowRoot.appendChild(probe);
      fg = getComputedStyle(probe).color || fg;
      probe.remove();
    } catch (err) {
      /* Fallback bleibt */
    }
    const parts = /(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(fg);
    const r = parts ? Number(parts[1]) : 238;
    const g = parts ? Number(parts[2]) : 242;
    const b = parts ? Number(parts[3]) : 248;
    const light = 0.299 * r + 0.587 * g + 0.114 * b > 140;
    // Fläche immer deckend: dunkler Text -> helle Fläche, heller Text -> dunkle Fläche.
    this._panel = light
      ? `background:#242c3a;color:${fg};border-color:rgba(255,255,255,.22);`
      : `background:#f6f7f9;color:${fg};border-color:rgba(0,0,0,.18);`;
    return this._panel;
  }

  _option(icon, label, act, id, cls) {
    return `<button type="button" class="opt ${cls || ""}" data-act="${act}" data-id="${esc(id)}">
        ${svg(icon, 17)}<span>${esc(label)}</span>
      </button>`;
  }

  _menuFor(item) {
    const id = item.id;
    const state = this._menu || "";
    if (state === `${id}:ask`) {
      return `<div class="menu confirm" style="${this._panelStyle()}">
          <div class="confirm-text">${esc(this._t("deleteAllAsk", 1))}</div>
          ${this._option("trash", this._t("deleteAllYes"), "do-delete", id, "solid-danger")}
          ${this._option("close", this._t("cancel"), "cancel", id)}
        </div>`;
    }
    if (state === `${id}:menu`) {
      const toggle = item.hidden
        ? this._option("eye", this._t("restore"), "restore", id)
        : this._option("eyeOff", this._t("hide"), "hide", id);
      return `<div class="menu" style="${this._panelStyle()}">${toggle}${this._option("trash", this._t("delete"), "ask-delete", id)}</div>`;
    }
    return "";
  }

  _bubble(item) {
    const question = item.query ? `<div class="q">${esc(item.query)}</div>` : "";
    const answer = item.answer ? `<div class="a">${esc(item.answer)}</div>` : "";
    const menu = this._menuFor(item);
    const hidden = item.hidden ? `<span class="tag">${esc(this._t("hiddenTag"))}</span>` : "";
    const actions = this._actions(item);
    const del = this._config.allow_delete === false
      ? ""
      : `<button type="button" class="dots" data-act="menu" data-id="${esc(item.id)}"
           title="${esc(this._t("tapHint"))}">${svg("dots", 18)}</button>`;

    return `<div class="turn ${item.hidden ? "muted" : ""}">
        <div class="row">
          <div class="who">${svg("voice", 15)}</div>
          <div class="bubbles">${question}</div>
        </div>
        <div class="row right">
          <div class="bubbles">${answer}${actions}</div>
          <div class="side">${del}</div>
        </div>
        <div class="stamp"><span class="when">${esc(this._time(item.created_at))}</span>${hidden}${menu}</div>
      </div>`;
  }

  _render() {
    if (!this.shadowRoot) return;
    const count = this._total;
    const countText = count ? `${count} ${this._t(count === 1 ? "countOne" : "countMany")}` : "";
    const bulk = this._config.allow_delete === false
      ? ""
      : `<button type="button" class="iconbtn ${this._menu === "bulk" || this._menu === "bulk:ask" ? "open" : ""}"
           data-act="bulk" title="${esc(this._t("deleteAllTitle"))}">${svg("sweep", 19)}</button>
         ${this._menu === "bulk" ? `<div class="headmenu" style="${this._panelStyle()}">${this._option("sweep", this._t("deleteAllTitle"), "ask-all", "")}</div>` : ""}
         ${
           this._menu === "bulk:ask"
             ? `<div class="headmenu confirm" style="${this._panelStyle()}">
                  <div class="confirm-text">${esc(this._t("deleteAllAsk", count))}</div>
                  ${this._option("trash", this._t("deleteAllYes"), "do-all", "", "solid-danger")}
                  ${this._option("close", this._t("cancel"), "cancel", "")}
                </div>`
             : ""
         }`;

    const body = this._items.length
      ? this._items.map((item) => this._bubble(item)).join("")
      : `<div class="empty">${esc(this._t(this._query ? "noHits" : "empty"))}<br><span>${
          this._query ? "" : esc(this._t("emptyHint"))
        }</span></div>`;

    const more = this._items.length < this._total
      ? `<button type="button" class="more" data-act="more">${esc(this._t("more"))}</button>`
      : "";

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="head">
          <div class="title">${esc(this._config.title || this._t("title"))}</div>
          <div class="n">${esc(countText)}</div>
          ${bulk}
        </div>
        <div class="tools">
          <div class="search">${svg("search", 17)}<input id="q" type="search" placeholder="${esc(
            this._t("search")
          )}" value="${esc(this._query)}"></div>
          <button type="button" class="iconbtn ${this._includeHidden ? "open" : ""}" data-act="hidden"
                  title="${esc(this._t("shown"))}">${svg(this._includeHidden ? "eye" : "eyeOff", 18)}</button>
        </div>
        ${this._error ? `<div class="err">${esc(this._error)}</div>` : ""}
        <div class="list">${body}</div>
        ${more}
      </ha-card>
      <style>
        ha-card { padding: 14px 14px 12px; overflow: visible; }
        .head { position: relative; display: flex; align-items: center; gap: 8px; }
        .title { font-size: 16px; font-weight: 500; color: var(--primary-text-color); }
        .n { margin-left: auto; font-size: 13px; color: var(--secondary-text-color); }
        .iconbtn { background: none; border: none; padding: 4px 6px; cursor: pointer; border-radius: 8px;
          color: var(--secondary-text-color); line-height: 0; }
        .iconbtn:hover, .iconbtn.open { color: var(--primary-text-color);
          background: var(--secondary-background-color, rgba(255,255,255,.1)); }
        .headmenu { position: absolute; right: 0; top: 28px; z-index: 30; min-width: 220px; padding: 5px;
          border-radius: 12px; background: #242c3a; border: 1px solid rgba(255,255,255,.22);
          box-shadow: 0 12px 32px rgba(0,0,0,.6), 0 2px 6px rgba(0,0,0,.4); }
        .opt { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
          background: none; border: none; text-align: left; cursor: pointer; padding: 8px 9px; border-radius: 8px;
          font-size: 13px; color: var(--primary-text-color); }
        .opt:hover { background: rgba(127,127,127,.18); }
        .opt.solid-danger { color: #fff; background: var(--error-color, #d64545); margin-top: 4px; }
        .confirm-text { font-size: 12.5px; color: inherit; opacity: .75; padding: 6px 9px 8px; line-height: 1.35; }
        .tools { display: flex; align-items: center; gap: 6px; margin: 8px 0 4px; }
        .search { display: flex; align-items: center; gap: 6px; flex: 1; padding: 5px 9px; border-radius: 10px;
          background: var(--secondary-background-color, rgba(255,255,255,.07));
          color: var(--secondary-text-color); cursor: text; }
        .search input { flex: 1; min-width: 0; background: none; border: none; outline: none;
          font-size: 13px; color: var(--primary-text-color); font-family: inherit; }
        .err { font-size: 12.5px; color: var(--error-color, #ff6b6b); padding: 4px 2px; }
        .list { display: flex; flex-direction: column; gap: 10px; margin-top: 6px; }
        .turn { position: relative; }
        .turn.muted { opacity: .55; }
        .row { display: flex; align-items: flex-start; gap: 6px; }
        .row.right { justify-content: flex-end; margin-top: 4px; }
        .who { color: var(--secondary-text-color); opacity: .7; margin-top: 7px; }
        .bubbles { max-width: 82%; display: flex; flex-direction: column; gap: 4px; }
        .q { font-size: 13.5px; padding: 7px 11px; border-radius: 12px 12px 12px 4px;
          background: var(--secondary-background-color, rgba(255,255,255,.1)); color: var(--primary-text-color); }
        .a { font-size: 13.5px; padding: 7px 11px; border-radius: 12px 12px 4px 12px; color: #fff;
          background: var(--primary-color, #4a7bd0); }
        .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px; }
        .chip { font-size: 10.5px; padding: 1px 6px; border-radius: 6px; color: var(--primary-text-color);
          background: rgba(255,255,255,.14); }
        .chip.bad { background: rgba(255,107,107,.25); }
        .side { display: flex; align-items: flex-start; }
        .dots { background: none; border: none; padding: 4px; cursor: pointer; line-height: 0;
          color: var(--secondary-text-color); border-radius: 8px; margin-top: 4px; }
        .dots:hover { color: var(--primary-text-color); background: rgba(255,255,255,.1); }
        .stamp { display: flex; align-items: center; gap: 6px; font-size: 11px; margin-top: 3px;
          color: var(--secondary-text-color); }
        .when { opacity: .8; }
        .tag { font-size: 10px; padding: 0 5px; border-radius: 5px; background: rgba(255,255,255,.12); }
        .menu { position: absolute; right: 0; top: 18px; z-index: 25; min-width: 170px; padding: 5px;
          border-radius: 12px; background: #232c3a; border: 1px solid rgba(255,255,255,.22);
          box-shadow: 0 12px 28px rgba(0,0,0,.6); }
        .empty { font-size: 13px; color: var(--secondary-text-color); padding: 10px 2px; line-height: 1.5; }
        .empty span { opacity: .75; }
        .more { width: 100%; margin-top: 10px; padding: 7px; font-size: 12.5px; cursor: pointer;
          border-radius: 10px; border: 1px solid var(--divider-color, rgba(255,255,255,.15));
          background: none; color: var(--secondary-text-color); font-family: inherit; }
        .more:hover { color: var(--primary-text-color); background: rgba(255,255,255,.05); }
      </style>`;
  }
}

if (!customElements.get(TYPE)) customElements.define(TYPE, AssistantLogCard);

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === TYPE)) {
  window.customCards.push({
    type: TYPE,
    name: "Assistant Log",
    description: "Assist conversation log with search, hide and delete",
    preview: false,
  });
}
