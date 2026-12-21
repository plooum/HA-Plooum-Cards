import { LitElement, html, css, nothing, render as litRender } from "lit";

const CARD_VERSION = '1.3.0';

/*
 * Cover schedule card: the interface of the Plooum Cover Scheduler integration
 * (https://github.com/plooum/HA-Plooum-CoverScheduler), which stores the groups of covers and opens and closes
 * them at a time of day or with the sun.
 *
 * The card shows, per group, today's opening and closing times on a strip of the day, the automation switch,
 * buttons to open or close the group now, and the covers held back (a door open, unavailable). Its "Settings"
 * button opens a dialog where groups are made and edited: covers, the opening and the closing (a time, or the
 * sun: sunrise / sunset, the twilights, an elevation; offset, bounds, position), extra events, a weekend plan, doors that
 * hold a cover up, stagger and random shift, with the times of the coming days computed by the engine.
 *
 * Everything goes through the integration's websocket API (plooum_cover_scheduler/*): the card keeps no
 * schedule in its own config, only which groups it shows.
 */

const WS = 'plooum_cover_scheduler/';
const DAY_MIN = 1440;
const NARROW = 700; // px: below, the dialog fills the screen
const ACTIONS = ['open', 'close'];
const EXTRA_ACTIONS = ['open', 'close', 'force']; // 'force' needs Plooum Cover Scheduler 0.4.0
const ACTION_ICON = { open: 'mdi:arrow-up', close: 'mdi:arrow-down', force: 'mdi:swap-vertical' };
const DEFAULT_POSITION = { open: 100, close: 0, force: 0 };
const MAX_MODES = 20;
const MAX_EXTRA = 8; // extra events in a plan (Plooum Cover Scheduler 0.3.0)
const SUNS = ['horizon', 'civil', 'nautical', 'astronomical', 'elevation'];
const DOOR_DOMAINS = ['binary_sensor', 'input_boolean'];
const DOOR_CLASSES = ['door', 'garage_door', 'opening', 'window'];

/* ==========================================================================
   LANGUAGES: English, French when Home Assistant's language is French
   ========================================================================== */

const FR = {
  'Shutters': 'Volets',
  'Loading…': 'Chargement…',
  'Settings': 'Réglages',
  'No group yet: open the settings to create one.': 'Aucun groupe pour l\'instant : ouvrez les réglages pour en créer un.',
  'The Plooum Cover Scheduler integration is not installed.': 'L\'intégration Plooum Cover Scheduler n\'est pas installée.',
  'Automation off': 'Automatisme coupé',
  'Nothing planned': 'Rien de prévu',
  'Opens {time}': 'Ouverture {time}',
  'Closes {time}': 'Fermeture {time}',
  'Open now': 'Ouvrir maintenant',
  'Close now': 'Fermer maintenant',
  'Automation': 'Automatisme',
  'tomorrow {time}': 'demain {time}',
  'midnight': 'minuit',
  '{name}: held up, a door is open': '{name} : retenu en haut, une porte est ouverte',
  '{name}: waits, unavailable': '{name} : en attente, indisponible',
  '{entity}: entity not found': '{entity} : entité introuvable',
  '{name}: {state}': '{name} : {state}',
  'Cover schedule': 'Programmation des volets',
  'New group': 'Nouveau groupe',
  'Close': 'Fermer',
  'Cancel': 'Annuler',
  'Save': 'Enregistrer',
  'Delete': 'Supprimer',
  'Unsaved': 'Non enregistré',
  'Name': 'Nom',
  'Automation on': 'Automatisme actif',
  'Covers': 'Volets',
  'No cover entity in Home Assistant.': 'Aucune entité de volet dans Home Assistant.',
  'Search a cover…': 'Rechercher un volet…',
  'No area': 'Sans pièce',
  'No floor': 'Sans étage',
  'In other groups ({count})': 'Dans d\'autres groupes ({count})',
  'Covers of the group ({count})': 'Volets du groupe ({count})',
  'As the group': 'Comme le groupe',
  'When opening': 'À l\'ouverture',
  'When closing': 'À la fermeture',
  'Door': 'Porte',
  'Settings of this cover': 'Réglages de ce volet',
  'Remove from the group': 'Retirer du groupe',
  'Every day': 'Tous les jours',
  'Monday to Friday': 'Du lundi au vendredi',
  'Weekend': 'Week-end',
  'Different plan on the weekend': 'Plan différent le week-end',
  'Opening': 'Ouverture',
  'Closing': 'Fermeture',
  'Not automatic': 'Pas automatique',
  'Add an event': 'Ajouter un événement',
  'Remove this event': 'Supprimer cet événement',
  'Extra event': 'Événement en plus',
  'An opening never lowers a cover and a closing never raises one: a cover moved by hand past the position stays put.':
    'Une ouverture ne baisse jamais un volet et une fermeture ne le monte jamais : un volet bougé à la main au-delà de la position reste où il est.',
  'At a time': 'À heure fixe',
  'With the sun': 'Avec le soleil',
  'Sunrise': 'Lever du soleil',
  'Sunset': 'Coucher du soleil',
  'Civil dawn (−6°)': 'Aube civile (−6°)',
  'Nautical dawn (−12°)': 'Aube nautique (−12°)',
  'Astronomical dawn (−18°)': 'Aube astronomique (−18°)',
  'Civil dusk (−6°): lights needed': 'Crépuscule civil (−6°) : il faut allumer',
  'Nautical dusk (−12°)': 'Crépuscule nautique (−12°)',
  'Astronomical dusk (−18°): pitch dark': 'Crépuscule astronomique (−18°) : nuit noire',
  'Sun elevation': 'Hauteur du soleil',
  'Elevation (°)': 'Hauteur (°)',
  'Offset (min)': 'Décalage (min)',
  'Time': 'Heure',
  'Not before': 'Pas avant',
  'Not after': 'Pas après',
  'Position': 'Position',
  'A cover tied to a door is not lowered while the door is open.': 'Un volet lié à une porte ne descend pas tant que la porte est ouverte.',
  'No door': 'Aucune porte',
  'Options': 'Options',
  'Stagger (s)': 'Échelonnement (s)',
  'Seconds between two covers of the group.': 'Secondes entre deux volets du groupe.',
  'Random shift (± min)': 'Aléa (± min)',
  'Moves the times a little every day, for a lived-in look.': 'Décale un peu les heures chaque jour, pour une maison qui a l\'air habitée.',
  'Coming days': 'Prochains jours',
  'Today': 'Aujourd\'hui',
  'Give the group a name.': 'Donnez un nom au groupe.',
  'Discard your unsaved changes?': 'Abandonner vos modifications non enregistrées ?',
  'Delete the group {name}? Its covers will no longer move by themselves.': 'Supprimer le groupe {name} ? Ses volets ne bougeront plus tout seuls.',
  'Groups shown (none checked: all)': 'Groupes affichés (aucun coché : tous)',
  'Title (Shutters)': 'Titre (Volets)',
  'This card needs the Plooum Cover Scheduler integration (HACS), which stores the groups and moves the covers.':
    'Cette carte a besoin de l\'intégration Plooum Cover Scheduler (HACS), qui garde les groupes et fait bouger les volets.',
  'Forced': 'Forcé',
  'Forced moves the covers to the position either way.': 'Forcé amène les volets à la position, dans un sens comme dans l\'autre.',
  'Sun rising': 'Soleil levant',
  'Sun setting': 'Soleil couchant',
  'Target': 'Cible',
  'Modes': 'Modes',
  'New mode': 'Nouveau mode',
  'All groups': 'Tous les groupes',
  'Groups': 'Groupes',
  'Positions': 'Positions',
  'Included': 'Inclus',
  'Use current positions': 'Utiliser les positions actuelles',
  'Apply now': 'Appliquer maintenant',
  'Give the mode a name.': 'Donnez un nom au mode.',
  'Delete the mode {name}?': 'Supprimer le mode {name} ?',
  'A mode is a set of positions. An event can move the covers to a mode, and Apply now forces it.':
    'Un mode est un ensemble de positions. Un événement peut amener les volets à un mode, et « Appliquer maintenant » le force.',
  'Save positions in {name}': 'Enregistrer les positions dans {name}',
  'The current positions of the {group} covers will be saved in this mode.':
    'Les positions actuelles des volets de {group} seront enregistrées dans ce mode.',
  '{name} — tap to apply, hold to save the current positions': '{name} — toucher pour appliquer, appui long pour enregistrer les positions actuelles',
  'Groups, their covers and their times are edited in the card itself: Settings.':
    'Les groupes, leurs volets et leurs horaires se règlent dans la carte elle-même : Réglages.',
};

const DAYS_SHORT = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  fr: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
};

let LANG = 'en';

/** Follow Home Assistant's language (the user's profile setting). */
function setLanguage(hass) {
  const lang = (hass && ((hass.locale && hass.locale.language) || hass.language)) || 'en';
  LANG = lang.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

function t(text, vars = {}) {
  const out = (LANG === 'fr' && FR[text]) || text;
  return out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

/* Unavailable or missing entity: the look shared by every Plooum card (greyed, struck through, red dot). */

/** 'missing', 'unavailable', or null when the entity is fine. */
function downReason(hass, entityId) {
  if (!entityId || !hass) return null;
  const s = hass.states[entityId];
  if (!s) return 'missing';
  return s.state === 'unavailable' || s.state === 'unknown' ? 'unavailable' : null;
}

function downTitle(hass, entityId, reason) {
  if (reason === 'missing') return t('{entity}: entity not found', { entity: entityId });
  const s = hass.states[entityId];
  const name = (s.attributes && s.attributes.friendly_name) || entityId;
  return t('{name}: {state}', { name, state: hass.formatEntityState ? hass.formatEntityState(s) : s.state });
}

/* ==========================================================================
   HELPERS (pure)
   ========================================================================== */

const clone = (o) => JSON.parse(JSON.stringify(o));
const pad = (n) => String(n).padStart(2, '0');
const minuteOf = (d) => d.getHours() * 60 + d.getMinutes();

/** The label of a sun event, which depends on the direction (opening: the sun rises). */
function sunLabel(sun, action, direction) {
  const rising = action === 'open' || (action === 'force' && direction === 'rising');
  switch (sun) {
    case 'horizon': return t(rising ? 'Sunrise' : 'Sunset');
    case 'civil': return t(rising ? 'Civil dawn (−6°)' : 'Civil dusk (−6°): lights needed');
    case 'nautical': return t(rising ? 'Nautical dawn (−12°)' : 'Nautical dusk (−12°)');
    case 'astronomical': return t(rising ? 'Astronomical dawn (−18°)' : 'Astronomical dusk (−18°): pitch dark');
    default: return t('Sun elevation');
  }
}

/** A complete event, every field set, for the form. */
function fullEvent(event, action) {
  const e = event || {};
  return {
    type: e.type || 'none',
    position: e.position ?? DEFAULT_POSITION[action],
    at: e.at || (action === 'open' ? '07:30' : '21:00'),
    sun: e.sun || 'horizon',
    elevation: e.elevation ?? 0,
    offset: e.offset || 0,
    not_before: e.not_before || '',
    not_after: e.not_after || '',
    mode: e.mode || null,
  };
}

/** The event as the engine takes it (only the fields of its type). */
function engineEvent(e) {
  if (e.type === 'none') return { type: 'none', position: Number(e.position) };
  const out = { type: e.type, position: Number(e.position), not_before: null, not_after: null };
  if (e.type === 'time') out.at = e.at;
  else {
    out.sun = e.sun;
    out.offset = Number(e.offset) || 0;
    out.not_before = e.not_before || null;
    out.not_after = e.not_after || null;
    if (e.sun === 'elevation') out.elevation = Number(e.elevation) || 0;
  }
  // Only when a mode is the target (Plooum Cover Scheduler 0.4.0 refuses the field).
  if (e.mode) out.mode = e.mode;
  return out;
}

/** A new extra event: a closing at 23:00 (the cats' shutter, closed for the night). */
function newExtra() {
  return { action: 'close', ...fullEvent({ type: 'time', at: '23:00' }, 'close'), sun_direction: 'setting' };
}

function fullPlan(plan) {
  return {
    open: fullEvent(plan && plan.open, 'open'),
    close: fullEvent(plan && plan.close, 'close'),
    extra: ((plan && plan.extra) || []).map((e) => ({ action: e.action, ...fullEvent(e, e.action), sun_direction: e.sun_direction || 'setting' })),
  };
}

/** The plan as the engine takes it; `extra` only when there are some (Plooum Cover Scheduler 0.2.0 refuses it). */
function enginePlan(p) {
  const out = { open: engineEvent(p.open), close: engineEvent(p.close) };
  if (p.extra.length) {
    out.extra = p.extra.map((e) => {
      const ev = { action: e.action, ...engineEvent(e) };
      if (e.action === 'force' && e.type === 'sun') ev.sun_direction = e.sun_direction || 'setting'; // 0.4.0
      return ev;
    });
  }
  return out;
}

/** A group being edited: every field set. */
function draftOf(group) {
  const g = group || {};
  return {
    id: g.id || null,
    name: g.name || '',
    covers: [...(g.covers || [])],
    enabled: g.enabled !== false,
    weekday: fullPlan(g.weekday),
    weekend: g.weekend ? fullPlan(g.weekend) : null,
    doors: clone(g.doors || {}),
    positions: clone(g.positions || {}),
    stagger: g.stagger || 0,
    random: g.random || 0,
  };
}

function engineGroup(d) {
  const doors = {};
  for (const [cover, list] of Object.entries(d.doors)) {
    const kept = (list || []).filter(Boolean);
    if (d.covers.includes(cover) && kept.length) doors[cover] = kept;
  }
  const positions = {};
  for (const [cover, own] of Object.entries(d.positions)) {
    if (!d.covers.includes(cover)) continue;
    const kept = {};
    for (const action of ACTIONS) if (own && own[action] !== null && own[action] !== undefined && own[action] !== '') kept[action] = Number(own[action]);
    if (Object.keys(kept).length) positions[cover] = kept;
  }
  const out = {
    name: d.name.trim(),
    covers: d.covers,
    enabled: d.enabled,
    weekday: enginePlan(d.weekday),
    weekend: d.weekend ? enginePlan(d.weekend) : null,
    doors,
    stagger: Number(d.stagger) || 0,
    random: Number(d.random) || 0,
  };
  // Only when a cover has its own position: Plooum Cover Scheduler 0.1.0 refuses the field.
  if (Object.keys(positions).length) out.positions = positions;
  if (d.id) out.id = d.id;
  return out;
}

/** A mode being edited: every field set (`groups` null: all the groups). */
function modeDraftOf(mode) {
  const m = mode || {};
  return { id: m.id || null, name: m.name || '', groups: m.groups ? [...m.groups] : null, positions: clone(m.positions || {}) };
}

/** The mode as the engine takes it: positions only for the covers in its scope. */
function engineMode(d, scopeCovers) {
  const positions = {};
  for (const [cover, value] of Object.entries(d.positions)) if (scopeCovers.includes(cover)) positions[cover] = Number(value);
  const out = { name: d.name.trim(), groups: d.groups === null ? null : [...d.groups], positions };
  if (d.id) out.id = d.id;
  return out;
}

/* ==========================================================================
   CARD
   ========================================================================== */

class HaPlooumCoverScheduleCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      config: { attribute: false },
      _data: { state: true },
      _error: { state: true },
    };
  }

  static getConfigElement() {
    return document.createElement('ha-plooum-cover-schedule-card-editor');
  }

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this._data = null;
    this._error = '';
    this._dlg = null;
    this._unsub = null;
    this._onKey = (e) => { if (e.key === 'Escape') this._closeDialog(); };
    this._tick = null;
    this._lp = null;
    this._capture = null;
    this._onCapKey = (e) => { if (e.key === 'Escape') this._closeCapture(); };
  }

  connectedCallback() {
    super.connectedCallback();
    console.info(
      `%c HA-PLOOUM-COVER-SCHEDULE-CARD %c ${CARD_VERSION} `,
      'color: white; background: #3a8be8; font-weight: 700;',
      'color: #3a8be8; background: white; font-weight: 700;'
    );
    if (this.hass) this._subscribe();
    this._tick = setInterval(() => this.requestUpdate(), 60000); // the "now" mark moves with the clock
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._tick);
    this._closeDialog(true);
    this._closeCapture();
    this._chipCancel();
    this._unsubscribe();
  }

  setConfig(config) {
    if (!config) throw new Error('Invalid configuration');
    if (config.groups !== undefined && !Array.isArray(config.groups)) throw new Error('groups must be a list');
    this.config = { ...config };
  }

  getCardSize() {
    return 1 + this._groups.length * 2;
  }

  getGridOptions() {
    return { columns: 6, min_columns: 4 };
  }

  willUpdate(changed) {
    if (changed.has('hass')) setLanguage(this.hass);
  }

  updated(changed) {
    if (changed.has('hass') && this.hass && !this._unsub && this.isConnected) this._subscribe();
  }

  // --- Engine ---

  _subscribe() {
    if (this._unsub || !this.hass) return;
    this._unsub = this.hass.connection
      .subscribeMessage((msg) => { this._data = msg; this._error = ''; this._renderDialog(); }, { type: WS + 'subscribe' })
      .catch((err) => {
        this._unsub = null;
        this._error = err && err.code === 'unknown_command'
          ? t('The Plooum Cover Scheduler integration is not installed.')
          : `Plooum Cover Scheduler: ${(err && err.message) || err}`;
        throw err;
      });
    this._unsub.catch(() => {});
  }

  _unsubscribe() {
    if (this._unsub) this._unsub.then((unsub) => unsub()).catch(() => {});
    this._unsub = null;
  }

  async _ws(type, data = {}) {
    return this.hass.callWS({ type: WS + type, ...data });
  }

  get _allGroups() {
    return (this._data && this._data.config && this._data.config.groups) || [];
  }

  /** The modes (Plooum Cover Scheduler 0.4.0); `undefined` with an older engine, which hides everything about them. */
  get _hasModes() {
    return !!(this._data && this._data.config && Array.isArray(this._data.config.modes));
  }

  get _modes() {
    return (this._data && this._data.config && this._data.config.modes) || [];
  }

  /** The modes a group can use: shared by every group, or by this one among others. */
  _modesFor(groupId) {
    return this._modes.filter((m) => m.groups === null || m.groups === undefined || (groupId && m.groups.includes(groupId)));
  }

  _modeName(id) {
    const m = this._modes.find((x) => x.id === id);
    return m ? m.name : '';
  }

  get _status() {
    return (this._data && this._data.status) || {};
  }

  /** The groups this card shows (by id or name), in the engine's order (all when the config lists none). */
  get _groups() {
    const keys = this.config && this.config.groups;
    return keys && keys.length ? this._allGroups.filter((g) => keys.includes(g.id) || keys.includes(g.name)) : this._allGroups;
  }

  _entityName(entity) {
    const st = this.hass && this.hass.states[entity];
    return (st && st.attributes.friendly_name) || entity;
  }

  /** "07:30", "tomorrow 07:30", "Sat 09:00". */
  _fmtClock(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const days = Math.round((new Date(d.toDateString()) - new Date(now.toDateString())) / 86400000);
    if (days === 0) return time;
    if (days === 1) return time === '00:00' ? t('midnight') : t('tomorrow {time}', { time });
    return `${DAYS_SHORT[LANG][d.getDay()]} ${time}`;
  }

  async _call(fn) {
    try {
      await fn();
    } catch (err) {
      this._error = err.message || String(err);
    }
  }

  _setEnabled(group, enabled) {
    this._call(() => this._ws('group/save', { group: { ...group, enabled } }));
  }

  /** A mode applied by hand: it forces the covers to its positions (to one group's covers). */
  _applyMode(mode, group) {
    return this._call(() => this._ws('mode/apply', { mode_id: mode.id, group_id: group.id, direction: 'force' }));
  }

  /** A hold on a mode chip (500 ms) opens the save-positions box; the tap that ends it must not apply the mode. */
  _chipDown(e, mode, group) {
    this._lpFired = false;
    clearTimeout(this._lp && this._lp.timer);
    this._lp = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        this._lp = null;
        this._lpFired = true;
        this._openCapture(mode, group);
      }, 500),
    };
  }

  _chipMove(e) {
    if (this._lp && Math.hypot(e.clientX - this._lp.x, e.clientY - this._lp.y) > 10) this._chipCancel();
  }

  _chipCancel() {
    if (this._lp) clearTimeout(this._lp.timer);
    this._lp = null;
  }

  _chipClick(mode, group) {
    if (this._lpFired) {
      this._lpFired = false;
      return;
    }
    this._applyMode(mode, group);
  }

  /** A cover's position for the save box: the engine's rule (current_position, else closed 0 / open 100), null otherwise. */
  _capturePosition(cover) {
    const st = this.hass.states[cover];
    if (!st) return null;
    const pos = st.attributes && st.attributes.current_position;
    if (typeof pos === 'number') return pos;
    if (st.state === 'closed') return 0;
    if (st.state === 'open') return 100;
    return null;
  }

  _openCapture(mode, group) {
    if (this._capHost) return;
    this._capture = { mode, group, error: '', saving: false };
    const host = document.createElement('div');
    host.setAttribute('data-plooum-cover-schedule-capture', '');
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [DIALOG_STYLES.styleSheet];
    const app = document.querySelector('home-assistant');
    ((app && app.shadowRoot) || document.body).appendChild(host);
    this._capHost = host;
    window.addEventListener('keydown', this._onCapKey);
    this._renderCapture();
  }

  _closeCapture() {
    if (!this._capHost) return;
    window.removeEventListener('keydown', this._onCapKey);
    this._capHost.remove();
    this._capHost = null;
    this._capture = null;
  }

  /** The save box's shadow root while it is open (for tests). */
  get captureRoot() {
    return this._capHost ? this._capHost.shadowRoot : null;
  }

  async _saveCapture() {
    const c = this._capture;
    c.saving = true;
    c.error = '';
    this._renderCapture();
    try {
      await this._ws('mode/capture', { mode_id: c.mode.id, group_id: c.group.id });
      this._closeCapture();
    } catch (err) {
      c.saving = false;
      c.error = err.message || String(err);
      this._renderCapture();
    }
  }

  _renderCapture() {
    if (!this._capHost || !this._capture) return;
    const { mode, group, error, saving } = this._capture;
    // What the engine will save: the group's covers already in the mode, or all of them when none is.
    const covers = group.covers || [];
    const inMode = covers.filter((e) => mode.positions && e in mode.positions);
    const rows = (inMode.length ? inMode : covers)
      .map((e) => [e, this._capturePosition(e)])
      .filter(([, pos]) => pos !== null);
    litRender(html`
      <div class="backdrop" @click=${() => this._closeCapture()}></div>
      <div class="dialog small" role="dialog" aria-modal="true" aria-label=${t('Save positions in {name}', { name: mode.name })}>
        <h2 class="cap-title">${t('Save positions in {name}', { name: mode.name })}</h2>
        <div class="body">
          <p class="cap-text">${t('The current positions of the {group} covers will be saved in this mode.', { group: group.name })}</p>
          <ul class="cap-list">
            ${rows.map(([e, pos]) => html`<li data-entity=${e}><span class="grow">${this._entityName(e)}</span><b>${Math.round(pos)} %</b></li>`)}
          </ul>
          ${error ? html`<div class="error">${error}</div>` : nothing}
        </div>
        <div class="foot">
          <button class="btn" data-action="cancel" @click=${() => this._closeCapture()}>${t('Cancel')}</button>
          <button class="btn primary" data-action="save" ?disabled=${saving} @click=${() => this._saveCapture()}>${t('Save')}</button>
        </div>
      </div>`, this._capHost.shadowRoot, { host: this });
  }

  _run(group, action) {
    this._call(() => this._ws('group/run', { group_id: group.id, action }));
  }

  // --- Card ---

  render() {
    if (!this.config) return nothing;
    const title = this.config.title ?? t('Shutters');
    return html`
      <ha-card>
        <div class="header">
          <ha-icon icon="mdi:window-shutter-auto"></ha-icon>
          <span class="title">${title}</span>
        </div>
        ${this._error ? html`<div class="error">${this._error}</div>` : nothing}
        ${!this._data && !this._error ? html`<div class="empty">${t('Loading…')}</div>` : nothing}
        ${this._data && !this._groups.length ? html`<div class="empty">${t('No group yet: open the settings to create one.')}</div>` : nothing}
        ${this._groups.map((g) => this._renderRow(g))}
        ${this._data ? html`
          <div class="footer">
            <button class="open" @click=${() => this._openDialog()}>
              <ha-icon icon="mdi:cog-outline"></ha-icon>${t('Settings')}
            </button>
          </div>` : nothing}
      </ha-card>
    `;
  }

  _renderRow(group) {
    const st = this._status[group.id] || {};
    const closed = st.state === 'close';
    let detail;
    if (!group.enabled) detail = html`<span class="muted">${t('Automation off')}</span>`;
    else if (!st.next_open && !st.next_close) detail = html`<span class="muted">${t('Nothing planned')}</span>`;
    else {
      detail = html`
        ${st.next_open ? html`<span class="ev" data-action="open"><ha-icon icon="mdi:arrow-up"></ha-icon>${this._fmtClock(st.next_open.at)}</span>` : nothing}
        ${st.next_close ? html`<span class="ev" data-action="close"><ha-icon icon="mdi:arrow-down"></ha-icon>${this._fmtClock(st.next_close.at)}</span>` : nothing}`;
    }
    const today = st.today || {};
    const now = new Date();
    const pct = (iso) => (minuteOf(new Date(iso)) / DAY_MIN) * 100;
    // The part of the day the covers are open: from the opening to the closing (one may be missing).
    let band = null;
    if (group.enabled && (today.open || today.close)) {
      const start = today.open ? pct(today.open) : 0;
      const end = today.close ? pct(today.close) : 100;
      band = end > start ? { left: start, width: end - start } : null;
    }
    // The extra events of the day (Plooum Cover Scheduler 0.3.0): a tick each on the strip.
    const extras = (st.today_events || []).filter((e) => e.extra);
    const pending = Object.entries(st.pending || {});
    return html`
      <div class="row" data-group=${group.id}>
        <div class="row-main">
          <ha-icon class="state ${closed ? 'closed' : ''}" icon=${closed ? 'mdi:window-shutter' : 'mdi:window-shutter-open'}></ha-icon>
          <button class="name" @click=${() => this._openDialog(group.id)}>${group.name}</button>
          <ha-switch .checked=${group.enabled} title=${t('Automation')} aria-label=${t('Automation')}
            @change=${(e) => this._setEnabled(group, e.target.checked)}></ha-switch>
        </div>
        <div class="row-sub">
          <span class="value">${detail}</span>
          <button class="icon-btn" title=${t('Open now')} aria-label=${t('Open now')} data-run="open" @click=${() => this._run(group, 'open')}>
            <ha-icon icon="mdi:arrow-up-box"></ha-icon></button>
          <button class="icon-btn" title=${t('Close now')} aria-label=${t('Close now')} data-run="close" @click=${() => this._run(group, 'close')}>
            <ha-icon icon="mdi:arrow-down-box"></ha-icon></button>
        </div>
        ${group.enabled && (today.open || today.close || extras.length) ? html`
          <div class="strip" aria-hidden="true">
            ${band ? html`<span style="left:${band.left}%;width:${band.width}%"></span>` : nothing}
            ${extras.map((e) => html`<b class=${e.action} style="left:${pct(e.at)}%"></b>`)}
            <i style="left:${(minuteOf(now) / DAY_MIN) * 100}%"></i>
          </div>` : nothing}
        ${this._modesFor(group.id).length ? html`
          <div class="modes">
            ${this._modesFor(group.id).map((m) => html`
              <button class="mode-chip" data-mode=${m.id} title=${t('{name} — tap to apply, hold to save the current positions', { name: m.name })}
                @pointerdown=${(e) => this._chipDown(e, m, group)} @pointermove=${(e) => this._chipMove(e)}
                @pointerup=${() => this._chipCancel()} @pointerleave=${() => this._chipCancel()} @pointercancel=${() => this._chipCancel()}
                @contextmenu=${(e) => e.preventDefault()} @click=${() => this._chipClick(m, group)}>
                <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>${m.name}</button>`)}
          </div>` : nothing}
        ${pending.map(([cover, why]) => html`
          <div class="pending" data-entity=${cover}>
            <ha-icon icon=${why === 'door' ? 'mdi:door-open' : 'mdi:timer-sand'}></ha-icon>
            <span>${t(why === 'door' ? '{name}: held up, a door is open' : '{name}: waits, unavailable', { name: this._entityName(cover) })}</span>
          </div>`)}
        ${(group.covers || []).filter((e) => downReason(this.hass, e) && !(st.pending || {})[e]).map((entity) => html`
          <div class="pending down-entity" data-entity=${entity}
            @click=${() => this.hass.states[entity] && this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: entity }, bubbles: true, composed: true }))}>
            <span class="plooum-down"><ha-icon icon="mdi:window-shutter"></ha-icon></span>
            <span class="plooum-down-text">${downTitle(this.hass, entity, downReason(this.hass, entity))}</span>
          </div>`)}
      </div>
    `;
  }

  /* ==========================================================================
     DIALOG (rendered in a fixed container in the home-assistant element's shadow root, like the climate
     schedule card's: no card ancestor can clip it)
     ========================================================================== */

  _openDialog(groupId) {
    if (this._dlgHost) return;
    const groups = this._groups.length ? this._groups : this._allGroups;
    const id = groupId || (groups[0] && groups[0].id) || null;
    this._dlg = { view: 'group', m: null, groupId: id, draft: null, error: '', saving: false, preview: null, search: '', open: {}, rows: new Set() };
    this._select(id, true);
    const host = document.createElement('div');
    host.setAttribute('data-plooum-cover-schedule-dialog', '');
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [DIALOG_STYLES.styleSheet];
    const app = document.querySelector('home-assistant');
    ((app && app.shadowRoot) || document.body).appendChild(host);
    this._dlgHost = host;
    this._resize = () => this._renderDialog();
    window.addEventListener('keydown', this._onKey);
    window.addEventListener('resize', this._resize);
    this._renderDialog();
  }

  _closeDialog(force = false) {
    if (!this._dlgHost) return;
    if (!force && this._dirty() && !window.confirm(t('Discard your unsaved changes?'))) return;
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('resize', this._resize);
    clearTimeout(this._previewTimer);
    this._dlgHost.remove();
    this._dlgHost = null;
    this._dlg = null;
  }

  /** The dialog's shadow root while it is open (for tests). */
  get dialogRoot() {
    return this._dlgHost ? this._dlgHost.shadowRoot : null;
  }

  _renderDialog() {
    if (this._dlgHost && this._dlg) litRender(this._dialogTemplate(), this._dlgHost.shadowRoot, { host: this });
  }

  _engineGroup(id) {
    return this._allGroups.find((g) => g.id === id) || null;
  }

  /** Edit another group (or a new one: id null), after asking when changes would be lost. */
  _select(id, force = false) {
    if (!force && this._dirty() && !window.confirm(t('Discard your unsaved changes?'))) return;
    const draft = draftOf(this._engineGroup(id));
    if (!id) draft.name = '';
    Object.assign(this._dlg, {
      view: 'group', m: null, groupId: id, draft, saved: JSON.stringify(engineGroup(draft)), error: '', preview: null, search: '', open: {}, rows: new Set(),
    });
    this._schedulePreview(0);
    this._renderDialog();
  }

  _dirty() {
    if (!this._dlg) return false;
    if (this._dlg.view === 'modes') return this._modeDirty();
    if (!this._dlg.draft) return false;
    if (!this._dlg.groupId) return true; // a new group
    return JSON.stringify(engineGroup(this._dlg.draft)) !== this._dlg.saved;
  }

  /** Change the draft, then redraw and recompute the coming days. */
  _edit(fn) {
    fn(this._dlg.draft);
    this._dlg.error = '';
    this._renderDialog();
    this._schedulePreview();
  }

  // --- Modes tab ---

  /** The covers a mode being edited can place: those of the groups in its scope. */
  _modeScope(draft) {
    return this._allGroups.filter((g) => draft.groups === null || draft.groups.includes(g.id));
  }

  _modeCovers(draft) {
    return this._modeScope(draft).flatMap((g) => g.covers);
  }

  _modeJson(draft) {
    return JSON.stringify(engineMode(draft, this._modeCovers(draft)));
  }

  _modeDirty() {
    const m = this._dlg && this._dlg.m;
    return !!m && this._modeJson(m.draft) !== m.saved;
  }

  _showModes() {
    if (this._dlg.view === 'modes') return;
    if (this._dirty() && !window.confirm(t('Discard your unsaved changes?'))) return;
    this._dlg.view = 'modes';
    this._selectMode((this._modes[0] || {}).id || null, true);
  }

  /** Edit another mode (or a new one: id null), after asking when changes would be lost. */
  _selectMode(id, force = false) {
    if (!force && this._modeDirty() && !window.confirm(t('Discard your unsaved changes?'))) return;
    const draft = modeDraftOf(this._modes.find((m) => m.id === id));
    this._dlg.m = { id, draft, saved: this._modeJson(draft), error: '', saving: false };
    this._renderDialog();
  }

  _editMode(fn) {
    fn(this._dlg.m.draft);
    this._dlg.m.error = '';
    this._renderDialog();
  }

  /** A cover's position now, 0-100, or null when it is unavailable or missing. */
  _currentPosition(cover) {
    const st = this.hass.states[cover];
    if (!st || st.state === 'unavailable' || st.state === 'unknown') return null;
    const pos = st.attributes && st.attributes.current_position;
    if (typeof pos === 'number') return pos;
    return st.state === 'closed' ? 0 : 100;
  }

  _useCurrentPositions() {
    this._editMode((d) => {
      for (const cover of this._modeCovers(d)) {
        const pos = this._currentPosition(cover);
        if (pos !== null) d.positions[cover] = Math.round(pos / 5) * 5;
      }
    });
  }

  async _saveMode() {
    const m = this._dlg.m;
    if (!m.draft.name.trim()) {
      m.error = t('Give the mode a name.');
      return this._renderDialog();
    }
    m.saving = true;
    this._renderDialog();
    try {
      const saved = await this._ws('mode/save', { mode: engineMode(m.draft, this._modeCovers(m.draft)) });
      m.id = saved.id;
      m.draft = modeDraftOf(saved);
      m.saved = this._modeJson(m.draft);
      m.error = '';
    } catch (err) {
      m.error = err.message || String(err);
    }
    m.saving = false;
    this._renderDialog();
  }

  async _deleteMode() {
    const m = this._dlg.m;
    if (!m.id) return this._selectMode((this._modes[0] || {}).id || null, true);
    if (!window.confirm(t('Delete the mode {name}?', { name: m.draft.name }))) return;
    try {
      await this._ws('mode/delete', { mode_id: m.id });
    } catch (err) {
      m.error = err.message || String(err);
      return this._renderDialog();
    }
    const left = this._modes.filter((x) => x.id !== m.id);
    this._selectMode(left.length ? left[0].id : null, true);
  }

  async _applyModeNow() {
    const m = this._dlg.m;
    try {
      await this._ws('mode/apply', { mode_id: m.id, direction: 'force' });
      m.error = '';
    } catch (err) {
      m.error = err.message || String(err);
    }
    this._renderDialog();
  }

  _schedulePreview(delay = 300) {
    clearTimeout(this._previewTimer);
    this._previewTimer = setTimeout(() => this._loadPreview(), delay);
  }

  async _loadPreview() {
    const dlg = this._dlg;
    if (!dlg) return;
    const group = engineGroup(dlg.draft);
    try {
      const result = await this._ws('preview', { group: { ...group, name: group.name || 'preview' }, days: 7 });
      if (this._dlg === dlg) { dlg.preview = result.days; dlg.previewError = ''; }
    } catch (err) {
      if (this._dlg === dlg) { dlg.preview = null; dlg.previewError = err.message || String(err); }
    }
    this._renderDialog();
  }

  async _save() {
    const dlg = this._dlg;
    if (!dlg.draft.name.trim()) {
      dlg.error = t('Give the group a name.');
      return this._renderDialog();
    }
    dlg.saving = true;
    this._renderDialog();
    try {
      const saved = await this._ws('group/save', { group: engineGroup(dlg.draft) });
      dlg.groupId = saved.id;
      dlg.draft = draftOf(saved);
      dlg.saved = JSON.stringify(engineGroup(dlg.draft));
      dlg.error = '';
    } catch (err) {
      dlg.error = err.message || String(err);
    }
    dlg.saving = false;
    this._renderDialog();
  }

  async _delete() {
    const dlg = this._dlg;
    if (!dlg.groupId) return this._select((this._allGroups[0] || {}).id || null, true);
    if (!window.confirm(t('Delete the group {name}? Its covers will no longer move by themselves.', { name: dlg.draft.name }))) return;
    try {
      await this._ws('group/delete', { group_id: dlg.groupId });
    } catch (err) {
      dlg.error = err.message || String(err);
      return this._renderDialog();
    }
    const left = this._allGroups.filter((g) => g.id !== dlg.groupId);
    this._select(left.length ? left[0].id : null, true);
  }

  /** The group (other than the one edited) that already has each cover (a cover belongs to one group). */
  _owners() {
    const owners = {};
    for (const g of this._allGroups) if (g.id !== this._dlg.groupId) for (const c of g.covers) owners[c] = g.name;
    return owners;
  }

  /**
   * The covers that can join the edited group, by floor and area (Home Assistant's registries; an entity's own
   * area, else its device's): [{ floor, areas: [{ key, name, covers: [entity] }] }], floors by level, areas and
   * covers by name, "No area" last. Covers of other groups are left out (listed apart).
   */
  _coverTree() {
    const hass = this.hass;
    const owners = this._owners();
    const entities = hass.entities || {};
    const devices = hass.devices || {};
    const areas = hass.areas || {};
    const floors = hass.floors || {};
    const byName = (a, b) => a.name.localeCompare(b.name, LANG);
    const tree = new Map(); // floor id ('' none) -> Map(area id ('' none) -> covers)
    for (const entity of Object.keys(hass.states).filter((e) => e.startsWith('cover.'))) {
      if (owners[entity]) continue;
      const reg = entities[entity] || {};
      const areaId = reg.area_id || (devices[reg.device_id] && devices[reg.device_id].area_id) || '';
      const floorId = (areas[areaId] && areas[areaId].floor_id) || '';
      if (!tree.has(floorId)) tree.set(floorId, new Map());
      const inFloor = tree.get(floorId);
      if (!inFloor.has(areaId)) inFloor.set(areaId, []);
      inFloor.get(areaId).push(entity);
    }
    const out = [...tree.entries()].map(([floorId, inFloor]) => ({
      key: floorId,
      name: floorId ? ((floors[floorId] && floors[floorId].name) || floorId) : '',
      level: floorId && floors[floorId] && Number.isFinite(floors[floorId].level) ? floors[floorId].level : 999,
      areas: [...inFloor.entries()].map(([areaId, covers]) => ({
        key: areaId || '_none',
        name: areaId ? ((areas[areaId] && areas[areaId].name) || areaId) : t('No area'),
        none: !areaId,
        covers: covers.sort((x, y) => this._entityName(x).localeCompare(this._entityName(y), LANG)),
      })).sort((x, y) => (x.none - y.none) || byName(x, y)),
    }));
    return out.sort((x, y) => (!x.key - !y.key) || (x.level - y.level) || byName(x, y));
  }

  /** Entities that can hold a cover up: door-like binary sensors first, then the others. */
  _doors() {
    const all = Object.keys(this.hass.states).filter((e) => DOOR_DOMAINS.includes(e.split('.')[0]));
    const doorLike = (e) => DOOR_CLASSES.includes(this.hass.states[e].attributes.device_class);
    return [...all.filter(doorLike).sort(), ...all.filter((e) => !doorLike(e)).sort()];
  }

  _dialogTemplate() {
    const dlg = this._dlg;
    const d = dlg.draft;
    const dirty = this._dirty();
    const tabs = this._allGroups.map((g) => ({ id: g.id, name: g.name }));
    const modesView = dlg.view === 'modes';
    const m = dlg.m;
    return html`
      <div class="backdrop" @click=${() => this._closeDialog()}></div>
      <div class="dialog ${window.innerWidth < NARROW ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-label=${t('Cover schedule')}>
        <div class="top">
          <div class="tabs" role="tablist">
            ${tabs.map((g) => html`
              <button role="tab" class="tab ${!modesView && g.id === dlg.groupId ? 'on' : ''}" aria-selected=${!modesView && g.id === dlg.groupId ? 'true' : 'false'}
                data-group=${g.id} @click=${() => (modesView || g.id !== dlg.groupId) && this._select(g.id)}>
                ${!modesView && g.id === dlg.groupId && d.name ? d.name : g.name}${!modesView && g.id === dlg.groupId && dirty ? html`<span class="dot" title=${t('Unsaved')}></span>` : nothing}
              </button>`)}
            ${!modesView && !dlg.groupId ? html`<button role="tab" class="tab on" aria-selected="true">${d.name || t('New group')}<span class="dot" title=${t('Unsaved')}></span></button>` : nothing}
            ${this._hasModes ? html`
              <button role="tab" class="tab ${modesView ? 'on' : ''}" aria-selected=${modesView ? 'true' : 'false'} data-tab="modes" @click=${() => this._showModes()}>
                <ha-icon icon="mdi:palette-swatch-outline"></ha-icon>${t('Modes')}${modesView && dirty ? html`<span class="dot" title=${t('Unsaved')}></span>` : nothing}
              </button>` : nothing}
            <button class="tab icon new" title=${t('New group')} aria-label=${t('New group')} @click=${() => this._select(null)}>
              <ha-icon icon="mdi:plus"></ha-icon>
            </button>
          </div>
          <button class="icon-btn" title=${t('Close')} aria-label=${t('Close')} @click=${() => this._closeDialog()}><ha-icon icon="mdi:close"></ha-icon></button>
        </div>

        <div class="body">
          ${modesView ? this._modesTemplate() : this._groupBodyTemplate(d)}
        </div>

        <div class="bottom">
          ${(modesView ? m.error : dlg.error) ? html`<div class="error">${modesView ? m.error : dlg.error}</div>` : nothing}
          <div class="actions">
            <button class="btn danger" data-action="delete" @click=${() => (modesView ? this._deleteMode() : this._delete())}>${t('Delete')}</button>
            <span class="grow"></span>
            <button class="btn" @click=${() => this._closeDialog()}>${t('Cancel')}</button>
            <button class="btn primary" data-action="save" ?disabled=${modesView ? m.saving : dlg.saving}
              @click=${() => (dirty ? (modesView ? this._saveMode() : this._save()) : this._closeDialog())}>
              ${dirty ? t('Save') : t('Close')}</button>
          </div>
        </div>
      </div>
    `;
  }

  _groupBodyTemplate(d) {
    return html`
          <div class="field-row">
            <label class="field grow">${t('Name')}
              <input type="text" data-field="name" .value=${d.name} @input=${(e) => this._edit((x) => { x.name = e.target.value; })}>
            </label>
            <label class="check">
              <input type="checkbox" data-field="enabled" .checked=${d.enabled} @change=${(e) => this._edit((x) => { x.enabled = e.target.checked; })}>
              ${t('Automation on')}
            </label>
          </div>

          <section>
            <h3>${t('Covers')}</h3>
            ${this._coversTemplate(d)}
          </section>

          ${d.covers.length ? html`
            <section>
              <h3>${t('Covers of the group ({count})', { count: d.covers.length })}</h3>
              ${this._coverRowsTemplate(d)}
            </section>` : nothing}

          <section>
            <h3>${d.weekend ? t('Monday to Friday') : t('Every day')}</h3>
            ${this._planTemplate(d.weekday, 'weekday')}
            <p class="muted hint">${t('An opening never lowers a cover and a closing never raises one: a cover moved by hand past the position stays put.')}${this._hasModes ? ' ' + t('Forced moves the covers to the position either way.') : ''}</p>
            <label class="check">
              <input type="checkbox" data-field="weekend" .checked=${!!d.weekend}
                @change=${(e) => this._edit((x) => { x.weekend = e.target.checked ? clone(x.weekday) : null; })}>
              ${t('Different plan on the weekend')}
            </label>
          </section>

          ${d.weekend ? html`
            <section>
              <h3>${t('Weekend')}</h3>
              ${this._planTemplate(d.weekend, 'weekend')}
            </section>` : nothing}

          <section>
            <h3>${t('Options')}</h3>
            <div class="field-row">
              <label class="field" title=${t('Seconds between two covers of the group.')}>${t('Stagger (s)')}
                <input type="number" min="0" max="120" data-field="stagger" .value=${String(d.stagger)}
                  @change=${(e) => this._edit((x) => { x.stagger = Math.max(0, Math.min(120, Number(e.target.value) || 0)); })}>
              </label>
              <label class="field" title=${t('Moves the times a little every day, for a lived-in look.')}>${t('Random shift (± min)')}
                <input type="number" min="0" max="60" data-field="random" .value=${String(d.random)}
                  @change=${(e) => this._edit((x) => { x.random = Math.max(0, Math.min(60, Number(e.target.value) || 0)); })}>
              </label>
            </div>
          </section>

          <section>
            <h3>${t('Coming days')}</h3>
            ${this._previewTemplate()}
          </section>
    `;
  }

  /** The Modes tab: one mode at a time, like a group. */
  _modesTemplate() {
    const m = this._dlg.m;
    const d = m.draft;
    const all = d.groups === null;
    const scope = this._modeScope(d);
    return html`
      <div class="chips mode-list">
        ${this._modes.map((x) => html`
          <button class="chip ${x.id === m.id ? 'on' : ''}" data-mode=${x.id} @click=${() => x.id !== m.id && this._selectMode(x.id)}>
            ${x.id === m.id && d.name ? d.name : x.name}</button>`)}
        ${m.id
          ? (this._modes.length < MAX_MODES ? html`
            <button class="chip add-mode" @click=${() => this._selectMode(null)}><ha-icon icon="mdi:plus"></ha-icon>${t('New mode')}</button>` : nothing)
          : html`<button class="chip on">${d.name || t('New mode')}</button>`}
      </div>
      <p class="muted hint">${t('A mode is a set of positions. An event can move the covers to a mode, and Apply now forces it.')}</p>
      <label class="field">${t('Name')}
        <input type="text" data-field="mode-name" .value=${d.name} @input=${(e) => this._editMode((x) => { x.name = e.target.value; })}>
      </label>

      <section>
        <h3>${t('Groups')}</h3>
        <label class="check">
          <input type="checkbox" data-field="mode-all" .checked=${all}
            @change=${(e) => this._editMode((x) => { x.groups = e.target.checked ? null : this._allGroups.map((g) => g.id); })}>
          ${t('All groups')}
        </label>
        ${all ? nothing : html`
          <div class="chips">
            ${this._allGroups.map((g) => html`
              <button class="chip ${d.groups.includes(g.id) ? 'on' : ''}" data-group=${g.id}
                @click=${() => this._editMode((x) => { x.groups = x.groups.includes(g.id) ? x.groups.filter((i) => i !== g.id) : [...x.groups, g.id]; })}>
                ${g.name}</button>`)}
          </div>`}
      </section>

      <section>
        <h3>${t('Positions')}</h3>
        <button class="chip" data-action="mode-current" @click=${() => this._useCurrentPositions()}>
          <ha-icon icon="mdi:crosshairs-gps"></ha-icon>${t('Use current positions')}</button>
        ${scope.map((g) => html`
          <div class="mode-group" data-group=${g.id}>
            <div class="muted small">${g.name}</div>
            ${g.covers.map((cover) => {
              const on = cover in d.positions;
              return html`
                <div class="mode-cover" data-cover=${cover}>
                  <label class="check">
                    <input type="checkbox" data-field="mode-include" .checked=${on} aria-label=${t('Included')} title=${t('Included')}
                      @change=${(e) => this._editMode((x) => {
                        if (!e.target.checked) delete x.positions[cover];
                        else x.positions[cover] = Math.round((this._currentPosition(cover) ?? 100) / 5) * 5;
                      })}>
                    <span class="grow">${this._entityName(cover)}</span>
                  </label>
                  <input type="range" min="0" max="100" step="5" data-field="mode-position" ?disabled=${!on}
                    .value=${String(on ? d.positions[cover] : 0)}
                    @input=${(e) => this._editMode((x) => { x.positions[cover] = Number(e.target.value); })}>
                  <span class="muted pos">${on ? `${d.positions[cover]} %` : '—'}</span>
                </div>`;
            })}
          </div>`)}
      </section>

      <div>
        <button class="btn" data-action="mode-apply" ?disabled=${!m.id || this._modeDirty()} @click=${() => this._applyModeNow()}>
          <ha-icon icon="mdi:play"></ha-icon>${t('Apply now')}</button>
      </div>`;
  }

  _coversTemplate(d) {
    const dlg = this._dlg;
    const owners = this._owners();
    const tree = this._coverTree();
    const taken = Object.keys(owners).filter((e) => this.hass.states[e]).sort();
    if (!tree.length && !taken.length) return html`<p class="muted">${t('No cover entity in Home Assistant.')}</p>`;
    const query = (dlg.search || '').trim().toLowerCase();
    const matches = (entity, area) => !query || [this._entityName(entity), entity, area.name].some((x) => x.toLowerCase().includes(query));
    const toggle = (entities, on) => this._edit((x) => {
      x.covers = on ? [...x.covers, ...entities.filter((e) => !x.covers.includes(e))] : x.covers.filter((e) => !entities.includes(e));
    });
    const several = tree.length > 1 || (tree[0] && tree[0].key);
    return html`
      <label class="search">
        <ha-icon icon="mdi:magnify"></ha-icon>
        <input type="search" data-field="search" placeholder=${t('Search a cover…')} .value=${dlg.search || ''}
          @input=${(e) => { dlg.search = e.target.value; this._renderDialog(); }}>
      </label>
      <div class="tree">
        ${tree.map((floor) => {
          const areas = floor.areas.map((area) => ({ ...area, shown: area.covers.filter((e) => matches(e, area)) })).filter((a) => a.shown.length);
          if (!areas.length) return nothing;
          return html`
            ${several && !(!floor.key && areas.every((x) => x.none)) ? html`<div class="floor">${floor.key ? floor.name : t('No floor')}</div>` : nothing}
            ${areas.map((area) => {
              const picked = area.covers.filter((e) => d.covers.includes(e)).length;
              const state = picked === 0 ? 'none' : picked === area.covers.length ? 'all' : 'some';
              const open = query ? true : (dlg.open[area.key] ?? picked > 0);
              return html`
                <div class="area" data-area=${area.key}>
                  <div class="area-head">
                    <button class="box ${state}" role="checkbox" aria-checked=${state === 'all' ? 'true' : state === 'some' ? 'mixed' : 'false'}
                      aria-label=${area.name} @click=${() => toggle(area.covers, state !== 'all')}>
                      <ha-icon icon=${state === 'all' ? 'mdi:checkbox-marked' : state === 'some' ? 'mdi:minus-box' : 'mdi:checkbox-blank-outline'}></ha-icon>
                    </button>
                    <button class="area-name" aria-expanded=${open ? 'true' : 'false'}
                      @click=${() => { dlg.open[area.key] = !open; this._renderDialog(); }}>
                      <span>${area.name}</span><span class="muted small">${picked}/${area.covers.length}</span>
                      <ha-icon icon=${open ? 'mdi:chevron-up' : 'mdi:chevron-down'}></ha-icon>
                    </button>
                  </div>
                  ${open ? html`
                    <div class="area-covers">
                      ${area.shown.map((entity) => {
                        const on = d.covers.includes(entity);
                        return html`
                          <label class="cover-pick" data-entity=${entity}>
                            <input type="checkbox" .checked=${on} @change=${(e) => toggle([entity], e.target.checked)}>
                            ${this._entityName(entity)}
                          </label>`;
                      })}
                    </div>` : nothing}
                </div>`;
            })}`;
        })}
      </div>
      ${taken.length ? html`
        <div class="taken">
          <span class="muted small">${t('In other groups ({count})', { count: taken.length })}</span>
          <span class="taken-list">${taken.map((e) => html`<span data-entity=${e}>${this._entityName(e)} · <i>${owners[e]}</i></span>`)}</span>
        </div>` : nothing}
    `;
  }

  /** One line per cover of the group: its door and its own positions, opened by the gear. */
  _coverRowsTemplate(d) {
    const dlg = this._dlg;
    const doors = this._doors();
    const positionSelect = (cover, action) => {
      const own = (d.positions[cover] || {})[action];
      const steps = Array.from({ length: 21 }, (_, i) => i * 5);
      return html`
        <label class="field">${t(action === 'open' ? 'When opening' : 'When closing')}
          <select data-field=${`position-${action}`} @change=${(ev) => this._edit((x) => {
            const value = ev.target.value;
            x.positions[cover] = { ...(x.positions[cover] || {}), [action]: value === '' ? null : Number(value) };
          })}>
            <option value="" ?selected=${own === null || own === undefined}>${t('As the group')}</option>
            ${steps.map((v) => html`<option value=${v} ?selected=${own === v}>${v} %</option>`)}
            ${own !== null && own !== undefined && own % 5 ? html`<option value=${own} selected>${own} %</option>` : nothing}
          </select>
        </label>`;
    };
    return html`
      <div class="rows">
        ${d.covers.map((cover) => {
          const door = (d.doors[cover] || [])[0];
          const own = d.positions[cover] || {};
          const open = dlg.rows.has(cover);
          const hasOwn = ACTIONS.some((a) => own[a] !== null && own[a] !== undefined);
          return html`
            <div class="cover-row ${open ? 'open' : ''}" data-cover=${cover}>
              <div class="cover-head">
                <ha-icon icon="mdi:window-shutter"></ha-icon>
                <span class="grow">${this._entityName(cover)}</span>
                ${door ? html`<span class="tag" data-tag="door"><ha-icon icon="mdi:door"></ha-icon>${this._entityName(door)}</span>` : nothing}
                ${ACTIONS.filter((a) => own[a] !== null && own[a] !== undefined).map((a) => html`
                  <span class="tag accent" data-tag=${a}><ha-icon icon=${a === 'open' ? 'mdi:arrow-up' : 'mdi:arrow-down'}></ha-icon>${own[a]} %</span>`)}
                ${!door && !hasOwn ? html`<span class="muted small">${t('As the group')}</span>` : nothing}
                <button class="icon-btn small" data-action="settings" title=${t('Settings of this cover')} aria-label=${t('Settings of this cover')}
                  aria-expanded=${open ? 'true' : 'false'}
                  @click=${() => { if (open) dlg.rows.delete(cover); else dlg.rows.add(cover); this._renderDialog(); }}>
                  <ha-icon icon=${open ? 'mdi:chevron-up' : 'mdi:cog-outline'}></ha-icon></button>
                <button class="icon-btn small" data-action="remove" title=${t('Remove from the group')} aria-label=${t('Remove from the group')}
                  @click=${() => this._edit((x) => { x.covers = x.covers.filter((c) => c !== cover); })}>
                  <ha-icon icon="mdi:close"></ha-icon></button>
              </div>
              ${open ? html`
                <div class="cover-settings">
                  <label class="field" title=${t('A cover tied to a door is not lowered while the door is open.')}>${t('Door')}
                    <select data-field="door" @change=${(ev) => this._edit((x) => {
                      const rest = (x.doors[cover] || []).slice(1);
                      x.doors[cover] = ev.target.value ? [ev.target.value, ...rest] : rest;
                    })}>
                      <option value="" ?selected=${!door}>${t('No door')}</option>
                      ${doors.map((e) => html`<option value=${e} ?selected=${door === e}>${this._entityName(e)}</option>`)}
                    </select>
                  </label>
                  ${positionSelect(cover, 'open')}
                  ${positionSelect(cover, 'close')}
                </div>` : nothing}
            </div>`;
        })}
      </div>`;
  }

  _planTemplate(plan, key) {
    return html`
      <div class="plan">
        ${ACTIONS.map((action) => this._eventTemplate(plan[action], action, key))}
        ${plan.extra.map((e, index) => this._eventTemplate(e, e.action, key, { plan, index }))}
      </div>
      ${plan.extra.length < MAX_EXTRA ? html`
        <button class="chip add-event" data-plan=${key} @click=${() => this._edit(() => { plan.extra.push(newExtra()); })}>
          <ha-icon icon="mdi:plus"></ha-icon>${t('Add an event')}
        </button>` : nothing}`;
  }

  /** An event's form; `extra` ({ plan, index }) for an extra event: its action can change, it can be removed. */
  _eventTemplate(e, action, key, extra = null) {
    const edit = (fn) => this._edit(() => fn(e));
    // The modes this group can target; the one already chosen stays listed (a mode deleted since shows nothing).
    const targets = this._hasModes ? this._modesFor(this._dlg.groupId) : [];
    const time = (field, label) => html`
      <label class="field">${label}
        <span class="with-clear">
          <input type="time" data-field=${field} .value=${e[field] || ''} @change=${(ev) => edit((x) => { x[field] = ev.target.value; })}>
          ${field !== 'at' && e[field] ? html`<button class="icon-btn small" aria-label="×" @click=${() => edit((x) => { x[field] = ''; })}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
        </span>
      </label>`;
    return html`
      <div class="event ${extra ? 'extra' : ''}" data-plan=${key} data-action=${action} data-extra=${extra ? extra.index : nothing}>
        <div class="event-head">
          <ha-icon icon=${ACTION_ICON[action]}></ha-icon>
          ${extra ? html`
            <select data-field="action" class="action" aria-label=${t('Extra event')}
              @change=${(ev) => edit((x) => { x.action = ev.target.value; })}>
              ${(this._hasModes ? EXTRA_ACTIONS : ACTIONS).map((a) => html`<option value=${a} ?selected=${action === a}>${t({ open: 'Opening', close: 'Closing', force: 'Forced' }[a])}</option>`)}
            </select>` : html`<strong>${t(action === 'open' ? 'Opening' : 'Closing')}</strong>`}
          <select data-field="type" .value=${e.type} @change=${(ev) => edit((x) => { x.type = ev.target.value; })}>
            ${extra ? nothing : html`<option value="none" ?selected=${e.type === 'none'}>${t('Not automatic')}</option>`}
            <option value="time" ?selected=${e.type === 'time'}>${t('At a time')}</option>
            <option value="sun" ?selected=${e.type === 'sun'}>${t('With the sun')}</option>
          </select>
          ${extra ? html`
            <button class="icon-btn small remove-event" title=${t('Remove this event')} aria-label=${t('Remove this event')}
              @click=${() => this._edit(() => { extra.plan.extra.splice(extra.index, 1); })}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
        </div>
        ${e.type === 'none' ? nothing : html`
          <div class="field-row">
            ${e.type === 'time' ? time('at', t('Time')) : html`
              <label class="field grow">${t('With the sun')}
                <select data-field="sun" .value=${e.sun} @change=${(ev) => edit((x) => { x.sun = ev.target.value; })}>
                  ${SUNS.map((s) => html`<option value=${s} ?selected=${e.sun === s}>${sunLabel(s, action, e.sun_direction)}</option>`)}
                </select>
              </label>
              ${action === 'force' ? html`
                <label class="field">&nbsp;
                  <select data-field="sun_direction" aria-label=${t('Sun rising')} @change=${(ev) => edit((x) => { x.sun_direction = ev.target.value; })}>
                    <option value="rising" ?selected=${e.sun_direction === 'rising'}>${t('Sun rising')}</option>
                    <option value="setting" ?selected=${e.sun_direction !== 'rising'}>${t('Sun setting')}</option>
                  </select>
                </label>` : nothing}
              ${e.sun === 'elevation' ? html`
                <label class="field">${t('Elevation (°)')}
                  <input type="number" min="-20" max="60" step="0.5" data-field="elevation" .value=${String(e.elevation)}
                    @change=${(ev) => edit((x) => { x.elevation = Math.max(-20, Math.min(60, Number(ev.target.value) || 0)); })}>
                </label>` : nothing}
              <label class="field">${t('Offset (min)')}
                <input type="number" min="-360" max="360" step="5" data-field="offset" .value=${String(e.offset)}
                  @change=${(ev) => edit((x) => { x.offset = Math.max(-360, Math.min(360, Math.round(Number(ev.target.value) || 0))); })}>
              </label>`}
          </div>
          ${e.type === 'sun' ? html`
            <div class="field-row">
              ${time('not_before', t('Not before'))}
              ${time('not_after', t('Not after'))}
            </div>` : nothing}`}
        ${targets.length && e.type !== 'none' ? html`
          <label class="field">${t('Target')}
            <select data-field="mode" @change=${(ev) => edit((x) => { x.mode = ev.target.value || null; })}>
              <option value="" ?selected=${!e.mode}>${t('Position')}</option>
              ${targets.map((m) => html`<option value=${m.id} ?selected=${e.mode === m.id}>${m.name}</option>`)}
            </select>
          </label>` : nothing}
        ${e.mode && e.type !== 'none' ? nothing : html`
        <label class="field">${t('Position')} <span class="muted">${e.position} %</span>
          <input type="range" min="0" max="100" step="5" data-field="position" .value=${String(e.position)}
            @change=${(ev) => edit((x) => { x.position = Number(ev.target.value); })}>
        </label>`}
      </div>`;
  }

  _previewTemplate() {
    const dlg = this._dlg;
    if (dlg.previewError) return html`<div class="error">${dlg.previewError}</div>`;
    if (!dlg.preview) return html`<p class="muted">${t('Loading…')}</p>`;
    const time = (ev) => (ev ? `${pad(new Date(ev.at).getHours())}:${pad(new Date(ev.at).getMinutes())}` : '—');
    return html`
      <div class="days">
        ${dlg.preview.map((day, i) => {
          const date = new Date(`${day.date}T12:00:00`);
          return html`
            <div class="day ${date.getDay() % 6 === 0 ? 'weekend' : ''}" data-date=${day.date}>
              <span class="day-name">${i === 0 ? t('Today') : DAYS_SHORT[LANG][date.getDay()]}</span>
              <span class="up" title=${(day.open && this._modeName(day.open.mode)) || nothing}><ha-icon icon="mdi:arrow-up"></ha-icon>${time(day.open)}</span>
              <span class="down" title=${(day.close && this._modeName(day.close.mode)) || nothing}><ha-icon icon="mdi:arrow-down"></ha-icon>${time(day.close)}</span>
              ${(day.extra || []).map((ev) => html`
                <span class="extra ${ev.action === 'open' ? 'up' : ev.action === 'force' ? 'force' : 'down'}" title=${this._modeName(ev.mode) || nothing}><ha-icon icon=${ACTION_ICON[ev.action] || 'mdi:arrow-down'}></ha-icon>${time(ev)}</span>`)}
            </div>`;
        })}
      </div>`;
  }

  static get styles() {
    return css`
      .plooum-down {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }
      .plooum-down > * { opacity: 0.5; color: var(--plooum-unavailable-color, #9e9e9e) !important; }
      .plooum-down::after {
        content: '';
        position: absolute;
        left: -8%;
        top: calc(50% - 1px);
        width: 116%;
        height: 2px;
        border-radius: 1px;
        background: var(--plooum-unavailable-color, #bdbdbd);
        box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.55);
        transform: rotate(-45deg);
        pointer-events: none;
      }
      .plooum-down::before {
        content: '';
        position: absolute;
        top: -2px;
        right: -3px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--plooum-unavailable-dot-color, #ef5350);
        box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.55);
        z-index: 1;
        pointer-events: none;
      }
      .plooum-down-text {
        color: var(--plooum-unavailable-color, #9e9e9e) !important;
        opacity: 0.7;
      }
      ha-card {
        padding: 12px 16px 8px;
      }
      .header {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .header > ha-icon {
        color: var(--state-cover-active-color, var(--primary-color));
      }
      .title {
        flex: 1;
        font-size: 16px;
        font-weight: 500;
      }
      .row {
        padding: 8px 0;
        border-top: 1px solid var(--divider-color, #eee);
      }
      .row:first-of-type {
        border-top: none;
      }
      .row-main {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .state {
        flex: none;
        --mdc-icon-size: 20px;
        color: var(--state-cover-active-color, var(--primary-color));
      }
      .state.closed {
        color: var(--secondary-text-color);
      }
      .name {
        flex: 1;
        min-width: 0;
        padding: 0;
        border: none;
        background: none;
        color: var(--primary-text-color);
        font: inherit;
        font-size: 15px;
        font-weight: 500;
        text-align: left;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: pointer;
      }
      .row-sub {
        display: flex;
        align-items: center;
        gap: 2px;
        margin-left: 26px;
      }
      .value {
        flex: 1;
        min-width: 0;
        display: inline-flex;
        flex-wrap: wrap;
        gap: 2px 10px;
        font-size: 13px;
      }
      .ev {
        display: inline-flex;
        align-items: center;
      }
      .ev ha-icon {
        --mdc-icon-size: 14px;
        color: var(--secondary-text-color);
      }
      .muted {
        color: var(--secondary-text-color);
      }
      .icon-btn {
        flex: none;
        width: 32px;
        height: 32px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        border: none;
        border-radius: 50%;
        background: none;
        color: var(--secondary-text-color);
        cursor: pointer;
      }
      .icon-btn:hover {
        background: var(--secondary-background-color, #f0f0f0);
      }
      .icon-btn ha-icon {
        --mdc-icon-size: 22px;
      }
      .strip {
        position: relative;
        height: 6px;
        margin: 4px 0 0 26px;
        border-radius: 3px;
        overflow: hidden;
        background: var(--divider-color, #eee);
      }
      .strip span {
        position: absolute;
        top: 0;
        bottom: 0;
        background: color-mix(in srgb, var(--state-cover-active-color, var(--primary-color, #03a9f4)) 60%, transparent);
      }
      .strip b {
        position: absolute;
        top: 1px;
        bottom: 1px;
        width: 4px;
        margin-left: -2px;
        border-radius: 2px;
        background: var(--state-cover-active-color, var(--primary-color, #03a9f4));
      }
      .strip i {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        margin-left: -1px;
        background: var(--primary-text-color);
      }
      .modes {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin: 4px 0 0 26px;
      }
      .mode-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        max-width: 100%;
        padding: 2px 10px 2px 6px;
        border: 1px solid var(--divider-color, #ddd);
        border-radius: 14px;
        background: none;
        color: var(--primary-text-color);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
      }
      .mode-chip ha-icon {
        --mdc-icon-size: 14px;
        color: var(--secondary-text-color);
      }
      .mode-chip:hover {
        background: var(--secondary-background-color, #f0f0f0);
      }
      .pending {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 6px 0 0 26px;
        font-size: 12px;
        color: var(--warning-color, #ff9800);
      }
      .pending ha-icon {
        --mdc-icon-size: 16px;
      }
      .down-entity {
        cursor: pointer;
      }
      .footer {
        display: flex;
        justify-content: flex-end;
        padding-top: 4px;
      }
      .open {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border: none;
        border-radius: 18px;
        background: none;
        color: var(--primary-color);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
      }
      .open ha-icon {
        --mdc-icon-size: 20px;
      }
      .empty,
      .error {
        padding: 8px 0;
        font-size: 13px;
        color: var(--secondary-text-color);
      }
      .error {
        color: var(--error-color, #db4437);
      }
    `;
  }
}

const DIALOG_STYLES = css`
  :host {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--ha-font-family-body, Roboto, sans-serif);
    color: var(--primary-text-color, #212121);
  }
  .backdrop {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
  }
  .dialog {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: min(760px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    box-sizing: border-box;
    padding: 12px 16px 16px;
    border-radius: 24px;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  }
  .dialog.small {
    width: min(420px, calc(100vw - 32px));
    padding: 16px 20px;
  }
  .cap-title {
    margin: 0;
    font-size: 18px;
    font-weight: 500;
  }
  .cap-text {
    margin: 0;
  }
  .cap-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .cap-list li {
    display: flex;
    gap: 8px;
    padding: 4px 0;
    border-bottom: 1px solid var(--divider-color, #ddd);
  }
  .cap-list .grow {
    flex: 1;
  }
  .foot {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .dialog.narrow {
    width: 100vw;
    height: 100%;
    max-height: none;
    border-radius: 0;
    padding: 8px 12px 12px;
  }
  .body {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  button,
  input,
  select {
    font: inherit;
    color: inherit;
  }
  ha-icon {
    --mdc-icon-size: 18px;
  }
  .top,
  .actions,
  .field-row,
  .event-head {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .field-row {
    flex-wrap: wrap;
    align-items: flex-end;
  }
  .grow {
    flex: 1;
  }
  .tabs {
    flex: 1;
    display: flex;
    gap: 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tab {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border: none;
    border-radius: 18px;
    background: none;
    font-size: 15px;
    cursor: pointer;
  }
  .tab.on {
    background: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
  }
  .tab.icon {
    padding: 8px;
  }
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }
  .icon-btn {
    flex: none;
    width: 40px;
    height: 40px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: none;
    color: var(--secondary-text-color, #727272);
    cursor: pointer;
  }
  .icon-btn.small {
    width: 28px;
    height: 28px;
  }
  section {
    padding: 8px 0;
    border-top: 1px solid var(--divider-color, #eee);
  }
  h3 {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 500;
  }
  p {
    margin: 0 0 8px;
    font-size: 13px;
  }
  .muted {
    color: var(--secondary-text-color, #727272);
  }
  .small {
    font-size: 11px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--secondary-text-color, #727272);
  }
  .field input,
  .field select,
  .event-head select {
    min-height: 36px;
    box-sizing: border-box;
    padding: 4px 8px;
    border: 1px solid var(--divider-color, #ccc);
    border-radius: 8px;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color, #212121);
    font-size: 14px;
  }
  .field input[type='range'] {
    padding: 0;
    border: none;
    background: none;
  }
  .field input[type='number'] {
    width: 96px;
  }
  .with-clear {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }
  .check {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 0;
    font-size: 14px;
    cursor: pointer;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 12px;
    border-radius: 16px;
    border: 1px solid var(--divider-color, #ddd);
    background: none;
    font-size: 13px;
    cursor: pointer;
  }
  .chip.on {
    border-color: var(--primary-color, #03a9f4);
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 15%, transparent);
    color: var(--primary-color, #03a9f4);
  }
  .chip:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .plan {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 8px;
  }
  .event {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 10px;
    border-radius: 12px;
    background: var(--secondary-background-color, #f5f5f5);
  }
  .event-head select {
    margin-left: auto;
  }
  .event-head select.action {
    margin-left: 0;
    font-weight: 600;
  }
  .event.extra {
    border-left: 3px solid var(--primary-color, #03a9f4);
  }
  .add-event {
    margin-top: 8px;
  }
  .mode-list {
    margin-bottom: 4px;
  }
  .mode-group {
    margin-top: 8px;
  }
  .mode-cover {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 0;
  }
  .mode-cover .check {
    flex: 1;
    min-width: 0;
  }
  .mode-cover input[type=range] {
    flex: 1;
    min-width: 80px;
  }
  .mode-cover .pos {
    width: 44px;
    text-align: right;
    font-size: 12px;
  }
  .tab ha-icon {
    --mdc-icon-size: 18px;
  }
  .hint {
    margin: 6px 0 0;
    font-size: 12px;
  }
  .day .extra {
    font-size: 11px;
    opacity: 0.8;
  }
  .search {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    margin-bottom: 8px;
    border: 1px solid var(--divider-color, #ccc);
    border-radius: 8px;
    color: var(--secondary-text-color, #727272);
  }
  .search input {
    flex: 1;
    min-height: 36px;
    border: none;
    outline: none;
    background: none;
    color: var(--primary-text-color, #212121);
    font-size: 14px;
  }
  .tree {
    border: 1px solid var(--divider-color, #ddd);
    border-radius: 8px;
    overflow: hidden;
  }
  .floor {
    padding: 6px 10px 2px;
    font-size: 12px;
    color: var(--secondary-text-color, #727272);
    background: var(--secondary-background-color, #f5f5f5);
  }
  .area + .area,
  .floor + .area {
    border-top: 1px solid var(--divider-color, #eee);
  }
  .area-head {
    display: flex;
    align-items: center;
  }
  .box,
  .area-name {
    border: none;
    background: none;
    cursor: pointer;
  }
  .box {
    padding: 8px 4px 8px 10px;
    color: var(--secondary-text-color, #727272);
  }
  .box.all,
  .box.some {
    color: var(--primary-color, #03a9f4);
  }
  .box ha-icon {
    --mdc-icon-size: 20px;
  }
  .area-name {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px 8px 4px;
    text-align: left;
    font-size: 14px;
    font-weight: 500;
  }
  .area-name ha-icon {
    margin-left: auto;
    color: var(--secondary-text-color, #727272);
  }
  .area-covers {
    display: flex;
    flex-direction: column;
    padding: 0 10px 6px 38px;
  }
  .cover-pick {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
    font-size: 14px;
    cursor: pointer;
  }
  .taken {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-top: 8px;
  }
  .taken-list {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 14px;
    font-size: 13px;
    color: var(--secondary-text-color, #727272);
  }
  .rows {
    border: 1px solid var(--divider-color, #ddd);
    border-radius: 8px;
    overflow: hidden;
  }
  .cover-row + .cover-row {
    border-top: 1px solid var(--divider-color, #eee);
  }
  .cover-row.open {
    background: var(--secondary-background-color, #f5f5f5);
  }
  .cover-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 4px 4px 10px;
    font-size: 14px;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 12px;
    background: var(--secondary-background-color, #eee);
    color: var(--secondary-text-color, #727272);
  }
  .cover-row.open .tag {
    background: var(--card-background-color, #fff);
  }
  .tag.accent {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 15%, transparent);
    color: var(--primary-color, #03a9f4);
  }
  .tag ha-icon {
    --mdc-icon-size: 14px;
  }
  .cover-settings {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 8px;
    padding: 4px 10px 10px 36px;
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .day {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 6px 2px;
    border-radius: 8px;
    background: var(--secondary-background-color, #f5f5f5);
    font-size: 12px;
  }
  .day.weekend .day-name {
    color: var(--primary-color, #03a9f4);
  }
  .day ha-icon {
    --mdc-icon-size: 12px;
    color: var(--secondary-text-color, #727272);
  }
  .dialog.narrow .days {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .bottom {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .btn {
    padding: 8px 16px;
    border: none;
    border-radius: 18px;
    background: none;
    color: var(--primary-color, #03a9f4);
    font-weight: 500;
    cursor: pointer;
  }
  .btn.primary {
    background: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
  }
  .btn.danger {
    color: var(--error-color, #db4437);
  }
  .btn:disabled {
    opacity: 0.5;
  }
  .error {
    font-size: 13px;
    color: var(--error-color, #db4437);
  }
`;

/* ==========================================================================
   EDITOR
   ========================================================================== */

const LABELS = {
  title: 'Title (Shutters)',
  groups: 'Groups shown (none checked: all)',
};

class HaPlooumCoverScheduleCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { state: true },
      _groups: { state: true },
      _missing: { state: true },
    };
  }

  constructor() {
    super();
    this._groups = null;
    this._missing = false;
  }

  setConfig(config) {
    this._config = config;
  }

  updated(changed) {
    if (changed.has('hass') && this.hass && this._groups === null && !this._loading) {
      this._loading = true;
      this.hass.callWS({ type: WS + 'get' })
        .then((r) => { this._groups = r.config.groups.map((g) => ({ value: g.id, label: g.name })); })
        .catch(() => { this._groups = []; this._missing = true; });
    }
  }

  get _schema() {
    return [
      { name: 'title', selector: { text: {} } },
      ...(this._groups && this._groups.length
        ? [{ name: 'groups', selector: { select: { multiple: true, mode: 'list', options: this._groups } } }]
        : []),
    ];
  }

  _valueChanged(ev) {
    const config = { ...ev.detail.value };
    for (const key of Object.keys(config)) {
      const empty = config[key] === '' || config[key] === undefined || config[key] === null
        || (Array.isArray(config[key]) && !config[key].length);
      if (empty) delete config[key];
    }
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
  }

  render() {
    if (!this.hass || !this._config) return nothing;
    setLanguage(this.hass);
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._config}
        .schema=${this._schema}
        .computeLabel=${(s) => (LABELS[s.name] ? t(LABELS[s.name]) : s.name)}
        @value-changed=${this._valueChanged}
      ></ha-form>
      <div class="hint">
        <ha-icon icon="mdi:information-outline"></ha-icon>
        ${this._missing
          ? t('This card needs the Plooum Cover Scheduler integration (HACS), which stores the groups and moves the covers.')
          : t('Groups, their covers and their times are edited in the card itself: Settings.')}
      </div>
    `;
  }

  static get styles() {
    return css`
      .hint {
        display: flex;
        gap: 8px;
        align-items: flex-start;
        color: var(--secondary-text-color);
        font-size: 0.9em;
        padding-top: 8px;
      }
      .hint ha-icon {
        flex: none;
        --mdc-icon-size: 18px;
      }
    `;
  }
}

/* ==========================================================================
   HOME ASSISTANT REGISTRATION
   ========================================================================== */
if (!customElements.get('ha-plooum-cover-schedule-card')) {
  customElements.define('ha-plooum-cover-schedule-card', HaPlooumCoverScheduleCard);
}
if (!customElements.get('ha-plooum-cover-schedule-card-editor')) {
  customElements.define('ha-plooum-cover-schedule-card-editor', HaPlooumCoverScheduleCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'ha-plooum-cover-schedule-card')) {
  window.customCards.push({
    type: 'ha-plooum-cover-schedule-card',
    name: 'Ha Plooum Cover Schedule Card',
    description: 'Opens and closes groups of covers at a time or with the sun (needs the Plooum Cover Scheduler integration).',
    preview: true,
  });
}
