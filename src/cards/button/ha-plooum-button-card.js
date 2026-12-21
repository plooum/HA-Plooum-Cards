import { LitElement, html, css, nothing } from 'lit';

const CARD_VERSION = '1.1.0';

/*
 * One button card for every Plooum button: a tile with an optional icon, name and main value,
 * a row of icons (each its own button or indicator) and badges on its corners.
 *
 * It replaces three older cards, which stay as aliases (bottom of this file): their config is
 * converted on the fly (convertButtonBadge / convertGridIcons / convertMultiStatus), so the
 * dashboards that use them keep working and take the new look.
 */

// States drawn as "unavailable": greyed, struck through, with a red dot. A missing entity too.
const UNAVAILABLE_STATES = ['unavailable', 'unknown'];
// States drawn with the inactive color. Every other state is "active".
const INACTIVE_STATES = ['off', 'closed', 'idle', 'standby', 'not_home', 'docked', 'paused', 'locked'];
// Domains whose entities stay 'unknown' until first used.
const STATELESS_DOMAINS = ['button', 'input_button', 'scene', 'event'];
// Domains the default tap toggles. Any other entity opens its more-info dialog.
const TOGGLE_DOMAINS = ['light', 'switch', 'fan', 'input_boolean', 'automation', 'cover', 'group',
  'script', 'siren', 'humidifier', 'media_player', 'valve', 'lock'];

const DEFAULT_ACTIVE = '#FFC107';
const DEFAULT_INACTIVE = '#FFFFFF';
const DEFAULT_BADGE_INACTIVE = 'rgba(255, 255, 255, 0.25)';
const HOLD_MS = 500;
const DOUBLE_TAP_MS = 250;
const PENDING_MS = 4000;

const DEFAULT_SVG = `<svg viewBox="0 0 24 24" style="width: 22px; height: 22px; fill: \${color};">
<path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4Z" opacity="0.3" />
</svg>`;

/* ==========================================================================
   LANGUAGES: English, French when Home Assistant's language is French
   ========================================================================== */

// English text -> French. A missing key shows the English text.
const FR = {
  // card
  'Unavailable': 'Indisponible',
  '{entity}: entity not found': '{entity} : entité introuvable',
  '{name}: {state}': '{name} : {state}',
  'Are you sure?': 'Êtes-vous sûr ?',
  'Cancel': 'Annuler',
  'The action failed: {error}': "L'action a échoué : {error}",
  // editor
  'This is an older Plooum card, now drawn by the Plooum Button card.': 'Cette ancienne carte Plooum est maintenant dessinée par la carte Plooum Bouton.',
  'Convert to the Plooum Button card': 'Convertir en carte Plooum Bouton',
  'Button': 'Bouton',
  'Entity': 'Entité',
  'Name': 'Nom',
  'Icon': 'Icône',
  'Icon when inactive (optional)': "Icône quand inactif (facultatif)",
  'Active color': 'Couleur quand actif',
  'Inactive color': 'Couleur quand inactif',
  'Main value': 'Valeur principale',
  'Value entity (e.g. a temperature)': 'Entité de la valeur (ex. une température)',
  'Unit': 'Unité',
  'Decimals': 'Décimales',
  'Layout': 'Disposition',
  'Stacked (name above the value)': 'Empilée (nom au-dessus de la valeur)',
  'Condensed (name and value on one line)': 'Condensée (nom et valeur sur une ligne)',
  'Title badge position (when the line is too narrow)': 'Position de la pastille du titre (quand la ligne est trop étroite)',
  'Top left': 'En haut à gauche',
  'Top right': 'En haut à droite',
  'Actions': 'Actions',
  'Tap action': 'Action au toucher',
  'Hold action': 'Action au maintien',
  'Double tap action': 'Action au double toucher',
  'Ask for confirmation': 'Demander une confirmation',
  'Confirmation text (optional)': 'Texte de confirmation (facultatif)',
  'Look': 'Apparence',
  'Icon size (e.g. 24px)': 'Taille des icônes (ex. 24px)',
  'Font size (e.g. 13px)': 'Taille de police (ex. 13px)',
  'Icons alignment': 'Alignement des icônes',
  'Space around': 'Espace autour',
  'Space between': 'Espace entre',
  'Center': 'Centré',
  'Left': 'Gauche',
  'Right': 'Droite',
  'Badges ({count})': 'Pastilles ({count})',
  'Badge #{number}': 'Pastille n°{number}',
  'Position': 'Position',
  'Bottom right': 'En bas à droite',
  'Bottom left': 'En bas à gauche',
  '+ Add a badge': '+ Ajouter une pastille',
  'Badge size (e.g. 20px)': 'Taille de la pastille (ex. 20px)',
  'Icons ({count})': 'Icônes ({count})',
  'Icon #{number}': 'Icône n°{number}',
  'Size (e.g. 22px)': 'Taille (ex. 22px)',
  'Start on a new row': 'Commencer sur une nouvelle ligne',
  'Custom SVG (optional, ${color} is the state color)': 'SVG personnalisé (facultatif, ${color} est la couleur de l\'état)',
  'Without an action, a tap on the icon does the card\'s tap action.': "Sans action, un toucher sur l'icône fait l'action au toucher de la carte.",
  '+ Add an icon': '+ Ajouter une icône',
  'Paste as a new icon': 'Coller comme nouvelle icône',
  'Copy': 'Copier',
  'Copied': 'Copié',
  'Paste': 'Coller',
  'Move up': 'Monter',
  'Move down': 'Descendre',
  'Delete': 'Supprimer',
  'Clipboard is empty. Copy an icon first.': "Le presse-papiers est vide. Copiez d'abord une icône.",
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

/* ==========================================================================
   HELPERS
   ========================================================================== */

/** none (no entity configured), missing, unavailable, active or inactive. */
function entityStatus(hass, entityId) {
  if (!entityId) return 'none';
  const s = hass && hass.states[entityId];
  if (!s) return 'missing';
  if (s.state === 'unavailable') return 'unavailable';
  // Buttons, scenes and events stay 'unknown' until first used: that isn't a failure.
  if (s.state === 'unknown') return STATELESS_DOMAINS.includes(entityId.split('.')[0]) ? 'inactive' : 'unavailable';
  return INACTIVE_STATES.includes(s.state) ? 'inactive' : 'active';
}

const isDown = (status) => status === 'missing' || status === 'unavailable';

/** The default action of an entity: toggle what can be toggled, more-info otherwise. */
function defaultAction(entityId) {
  if (!entityId) return { action: 'none' };
  return { action: TOGGLE_DOMAINS.includes(entityId.split('.')[0]) ? 'toggle' : 'more-info' };
}

const BADGE_CORNERS = ['top-right', 'top-left', 'bottom-right', 'bottom-left'];

/** Every badge of a card: `badge` (one, the older form) then the `badges` list. */
function badgesOf(c) {
  const one = c.badge && typeof c.badge === 'object' && Object.keys(c.badge).length ? [c.badge] : [];
  return [...one, ...(Array.isArray(c.badges) ? c.badges.filter((b) => b && typeof b === 'object') : [])];
}

/** Light vibration on a tap, stronger on a hold, a double one on a failure. */
function haptic(type) {
  // The Home Assistant companion apps listen to this event.
  window.dispatchEvent(new CustomEvent('haptic', { detail: type }));
  const inApp = window.externalApp || (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.externalBus);
  if (!inApp && navigator.vibrate) {
    try { navigator.vibrate(type === 'failure' ? [30, 60, 30] : type === 'medium' ? 18 : 8); } catch (e) { /* not allowed */ }
  }
}

/** The custom SVG with its color: the body of a `(color) => \`...\`` template, or plain SVG. */
function renderSvg(source, color) {
  const raw = String(source || DEFAULT_SVG).replace(/^[\s\S]*?=>\s*`?/, (m) => (m.includes('=>') ? '' : m)).replace(/`\s*$/, '');
  return raw.replace(/\$\{color\}/g, color);
}

/* ==========================================================================
   CONVERSION OF THE OLDER CARDS' CONFIG
   ========================================================================== */

/** An old flat action (`<prefix>_type`, `_path`, `_script`) as a Home Assistant action object. */
function legacyAction(c, prefix, fallback) {
  const out = c[prefix];
  if (out && typeof out === 'object') return out;
  const type = c[`${prefix}_type`] || fallback;
  if (type === 'toggle') return { action: 'toggle' };
  if (type === 'navigate') {
    const path = c[`${prefix}_path`];
    return path ? { action: 'navigate', navigation_path: path } : { action: 'none' };
  }
  if (type === 'execute_script' || type === 'script') {
    const script = c[`${prefix}_script`];
    if (!script) return { action: 'none' };
    return { action: 'perform-action', perform_action: script.startsWith('script.') ? script : `script.${script}` };
  }
  if (type === 'perform-action' || type === 'call-service') {
    const service = c[`${prefix}_perform_action`] || c[`${prefix}_service`] || '';
    let data = c[`${prefix}_data`] || {};
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { data = { option: data }; }
    }
    const target = c[`${prefix}_target`];
    return { action: 'perform-action', perform_action: service, data, ...(target ? { target: { entity_id: target } } : {}) };
  }
  return { action: 'none' };
}

function dropKeys(c, keys) {
  const out = { ...c };
  keys.forEach((k) => delete out[k]);
  return out;
}

const flatKeys = (prefix) => [`${prefix}_type`, `${prefix}_path`, `${prefix}_script`, `${prefix}_perform_action`,
  `${prefix}_service`, `${prefix}_data`, `${prefix}_target`];

/** ha-plooum-buttonbadge-card → button card. Already converted configs go through unchanged. */
export function convertButtonBadge(c) {
  const legacy = ['tap_action_type', 'hold_action_type', 'badge_tap_action_type', 'badge_hold_action_type',
    'badge_entity', 'badge_icon', 'text_padding_left', 'icon_padding_left', 'icon_align']
    .some((k) => k in c);
  if (!legacy) return c;
  const out = dropKeys(c, ['text_padding_left', 'icon_padding_left', 'icon_align', 'badge_entity', 'badge_icon',
    'badge_icon_size', 'badge_active_color', 'badge_inactive_color',
    ...flatKeys('tap_action'), ...flatKeys('hold_action'), ...flatKeys('badge_tap_action'), ...flatKeys('badge_hold_action')]);
  // The old card toggled on a tap and on a hold unless told otherwise.
  out.tap_action = legacyAction(c, 'tap_action', 'toggle');
  out.hold_action = legacyAction(c, 'hold_action', 'toggle');
  out.active_color = c.active_color || DEFAULT_ACTIVE;
  out.inactive_color = c.inactive_color || DEFAULT_INACTIVE;
  if (c.badge_entity || c.badge_icon) {
    out.badge = {
      entity: c.badge_entity || '',
      icon: c.badge_icon || '',
      size: c.badge_icon_size || '20px',
      active_color: c.badge_active_color || DEFAULT_ACTIVE,
      inactive_color: c.badge_inactive_color || DEFAULT_BADGE_INACTIVE,
      tap_action: legacyAction(c, 'badge_tap_action', 'toggle'),
      hold_action: legacyAction(c, 'badge_hold_action', 'toggle'),
    };
  }
  return out;
}

/** ha-plooum-gridicons-card → button card. */
export function convertGridIcons(c) {
  if (!Array.isArray(c.icons)) return c;
  const out = dropKeys(c, ['icons', 'padding']);
  out.icon_size = c.icon_size || '31px';
  out.items = c.icons.map((i) => {
    const item = { entity: i.entity || '', icon: i.icon || '' };
    item.active_color = i.active_color || DEFAULT_ACTIVE;
    item.inactive_color = i.inactive_color || DEFAULT_INACTIVE;
    if (i.new_row) item.new_row = true;
    ['tap_action', 'hold_action'].forEach((prefix) => {
      // Without an action, an icon of the old card did nothing.
      let a = { ...legacyAction(i, prefix, 'none') };
      if (a.action === 'toggle' && !a.target && i.entity) a = { action: 'toggle' };
      // The old card aimed a service call without a target at the icon's entity.
      if ((a.action === 'perform-action' || a.action === 'call-service') && !a.target && i.entity
        && !String(a.perform_action || a.service || '').startsWith('script.')) a.target = { entity_id: i.entity };
      const short = prefix === 'tap_action' ? 'tap' : 'hold';
      if (i[`${short}_confirmation`] === true && a.action !== 'none') {
        a.confirmation = i[`${short}_confirmation_text`] ? { text: i[`${short}_confirmation_text`] } : true;
      }
      item[prefix] = a;
    });
    return item;
  });
  return out;
}

/** ha-plooum-multi-status-card → button card. */
export function convertMultiStatus(c) {
  const legacy = ['title', 'status_items', 'temp_entity', 'tap_action_type', 'show_temp', 'condensed']
    .some((k) => k in c);
  if (!legacy) return c;
  const out = dropKeys(c, ['title', 'status_items', 'temp_entity', 'temp_unit', 'show_temp', 'condensed',
    'navigation_path', 'tap_action_entity', 'tap_action_script', 'tap_action_type']);
  if (c.title !== undefined && out.name === undefined) out.name = c.title;
  if (c.show_temp !== false && c.temp_entity) {
    out.value_entity = c.temp_entity;
    out.value_unit = c.temp_unit || '°C';
    out.value_decimals = 1;
  }
  if (c.show_temp !== false) out.show_value = true;
  if (c.condensed && c.show_temp !== false) out.layout = 'condensed';
  if (!(c.tap_action && typeof c.tap_action === 'object')) {
    const type = c.tap_action_type || 'navigate';
    if (type === 'navigate' && c.navigation_path) out.tap_action = { action: 'navigate', navigation_path: c.navigation_path };
    else if (type === 'toggle' && c.tap_action_entity) out.tap_action = { action: 'toggle', target: { entity_id: c.tap_action_entity } };
    else if (type === 'script' && c.tap_action_script) out.tap_action = { action: 'perform-action', perform_action: 'script.turn_on', target: { entity_id: c.tap_action_script } };
    else out.tap_action = { action: 'none' };
  }
  out.items = (c.status_items || []).map((entry) => {
    // An item can be a bare entity id: it then shows the entity's own icon.
    const s = typeof entry === 'string' ? { entity: entry, type: 'state' } : entry;
    const item = {
      entity: s.entity || '',
      active_color: s.color_on || '#66bb6a',
      inactive_color: s.color_off || '#757575',
      size: s.size || '20px',
      // The old card's icons were indicators: a tap on them does the card's tap action.
      tap_action: { action: 'none' },
    };
    if (s.type === 'svg') item.svg = s.svg_content || DEFAULT_SVG;
    else if (s.type !== 'state') {
      item.icon = s.icon_on || 'mdi:power';
      item.icon_off = s.icon_off || 'mdi:power-off';
    }
    return item;
  });
  return out;
}

/* ==========================================================================
   MAIN CARD : ha-plooum-button-card
   ========================================================================== */
class HaPlooumButtonCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      config: { attribute: false },
      _titleAsBadge: { state: true },
      _fx: { state: true },
    };
  }

  /** The config as this card reads it. The older cards' aliases convert theirs here. */
  static convert(config) {
    return config;
  }

  static getConfigElement() {
    return document.createElement('ha-plooum-button-card-editor');
  }

  static getStubConfig(hass) {
    const light = hass && Object.keys(hass.states).find((id) => id.startsWith('light.'));
    return { entity: light || '', name: 'Button', icon: 'mdi:lightbulb' };
  }

  constructor() {
    super();
    this._fx = {};        // per target key: 'pending' | 'done' | 'failed'
    this._pending = {};   // per target key: { entity, since, timer }
    this._timers = {};
  }

  connectedCallback() {
    super.connectedCallback();
    if (!HaPlooumButtonCard._logged) {
      HaPlooumButtonCard._logged = true;
      console.info(
        `%c HA-PLOOUM-BUTTON-CARD %c ${CARD_VERSION} `,
        'color: white; background: #03a9f4; font-weight: 700;',
        'color: #03a9f4; background: white; font-weight: 700;'
      );
    }
    this._resizeObserver = new ResizeObserver(() => this._fitTitle());
    this._resizeObserver.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (this._resizeObserver) this._resizeObserver.disconnect();
    clearTimeout(this._holdTimer);
    clearTimeout(this._tapTimer);
    Object.values(this._timers).forEach(clearTimeout);
    Object.values(this._pending).forEach((p) => clearTimeout(p.timer));
    this._pending = {};
    if (this._confirmOverlay) this._confirmOverlay.close();
  }

  setConfig(config) {
    if (!config) throw new Error('Invalid configuration');
    const c = this.constructor.convert({ ...config });
    // An icon can be a bare entity id.
    if (Array.isArray(c.items)) c.items = c.items.map((i) => (typeof i === 'string' ? { entity: i } : i));
    this.config = c;
  }

  getCardSize() {
    return this._rows();
  }

  getGridOptions() {
    // Its height follows its content, as the older button cards did: a row of icons that wraps grows.
    return { columns: 6, rows: 'auto', min_columns: 2, min_rows: 1 };
  }

  _rows() {
    const c = this.config || {};
    const items = (c.items || []).length > 0;
    const head = !!(c.name || c.icon || this._hasValue);
    if (this._hasValue && c.layout !== 'condensed' && items) return 2;
    if (!head && items) return 1 + (c.items || []).filter((i, n) => n > 0 && i.new_row).length;
    return 1;
  }

  get _hasValue() {
    const c = this.config || {};
    return !!(c.value_entity || c.show_value) && c.show_value !== false;
  }

  willUpdate(changed) {
    if (changed.has('hass')) {
      setLanguage(this.hass);
      // A state that changed after an action ends its "pending" pulse with a small "done" pop.
      Object.entries(this._pending).forEach(([key, p]) => {
        const s = this.hass && this.hass.states[p.entity];
        if (s && s.last_updated !== p.since) this._settle(key, 'done');
      });
    }
  }

  updated() {
    this._fitTitle();
  }

  // Condensed layout: the name moves into a badge on the top border when it no longer fits
  // beside the value. The hidden .measure span gives the name's natural width.
  _fitTitle() {
    const condensed = this.config && this.config.layout === 'condensed' && this._hasValue;
    if (!condensed) {
      if (this._titleAsBadge) this._titleAsBadge = false;
      return;
    }
    const root = this.shadowRoot;
    const head = root && root.querySelector('.text.condensed');
    const measure = root && root.querySelector('.measure');
    const value = root && root.querySelector('.value');
    if (!head || !measure || !value || !head.clientWidth) return;
    const asBadge = measure.offsetWidth + 8 + value.offsetWidth > head.clientWidth;
    if (asBadge !== this._titleAsBadge) this._titleAsBadge = asBadge;
  }

  /* ---------------------------------- actions ---------------------------------- */

  /** The target's config: the card itself, one of its badges, or one of its icons. */
  _target(key) {
    const c = this.config;
    if (key === 'card') return c;
    if (key.startsWith('badge:')) return badgesOf(c)[Number(key.slice(6))] || {};
    return (c.items || [])[Number(key.slice(5))] || {};
  }

  /** The action a gesture runs on a target, and the entity it is about. */
  _resolve(key, gesture) {
    const conf = this._target(key);
    const own = conf[`${gesture}_action`];
    if (key.startsWith('item') && !own) {
      // An icon without its own action does the card's action, or its entity's default tap.
      const card = this._resolve('card', gesture);
      if (card.action.action !== 'none' || gesture !== 'tap') return { ...card, key: 'card' };
      return { action: defaultAction(conf.entity), entity: conf.entity, key };
    }
    const action = own || (gesture === 'tap' ? defaultAction(conf.entity) : { action: 'none' });
    let entity = conf.entity;
    const target = action.target && action.target.entity_id;
    if (target) entity = Array.isArray(target) ? target[0] : target;
    else if (action.entity) entity = action.entity;
    return { action, entity, key };
  }

  _interactive(key) {
    return ['tap', 'hold', 'double_tap'].some((g) => {
      const r = this._resolve(key, g);
      return r.action.action !== 'none' && (!key.startsWith('item') || r.key !== 'card');
    });
  }

  _run(key, gesture) {
    const { action, entity, key: fxKey } = this._resolve(key, gesture);
    if (!action || action.action === 'none') return;
    const acts = ['perform-action', 'call-service'].includes(action.action);
    const status = entityStatus(this.hass, entity);
    // An unavailable device can't obey: show what's wrong instead of sending an order into the void.
    // An `unknown` one is there and obeys (a camera's preset select never knows the current preset):
    // it is drawn as down, but its actions still go through.
    const aimsAtEntity = action.action === 'toggle' || (acts && action.target);
    const unknown = this.hass.states[entity]?.state === 'unknown';
    if (aimsAtEntity && entity && isDown(status) && !unknown) {
      if (status === 'unavailable') {
        haptic('light');
        this._fire('hass-more-info', { entityId: entity });
      } else {
        this._settle(fxKey, 'failed');
      }
      return;
    }
    const message = this._confirmation(action);
    if (message) this._showConfirmation(message, () => this._execute(action, entity, fxKey));
    else this._execute(action, entity, fxKey);
  }

  _confirmation(action) {
    const c = action.confirmation;
    if (c === true) return t('Are you sure?');
    if (c && typeof c === 'object') return c.text || t('Are you sure?');
    return null;
  }

  async _execute(action, entity, key) {
    haptic('light');
    switch (action.action) {
      case 'toggle':
        if (!entity) return;
        this._call(key, entity, 'homeassistant', 'toggle', {}, { entity_id: entity });
        break;
      case 'perform-action':
      case 'call-service': {
        const service = action.perform_action || action.service;
        if (!service) return;
        const [domain, ...rest] = service.split('.');
        let target = action.target;
        if (typeof target === 'string') target = { entity_id: target };
        this._call(key, entity, domain, rest.join('.'), action.data || action.service_data || {}, target);
        break;
      }
      case 'more-info':
        if (entity) this._fire('hass-more-info', { entityId: entity });
        break;
      case 'navigate': {
        const path = action.navigation_path || action.path;
        if (!path) return;
        history.pushState(null, '', path);
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
        break;
      }
      case 'url':
        if (action.url_path) window.open(action.url_path, action.new_tab === false ? '_self' : '_blank');
        break;
      case 'fire-dom-event':
        this._fire('ll-custom', action);
        break;
      default:
        break;
    }
  }

  /** Call a service, pulse the target until its entity changes, shake it if the call fails. */
  async _call(key, entity, domain, service, data, target) {
    const s = entity && this.hass.states[entity];
    if (s) this._startPending(key, entity, s.last_updated);
    try {
      await this.hass.callService(domain, service, data, target);
      if (!s) this._settle(key, 'done');
    } catch (err) {
      this._settle(key, 'failed');
      this._fire('hass-notification', { message: t('The action failed: {error}', { error: (err && err.message) || err }) });
    }
  }

  _startPending(key, entity, since) {
    this._settle(key, null);
    const timer = setTimeout(() => this._settle(key, null), PENDING_MS);
    this._pending[key] = { entity, since, timer };
    this._fx = { ...this._fx, [key]: 'pending' };
  }

  /** End the pending pulse of a target, with a short "done" or "failed" effect (or none). */
  _settle(key, effect) {
    const p = this._pending[key];
    if (p) clearTimeout(p.timer);
    delete this._pending[key];
    clearTimeout(this._timers[key]);
    if (effect === 'failed') haptic('failure');
    this._fx = { ...this._fx, [key]: effect || undefined };
    if (effect) this._timers[key] = setTimeout(() => { this._fx = { ...this._fx, [key]: undefined }; }, 450);
  }

  _fire(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  /* ---------------------------------- gestures ---------------------------------- */

  _down(e, key) {
    if (!this._interactive(key)) return;
    e.stopPropagation();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.currentTarget;
    this._press = { key, el, x: e.clientX, y: e.clientY, held: false };
    el.classList.add('pressed');
    if (key === 'card') this._ripple(el, e);
    clearTimeout(this._holdTimer);
    if (this._resolve(key, 'hold').action.action !== 'none') {
      el.classList.add('holding');
      this._holdTimer = setTimeout(() => {
        if (!this._press || this._press.key !== key) return;
        this._press.held = true;
        el.classList.remove('holding', 'pressed');
        haptic('medium');
        this._run(key, 'hold');
      }, HOLD_MS);
    }
  }

  _move(e) {
    const p = this._press;
    if (p && !p.released && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) this._cancel();
  }

  _up() {
    clearTimeout(this._holdTimer);
    if (!this._press) return;
    this._press.el.classList.remove('pressed', 'holding');
    this._press.released = true;
  }

  // The finger slid away (scroll) or the press was taken over. On a touch screen, `pointerleave`
  // also comes right after `pointerup`, before the click: a press already released is not cancelled.
  _cancel() {
    const p = this._press;
    if (!p || p.released) return;
    this._up();
    p.cancelled = true;
  }

  _click(e, key) {
    if (!this._interactive(key)) return;
    e.stopPropagation();
    const p = this._press;
    this._press = null;
    if (p && p.key === key && (p.held || p.cancelled)) return;
    if (!p || p.key !== key) {
      // A click without a press (keyboard, script): still show it.
      const el = e.currentTarget;
      el.classList.add('pressed');
      setTimeout(() => el.classList.remove('pressed'), 120);
    }
    if (this._resolve(key, 'double_tap').action.action !== 'none') {
      if (this._tapKey === key) {
        clearTimeout(this._tapTimer);
        this._tapKey = null;
        this._run(key, 'double_tap');
        return;
      }
      this._tapKey = key;
      this._tapTimer = setTimeout(() => { this._tapKey = null; this._run(key, 'tap'); }, DOUBLE_TAP_MS);
      return;
    }
    this._run(key, 'tap');
  }

  _key(e, key) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    this._press = null;
    this._click({ currentTarget: e.currentTarget, stopPropagation() {} }, key);
  }

  _ripple(el, e) {
    const layer = el.querySelector(':scope > .fx');
    if (!layer) return;
    const r = layer.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2.2;
    const dot = document.createElement('span');
    dot.className = 'ripple';
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${(e.clientX || r.left + r.width / 2) - r.left - size / 2}px`;
    dot.style.top = `${(e.clientY || r.top + r.height / 2) - r.top - size / 2}px`;
    layer.append(dot);
    setTimeout(() => dot.remove(), 650);
  }

  _gestures(key) {
    return {
      down: (e) => this._down(e, key),
      click: (e) => this._click(e, key),
      keydown: (e) => this._key(e, key),
    };
  }

  /* ---------------------------------- confirmation ---------------------------------- */

  _showConfirmation(message, onConfirm) {
    if (this._confirmOverlay) return;
    const openedAt = Date.now();
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.5);padding:16px;box-sizing:border-box;';
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:var(--card-background-color,#fff);color:var(--primary-text-color,#000);border-radius:var(--ha-card-border-radius,16px);padding:20px 20px 12px;max-width:400px;width:100%;box-sizing:border-box;box-shadow:0 8px 32px rgba(0,0,0,0.4);font-family:var(--paper-font-body1_-_font-family,inherit);';
    const text = document.createElement('div');
    text.textContent = message;
    text.style.cssText = 'font-size:16px;line-height:1.4;white-space:pre-wrap;margin-bottom:16px;';
    const buttons = document.createElement('div');
    buttons.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;';
    const makeButton = (label, primary) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = `background:transparent;border:none;cursor:pointer;padding:10px 16px;border-radius:8px;font-size:14px;font-weight:500;text-transform:uppercase;color:${primary ? 'var(--primary-color,#03a9f4)' : 'var(--secondary-text-color,#727272)'};`;
      return b;
    };
    const cancel = makeButton(t('Cancel'), false);
    const ok = makeButton('OK', true);
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      this._confirmOverlay = null;
    };
    // Ignore the ghost click of the touch that opened the dialog.
    const guarded = (fn) => (e) => { e.stopPropagation(); if (Date.now() - openedAt >= 350) fn(); };
    cancel.addEventListener('click', guarded(close));
    ok.addEventListener('click', guarded(() => { close(); onConfirm(); }));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) guarded(close)(e); });
    dialog.addEventListener('click', (e) => e.stopPropagation());
    buttons.append(cancel, ok);
    dialog.append(text, buttons);
    overlay.append(dialog);
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(overlay);
    this._confirmOverlay = { close };
  }

  /* ---------------------------------- rendering ---------------------------------- */

  _color(conf, status, fallbackActive = DEFAULT_ACTIVE, fallbackInactive = DEFAULT_INACTIVE) {
    if (isDown(status)) return 'var(--plooum-unavailable-color, #9e9e9e)';
    return status === 'active' ? (conf.active_color || fallbackActive) : (conf.inactive_color || fallbackInactive);
  }

  _tooltip(entityId, status) {
    if (!entityId) return '';
    if (status === 'missing') return t('{entity}: entity not found', { entity: entityId });
    const s = this.hass.states[entityId];
    const name = (s.attributes && s.attributes.friendly_name) || entityId;
    const state = status === 'unavailable' && s.state === 'unavailable'
      ? t('Unavailable')
      : (this.hass.formatEntityState ? this.hass.formatEntityState(s) : s.state);
    return t('{name}: {state}', { name, state });
  }

  /** An icon (or SVG) with its state effects: unavailable slash and dot, pending ring. */
  _icon(conf, status, size, key) {
    const color = this._color(conf, status);
    const stateObj = conf.entity && this.hass.states[conf.entity];
    const name = status === 'active' || !conf.icon_off ? conf.icon : conf.icon_off;
    const style = `color: ${color}; --mdc-icon-size: ${size}; width: ${size}; height: ${size};`;
    let glyph;
    if (conf.svg) {
      glyph = html`<span class="svg" style="width: ${size}; height: ${size};" .innerHTML=${renderSvg(conf.svg, color)}></span>`;
    } else if (name) {
      glyph = html`<ha-icon icon=${name} style=${style}></ha-icon>`;
    } else if (stateObj) {
      glyph = html`<ha-state-icon .hass=${this.hass} .stateObj=${stateObj} style=${style}></ha-state-icon>`;
    } else {
      glyph = html`<ha-icon icon="mdi:help-circle-outline" style=${style}></ha-icon>`;
    }
    return html`<span class="glyph ${isDown(status) ? 'down' : ''} ${status}">${glyph}<span class="ring"></span></span>`;
  }

  _valueText() {
    const c = this.config;
    const unit = c.value_unit !== undefined ? c.value_unit : '';
    const s = c.value_entity && this.hass.states[c.value_entity];
    const sep = unit && !unit.startsWith('%') ? ' ' : '';
    if (!s || UNAVAILABLE_STATES.includes(s.state)) return `--${unit ? sep + unit : ''}`;
    const v = parseFloat(s.state);
    if (Number.isNaN(v)) return this.hass.formatEntityState ? this.hass.formatEntityState(s) : s.state;
    const d = c.value_decimals !== undefined ? Number(c.value_decimals) : 1;
    const shown = c.value_unit === undefined && s.attributes.unit_of_measurement
      ? `${v.toFixed(d)} ${s.attributes.unit_of_measurement}` : `${v.toFixed(d)}${unit ? sep + unit : ''}`;
    return shown;
  }

  _valueDown() {
    const c = this.config;
    return c.value_entity && isDown(entityStatus(this.hass, c.value_entity));
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const c = this.config;
    const status = entityStatus(this.hass, c.entity);
    const items = Array.isArray(c.items) ? c.items : [];
    const badges = badgesOf(c);
    const rightBadge = badges.some((b) => !b.position || b.position.endsWith('right'));
    const hasValue = this._hasValue;
    const condensed = c.layout === 'condensed' && hasValue;
    const hasHead = !!(c.icon || c.name || hasValue);
    const iconSize = c.icon_size || (hasHead ? '24px' : '28px');
    const fontSize = c.font_size || '13px';
    const clickable = this._interactive('card');
    const fx = this._fx.card || '';
    const down = isDown(status);
    const showIcon = !!c.icon || (!c.name && !hasValue && c.entity && items.length === 0);
    const cardClass = [
      'plooum-card', 'tile', clickable ? 'clickable' : '', down ? 'unavailable' : '', status,
      hasHead ? 'has-head' : '', items.length ? 'has-items' : '', rightBadge ? 'has-badge' : '',
      condensed ? 'condensed' : '', condensed && this._titleAsBadge ? 'badge-title' : '',
      showIcon && c.name && !hasValue ? 'button' : '',
      c.badge_position === 'right' ? 'badge-right' : '', fx,
    ].join(' ');
    const g = this._gestures('card');
    const textColor = c.name && c.entity ? this._color(c, status) : '';

    const nameEl = c.name ? html`<div class="name ${down && !showIcon ? 'struck' : ''}" style="font-size: ${fontSize}; ${textColor ? `color: ${textColor};` : ''}">${c.name}</div>` : nothing;
    const valueEl = hasValue ? html`<div class="value ${this._valueDown() ? 'down' : ''}" title=${this._valueDown() ? this._tooltip(c.value_entity, entityStatus(this.hass, c.value_entity)) : ''}>${this._valueText()}</div>` : nothing;

    // A button (icon and name, no value): the name is centered over the whole tile, the icon on its left.
    const overlay = showIcon && !!c.name && !hasValue;
    const head = hasHead ? html`
      <div class="head ${overlay ? 'overlay' : ''} ${showIcon && !c.name && !hasValue ? 'icon-only' : ''}">
        ${showIcon ? html`<span class="main-icon">${this._icon(c, status, iconSize, 'card')}</span>` : nothing}
        <div class="text ${condensed ? 'condensed' : 'stacked'}">
          ${nameEl}${valueEl}
          ${condensed && c.name ? html`<span class="name measure" aria-hidden="true" style="font-size: ${fontSize};">${c.name}</span>` : nothing}
        </div>
        ${showIcon && hasValue && !condensed ? html`<span class="spacer" style="width: ${iconSize};"></span>` : nothing}
      </div>` : nothing;

    const itemsEl = items.length ? html`
      <div class="items" style="justify-content: ${c.alignment || (hasHead ? 'space-around' : 'space-around')};">
        ${items.map((item, n) => this._renderItem(item, n, iconSize, hasHead))}
      </div>` : nothing;

    return html`
      <ha-card class=${cardClass}
        title=${down ? this._tooltip(c.entity, status) : (condensed && this._titleAsBadge ? c.name || '' : '')}
        role=${clickable ? 'button' : nothing}
        tabindex=${clickable ? '0' : nothing}
        aria-label=${c.name || nothing}
        @pointerdown=${g.down}
        @pointermove=${(e) => this._move(e)}
        @pointerup=${() => this._up()}
        @pointerleave=${() => this._cancel()}
        @pointercancel=${() => this._cancel()}
        @click=${g.click}
        @keydown=${g.keydown}
        @contextmenu=${(e) => { if (clickable) e.preventDefault(); }}>
        <span class="fx"></span>
        <div class="body">${head}${itemsEl}</div>
        ${BADGE_CORNERS.map((corner) => {
          const here = badges.map((b, n) => [b, n]).filter(([b]) => (BADGE_CORNERS.includes(b.position) ? b.position : 'top-right') === corner);
          return here.length ? html`<div class="badges ${corner}">${here.map(([b, n]) => this._renderBadge(b, n))}</div>` : nothing;
        })}
      </ha-card>
    `;
  }

  _renderItem(item, n, cardIconSize, hasHead) {
    const key = `item:${n}`;
    const status = entityStatus(this.hass, item.entity);
    const interactive = this._interactive(key);
    const size = item.size || cardIconSize || (hasHead ? '22px' : '28px');
    const g = this._gestures(key);
    return html`
      ${item.new_row && n > 0 ? html`<div class="break"></div>` : nothing}
      <div class="item ${interactive ? 'clickable' : ''} ${isDown(status) ? 'unavailable' : ''} ${this._fx[key] || ''}"
        title=${this._tooltip(item.entity, status)}
        role=${interactive ? 'button' : nothing}
        tabindex=${interactive ? '0' : nothing}
        @pointerdown=${g.down}
        @click=${g.click}
        @keydown=${g.keydown}
        @contextmenu=${(e) => { if (interactive) { e.preventDefault(); e.stopPropagation(); } }}>
        ${this._icon(item, status, size, key)}
      </div>`;
  }

  _renderBadge(badge, n) {
    const key = `badge:${n}`;
    const status = entityStatus(this.hass, badge.entity);
    const size = badge.size || '20px';
    const bg = isDown(status)
      ? 'rgba(120, 120, 120, 0.55)'
      : status === 'active' ? (badge.active_color || DEFAULT_ACTIVE) : (badge.inactive_color || DEFAULT_BADGE_INACTIVE);
    const interactive = this._interactive(key);
    const g = this._gestures(key);
    const icon = { icon: badge.icon || (badge.entity ? '' : 'mdi:circle-small'), entity: badge.entity, active_color: '#ffffff', inactive_color: '#ffffff' };
    return html`
      <div class="badge ${interactive ? 'clickable' : ''} ${isDown(status) ? 'unavailable' : ''} ${this._fx[key] || ''}"
        style="background: ${bg};"
        title=${this._tooltip(badge.entity, status)}
        role=${interactive ? 'button' : nothing}
        tabindex=${interactive ? '0' : nothing}
        @pointerdown=${g.down}
        @click=${g.click}
        @keydown=${g.keydown}
        @contextmenu=${(e) => { e.preventDefault(); e.stopPropagation(); }}>
        ${this._icon(icon, isDown(status) ? status : 'active', size, key)}
      </div>`;
  }

  static get styles() {
    return css`
      :host {
        display: block;
        height: 100%;
        --plooum-press-scale: 0.96;
        --plooum-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .tile {
        position: relative;
        box-sizing: border-box;
        height: 100%;
        min-height: 56px;
        padding: 6px 12px;
        border: none;
        border-radius: 20px;
        box-shadow: none;
        background: var(--plooum-tile-background, rgba(0, 0, 0, 0.35));
        color: #ffffff;
        overflow: visible;
        display: flex;
        align-items: center;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.35s var(--plooum-spring), filter 0.2s ease, box-shadow 0.2s ease;
      }
      .tile.has-badge { padding-right: 22px; }
      .tile.clickable { cursor: pointer; touch-action: manipulation; }
      .tile.clickable:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
      @media (hover: hover) {
        .tile.clickable:hover { filter: brightness(1.12); }
      }
      /* Press: the tile sinks a little and springs back on release. */
      .tile.pressed {
        transform: scale(var(--plooum-press-scale));
        filter: brightness(1.2);
        transition: transform 0.08s ease-out, filter 0.08s ease-out, box-shadow 0.5s linear;
      }
      .tile.holding { box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.55); }
      .tile.failed { animation: shake 0.4s ease; }
      .fx {
        position: absolute;
        inset: 0;
        overflow: hidden;
        border-radius: inherit;
        pointer-events: none;
      }
      .ripple {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.22);
        transform: scale(0);
        animation: ripple 0.6s ease-out forwards;
      }
      .body {
        position: relative;
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
      }
      .head {
        display: flex;
        align-items: center;
        gap: 4px;
        min-height: 28px;
        min-width: 0;
      }
      .tile.has-head:not(.has-items) .head { min-height: 44px; }
      /* Button: the name over the whole tile, shifted right of the icon; narrow tiles keep whole words. */
      .tile.button { padding-left: 8px; padding-right: 8px; }
      .tile.button.has-badge { padding-right: 20px; }
      .head.overlay { position: relative; }
      /* An icon without a name: centered in the tile. */
      .head.icon-only { justify-content: center; }
      .head.icon-only .text { display: none; }
      .head.overlay .main-icon { position: relative; z-index: 1; margin-left: -4px; }
      .head.overlay .text {
        position: absolute;
        inset: 0;
        padding-left: 24px;
        justify-content: center;
        pointer-events: none;
      }
      /* Condensed: name and value on one line, the icons below, in a 56px tile. */
      .tile.condensed.has-items { padding-top: 4px; padding-bottom: 4px; }
      .tile.condensed .head, .tile.condensed .items { min-height: 22px; }
      .tile.condensed .items { gap: 2px 8px; }
      .tile.condensed .item { padding: 1px; margin: -1px; }
      .main-icon, .spacer { flex: none; display: flex; align-items: center; }
      .text {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        position: relative;
      }
      .text.stacked { flex-direction: column; justify-content: center; text-align: center; }
      .text.condensed { justify-content: space-between; align-items: baseline; gap: 8px; }
      .name {
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: 0.3px;
        color: #ffffff;
        overflow-wrap: normal;
        word-break: normal;
        hyphens: manual;
        transition: color 0.2s ease, opacity 0.2s ease;
      }
      .text.condensed .name, .text.condensed .value { white-space: nowrap; flex: none; line-height: 20px; }
      .value {
        font-size: 16px;
        color: rgba(255, 255, 255, 0.85);
        white-space: nowrap;
      }
      .value.down { color: var(--plooum-unavailable-color, #9e9e9e); }
      .measure { position: absolute; visibility: hidden; pointer-events: none; }
      /* Not enough room for both: the value takes the line, the name becomes a tab on the top border. */
      .badge-title .text.condensed { justify-content: center; }
      .badge-title .text.condensed .name:not(.measure) {
        position: absolute;
        top: -20px;
        left: -6px;
        max-width: calc(100% + 12px);
        overflow: hidden;
        text-overflow: ellipsis;
        box-sizing: border-box;
        padding: 0 7px;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.6);
        font-size: 10px !important;
        line-height: 16px;
      }
      .badge-right .text.condensed .name:not(.measure) { left: auto; right: -6px; }

      /* Unavailable: the tile dims, its name fades, the icon is greyed and struck through. */
      .tile.unavailable .name { opacity: 0.55; }
      .name.struck { text-decoration: line-through; text-decoration-thickness: 2px; }

      .items {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 8px;
        min-height: 28px;
      }
      .break { flex-basis: 100%; height: 0; }
      .item {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        /* The halo of hover and press around the icon, without taking room in the row. */
        padding: 3px;
        margin: -3px;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.35s var(--plooum-spring), background-color 0.2s ease;
      }
      .item.clickable { cursor: pointer; touch-action: manipulation; }
      .item.clickable:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); }
      @media (hover: hover) {
        .item.clickable:hover { background-color: rgba(255, 255, 255, 0.08); }
      }
      .item.pressed, .badge.pressed {
        transform: scale(0.82);
        background-color: rgba(255, 255, 255, 0.18);
        transition: transform 0.08s ease-out, background-color 0.08s ease-out;
      }
      .item.failed, .badge.failed { animation: shake 0.4s ease; }

      .glyph {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
      }
      .glyph ha-icon, .glyph ha-state-icon { display: flex; transition: color 0.25s ease; }
      .glyph .svg { display: inline-flex; align-items: center; justify-content: center; }
      .glyph .svg svg { width: 100%; height: 100%; }
      /* Unavailable icon: greyed, a diagonal slash, a red dot. */
      .glyph.down > :first-child { opacity: 0.5; }
      .glyph.down::after {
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
      }
      .glyph.down::before {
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
      }
      /* Hold: a ring fills around the icon. Pending: it pulses until the entity changes. */
      .ring {
        position: absolute;
        inset: -5px;
        border-radius: 50%;
        border: 2px solid currentColor;
        color: rgba(255, 255, 255, 0.7);
        opacity: 0;
        transform: scale(0.6);
        pointer-events: none;
      }
      .holding .ring { animation: hold ${HOLD_MS}ms linear forwards; }
      .pending .ring { animation: pending 1s ease-in-out infinite; }
      .done .glyph { animation: pop 0.4s var(--plooum-spring); }

      /* Badges sit astride a corner; several in one corner line up along the edge, towards the middle. */
      .badges {
        position: absolute;
        z-index: 3;
        display: flex;
        gap: 4px;
      }
      .badges.top-right { top: -5px; right: -5px; flex-direction: row-reverse; }
      .badges.top-left { top: -5px; left: -5px; }
      .badges.bottom-right { bottom: -5px; right: -5px; flex-direction: row-reverse; }
      .badges.bottom-left { bottom: -5px; left: -5px; }
      .badge {
        position: relative;
        flex: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        touch-action: manipulation;
        transition: transform 0.35s var(--plooum-spring), background-color 0.25s ease;
      }
      .badge.clickable { cursor: pointer; }
      .badge ha-icon { color: #ffffff; }

      @keyframes ripple { to { transform: scale(1); opacity: 0; } }
      @keyframes hold { from { opacity: 0.2; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      @keyframes pending {
        0%, 100% { opacity: 0.15; transform: scale(0.85); }
        50% { opacity: 0.8; transform: scale(1.05); }
      }
      @keyframes pop { 0% { transform: scale(1); } 40% { transform: scale(1.25); } 100% { transform: scale(1); } }
      @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20%, 60% { transform: translateX(-4px); }
        40%, 80% { transform: translateX(4px); }
      }
      @media (prefers-reduced-motion: reduce) {
        .tile, .item, .badge { transition: none; }
        .ripple, .pending .ring, .done .glyph, .failed { animation: none !important; }
      }
    `;
  }
}

/* ==========================================================================
   CARD EDITOR
   ========================================================================== */
const CLIPBOARD_KEY = 'ha_plooum_icon_clipboard';

// Confirmation of an action, edited as two virtual form fields (<name>__confirm, <name>__confirm_text)
// derived from / folded back into action.confirmation (true or { text }).
const ACTION_NAMES = ['tap_action', 'hold_action', 'double_tap_action'];
const hasAction = (cfg, name) => !!(cfg && cfg[name] && cfg[name].action && cfg[name].action !== 'none');

function actionFields(cfg, name, label) {
  const fields = [{ name, label, selector: { ui_action: {} } }];
  if (hasAction(cfg, name)) {
    fields.push({ name: `${name}__confirm`, label: 'Ask for confirmation', selector: { boolean: {} } });
    if (cfg[name].confirmation) fields.push({ name: `${name}__confirm_text`, label: 'Confirmation text (optional)', selector: { text: {} } });
  }
  return fields;
}

function deriveConfirmations(cfg) {
  const data = { ...cfg };
  ACTION_NAMES.filter((n) => hasAction(cfg, n)).forEach((n) => {
    const c = cfg[n].confirmation;
    data[`${n}__confirm`] = !!c;
    if (c && c.text) data[`${n}__confirm_text`] = c.text;
  });
  return data;
}

function foldConfirmations(value) {
  const out = { ...value };
  ACTION_NAMES.forEach((n) => {
    const confirm = out[`${n}__confirm`];
    const text = out[`${n}__confirm_text`];
    const known = `${n}__confirm` in out;
    delete out[`${n}__confirm`];
    delete out[`${n}__confirm_text`];
    if (!known || !out[n]) return;
    const action = { ...out[n] };
    if (confirm) action.confirmation = text ? { text } : true;
    else delete action.confirmation;
    out[n] = action;
  });
  return out;
}

class HaPlooumButtonCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { state: true },
      _open: { state: true },
    };
  }

  constructor() {
    super();
    this._open = {};
  }

  connectedCallback() {
    super.connectedCallback();
    this._loadHAElements();
  }

  async _loadHAElements() {
    if (customElements.get('ha-form') && customElements.get('ha-entity-picker')) return;
    if (window.loadCardHelpers) {
      const helpers = await window.loadCardHelpers();
      if (helpers) {
        await helpers.createCardElement({ type: 'button' });
        this.requestUpdate();
      }
    }
  }

  setConfig(config) {
    // An older card's config is edited in the new format (its alias reads both).
    const type = String(config.type || '').replace(/^custom:/, '');
    const cls = customElements.get(type);
    this._config = cls && cls.convert ? cls.convert({ ...config }) : { ...config };
  }

  _isAlias() {
    return /ha-plooum-(buttonbadge|gridicons|multi-status)-card$/.test(this._config.type || '');
  }

  _emit(config) {
    // Drop empty values so the YAML stays short.
    const clean = { ...config };
    Object.keys(clean).forEach((k) => { if (clean[k] === '' || clean[k] === undefined) delete clean[k]; });
    this._config = clean;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: clean }, bubbles: true, composed: true }));
  }

  _convert() {
    this._emit({ ...this._config, type: 'custom:ha-plooum-button-card' });
  }

  _schemaMain() {
    return [
      { name: 'entity', label: 'Entity', selector: { entity: {} } },
      { type: 'grid', name: '', schema: [
        { name: 'name', label: 'Name', selector: { text: {} } },
        { name: 'icon', label: 'Icon', selector: { icon: {} } },
      ] },
      { name: 'icon_off', label: 'Icon when inactive (optional)', selector: { icon: {} } },
      { type: 'expandable', name: '', flatten: true, title: 'Main value', icon: 'mdi:thermometer', schema: [
        { name: 'value_entity', label: 'Value entity (e.g. a temperature)', selector: { entity: {} } },
        { type: 'grid', name: '', schema: [
          { name: 'value_unit', label: 'Unit', selector: { text: {} } },
          { name: 'value_decimals', label: 'Decimals', selector: { number: { min: 0, max: 3, mode: 'box' } } },
        ] },
        { name: 'layout', label: 'Layout', selector: { select: { mode: 'dropdown', options: [
          { value: 'stacked', label: t('Stacked (name above the value)') },
          { value: 'condensed', label: t('Condensed (name and value on one line)') },
        ] } } },
        ...(this._config.layout === 'condensed' ? [{ name: 'badge_position', label: 'Title badge position (when the line is too narrow)',
          selector: { select: { mode: 'dropdown', options: [
            { value: 'left', label: t('Top left') }, { value: 'right', label: t('Top right') },
          ] } } }] : []),
      ] },
      { type: 'expandable', name: '', flatten: true, title: 'Actions', icon: 'mdi:gesture-tap', schema: [
        ...actionFields(this._config, 'tap_action', 'Tap action'),
        ...actionFields(this._config, 'hold_action', 'Hold action'),
        ...actionFields(this._config, 'double_tap_action', 'Double tap action'),
      ] },
      { type: 'expandable', name: '', flatten: true, title: 'Look', icon: 'mdi:palette', schema: [
        { type: 'grid', name: '', schema: [
          { name: 'icon_size', label: 'Icon size (e.g. 24px)', selector: { text: {} } },
          { name: 'font_size', label: 'Font size (e.g. 13px)', selector: { text: {} } },
        ] },
        { name: 'alignment', label: 'Icons alignment', selector: { select: { mode: 'dropdown', options: [
          { value: 'space-around', label: t('Space around') },
          { value: 'space-between', label: t('Space between') },
          { value: 'center', label: t('Center') },
          { value: 'flex-start', label: t('Left') },
          { value: 'flex-end', label: t('Right') },
        ] } } },
      ] },
    ];
  }

  _schemaBadge(badge) {
    return [
      { name: 'entity', label: 'Entity', selector: { entity: {} } },
      { type: 'grid', name: '', schema: [
        { name: 'icon', label: 'Icon', selector: { icon: {} } },
        { name: 'size', label: 'Badge size (e.g. 20px)', selector: { text: {} } },
      ] },
      { name: 'position', label: 'Position', selector: { select: { mode: 'dropdown', options: [
        { value: 'top-right', label: t('Top right') },
        { value: 'top-left', label: t('Top left') },
        { value: 'bottom-right', label: t('Bottom right') },
        { value: 'bottom-left', label: t('Bottom left') },
      ] } } },
      ...actionFields(badge, 'tap_action', 'Tap action'),
      ...actionFields(badge, 'hold_action', 'Hold action'),
    ];
  }

  _schemaItem(item) {
    return [
      { name: 'entity', label: 'Entity', selector: { entity: {} } },
      { type: 'grid', name: '', schema: [
        { name: 'icon', label: 'Icon', selector: { icon: {} } },
        { name: 'icon_off', label: 'Icon when inactive (optional)', selector: { icon: {} } },
        { name: 'size', label: 'Size (e.g. 22px)', selector: { text: {} } },
        { name: 'new_row', label: 'Start on a new row', selector: { boolean: {} } },
      ] },
      { name: 'svg', label: 'Custom SVG (optional, ${color} is the state color)', selector: { text: { multiline: true } } },
      ...actionFields(item, 'tap_action', 'Tap action'),
      ...actionFields(item, 'hold_action', 'Hold action'),
    ];
  }

  _form(data, schema, onChange) {
    return html`<ha-form
      .hass=${this.hass}
      .data=${deriveConfirmations(data)}
      .schema=${schema}
      .computeLabel=${(s) => t(s.label || s.title || s.name)}
      @value-changed=${(e) => { e.stopPropagation(); onChange(foldConfirmations(e.detail.value)); }}
    ></ha-form>`;
  }

  _colorRow(label, value, fallback, onChange) {
    const hex = /^#[0-9a-f]{6}$/i.test(value || '') ? value : (/^#[0-9a-f]{6}$/i.test(fallback) ? fallback : '#ffffff');
    return html`
      <div class="color-row">
        <input type="color" .value=${hex} @input=${(e) => onChange(e.target.value)} />
        <label>${t(label)}</label>
        <input type="text" .value=${value || ''} placeholder=${fallback} @change=${(e) => onChange(e.target.value)} />
      </div>`;
  }

  _setItem(n, value) {
    const items = [...(this._config.items || [])];
    const v = { ...value };
    Object.keys(v).forEach((k) => { if (v[k] === '' || v[k] === undefined || v[k] === false) delete v[k]; });
    items[n] = v;
    this._emit({ ...this._config, items });
  }

  _moveItem(n, d) {
    const items = [...(this._config.items || [])];
    const m = n + d;
    if (m < 0 || m >= items.length) return;
    [items[n], items[m]] = [items[m], items[n]];
    this._emit({ ...this._config, items });
  }

  _removeItem(n) {
    const items = [...(this._config.items || [])];
    items.splice(n, 1);
    this._emit({ ...this._config, items });
  }

  _addItem(item) {
    const items = [...(this._config.items || []), item || { entity: '', icon: '' }];
    this._open = { ...this._open, [items.length - 1]: true };
    this._emit({ ...this._config, items });
  }

  _copyItem(n, e) {
    localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(this._config.items[n]));
    const btn = e.currentTarget;
    const old = btn.textContent;
    btn.textContent = `✔ ${t('Copied')}`;
    setTimeout(() => { btn.textContent = old; }, 1000);
  }

  _clipboard() {
    const raw = localStorage.getItem(CLIPBOARD_KEY);
    if (!raw) {
      alert(t('Clipboard is empty. Copy an icon first.'));
      return null;
    }
    try {
      // A copied icon of the old GridIcons card is converted.
      const item = JSON.parse(raw);
      return item.tap_action_type || item.hold_action_type ? convertGridIcons({ icons: [item] }).items[0] : item;
    } catch (e) {
      return null;
    }
  }

  /** Writes the badges as the `badges` list: the older single `badge` is moved into it. */
  _setBadges(list) {
    const badges = list.map((b) => {
      const out = { ...b };
      Object.keys(out).forEach((k) => { if (out[k] === '' || out[k] === undefined) delete out[k]; });
      return out;
    });
    const config = { ...this._config };
    delete config.badge;
    if (badges.length) config.badges = badges;
    else delete config.badges;
    this._emit(config);
  }

  _editBadge(n, value) {
    this._setBadges(badgesOf(this._config).map((b, m) => (m === n ? value : b)));
  }

  _moveBadge(n, d) {
    const list = badgesOf(this._config);
    const m = n + d;
    if (m < 0 || m >= list.length) return;
    [list[n], list[m]] = [list[m], list[n]];
    this._setBadges(list);
  }

  _removeBadge(n) {
    this._setBadges(badgesOf(this._config).filter((b, m) => m !== n));
  }

  _addBadge() {
    const list = badgesOf(this._config);
    this._openBadge = { ...this._openBadge, [list.length]: true };
    this._setBadges([...list, { icon: 'mdi:information' }]);
  }

  render() {
    if (!this.hass || !this._config) return nothing;
    setLanguage(this.hass);
    const c = this._config;
    const items = c.items || [];
    const badges = badgesOf(c);
    const openBadge = this._openBadge || {};
    return html`
      ${this._isAlias() ? html`
        <div class="alias">
          <span>${t('This is an older Plooum card, now drawn by the Plooum Button card.')}</span>
          <button class="primary" @click=${() => this._convert()}>${t('Convert to the Plooum Button card')}</button>
        </div>` : nothing}

      <h3>${t('Button')}</h3>
      ${this._form(c, this._schemaMain(), (v) => this._emit({ ...c, ...v }))}
      ${this._colorRow('Active color', c.active_color, DEFAULT_ACTIVE, (v) => this._emit({ ...c, active_color: v }))}
      ${this._colorRow('Inactive color', c.inactive_color, DEFAULT_INACTIVE, (v) => this._emit({ ...c, inactive_color: v }))}

      <h3>${t('Badges ({count})', { count: badges.length })}</h3>
      ${badges.map((badge, n) => html`
        <details class="item" ?open=${!!openBadge[n]} @toggle=${(e) => { this._openBadge = { ...openBadge, [n]: e.target.open }; this.requestUpdate(); }}>
          <summary>
            <span class="item-title">
              ${badge.icon ? html`<ha-icon icon=${badge.icon}></ha-icon>` : nothing}
              ${t('Badge #{number}', { number: n + 1 })}${badge.entity ? ` · ${badge.entity}` : ''}
            </span>
            <span class="tools" @click=${(e) => e.preventDefault()}>
              <button title=${t('Move up')} ?disabled=${n === 0} @click=${() => this._moveBadge(n, -1)}>▲</button>
              <button title=${t('Move down')} ?disabled=${n === badges.length - 1} @click=${() => this._moveBadge(n, 1)}>▼</button>
              <button class="danger" title=${t('Delete')} @click=${() => this._removeBadge(n)}>✕</button>
            </span>
          </summary>
          ${openBadge[n] ? html`
            ${this._form(badge, this._schemaBadge(badge), (v) => this._editBadge(n, { ...badge, ...v }))}
            ${this._colorRow('Active color', badge.active_color, DEFAULT_ACTIVE, (v) => this._editBadge(n, { ...badge, active_color: v }))}
            ${this._colorRow('Inactive color', badge.inactive_color, DEFAULT_BADGE_INACTIVE, (v) => this._editBadge(n, { ...badge, inactive_color: v }))}
          ` : nothing}
        </details>`)}
      <div class="add">
        <button @click=${() => this._addBadge()}>${t('+ Add a badge')}</button>
      </div>

      <h3>${t('Icons ({count})', { count: items.length })}</h3>
      <p class="hint">${t('Without an action, a tap on the icon does the card\'s tap action.')}</p>
      ${items.map((item, n) => html`
        <details class="item" ?open=${!!this._open[n]} @toggle=${(e) => { this._open = { ...this._open, [n]: e.target.open }; }}>
          <summary>
            <span class="item-title">
              ${item.icon ? html`<ha-icon icon=${item.icon}></ha-icon>` : nothing}
              ${t('Icon #{number}', { number: n + 1 })}${item.entity ? ` · ${item.entity}` : ''}
            </span>
            <span class="tools" @click=${(e) => e.preventDefault()}>
              <button title=${t('Copy')} @click=${(e) => this._copyItem(n, e)}>${t('Copy')}</button>
              <button title=${t('Paste')} @click=${() => { const p = this._clipboard(); if (p) this._setItem(n, p); }}>${t('Paste')}</button>
              <button title=${t('Move up')} ?disabled=${n === 0} @click=${() => this._moveItem(n, -1)}>▲</button>
              <button title=${t('Move down')} ?disabled=${n === items.length - 1} @click=${() => this._moveItem(n, 1)}>▼</button>
              <button class="danger" title=${t('Delete')} @click=${() => this._removeItem(n)}>✕</button>
            </span>
          </summary>
          ${this._open[n] ? html`
            ${this._form(item, this._schemaItem(item), (v) => this._setItem(n, { ...item, ...v }))}
            ${this._colorRow('Active color', item.active_color, DEFAULT_ACTIVE, (v) => this._setItem(n, { ...item, active_color: v }))}
            ${this._colorRow('Inactive color', item.inactive_color, DEFAULT_INACTIVE, (v) => this._setItem(n, { ...item, inactive_color: v }))}
          ` : nothing}
        </details>`)}
      <div class="add">
        <button class="primary" @click=${() => this._addItem()}>${t('+ Add an icon')}</button>
        <button @click=${() => { const p = this._clipboard(); if (p) this._addItem(p); }}>📋 ${t('Paste as a new icon')}</button>
      </div>
    `;
  }

  static get styles() {
    return css`
      :host { display: block; }
      h3 { margin: 16px 0 8px; font-size: 15px; font-weight: 500; }
      h3:first-of-type { margin-top: 4px; }
      .hint { margin: 0 0 8px; font-size: 12px; color: var(--secondary-text-color); }
      .alias {
        display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
        padding: 10px 12px; margin-bottom: 8px; border-radius: 8px;
        background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
        font-size: 13px;
      }
      .color-row { display: flex; align-items: center; gap: 8px; margin: 8px 0; }
      .color-row label { flex: 1; font-size: 14px; }
      .color-row input[type='color'] { width: 36px; height: 28px; padding: 0; border: none; background: none; cursor: pointer; }
      .color-row input[type='text'] {
        width: 190px; padding: 6px 8px; border-radius: 4px;
        border: 1px solid var(--divider-color, #555);
        background: var(--card-background-color, #fff); color: var(--primary-text-color);
      }
      details.section, details.item {
        margin: 8px 0; border: 1px solid var(--divider-color, #555); border-radius: 8px; padding: 4px 12px 8px;
      }
      summary { cursor: pointer; padding: 6px 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-weight: 500; }
      .item-title { display: flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .item-title ha-icon { --mdc-icon-size: 20px; }
      .tools { display: flex; gap: 4px; flex: none; }
      button {
        border: 1px solid var(--divider-color, #555); border-radius: 4px; padding: 4px 8px; cursor: pointer;
        background: transparent; color: var(--primary-text-color); font-size: 12px;
      }
      button:disabled { opacity: 0.4; cursor: default; }
      button.primary { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: transparent; padding: 6px 12px; }
      button.danger { color: var(--error-color, #db4437); }
      .add { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
    `;
  }
}

/* ==========================================================================
   ALIASES: the older button cards, drawn by this card
   ========================================================================== */
class HaPlooumButtonBadgeCard extends HaPlooumButtonCard {
  static convert(config) { return convertButtonBadge(config); }
}
class HaPlooumGridIconsCard extends HaPlooumButtonCard {
  static convert(config) { return convertGridIcons(config); }
}
class HaPlooumMultiStatusCard extends HaPlooumButtonCard {
  static convert(config) { return convertMultiStatus(config); }
}

/* ==========================================================================
   REGISTRATION
   ========================================================================== */
const ELEMENTS = [
  ['ha-plooum-button-card', HaPlooumButtonCard],
  ['ha-plooum-button-card-editor', HaPlooumButtonCardEditor],
  ['ha-plooum-buttonbadge-card', HaPlooumButtonBadgeCard],
  ['ha-plooum-gridicons-card', HaPlooumGridIconsCard],
  ['ha-plooum-multi-status-card', HaPlooumMultiStatusCard],
];
ELEMENTS.forEach(([name, cls]) => {
  if (!customElements.get(name)) customElements.define(name, cls);
});

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === 'ha-plooum-button-card')) {
  window.customCards.push({
    type: 'ha-plooum-button-card',
    name: 'Ha Plooum Button Card',
    description: 'A button, a row of icons or a status tile: icon, name, main value, icons and badges on its corners, each with its own tap, hold and double tap actions.',
    preview: true,
  });
}
