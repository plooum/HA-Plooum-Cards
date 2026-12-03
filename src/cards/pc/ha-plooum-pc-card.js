import { LitElement, html, css, nothing, render as litRender } from "lit";

const CARD_VERSION = '1.2.0';

/*
 * A single button for a computer run by the Plooum PC agent (SiteWeb, pcagent): a tap opens a dialog
 * with the actions the computer's state allows, "Turn on" (Wake on LAN) when it is off, "Restart" and
 * "Shut down" (the agent's buttons) when it is on.
 *
 * The agent announces, through MQTT discovery, a device with a connectivity binary sensor ("online",
 * attributes = its JSON state, `pending` = "shutdown" / "reboot" while an order runs) and two buttons whose
 * unique ids end with `_shutdown` and `_reboot`. The card only needs the sensor: it finds both buttons on
 * the sensor's device (shutdown_entity / reboot_entity override them).
 *
 * On Linux the agent also announces one temperature sensor per chip on the same device ("Température CPU",
 * "Température GPU", "Température disque nvme0"…, unique ids ending with `_temp_<key>`). The card finds
 * them too (`temps` overrides them), shows up to `max_temps` of them as badges straddling the tile's edges
 * (the CPU at the top left, the GPU and the hottest disk at the bottom right) and all of them in the dialog.
 */

const DEFAULTS = {
  icon: 'mdi:desktop-tower-monitor',
  on_color: '#FFC107',
  off_color: '#9E9E9E',
  pending_color: '#03A9F4',
  timeout: 120,
  max_temps: 3,
  hot_temp: 80,
  hot_disk_temp: 55,
};

const TEMP_ICONS = {
  cpu: 'mdi:cpu-64-bit',
  gpu: 'mdi:expansion-card',
  disk: 'mdi:harddisk',
  other: 'mdi:thermometer',
};

// Badge order: CPU, GPU, disks, then anything else.
const TEMP_RANK = { cpu: 0, gpu: 1, disk: 2, other: 3 };

// Status -> label shown under the name in the dialog.
const STATUS_LABELS = {
  on: 'On',
  off: 'Off',
  starting: 'Starting…',
  stopping: 'Shutting down…',
  restarting: 'Restarting…',
  unavailable: 'Unavailable',
  missing: 'Entity not found',
};

/* ==========================================================================
   LANGUAGES: English, French when Home Assistant's language is French
   ========================================================================== */

// English text -> French. A missing key shows the English text.
const FR = {
  '{entity}: entity not found': '{entity} : entité introuvable',
  '{name}: {state}': '{name} : {state}',
  'On': 'Allumé',
  'Off': 'Éteint',
  'Starting…': 'Démarrage…',
  'Shutting down…': 'Extinction…',
  'Restarting…': 'Redémarrage…',
  'Unavailable': 'Indisponible',
  'Entity not found': 'Entité introuvable',
  'up {min} min': 'depuis {min} min',
  'up {h} h {mm}': 'depuis {h} h {mm}',
  'CPU temperature': 'Température CPU',
  '{label} temperature': 'Température {label}',
  'Disk {label} temperature': 'Température disque {label}',
  '(hot)': '(chaud)',
  'Restart': 'Redémarrer',
  'Shut down': 'Éteindre',
  'Turn on': 'Allumer',
  'Through the PC agent': "Par l'agent PC",
  "No restart or shutdown button found on this device: set them in the card's options.": "Aucun bouton de redémarrage ou d'extinction trouvé sur cet appareil : indiquez-les dans les options de la carte.",
  "No Wake on LAN set: add a MAC address or a Wake on LAN entity in the card's options.": "Wake on LAN non configuré : ajoutez une adresse MAC ou une entité Wake on LAN dans les options de la carte.",
  'No entity': 'Aucune entité',
  "{entity} doesn't exist.": "{entity} n'existe pas.",
  'The PC agent state is unavailable.': "L'état de l'agent PC est indisponible.",
  'Waiting for the computer. No action until it answers.': "En attente de l'ordinateur. Aucune action tant qu'il ne répond pas.",
  'Close': 'Fermer',
  'shut down': 'éteindre',
  'restart': 'redémarrer',
  'turn on': 'allumer',
  'Shut down {name}?': 'Éteindre {name} ?',
  'Restart {name}?': 'Redémarrer {name} ?',
  'Turn on {name}?': 'Allumer {name} ?',
  'Enter the PIN to shut down {name}': 'Code pour éteindre {name}',
  'Enter the PIN to restart {name}': 'Code pour redémarrer {name}',
  'Enter the PIN to turn on {name}': 'Code pour allumer {name}',
  'Tap again to confirm': 'Touchez de nouveau pour confirmer',
  'Wrong PIN': 'Code incorrect',
  'Cancel': 'Annuler',
  'Delete': 'Effacer',
  // editor
  'Confirmation': 'Confirmation',
  'None': 'Aucune',
  'Tap again': 'Toucher de nouveau',
  'PIN code': 'Code PIN',
  'Ask before an action': 'Demander avant une action',
  'Actions to confirm (default: restart and shut down)': 'Actions à confirmer (par défaut : redémarrer et éteindre)',
  'Message ({name} and {action} are replaced)': 'Message ({name} et {action} sont remplacés)',
  'PIN (digits)': 'Code PIN (chiffres)',
  'Turn on (Wake on LAN)': 'Allumer (Wake on LAN)',
  'Restart and shut down': 'Redémarrer et éteindre',
  'Temperatures': 'Températures',
  'Colors': 'Couleurs',
  'PC agent "online" sensor': "Capteur « en ligne » de l'agent PC",
  'Name (default: the device name)': "Nom (par défaut : le nom de l'appareil)",
  'Icon': 'Icône',
  'Show the name on the button': 'Afficher le nom sur le bouton',
  'MAC address (wake_on_lan.send_magic_packet)': 'Adresse MAC (wake_on_lan.send_magic_packet)',
  'Broadcast address (optional)': 'Adresse de diffusion (facultatif)',
  'Broadcast port (optional)': 'Port de diffusion (facultatif)',
  'Or a Wake on LAN entity (button, switch, script)': 'Ou une entité Wake on LAN (button, switch, script)',
  'Restart button (default: found on the device)': "Bouton de redémarrage (par défaut : trouvé sur l'appareil)",
  'Shut down button (default: found on the device)': "Bouton d'extinction (par défaut : trouvé sur l'appareil)",
  'Give up waiting after': "Abandonner l'attente après",
  'Temperature sensors (default: found on the device)': "Capteurs de température (par défaut : trouvés sur l'appareil)",
  'Badges on the button ({value}, 0 = none)': 'Pastilles sur le bouton ({value}, 0 = aucune)',
  'CPU / GPU hot from ({value} °C)': 'CPU / GPU chaud dès ({value} °C)',
  'Disk hot from ({value} °C)': 'Disque chaud dès ({value} °C)',
  'Color when on ({value})': 'Couleur quand allumé ({value})',
  'Color when off ({value})': 'Couleur quand éteint ({value})',
  'Color while waiting ({value})': "Couleur pendant l'attente ({value})",
  'The MAC address needs': "L'adresse MAC nécessite",
  "in configuration.yaml. The restart and shut down buttons and the temperature sensors are the PC agent's, found on the sensor's device.": "dans configuration.yaml. Les boutons de redémarrage et d'extinction et les capteurs de température sont ceux de l'agent PC, trouvés sur l'appareil du capteur.",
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
const STATELESS_DOMAINS = ['button', 'input_button', 'scene', 'event'];

/** 'missing', 'unavailable', or null when the entity is fine (or none is configured). */
function downReason(hass, entityId) {
  if (!entityId || !hass) return null;
  const s = hass.states[entityId];
  if (!s) return 'missing';
  if (s.state === 'unavailable') return 'unavailable';
  // Buttons, scenes and events stay 'unknown' until first used: that isn't a failure.
  return s.state === 'unknown' && !STATELESS_DOMAINS.includes(entityId.split('.')[0]) ? 'unavailable' : null;
}

/** The tooltip of an unavailable or missing entity. */
function downTitle(hass, entityId, reason) {
  if (reason === 'missing') return t('{entity}: entity not found', { entity: entityId });
  const s = hass.states[entityId];
  const name = (s.attributes && s.attributes.friendly_name) || entityId;
  return t('{name}: {state}', { name, state: hass.formatEntityState ? hass.formatEntityState(s) : s.state });
}

// Action -> verb and default messages (English keys, translated at display).
const ACTION_VERBS = { shutdown: 'shut down', reboot: 'restart', wake: 'turn on' };
const TAP_TEXTS = { shutdown: 'Shut down {name}?', reboot: 'Restart {name}?', wake: 'Turn on {name}?' };
const PIN_TEXTS = {
  shutdown: 'Enter the PIN to shut down {name}',
  reboot: 'Enter the PIN to restart {name}',
  wake: 'Enter the PIN to turn on {name}',
};
const DEFAULT_CONFIRM_ACTIONS = ['shutdown', 'reboot'];

const SHUTDOWN_RE = /(^|_)(shutdown|shut_down|power_off|turn_off|eteindre|arreter)($|_)/;
const REBOOT_RE = /(^|_)(reboot|restart|redemarrer)($|_)/;

/* ==========================================================================
   MAIN CARD : ha-plooum-pc-card
   ========================================================================== */
class HaPlooumPcCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      config: { attribute: false },
      _open: { state: true },
      _buttons: { state: true },
      _found: { state: true },
      _local: { state: true },
      _error: { state: true },
    };
  }

  static getConfigElement() {
    return document.createElement("ha-plooum-pc-card-editor");
  }

  static getStubConfig(hass) {
    const sensor = hass && Object.values(hass.states).find(
      (s) => s.entity_id.startsWith('binary_sensor.') && s.attributes.device_class === 'connectivity'
        && 'online' in s.attributes,
    );
    return { entity: sensor ? sensor.entity_id : '' };
  }

  constructor() {
    super();
    this._open = false;
    this._buttons = { shutdown: null, reboot: null };
    this._found = { temps: [], uniques: {} };
    this._local = null;
    this._error = '';
    this._discoveredFor = undefined;
    this._tap = null; // action waiting for a second tap
    this._pinEntry = null; // { action, value, wrong, shake } while the PIN pad is shown
    this._confirmMs = 4000;
    this._onKey = (e) => {
      if (this._pinEntry) {
        if (/^\d$/.test(e.key)) this._pinKey(e.key);
        else if (e.key === 'Backspace') this._pinKey('back');
        else if (e.key === 'Enter') this._pinKey('ok');
        else if (e.key === 'Escape') this._pinKey('cancel');
        else return;
        e.preventDefault();
        return;
      }
      if (e.key === 'Escape') this._close();
    };
  }

  connectedCallback() {
    super.connectedCallback();
    console.info(
      `%c HA-PLOOUM-PC-CARD %c ${CARD_VERSION} `,
      'color: white; background: #03a9f4; font-weight: 700;',
      'color: #03a9f4; background: white; font-weight: 700;'
    );
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._close();
    clearTimeout(this._timer);
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this.config = { ...config };
    this._discoveredFor = undefined;
  }

  getCardSize() {
    return 1;
  }

  getGridOptions() {
    return { columns: 3, rows: 1, min_columns: 2, min_rows: 1 };
  }

  // --- State ---

  /** The computer's status: on, off, starting, stopping, restarting, unavailable or missing. */
  get _status() {
    const stateObj = this.hass && this.config.entity ? this.hass.states[this.config.entity] : undefined;
    if (!stateObj) return 'missing';
    if (stateObj.state === 'unavailable' || stateObj.state === 'unknown') return 'unavailable';
    const pending = stateObj.attributes.pending;
    if (pending === 'shutdown') return 'stopping';
    if (pending === 'reboot') return 'restarting';
    if (this._local) {
      return { wake: 'starting', shutdown: 'stopping', reboot: 'restarting' }[this._local.action];
    }
    return stateObj.state === 'on' ? 'on' : 'off';
  }

  // Ends the transient state the card shows after an order once the sensor confirms it, or after timeout.
  _checkLocal() {
    const local = this._local;
    if (!local) return;
    const stateObj = this.hass && this.hass.states[this.config.entity];
    const online = stateObj && stateObj.state === 'on';
    const timeout = Number(this.config.timeout) > 0 ? Number(this.config.timeout) : DEFAULTS.timeout;
    let done = Date.now() - local.t > timeout * 1000;
    if (local.action === 'wake' && online) done = true;
    if (local.action === 'shutdown' && stateObj && !online) done = true;
    if (local.action === 'reboot') {
      if (stateObj && !online && !local.sawOff) this._local = { ...local, sawOff: true };
      if (local.sawOff && online) done = true;
    }
    if (done) {
      this._local = null;
      clearTimeout(this._timer);
    }
  }

  _startLocal(action) {
    this._local = { action, t: Date.now(), sawOff: false };
    const timeout = Number(this.config.timeout) > 0 ? Number(this.config.timeout) : DEFAULTS.timeout;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => { this._checkLocal(); this.requestUpdate(); }, timeout * 1000 + 50);
  }

  // Finds the agent's entities on the sensor's device: the shutdown / reboot buttons by unique id
  // (`_shutdown`, `_reboot`, as the agent announces them), else by entity id, and the temperature sensors
  // (device class `temperature`).
  async _discover() {
    const entity = this.config.entity;
    this._discoveredFor = entity;
    const found = { shutdown: null, reboot: null };
    const temps = [];
    let uniques = {};
    const entry = this.hass.entities && this.hass.entities[entity];
    if (entry && entry.device_id) {
      const onDevice = Object.values(this.hass.entities)
        .filter((e) => e.device_id === entry.device_id).map((e) => e.entity_id);
      const ids = onDevice.filter((id) => id.startsWith('button.'));
      const sensors = onDevice.filter((id) => id.startsWith('sensor.'));
      const entries = {};
      if (ids.length || sensors.length) {
        try {
          const res = await this.hass.callWS({
            type: 'config/entity_registry/get_entries', entity_ids: [...ids, ...sensors],
          });
          for (const id of [...ids, ...sensors]) {
            entries[id] = (res && res[id]) || {};
            uniques[id] = entries[id].unique_id || '';
          }
        } catch (_e) {
          uniques = {};
        }
      }
      for (const id of sensors) {
        const stateObj = this.hass.states[id];
        const deviceClass = (entries[id] && (entries[id].device_class || entries[id].original_device_class))
          || (stateObj && stateObj.attributes.device_class);
        if (deviceClass === 'temperature') temps.push(id);
      }
      for (const id of ids) {
        const unique = String(uniques[id] || '');
        if (!found.shutdown && unique.endsWith('_shutdown')) found.shutdown = id;
        if (!found.reboot && unique.endsWith('_reboot')) found.reboot = id;
      }
      for (const id of ids) {
        const object = id.split('.')[1];
        if (!found.shutdown && SHUTDOWN_RE.test(object)) found.shutdown = id;
        if (!found.reboot && REBOOT_RE.test(object)) found.reboot = id;
      }
    }
    if (this._discoveredFor === entity) {
      this._buttons = found;
      this._found = { temps, uniques };
    }
  }

  // --- Temperatures ---

  /** Kind (cpu, gpu, disk or other) and short label of a temperature sensor. */
  _tempInfo(id) {
    const unique = String(this._found.uniques[id] || '');
    let key = (unique.match(/_temp_(.+)$/) || [])[1];
    let disk = !!key;
    if (!key) {
      const m = id.split('.')[1].match(/_temperature_(?:(disque|disk)_)?(.+)$/);
      if (m) {
        key = m[2];
        disk = !!m[1];
      }
    }
    if (key === 'cpu') return { kind: 'cpu', label: 'CPU' };
    if (key && /^gpu\d*$/.test(key)) return { kind: 'gpu', label: key.toUpperCase() };
    if (key && disk) return { kind: 'disk', label: key };
    const stateObj = this.hass.states[id];
    return { kind: 'other', label: (stateObj && stateObj.attributes.friendly_name) || id };
  }

  /** Every temperature sensor of the computer, with its value (null when unavailable) and whether it's hot. */
  get _temps() {
    const ids = Array.isArray(this.config.temps) && this.config.temps.length ? this.config.temps : this._found.temps;
    const hot = Number.isFinite(Number(this.config.hot_temp)) && this.config.hot_temp !== undefined
      ? Number(this.config.hot_temp) : DEFAULTS.hot_temp;
    const hotDisk = Number.isFinite(Number(this.config.hot_disk_temp)) && this.config.hot_disk_temp !== undefined
      ? Number(this.config.hot_disk_temp) : DEFAULTS.hot_disk_temp;
    return ids.map((id) => {
      const stateObj = this.hass.states[id];
      const num = stateObj ? Number.parseFloat(stateObj.state) : NaN;
      const value = Number.isFinite(num) ? num : null;
      const info = this._tempInfo(id);
      const limit = info.kind === 'disk' ? hotDisk : hot;
      return { id, ...info, value, hot: value !== null && value >= limit };
    });
  }

  /**
   * The badges of the tile: up to max_temps available sensors, the CPU, the hottest GPU and the hottest disk
   * first, shown in the order CPU, GPUs, disks. None while the computer is off.
   */
  _badgeTemps(temps) {
    const stateObj = this.hass.states[this.config.entity];
    if (!stateObj || stateObj.state !== 'on') return [];
    const max = this.config.max_temps === undefined || this.config.max_temps === null
      || !Number.isFinite(Number(this.config.max_temps))
      ? DEFAULTS.max_temps : Math.max(0, Math.floor(Number(this.config.max_temps)));
    const ok = temps.filter((t) => t.value !== null);
    const of = (kind) => ok.filter((t) => t.kind === kind).sort((a, b) => b.value - a.value);
    const cpus = ok.filter((t) => t.kind === 'cpu');
    const gpus = of('gpu');
    const disks = of('disk');
    const priority = [cpus[0], gpus[0], disks[0], ...cpus.slice(1), ...gpus.slice(1), ...disks.slice(1),
      ...ok.filter((t) => t.kind === 'other')].filter(Boolean);
    const chosen = priority.slice(0, max);
    return chosen.sort((a, b) => TEMP_RANK[a.kind] - TEMP_RANK[b.kind] || priority.indexOf(a) - priority.indexOf(b));
  }

  /** Hover text of a temperature: what it measures and its exact value. */
  _tempTitle(temp) {
    const what = {
      cpu: t('CPU temperature'),
      gpu: t('{label} temperature', { label: temp.label }),
      disk: t('Disk {label} temperature', { label: temp.label }),
    }[temp.kind] || temp.label;
    return `${what}: ${temp.value} °C${temp.hot ? ` ${t('(hot)')}` : ''}`;
  }

  _badge(t) {
    return html`
      <span class="temp ${t.kind} ${t.hot ? 'hot' : ''}" data-entity=${t.id} title=${this._tempTitle(t)}>
        <ha-icon icon=${TEMP_ICONS[t.kind]}></ha-icon>${Math.round(t.value)}°
      </span>
    `;
  }

  _moreInfo(entityId) {
    this._close();
    this.dispatchEvent(new CustomEvent('hass-more-info', {
      detail: { entityId },
      bubbles: true,
      composed: true,
    }));
  }

  get _shutdownEntity() {
    return this.config.shutdown_entity || this._buttons.shutdown;
  }

  get _rebootEntity() {
    return this.config.reboot_entity || this._buttons.reboot;
  }

  get _canWake() {
    return !!(this.config.wol_entity || this.config.mac);
  }

  willUpdate(changed) {
    if (changed.has('hass')) setLanguage(this.hass);
    if (changed.has('hass') && this.hass && this.config) this._checkLocal();
  }

  updated(changed) {
    super.updated(changed);
    if (!this.hass || !this.config) return;
    if (this._discoveredFor !== this.config.entity && this.config.entity) this._discover();
    if (this._open) this._renderDialog();
  }

  // --- Actions ---

  /** Every action goes through here: run it, or ask first (tap again / PIN) when the config says so. */
  _run(action) {
    this._confirm(action);
  }

  _confirm(action) {
    const mode = this.config.confirmation;
    const actions = Array.isArray(this.config.confirmation_actions)
      ? this.config.confirmation_actions : DEFAULT_CONFIRM_ACTIONS;
    if ((mode !== 'tap' && mode !== 'pin') || !actions.includes(action)) return this._execute(action);
    if (mode === 'pin' && String(this.config.pin ?? '') !== '') {
      this._cancelTap();
      this._pinEntry = { action, value: '', wrong: false, shake: false };
      return this._renderDialog();
    }
    if (this._tap === action) return this._execute(action);
    this._cancelTap();
    this._tap = action;
    this._tapTimer = setTimeout(() => {
      this._tap = null;
      this._renderDialog();
    }, this._confirmMs);
    return this._renderDialog();
  }

  _cancelTap() {
    clearTimeout(this._tapTimer);
    this._tap = null;
  }

  /** A key of the PIN pad: a digit, 'back', 'ok' or 'cancel'. */
  _pinKey(key) {
    const p = this._pinEntry;
    if (!p) return;
    const pin = String(this.config.pin);
    if (key === 'cancel') {
      this._pinEntry = null;
    } else if (key === 'back') {
      p.value = p.value.slice(0, -1);
      p.wrong = false;
    } else if (key === 'ok') {
      if (p.value === pin) {
        this._pinEntry = null;
        this._execute(p.action);
        return;
      }
      p.value = '';
      p.wrong = true;
      p.shake = true;
      setTimeout(() => { p.shake = false; this._renderDialog(); }, 400);
    } else if (p.value.length < 12) {
      p.value += key;
      p.wrong = false;
    }
    this._renderDialog();
  }

  /** Drop a pending confirmation that no longer applies (the PC changed state under it). */
  _syncConfirm() {
    const pending = this._pinEntry ? this._pinEntry.action : this._tap;
    if (pending && this._status !== (pending === 'wake' ? 'off' : 'on')) {
      this._cancelTap();
      this._pinEntry = null;
    }
  }

  async _execute(action) {
    this._cancelTap();
    this._error = '';
    try {
      if (action === 'wake') {
        const wol = this.config.wol_entity;
        if (wol) {
          const domain = wol.split('.')[0];
          const service = { button: 'press', input_button: 'press', script: 'turn_on' }[domain] || 'turn_on';
          await this.hass.callService(domain, service, { entity_id: wol });
        } else {
          const data = { mac: this.config.mac };
          if (this.config.broadcast_address) data.broadcast_address = this.config.broadcast_address;
          if (this.config.broadcast_port) data.broadcast_port = Number(this.config.broadcast_port);
          await this.hass.callService('wake_on_lan', 'send_magic_packet', data);
        }
      } else {
        const target = action === 'shutdown' ? this._shutdownEntity : this._rebootEntity;
        await this.hass.callService('button', 'press', { entity_id: target });
      }
      this._startLocal(action);
    } catch (e) {
      this._error = (e && e.message) || String(e);
    }
    if (this._open) this._renderDialog();
  }

  // --- Dialog (rendered in a container on document.body, so no card ancestor can clip or trap it) ---

  _openDialog() {
    if (this._open) return;
    this._error = '';
    this._open = true;
    const host = document.createElement('div');
    host.setAttribute('data-plooum-pc-dialog', '');
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [DIALOG_STYLES.styleSheet];
    document.body.appendChild(host);
    this._dialogHost = host;
    window.addEventListener('keydown', this._onKey);
    this._renderDialog();
    const first = root.querySelector('.action') || root.querySelector('.close');
    if (first) first.focus();
  }

  _close() {
    if (!this._dialogHost) return;
    window.removeEventListener('keydown', this._onKey);
    this._cancelTap();
    this._pinEntry = null;
    this._dialogHost.remove();
    this._dialogHost = null;
    this._open = false;
  }

  /** The dialog's shadow root while it is open (for tests). */
  get dialogRoot() {
    return this._dialogHost ? this._dialogHost.shadowRoot : null;
  }

  _renderDialog() {
    this._syncConfirm();
    if (this._dialogHost) litRender(this._dialogTemplate(), this._dialogHost.shadowRoot, { host: this });
  }

  _subtitle(status) {
    const stateObj = this.hass.states[this.config.entity];
    const label = t(STATUS_LABELS[status]);
    if (status !== 'on' || !stateObj) return label;
    const parts = [label];
    const since = Date.parse(stateObj.attributes.since);
    if (!Number.isNaN(since)) {
      const min = Math.max(0, Math.floor((Date.now() - since) / 60000));
      parts.push(min < 60 ? t('up {min} min', { min })
        : t('up {h} h {mm}', { h: Math.floor(min / 60), mm: String(min % 60).padStart(2, '0') }));
    }
    if (stateObj.attributes.hostname) parts.push(stateObj.attributes.hostname);
    return parts.join(' · ');
  }

  _confirmMessage(action, pin) {
    const custom = this.config.confirmation_text;
    if (custom) return t(custom, { name: this._name, action: t(ACTION_VERBS[action]) });
    return t(pin ? PIN_TEXTS[action] : TAP_TEXTS[action], { name: this._name });
  }

  _action(action, icon, label, detail, cls = '') {
    const waiting = this._tap === action;
    return html`
      <button class="action ${cls} ${waiting ? 'confirming' : ''}" data-action=${action} @click=${() => this._run(action)}>
        <ha-icon icon=${icon}></ha-icon>
        <span class="text">
          <span class="label">${waiting ? this._confirmMessage(action, false) : label}</span>
          <span class="detail">${waiting ? t('Tap again to confirm') : detail}</span>
        </span>
        ${waiting ? html`<span class="countdown" style="animation-duration: ${this._confirmMs}ms"></span>` : nothing}
      </button>
    `;
  }

  // PIN pad shown in place of the actions: masked digits, 0-9, delete, OK and Cancel.
  _pinTemplate() {
    const p = this._pinEntry;
    const key = (k, label) => html`<button class="key" data-key=${k} @click=${() => this._pinKey(k)}>${label}</button>`;
    return html`
      <div class="pin">
        <div class="pin-message">${this._confirmMessage(p.action, true)}</div>
        <div class="pin-dots ${p.shake ? 'shake' : ''}" aria-label=${p.value.length}>
          ${Array.from(p.value, () => html`<span class="dot filled">●</span>`)}
        </div>
        <div class="pin-error">${p.wrong ? t('Wrong PIN') : ''}</div>
        <div class="pad">
          ${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => key(k, k))}
          <button class="key" data-key="back" aria-label=${t('Delete')} @click=${() => this._pinKey('back')}><ha-icon icon="mdi:backspace-outline"></ha-icon></button>
          ${key('0', '0')}
          <button class="key ok" data-key="ok" @click=${() => this._pinKey('ok')}>OK</button>
        </div>
        <button class="pin-cancel" data-key="cancel" @click=${() => this._pinKey('cancel')}>${t('Cancel')}</button>
      </div>
    `;
  }

  // One cell per available temperature sensor; a tap opens its more-info dialog (history).
  _tempsTemplate() {
    const temps = this._temps.filter((t) => t.value !== null)
      .sort((a, b) => TEMP_RANK[a.kind] - TEMP_RANK[b.kind]);
    if (!temps.length) return nothing;
    return html`
      <div class="temps">
        ${temps.map((t) => html`
          <button class="temp ${t.kind} ${t.hot ? 'hot' : ''}" data-entity=${t.id}
            title=${this._tempTitle(t)} aria-label=${this._tempTitle(t)} @click=${() => this._moreInfo(t.id)}>
            <ha-icon icon=${TEMP_ICONS[t.kind]}></ha-icon>
            <span class="label">${t.label}</span>
            <span class="value">${Math.round(t.value * 10) / 10} °C</span>
          </button>
        `)}
      </div>
    `;
  }

  _dialogTemplate() {
    const status = this._status;
    const name = this._name;
    let body;
    if (status === 'on') {
      const reboot = this._rebootEntity;
      const shutdown = this._shutdownEntity;
      body = reboot || shutdown
        ? html`
            ${reboot ? this._action('reboot', 'mdi:restart', t('Restart'), t('Through the PC agent')) : nothing}
            ${shutdown ? this._action('shutdown', 'mdi:power', t('Shut down'), t('Through the PC agent'), 'danger') : nothing}
          `
        : html`<div class="info">${t("No restart or shutdown button found on this device: set them in the card's options.")}</div>`;
    } else if (status === 'off') {
      body = this._canWake
        ? this._action('wake', 'mdi:power', t('Turn on'), this.config.wol_entity ? 'Wake on LAN' : `Wake on LAN · ${this.config.mac}`, 'success')
        : html`<div class="info">${t("No Wake on LAN set: add a MAC address or a Wake on LAN entity in the card's options.")}</div>`;
    } else if (status === 'unavailable' || status === 'missing') {
      body = html`<div class="info">${status === 'missing' ? t("{entity} doesn't exist.", { entity: this.config.entity || t('No entity') }) : t('The PC agent state is unavailable.')}</div>`;
    } else {
      body = html`<div class="info">${t('Waiting for the computer. No action until it answers.')}</div>`;
    }
    return html`
      <div class="backdrop" @click=${() => this._close()}></div>
      <div class="dialog" role="dialog" aria-modal="true" aria-label=${name}>
        <div class="header">
          <ha-icon class="state-icon ${status}" icon=${this._icon} style="color: ${this._color(status)}"></ha-icon>
          <div class="title">
            <div class="name">${name}</div>
            <div class="status ${status}">${this._subtitle(status)}</div>
          </div>
          <button class="close" aria-label=${t('Close')} @click=${() => this._close()}><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        ${this._tempsTemplate()}
        <div class="body">${this._pinEntry ? this._pinTemplate() : body}</div>
        ${this._error ? html`<div class="error">${this._error}</div>` : nothing}
      </div>
    `;
  }

  // --- Card ---

  get _name() {
    const stateObj = this.hass && this.hass.states[this.config.entity];
    if (this.config.name) return this.config.name;
    const device = this.hass && this.hass.entities && this.hass.entities[this.config.entity]
      && this.hass.devices && this.hass.devices[this.hass.entities[this.config.entity].device_id];
    if (device) return device.name_by_user || device.name;
    return stateObj ? stateObj.attributes.friendly_name || this.config.entity : (this.config.entity || 'PC');
  }

  get _icon() {
    return this.config.icon || DEFAULTS.icon;
  }

  _color(status) {
    if (status === 'on') return this.config.on_color || DEFAULTS.on_color;
    if (status === 'starting' || status === 'stopping' || status === 'restarting') {
      return this.config.pending_color || DEFAULTS.pending_color;
    }
    return this.config.off_color || DEFAULTS.off_color;
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const status = this._status;
    const color = this._color(status);
    const busy = status === 'starting' || status === 'stopping' || status === 'restarting';
    const down = status === 'unavailable' || status === 'missing';
    const [top, ...bottom] = this._badgeTemps(this._temps);
    return html`
      <ha-card
        class="pc ${status} ${this.config.show_name ? 'has-name' : ''}"
        tabindex="0"
        role="button"
        aria-label=${`${this._name}: ${t(STATUS_LABELS[status])}`}
        title=${down ? downTitle(this.hass, this.config.entity || '?', downReason(this.hass, this.config.entity) || 'missing') : ''}
        @click=${() => this._openDialog()}
        @keydown=${(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._openDialog(); } }}
      >
        <span class=${down ? 'plooum-down' : 'icon-wrap'}><ha-icon class="icon ${busy ? 'busy' : ''}" icon=${this._icon} style="color: ${color}"></ha-icon></span>
        ${this.config.show_name ? html`<div class="name ${down ? 'plooum-down-text' : ''}" style="color: ${color}">${this._name}</div>` : nothing}
        ${top ? html`<div class="temps top">${this._badge(top)}</div>` : nothing}
        ${bottom.length ? html`<div class="temps bottom">${bottom.map((t) => this._badge(t))}</div>` : nothing}
      </ha-card>
    `;
  }

  static get styles() {
    return css`
      /* Unavailable or missing entity, the Plooum standard (same as the button card):
         greyed, struck through with a diagonal line, a red dot on the corner. */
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
      .plooum-down-text.struck { text-decoration: line-through; text-decoration-thickness: 2px; }
      .pc {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0;
        min-height: 56px;
        height: 100%;
        box-sizing: border-box;
        padding: 6px 8px;
        background: var(--plooum-tile-background, rgba(0, 0, 0, 0.35));
        border: none;
        border-radius: 20px;
        box-shadow: none;
        overflow: visible;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: manipulation;
      }
      .pc:focus-visible {
        outline: 2px solid var(--primary-color);
      }
      .icon {
        --mdc-icon-size: 40px;
        width: 40px;
        height: 40px;
        display: flex;
      }
      .pc.has-name .icon {
        --mdc-icon-size: 26px;
        width: 26px;
        height: 26px;
      }
      .icon-wrap { display: flex; }
      .icon.busy {
        animation: pulse 1.2s ease-in-out infinite;
      }
      .name {
        font-size: 13px;
        font-weight: 700;
        line-height: 1.2;
        text-align: center;
      }
      /* Temperature badges, straddling the tile's top and bottom edges. */
      .temps {
        position: absolute;
        display: flex;
        gap: 3px;
        z-index: 1;
      }
      .temps.top {
        top: 0;
        left: 10px;
        transform: translateY(-50%);
      }
      .temps.bottom {
        bottom: 0;
        right: 8px;
        transform: translateY(50%);
      }
      .temp {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        height: 18px;
        padding: 0 5px 0 4px;
        box-sizing: border-box;
        border-radius: 9px;
        font-size: 11px;
        font-weight: 600;
        line-height: 1;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        color: var(--plooum-pc-temp-color, var(--primary-text-color, #e1e1e1));
        background: var(--plooum-pc-temp-background, var(--card-background-color, #1c1c1c));
        border: 1px solid var(--plooum-pc-temp-border, rgba(255, 255, 255, 0.14));
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      }
      .temp ha-icon {
        --mdc-icon-size: 12px;
        width: 12px;
        height: 12px;
        display: flex;
        opacity: 0.75;
      }
      .temp.hot {
        color: #1b1b1b;
        background: var(--plooum-pc-temp-hot-color, #ff9800);
        border-color: var(--plooum-pc-temp-hot-color, #ff9800);
      }
      .temp.hot ha-icon {
        opacity: 1;
      }
      @keyframes pulse {
        50% { opacity: 0.35; }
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
  }
  .backdrop {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
  }
  .dialog {
    position: relative;
    width: min(360px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 16px;
    border-radius: 24px;
    background: var(--ha-card-background, var(--card-background-color, #fff));
    color: var(--primary-text-color, #212121);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  }
  .header {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .state-icon {
    --mdc-icon-size: 32px;
    flex: none;
  }
  .title {
    flex: 1;
    min-width: 0;
  }
  .name {
    font-size: 18px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .status {
    font-size: 13px;
    color: var(--secondary-text-color, #727272);
  }
  .close {
    flex: none;
    width: 40px;
    height: 40px;
    border: none;
    border-radius: 50%;
    background: none;
    color: var(--secondary-text-color, #727272);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .temps {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 8px;
    margin-top: 16px;
  }
  .temp {
    display: grid;
    grid-template-columns: auto 1fr;
    grid-template-areas: "icon label" "value value";
    align-items: center;
    column-gap: 6px;
    row-gap: 2px;
    padding: 8px 10px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    border-radius: 14px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .temp:hover {
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
  }
  .temp ha-icon {
    grid-area: icon;
    --mdc-icon-size: 16px;
    color: var(--secondary-text-color, #727272);
  }
  .temp .label {
    grid-area: label;
    font-size: 12px;
    color: var(--secondary-text-color, #727272);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .temp .value {
    grid-area: value;
    font-size: 17px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .temp.hot {
    border-color: #ff9800;
    background: rgba(255, 152, 0, 0.12);
  }
  .temp.hot ha-icon,
  .temp.hot .value {
    color: #ff9800;
  }
  .body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 16px;
  }
  .action {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
    padding: 12px 14px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 15px;
    text-align: left;
    cursor: pointer;
  }
  .action:hover {
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
  }
  .action ha-icon {
    --mdc-icon-size: 24px;
    flex: none;
  }
  .action.danger {
    color: var(--error-color, #db4437);
    border-color: var(--error-color, #db4437);
  }
  .action.success {
    color: var(--success-color, #43a047);
    border-color: var(--success-color, #43a047);
  }
  .action {
    position: relative;
    overflow: hidden;
  }
  .action.confirming {
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
  }
  .countdown {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    width: 100%;
    background: currentColor;
    transform-origin: left;
    animation: countdown linear forwards;
  }
  @keyframes countdown {
    from { transform: scaleX(1); }
    to { transform: scaleX(0); }
  }
  .pin {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .pin-message {
    font-size: 15px;
    text-align: center;
  }
  .pin-dots {
    display: flex;
    gap: 10px;
    font-size: 20px;
    line-height: 1;
    min-height: 22px;
  }
  .pin-dots.shake {
    animation: shake 0.4s;
  }
  @keyframes shake {
    20%, 60% { transform: translateX(-8px); }
    40%, 80% { transform: translateX(8px); }
  }
  .pin-error {
    min-height: 18px;
    font-size: 13px;
    color: var(--error-color, #db4437);
  }
  .pad {
    display: grid;
    grid-template-columns: repeat(3, 64px);
    gap: 8px;
  }
  .key,
  .pin-cancel {
    height: 48px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    border-radius: 14px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 18px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .key:hover,
  .pin-cancel:hover {
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
  }
  .key.ok {
    color: var(--success-color, #43a047);
    border-color: var(--success-color, #43a047);
    font-size: 15px;
    font-weight: 500;
  }
  .pin-cancel {
    width: 100%;
    font-size: 15px;
  }
  .text {
    display: flex;
    flex-direction: column;
  }
  .detail {
    font-size: 12px;
    color: var(--secondary-text-color, #727272);
  }
  .info {
    font-size: 14px;
    color: var(--secondary-text-color, #727272);
    padding: 4px 2px;
  }
  .error {
    margin-top: 12px;
    padding: 8px 12px;
    border-radius: 12px;
    font-size: 13px;
    color: var(--error-color, #db4437);
    background: rgba(219, 68, 55, 0.12);
  }
`;

/* ==========================================================================
   CARD EDITOR
   ========================================================================== */
const schema = () => [
  { name: 'entity', required: true, selector: { entity: { domain: 'binary_sensor' } } },
  {
    type: 'grid', name: '', schema: [
      { name: 'name', selector: { text: {} } },
      { name: 'icon', selector: { icon: {} } },
    ],
  },
  { name: 'show_name', selector: { boolean: {} } },
  {
    type: 'expandable', name: '', title: t('Turn on (Wake on LAN)'), icon: 'mdi:power', expanded: true, schema: [
      { name: 'mac', selector: { text: {} } },
      {
        type: 'grid', name: '', schema: [
          { name: 'broadcast_address', selector: { text: {} } },
          { name: 'broadcast_port', selector: { number: { min: 1, max: 65535, mode: 'box' } } },
        ],
      },
      { name: 'wol_entity', selector: { entity: { domain: ['button', 'input_button', 'switch', 'script'] } } },
    ],
  },
  {
    type: 'expandable', name: '', title: t('Restart and shut down'), icon: 'mdi:restart', schema: [
      { name: 'reboot_entity', selector: { entity: { domain: 'button' } } },
      { name: 'shutdown_entity', selector: { entity: { domain: 'button' } } },
      { name: 'timeout', selector: { number: { min: 10, max: 900, step: 5, unit_of_measurement: 's', mode: 'box' } } },
    ],
  },
  {
    type: 'expandable', name: '', title: t('Confirmation'), icon: 'mdi:shield-check-outline', schema: [
      {
        name: 'confirmation',
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              { value: 'none', label: t('None') },
              { value: 'tap', label: t('Tap again') },
              { value: 'pin', label: t('PIN code') },
            ],
          },
        },
      },
      {
        name: 'confirmation_actions',
        selector: {
          select: {
            multiple: true,
            options: [
              { value: 'shutdown', label: t('Shut down') },
              { value: 'reboot', label: t('Restart') },
              { value: 'wake', label: t('Turn on') },
            ],
          },
        },
      },
      { name: 'confirmation_text', selector: { text: {} } },
      { name: 'pin', selector: { text: {} } },
    ],
  },
  {
    type: 'expandable', name: '', title: t('Temperatures'), icon: 'mdi:thermometer', schema: [
      { name: 'temps', selector: { entity: { domain: 'sensor', device_class: 'temperature', multiple: true } } },
      { name: 'max_temps', selector: { number: { min: 0, max: 6, step: 1, mode: 'box' } } },
      {
        type: 'grid', name: '', schema: [
          { name: 'hot_temp', selector: { number: { min: 0, max: 150, step: 1, unit_of_measurement: '°C', mode: 'box' } } },
          { name: 'hot_disk_temp', selector: { number: { min: 0, max: 150, step: 1, unit_of_measurement: '°C', mode: 'box' } } },
        ],
      },
    ],
  },
  {
    type: 'expandable', name: '', title: t('Colors'), icon: 'mdi:palette', schema: [
      {
        type: 'grid', name: '', schema: [
          { name: 'on_color', selector: { text: {} } },
          { name: 'off_color', selector: { text: {} } },
          { name: 'pending_color', selector: { text: {} } },
        ],
      },
    ],
  },
];

const LABELS = {
  entity: 'PC agent "online" sensor',
  name: 'Name (default: the device name)',
  icon: 'Icon',
  show_name: 'Show the name on the button',
  mac: 'MAC address (wake_on_lan.send_magic_packet)',
  broadcast_address: 'Broadcast address (optional)',
  broadcast_port: 'Broadcast port (optional)',
  wol_entity: 'Or a Wake on LAN entity (button, switch, script)',
  reboot_entity: 'Restart button (default: found on the device)',
  shutdown_entity: 'Shut down button (default: found on the device)',
  timeout: 'Give up waiting after',
  confirmation: 'Ask before an action',
  confirmation_actions: 'Actions to confirm (default: restart and shut down)',
  confirmation_text: 'Message ({name} and {action} are replaced)',
  pin: 'PIN (digits)',
  temps: 'Temperature sensors (default: found on the device)',
  max_temps: 'Badges on the button ({value}, 0 = none)',
  hot_temp: 'CPU / GPU hot from ({value} °C)',
  hot_disk_temp: 'Disk hot from ({value} °C)',
  on_color: 'Color when on ({value})',
  off_color: 'Color when off ({value})',
  pending_color: 'Color while waiting ({value})',
};

class HaPlooumPcCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { state: true },
    };
  }

  setConfig(config) {
    this._config = config;
  }

  _valueChanged(ev) {
    const config = { ...ev.detail.value };
    for (const key of Object.keys(config)) {
      const empty = config[key] === '' || config[key] === undefined || config[key] === null
        || (Array.isArray(config[key]) && !config[key].length);
      if (empty) delete config[key];
    }
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
  }

  render() {
    if (!this.hass || !this._config) return nothing;
    setLanguage(this.hass);
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${this._config}
        .schema=${schema()}
        .computeLabel=${(s) => (LABELS[s.name] ? t(LABELS[s.name], { value: DEFAULTS[s.name] }) : s.name)}
        @value-changed=${this._valueChanged}
      ></ha-form>
      <div class="hint">
        ${t('The MAC address needs')} <code>wake_on_lan:</code>
        ${t("in configuration.yaml. The restart and shut down buttons and the temperature sensors are the PC agent's, found on the sensor's device.")}
      </div>
    `;
  }

  static get styles() {
    return css`
      .hint {
        color: var(--secondary-text-color);
        font-size: 0.9em;
        padding-top: 8px;
      }
    `;
  }
}

/* ==========================================================================
   HOME ASSISTANT REGISTRATION
   ========================================================================== */
if (!customElements.get('ha-plooum-pc-card')) {
  customElements.define('ha-plooum-pc-card', HaPlooumPcCard);
}
if (!customElements.get('ha-plooum-pc-card-editor')) {
  customElements.define('ha-plooum-pc-card-editor', HaPlooumPcCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'ha-plooum-pc-card')) {
  window.customCards.push({
    type: 'ha-plooum-pc-card',
    name: 'Ha Plooum PC Card',
    description: 'A button for a computer run by the Plooum PC agent: turn it on (Wake on LAN), restart it or shut it down, and see its temperatures.',
    preview: true,
  });
}
