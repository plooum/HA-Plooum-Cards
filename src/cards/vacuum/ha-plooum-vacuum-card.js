import { LitElement, html, css, nothing } from "lit";

const CARD_VERSION = '1.1.1';

/*
 * Vacuum card: the interface of the Plooum Vacuum integration (https://github.com/plooum/HA-Plooum-Vacuum),
 * which drives an Ultenic D10 on the local network.
 *
 * Three elements: the map (HaPlooumVacuumMap: a canvas that pans, zooms, and where rooms, zones, points, walls
 * are picked), the planning dialog (HaPlooumVacuumDialog, in document.body to escape the dashboard's layout),
 * and the card. Everything goes through the integration's websocket API (plooum_vacuum/*).
 *
 * Coordinates are the robot's: tenths of a map pixel from the map's origin, Y upwards.
 */

const WS = 'plooum_vacuum/';
const NARROW = 700; // px: below, the dialog fills the screen
const OUTSIDE = 255, WALL = 254, FREE = 253; // pixels; any lower value is a room
const KINDS = ['all', 'rooms', 'zones', 'point'];
const KIND_ICON = { all: 'mdi:home', rooms: 'mdi:floor-plan', zones: 'mdi:select-drag', point: 'mdi:map-marker' };
const MAX_ZONES = 10, MAX_WALLS = 10, MAX_TIMES = 3, MAX_POINTS = 21;
const MIN_SIZE = 40; // robot units: 20 cm, the smallest zone
const SETTING_ICON = { clean_mode: 'mdi:robot-vacuum', suction: 'mdi:fan', water: 'mdi:water' };
const ROOM_COLORS = ['#7fb3e6', '#f2b680', '#8fd0a5', '#e59bb5', '#b9a5e2', '#e3d27c', '#7fcfd0', '#d3a88c', '#a9c47f', '#c9a0cf'];

/* ==========================================================================
   LANGUAGES: the English text is the key; a missing key shows the English text.
   ========================================================================== */
const FR = {
  'Whole home': 'Maison', Rooms: 'Pièces', Zones: 'Zones', 'Go to': 'Aller à',
  'Cleaning mode': 'Mode', Suction: 'Aspiration', 'Water flow': 'Débit d\'eau', Passes: 'Passages',
  'Vacuum and mop': 'Aspirer et laver', Vacuum: 'Aspirer', Mop: 'Laver',
  Gentle: 'Doux', Normal: 'Normal', Strong: 'Fort', Maximum: 'Maximum', Off: 'Fermé', Low: 'Faible', Medium: 'Moyen', High: 'Fort',
  'As the robot is set': 'Réglage du robot',
  Standby: 'En veille', Cleaning: 'Nettoyage', 'Cleaning the edges': 'Nettoyage des bords', 'Spot cleaning': 'Nettoyage localisé',
  'Cleaning a zone': 'Nettoyage de zone', 'Cleaning rooms': 'Nettoyage de pièces', 'On its way': 'En déplacement', Arrived: 'Arrivé à destination',
  'Could not get there': 'Point inaccessible', 'stopped {distance} m away': 'arrêté à {distance} m', 'Finding its position': 'Se repositionne', 'Returning to the dock': 'Retour à la base',
  Charging: 'En charge', Charged: 'Chargé', Paused: 'En pause', Asleep: 'Endormi', Error: 'En erreur', 'Driven by hand': 'Pilotage manuel',
  'Returning to empty its bin': 'Retour pour vidage', 'Emptying its bin': 'Vidage du bac', Offline: 'Hors ligne',
  'Sending the order…': 'Envoi de l\'ordre…', 'Error {codes}': 'Défaut {codes}',
  'Clean everywhere': 'Nettoyer partout', 'Clean {count} rooms': 'Nettoyer {count} pièces', 'Clean {room}': 'Nettoyer {room}',
  'Clean {count} zones': 'Nettoyer {count} zones', 'Clean the zone': 'Nettoyer la zone', 'Send it there': 'L\'envoyer là',
  'Tap the rooms on the map.': 'Touchez les pièces sur la carte.',
  'Draw a zone on the map, or add one.': 'Tracez une zone sur la carte, ou ajoutez-en une.',
  'Tap the map where the robot should go.': 'Touchez la carte à l\'endroit où le robot doit aller.',
  Route: 'Itinéraire', 'Tap the points to pass by, in order. The last one is the destination.': 'Touchez dans l\'ordre les points où passer. Le dernier est la destination.',
  'Tap a point again to remove it.': 'Touchez un point pour le retirer.', 'Remove the last one': 'Retirer le dernier', 'Send it along the route': 'L\'envoyer sur l\'itinéraire',
  'step {n} of {count}': 'étape {n} sur {count}', 'Trip interrupted': 'Trajet interrompu', 'Waiting for the robot to stop…': 'Attente de l\'arrêt du robot…',
  'Add a zone': 'Ajouter une zone', 'Remove the zone': 'Retirer la zone', Clear: 'Effacer',
  Pause: 'Pause', Resume: 'Reprendre', Stop: 'Arrêter', Dock: 'Base', Locate: 'Localiser', Empty: 'Vider',
  'The robot is busy ({status}).': 'Le robot est déjà occupé ({status}).', 'Cancel it and start': 'Annuler et lancer', 'Let it finish': 'Le laisser finir',
  'The robot is unreachable.': 'Le robot est injoignable.', 'The robot is already busy.': 'Le robot est déjà occupé.',
  'The robot is emptying its bin: try again in a minute.': 'Le robot vide son bac : réessayez dans une minute.',
  'Another order is being sent.': 'Un autre ordre est en cours d\'envoi.',
  'The robot did not stop: nothing else was started.': 'Le robot ne s\'est pas arrêté : rien d\'autre n\'a été lancé.',
  'The robot did not confirm.': 'Le robot n\'a pas confirmé.', 'The robot did not start.': 'Le robot n\'a pas démarré.',
  'A room is no longer on the map.': 'Une pièce n\'est plus sur la carte.', 'You may not control this robot.': 'Vous n\'avez pas le droit de commander ce robot.',
  'The robot has not told its present walls yet.': 'Le robot n\'a pas encore donné ses murs actuels.',
  'Setting not taken by the robot: {settings}.': 'Réglage non pris par le robot : {settings}.',
  'The Plooum Vacuum integration is not installed.': 'L\'intégration Plooum Vacuum n\'est pas installée.',
  'This entity is not a Plooum Vacuum robot, or it is not loaded.': 'Cette entité n\'est pas un robot Plooum Vacuum, ou elle n\'est pas chargée.',
  'No map yet: it comes once the robot is reachable.': 'Pas encore de carte : elle arrive dès que le robot est joignable.',
  'No map: the direct link code is missing from the integration.': 'Pas de carte : le code de la liaison directe manque dans l\'intégration.',
  'Loading…': 'Chargement…', 'Choose a robot in the card\'s settings.': 'Choisissez un robot dans les réglages de la carte.',
  'Zoom in': 'Zoomer', 'Zoom out': 'Dézoomer', 'Whole map': 'Toute la carte', 'Last known position': 'Dernière position connue',
  Planning: 'Planning', 'Next: {name}, {when}': 'Prochain : {name}, {when}', 'Planning off': 'Planning désactivé', 'Nothing planned': 'Rien de prévu',
  Close: 'Fermer', Back: 'Retour', Save: 'Enregistrer', Delete: 'Supprimer', Cancel: 'Annuler', 'Delete it?': 'Confirmer ?',
  'Add a cleaning': 'Ajouter un nettoyage', 'New cleaning': 'Nouveau nettoyage', 'Run now': 'Lancer maintenant',
  'Run the planned cleanings': 'Exécuter le planning', 'No planned cleaning yet.': 'Aucun nettoyage planifié.',
  'Also check the Ultenic app: cleanings planned there still run.': 'Vérifiez aussi l\'appli Ultenic : les nettoyages planifiés là-bas s\'exécutent toujours.',
  Name: 'Nom', What: 'Quoi', When: 'Quand', 'Days of the week': 'Jours de la semaine', Dates: 'Dates', Time: 'Heure', 'Add a date': 'Ajouter une date',
  'Every day': 'Tous les jours', 'Mon to Fri': 'Lun. à ven.', Weekend: 'Week-end', 'no date left': 'plus de date à venir',
  'waiting for the robot': 'attend le robot', 'next {when}': 'prochain {when}', off: 'désactivé',
  'Last: done {when}': 'Dernier : lancé {when}', 'Last: not done {when}: {reason}': 'Dernier : pas fait {when} : {reason}',
  'Choose at least one room.': 'Choisissez au moins une pièce.', 'Draw at least one zone.': 'Tracez au moins une zone.',
  'Choose a point on the map.': 'Choisissez un point sur la carte.', 'Choose at least one day.': 'Choisissez au moins un jour.',
  'Add at least one date.': 'Ajoutez au moins une date.', 'Choose a time.': 'Choisissez une heure.',
  'Walls and no-go zones': 'Murs et zones interdites', 'Add a wall': 'Ajouter un mur', 'Add a no-go zone': 'Ajouter une zone interdite',
  'No entry': 'Passage interdit', 'No vacuuming': 'Sans aspiration', 'No mopping': 'Sans lavage', Remove: 'Retirer',
  'Tap a wall or a zone to change it.': 'Touchez un mur ou une zone pour le modifier.',
  'Ultenic robot': 'Robot Ultenic', Title: 'Titre', 'Map rotation (degrees)': 'Rotation de la carte (degrés)', 'Map height (px, automatic if empty)': 'Hauteur de la carte (px, automatique si vide)',
  'Show the route': 'Afficher le trajet', 'Show the settings (mode, suction, water)': 'Afficher les réglages (mode, aspiration, eau)', 'Show the planning': 'Afficher le planning',
  'This card needs the Plooum Vacuum integration (HACS), which drives the robot.': 'Cette carte a besoin de l\'intégration Plooum Vacuum (HACS), qui pilote le robot.',
};

let LANG = 'en';
function setLanguage(hass) {
  const lang = (hass && ((hass.locale && hass.locale.language) || hass.language)) || 'en';
  LANG = lang.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}
function t(text, vars = {}) {
  const out = (LANG === 'fr' && FR[text]) || text;
  return out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

const KIND_LABEL = { all: 'Whole home', rooms: 'Rooms', zones: 'Zones', point: 'Go to' };
const SETTING_LABEL = { clean_mode: 'Cleaning mode', suction: 'Suction', water: 'Water flow' };
const OPTION_LABEL = {
  both_work: 'Vacuum and mop', only_sweep: 'Vacuum', only_mop: 'Mop', gentle: 'Gentle', normal: 'Normal', strong: 'Strong', max: 'Maximum',
  closed: 'Off', low: 'Low', middle: 'Medium', high: 'High',
};
const STATUS_LABEL = {
  standby: 'Standby', smart: 'Cleaning', cleaning: 'Cleaning', wall_follow: 'Cleaning the edges', part_clean: 'Spot cleaning', zone_clean: 'Cleaning a zone',
  select_room: 'Cleaning rooms', goto_pos: 'On its way', pos_arrived: 'Arrived', pos_unarrive: 'Could not get there', repositing: 'Finding its position',
  goto_charge: 'Returning to the dock', charging: 'Charging', charge_done: 'Charged', paused: 'Paused', sleep: 'Asleep', fault: 'Error',
  direction_control: 'Driven by hand', seek_dust_bucket: 'Returning to empty its bin', collecting_dust: 'Emptying its bin',
};
const ERROR_LABEL = {
  offline: 'The robot is unreachable.', busy: 'The robot is already busy.', emptying: 'The robot is emptying its bin: try again in a minute.',
  launching: 'Another order is being sent.', not_stopped: 'The robot did not stop: nothing else was started.', not_confirmed: 'The robot did not confirm.',
  not_started: 'The robot did not start.', unknown_room: 'A room is no longer on the map.', unauthorized: 'You may not control this robot.',
  walls_unknown: 'The robot has not told its present walls yet.', unknown_command: 'The Plooum Vacuum integration is not installed.',
  not_found: 'This entity is not a Plooum Vacuum robot, or it is not loaded.',
};
const NOGO_LABEL = ['No entry', 'No vacuuming', 'No mopping'];

/** What the robot is doing. Its own status calls a trip a spot cleaning, and never says it has arrived. */
function stateText(s, hass) {
  if (s.trip) return [t('On its way'), s.trip.points.length > 1 ? t('step {n} of {count}', { n: s.trip.next + 1, count: s.trip.points.length }) : ''].filter(Boolean).join(' · ');
  if (s.trip_end === 'unreached' && s.trip_gap != null) {
    const distance = s.trip_gap.toLocaleString((hass && hass.locale && hass.locale.language) || 'en', { maximumFractionDigits: 1 });
    return `${t('Could not get there')} · ${t('stopped {distance} m away', { distance })}`;
  }
  if (s.trip_end) return t({ arrived: 'Arrived', unreached: 'Could not get there' }[s.trip_end] || 'Trip interrupted');
  return STATUS_LABEL[s.status] ? t(STATUS_LABEL[s.status]) : s.status || '';
}
const errorText = (err) => (err && ERROR_LABEL[err.code] ? t(ERROR_LABEL[err.code]) : (err && err.message) || String(err));
const clone = (o) => JSON.parse(JSON.stringify(o));
const fire = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

/** Dates are shown in the home's time zone: the planning runs on it. */
function fmt(hass, iso, options) {
  return new Date(iso).toLocaleString((hass.locale && hass.locale.language) || 'en', { timeZone: hass.config.time_zone, ...options });
}
const fmtWhen = (hass, iso) => fmt(hass, iso, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); // as the times are typed
/** Monday = 0. 2024-01-01 was a Monday. */
const dayName = (hass, day, width = 'short') => new Date(Date.UTC(2024, 0, 1 + day))
  .toLocaleDateString((hass.locale && hass.locale.language) || 'en', { weekday: width, timeZone: 'UTC' });
const dateName = (hass, iso) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString((hass.locale && hass.locale.language) || 'en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const rectPoints = ([x1, y1, x2, y2]) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
const boxOf = (points) => {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** The job of the picked things, or null when something is missing. */
function jobOf(pick) {
  if (pick.kind === 'rooms') return pick.rooms.length ? { kind: 'rooms', rooms: pick.rooms, times: pick.times } : null;
  if (pick.kind === 'zones') return pick.zones.length ? { kind: 'zones', zones: pick.zones, times: pick.times } : null;
  if (pick.kind === 'point') {
    const via = pick.points.slice(0, -1);
    return pick.points.length ? { kind: 'point', point: pick.points.at(-1), ...(via.length ? { via } : {}) } : null;
  }
  return { kind: 'all' };
}

function jobText(job, map) {
  if (job.kind === 'rooms') {
    return job.rooms.map((id) => ((map && map.rooms.find((r) => r.id === id)) || { name: `#${id}` }).name).join(', ');
  }
  if (job.via) return `${t('Route')} (${job.via.length + 1})`;
  return t(KIND_LABEL[job.kind]) + (job.kind === 'zones' ? ` (${job.zones.length})` : '');
}

/* ==========================================================================
   MAP
   ========================================================================== */

/** The engine's map, its pixels unpacked and the box that holds the home. */
async function readMap(data) {
  const packed = Uint8Array.from(atob(data.pixels), (c) => c.charCodeAt(0));
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
  const pixels = new Uint8Array(await new Response(stream).arrayBuffer());
  const { width, height } = data;
  let x0 = width, y0 = height, x1 = 0, y1 = 0;
  const sums = new Map(); // room -> [count, x, y]
  for (let i = 0; i < pixels.length; i++) {
    const v = pixels[i];
    if (v === OUTSIDE) continue;
    const x = i % width, y = (i / width) | 0;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (v < FREE) {
      const s = sums.get(v) || [0, 0, 0];
      s[0]++; s[1] += x; s[2] += y;
      sums.set(v, s);
    }
  }
  const centers = new Map([...sums].map(([id, [n, x, y]]) => [id, [x / n + 0.5, y / n + 0.5]]));
  const box = x1 < x0 ? [0, 0, width, height] : [x0 - 2, y0 - 2, x1 + 3, y1 + 3];
  return { ...data, pixels, centers, box };
}

class HaPlooumVacuumMap extends LitElement {
  static get properties() {
    return {
      map: { attribute: false }, // from readMap()
      route: { attribute: false }, // [x, y, x, y, …]
      position: { attribute: false },
      live: { type: Boolean },
      dark: { type: Boolean },
      rotation: { type: Number },
      height: { type: Number },
      tool: { type: String }, // '', 'rooms', 'shapes' or 'point'
      rooms: { attribute: false }, // the selected ones
      points: { attribute: false }, // where to go: the steps, then the destination
      passed: { type: Number }, // how many of them are behind
      shapes: { attribute: false }, // edited: [{ kind: 'zone' | 'wall' | 'nogo', mode, points }]
      selected: { type: Number },
      _zoomed: { state: true },
    };
  }

  constructor() {
    super();
    Object.assign(this, { map: null, route: [], position: null, live: false, dark: false, rotation: 0, height: 0, tool: '', rooms: [], points: [], passed: 0, shapes: [], selected: -1 });
    this._zoomed = false;
    this._pan = [0, 0];
    this._pointers = new Map();
    this._size = [0, 0];
  }

  connectedCallback() {
    super.connectedCallback();
    this._resize = new ResizeObserver(() => this._measure());
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._resize.disconnect();
    cancelAnimationFrame(this._frame);
    this._frame = 0;
  }

  updated(changed) {
    if (changed.has('map') || changed.has('dark')) this._paint();
    if (changed.has('map') || changed.has('rotation') || changed.has('height')) this._measure();
    this._draw();
  }

  /** The box of the home, turned. */
  get _turned() {
    const [x0, y0, x1, y1] = this.map.box;
    return this.rotation % 180 ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0];
  }

  _measure() {
    const canvas = this.renderRoot && this.renderRoot.querySelector('canvas');
    if (!canvas || !this.map || !this.clientWidth) return;
    const [w, h] = this._turned;
    const width = this.clientWidth;
    const height = this.height || Math.round(Math.min(width * h / w, Math.max(280, window.innerHeight * 0.6)));
    const ratio = window.devicePixelRatio || 1;
    if (this._size[0] !== width || this._size[1] !== height || canvas.width !== Math.round(width * ratio)) {
      this._size = [width, height];
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.height = `${height}px`;
    }
    this._fit = Math.min(width / w, height / h);
    if (!this._zoomed) this._reset();
    this._draw();
  }

  _reset() {
    this._scale = this._fit;
    this._pan = [0, 0];
    this._zoomed = false;
    this._draw();
  }

  // --- coordinates: map pixels <-> screen, robot units <-> map pixels

  _toScreen(px, py) {
    const [x0, y0, x1, y1] = this.map.box;
    const a = this.rotation * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const dx = px - (x0 + x1) / 2, dy = py - (y0 + y1) / 2;
    return [this._size[0] / 2 + this._pan[0] + (dx * c - dy * s) * this._scale, this._size[1] / 2 + this._pan[1] + (dx * s + dy * c) * this._scale];
  }

  _toPixel(sx, sy) {
    const [x0, y0, x1, y1] = this.map.box;
    const a = this.rotation * Math.PI / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const dx = (sx - this._size[0] / 2 - this._pan[0]) / this._scale, dy = (sy - this._size[1] / 2 - this._pan[1]) / this._scale;
    return [(x0 + x1) / 2 + dx * c + dy * s, (y0 + y1) / 2 - dx * s + dy * c];
  }

  _robotToScreen([x, y]) {
    return this._toScreen(this.map.origin[0] + x / 10, this.map.origin[1] - y / 10);
  }

  _toRobot(sx, sy) {
    const [px, py] = this._toPixel(sx, sy);
    return [Math.round((px - this.map.origin[0]) * 10), Math.round((this.map.origin[1] - py) * 10)];
  }

  // --- drawing

  /** The floor, once per map and theme, one canvas pixel per map pixel. */
  _paint() {
    if (!this.map) return;
    const { width, height, pixels } = this.map;
    const color = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const palette = ROOM_COLORS.map(color).map((c) => (this.dark ? c.map((v) => Math.round(v * 0.55)) : c));
    const wall = this.dark ? [205, 212, 220] : [70, 78, 88], free = this.dark ? [70, 76, 84] : [214, 219, 225];
    const floor = document.createElement('canvas');
    floor.width = width;
    floor.height = height;
    const g = floor.getContext('2d'), image = g.createImageData(width, height);
    for (let i = 0; i < pixels.length; i++) {
      const v = pixels[i];
      if (v === OUTSIDE) continue;
      const c = v === WALL ? wall : v === FREE ? free : palette[v % palette.length];
      image.data.set([c[0], c[1], c[2], 255], i * 4);
    }
    g.putImageData(image, 0, 0);
    this._floor = floor;
    this._shades = new Map();
  }

  /** A selected room's pixels, in the accent colour. */
  _shade(id) {
    if (!this._shades.has(id)) {
      const { width, height, pixels } = this.map;
      const shade = document.createElement('canvas');
      shade.width = width;
      shade.height = height;
      const g = shade.getContext('2d'), image = g.createImageData(width, height);
      for (let i = 0; i < pixels.length; i++) if (pixels[i] === id) image.data.set([3, 155, 229, 190], i * 4);
      g.putImageData(image, 0, 0);
      this._shades.set(id, shade);
    }
    return this._shades.get(id);
  }

  _draw() {
    if (!this._frame && this.isConnected) this._frame = requestAnimationFrame(() => { this._frame = 0; this._drawNow(); });
  }

  _drawNow() {
    const canvas = this.renderRoot.querySelector('canvas');
    if (!canvas || !this.map || !this._floor || !this._size[0]) return;
    const g = canvas.getContext('2d'), ratio = window.devicePixelRatio || 1;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, ...this._size);
    const [x0, y0, x1, y1] = this.map.box;
    g.save();
    g.translate(this._size[0] / 2 + this._pan[0], this._size[1] / 2 + this._pan[1]);
    g.rotate(this.rotation * Math.PI / 180);
    g.scale(this._scale, this._scale);
    g.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    g.imageSmoothingEnabled = false;
    g.drawImage(this._floor, 0, 0);
    if (this.rooms) for (const id of this.rooms) g.drawImage(this._shade(id), 0, 0);
    g.restore();

    g.lineJoin = g.lineCap = 'round';
    if (this.route && this.route.length > 3) {
      g.beginPath();
      for (let i = 0; i < this.route.length; i += 2) {
        const [x, y] = this._robotToScreen([this.route[i], this.route[i + 1]]);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = this.dark ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.9)';
      g.lineWidth = Math.max(1, Math.min(2.5, this._scale * 0.7));
      g.stroke();
    }

    const editsWalls = this.tool === 'shapes' && this.shapes.some((s) => s.kind !== 'zone');
    if (!editsWalls && !this.hideWalls) {
      for (const w of this.map.walls) this._drawShape(g, { kind: 'wall', points: [[w[0], w[1]], [w[2], w[3]]] }, false);
      for (const z of this.map.nogo) this._drawShape(g, { kind: 'nogo', mode: z.mode, points: z.points }, false);
    }
    this._drawLabels(g);
    this._drawDock(g);
    this.shapes.forEach((s, i) => this._drawShape(g, s, this.tool === 'shapes' && i === this.selected));
    if (this.points.length) this._drawPoints(g);
    if (this.position) this._drawRobot(g);
  }

  _drawLabels(g) {
    g.font = '500 12px Roboto, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const room of this.map.rooms) {
      const center = this.map.centers.get(room.id);
      if (!center) continue;
      const [x, y] = this._toScreen(...center), on = this.rooms && this.rooms.includes(room.id);
      const text = on ? `✓ ${room.name}` : room.name, w = g.measureText(text).width + 12;
      g.fillStyle = on ? '#0277bd' : this.dark ? 'rgba(20,22,26,0.7)' : 'rgba(255,255,255,0.8)';
      g.beginPath();
      g.roundRect(x - w / 2, y - 10, w, 20, 10);
      g.fill();
      g.fillStyle = on || this.dark ? '#fff' : '#22272d';
      g.fillText(text, x, y + 0.5);
    }
  }

  _drawDock(g) {
    const [x, y] = this._robotDock();
    g.beginPath();
    g.roundRect(x - 8, y - 8, 16, 16, 4);
    g.fillStyle = '#2e7d32';
    g.fill();
    g.beginPath(); // a bolt
    [[1, -6], [-4, 1], [0, 1], [-1, 6], [4, -1], [0, -1]].forEach(([dx, dy], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)));
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
  }

  _robotDock() {
    return this._toScreen(...this.map.charger);
  }

  _drawShape(g, shape, selected) {
    const points = shape.points.map((p) => this._robotToScreen(p));
    const color = shape.kind === 'zone' ? '#0288d1' : shape.mode === 1 ? '#ef6c00' : shape.mode === 2 ? '#8e24aa' : '#e53935';
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (shape.kind !== 'wall') {
      g.closePath();
      g.fillStyle = `${color}40`;
      g.fill();
    }
    g.strokeStyle = color;
    g.lineWidth = shape.kind === 'wall' ? 4 : 2;
    g.stroke();
    if (!selected) return;
    for (const [x, y] of points) {
      g.beginPath();
      g.arc(x, y, 8, 0, 2 * Math.PI);
      g.fillStyle = '#fff';
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.stroke();
    }
  }

  _drawPoints(g) {
    const points = this.points.map((p) => this._robotToScreen(p)), [x, y] = points.at(-1);
    if (points.length > 1) { // the order, not the way: the robot finds its own around the furniture
      g.beginPath();
      points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.setLineDash([6, 6]);
      g.strokeStyle = '#d81b60';
      g.lineWidth = 2;
      g.stroke();
      g.setLineDash([]);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 12px Roboto, sans-serif';
    points.slice(0, -1).forEach(([px, py], i) => {
      g.beginPath();
      g.arc(px, py, 11, 0, 2 * Math.PI);
      g.fillStyle = i < this.passed ? '#9e9e9e' : '#d81b60';
      g.fill();
      g.strokeStyle = g.fillStyle = '#fff';
      g.lineWidth = 2;
      g.stroke();
      g.fillText(String(i + 1), px, py + 0.5);
    });
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - 4, y - 8, x - 11, y - 13, x - 11, y - 20);
    g.arc(x, y - 20, 11, Math.PI, 0);
    g.bezierCurveTo(x + 11, y - 13, x + 4, y - 8, x, y);
    g.fillStyle = '#d81b60';
    g.fill();
    g.beginPath();
    g.arc(x, y - 20, 4, 0, 2 * Math.PI);
    g.fillStyle = '#fff';
    g.fill();
  }

  _drawRobot(g) {
    const [x, y] = this._robotToScreen(this.position), r = Math.max(8, Math.min(16, this._scale * 3.5));
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fillStyle = this.live ? '#1565c0' : '#9e9e9e';
    g.globalAlpha = this.live ? 1 : 0.75;
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = '#fff';
    g.lineWidth = 2.5;
    g.stroke();
    const n = this.route ? this.route.length : 0;
    if (this.live && n >= 4) { // heading: its last move
      const [x2, y2] = this._robotToScreen([this.route[n - 4], this.route[n - 3]]);
      const length = Math.hypot(x - x2, y - y2);
      if (length > 0.5) {
        g.beginPath();
        g.arc(x + (x - x2) / length * r * 0.5, y + (y - y2) / length * r * 0.5, r * 0.25, 0, 2 * Math.PI);
        g.fillStyle = '#fff';
        g.fill();
      }
    } else if (!this.live) {
      g.fillStyle = '#fff';
      g.font = `700 ${Math.round(r * 1.3)}px Roboto, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', x, y + 1);
    }
  }

  // --- gestures: one finger picks or pans, two zoom

  _xy(ev) {
    const r = this.renderRoot.querySelector('canvas').getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top];
  }

  _hit([sx, sy]) {
    const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= d;
    const order = this.shapes.map((_, i) => i).sort((a, b) => (b === this.selected) - (a === this.selected) || b - a);
    if (this.shapes[this.selected]) {
      const corner = this.shapes[this.selected].points.findIndex((p) => near(this._robotToScreen(p), [sx, sy], 22));
      if (corner >= 0) return { shape: this.selected, corner };
    }
    for (const i of order) {
      const points = this.shapes[i].points.map((p) => this._robotToScreen(p));
      if (this.shapes[i].kind === 'wall') {
        const [a, b] = points, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const along = Math.max(0, Math.min(1, ((sx - a[0]) * (b[0] - a[0]) + (sy - a[1]) * (b[1] - a[1])) / (len * len)));
        if (near([a[0] + along * (b[0] - a[0]), a[1] + along * (b[1] - a[1])], [sx, sy], 14)) return { shape: i, corner: -1 };
      } else {
        let inside = false;
        for (let j = 0, k = points.length - 1; j < points.length; k = j++) {
          const [xj, yj] = points[j], [xk, yk] = points[k];
          if ((yj > sy) !== (yk > sy) && sx < (xk - xj) * (sy - yj) / (yk - yj) + xj) inside = !inside;
        }
        if (inside) return { shape: i, corner: -1 };
      }
    }
    return null;
  }

  _down(ev) {
    if (!this.map || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const at = this._xy(ev);
    this._pointers.set(ev.pointerId, at);
    if (this._pointers.size === 2) {
      if (this._drag && this._drag.before) this._setShapes(this._drag.before, this._drag.selected); // a pinch, not a drawing
      this._drag = null;
      return;
    }
    if (this._pointers.size > 2) return;
    this._drag = { start: at, last: at, moved: false, hit: this.tool === 'shapes' ? this._hit(at) : null, before: null, selected: this.selected };
  }

  _move(ev) {
    if (!this._pointers.has(ev.pointerId)) return;
    const at = this._xy(ev), old = this._pointers.get(ev.pointerId);
    if (this._pointers.size === 2) {
      const other = [...this._pointers].find(([id]) => id !== ev.pointerId)[1];
      const gap = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      const mid = (p) => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2];
      this._pointers.set(ev.pointerId, at);
      const m0 = mid(old), m1 = mid(at);
      this._pan = [this._pan[0] + m1[0] - m0[0], this._pan[1] + m1[1] - m0[1]];
      this._zoom(gap(at) / gap(old), m1);
      return;
    }
    this._pointers.set(ev.pointerId, at);
    const d = this._drag;
    if (!d) return;
    if (!d.moved && Math.hypot(at[0] - d.start[0], at[1] - d.start[1]) < 6) return;
    if (!d.moved) {
      d.moved = true;
      if (this.tool === 'shapes') {
        d.before = clone(this.shapes);
        d.from = this._toRobot(...d.start);
        if (!d.hit && this.canDraw !== false && this.shapes.length < MAX_ZONES) {
          d.hit = { shape: this.shapes.length, corner: 2 };
          d.origin = { kind: 'zone', points: rectPoints([...d.from, ...d.from]) };
          this.shapes = [...this.shapes, clone(d.origin)];
        } else if (d.hit) d.origin = clone(this.shapes[d.hit.shape]);
      }
    }
    if (d.hit) this._reshape(d, this._toRobot(...at));
    else {
      this._pan = [this._pan[0] + at[0] - d.last[0], this._pan[1] + at[1] - d.last[1]];
      this._clamp();
    }
    d.last = at;
  }

  _reshape(d, to) {
    const shape = clone(d.origin), { corner } = d.hit;
    const dx = to[0] - d.from[0], dy = to[1] - d.from[1];
    if (corner < 0) shape.points = shape.points.map(([x, y]) => [x + dx, y + dy]);
    else if (shape.kind === 'wall') shape.points[corner] = to;
    else {
      const opposite = d.origin.points[(corner + 2) % 4], [x1, y1, x2, y2] = boxOf(d.origin.points);
      const square = d.origin.points.length === 4 && d.origin.points.every(([x, y]) => (x === x1 || x === x2) && (y === y1 || y === y2));
      if (!square) shape.points[corner] = to; // turned in the app: its corners move freely
      else {
        shape.points[corner] = to;
        const next = (corner + 1) % 4, prev = (corner + 3) % 4, [cx, cy] = d.origin.points[corner], [nx, ny] = d.origin.points[next];
        const same = nx === cx && ny === cy ? corner % 2 === 0 : ny === cy; // the next corner is on the same horizontal side
        shape.points[next] = same ? [opposite[0], to[1]] : [to[0], opposite[1]];
        shape.points[prev] = same ? [to[0], opposite[1]] : [opposite[0], to[1]];
      }
    }
    const shapes = [...this.shapes];
    shapes[d.hit.shape] = shape;
    this._setShapes(shapes, d.hit.shape);
  }

  _up(ev) {
    if (!this._pointers.delete(ev.pointerId)) return;
    const d = this._drag;
    this._drag = null;
    if (!d || ev.type === 'pointercancel') {
      if (d && d.before) this._setShapes(d.before, d.selected);
      return;
    }
    if (!d.moved) this._tap(d);
    else if (d.hit && d.hit.corner >= 0 && this.shapes[d.hit.shape].kind !== 'wall') {
      const shapes = [...this.shapes], [x1, y1, x2, y2] = boxOf(shapes[d.hit.shape].points);
      if (x2 - x1 < MIN_SIZE || y2 - y1 < MIN_SIZE) {
        const fixed = d.before; // too small to be meant
        this._setShapes(fixed, Math.min(d.selected, fixed.length - 1));
      }
    }
  }

  _tap(d) {
    if (this.tool === 'rooms') {
      const [px, py] = this._toPixel(...d.start).map(Math.floor);
      if (px < 0 || py < 0 || px >= this.map.width || py >= this.map.height) return;
      const id = this.map.pixels[py * this.map.width + px];
      if (this.map.rooms.some((r) => r.id === id)) fire(this, 'room-tap', { id });
    } else if (this.tool === 'point') {
      const [x, y] = d.start, last = this.points.length - 1;
      const index = this.points.findIndex((p, i) => {
        const [px, py] = this._robotToScreen(p);
        return Math.hypot(px - x, py - (i === last ? 12 : 0) - y) <= 18; // the pin stands above its point
      });
      fire(this, 'point-tap', { point: this._toRobot(x, y), index });
    }
    if (this.tool === 'shapes') this._setShapes(this.shapes, d.hit ? d.hit.shape : -1);
  }

  _setShapes(shapes, selected) {
    this.shapes = shapes;
    this.selected = selected;
    fire(this, 'shapes-changed', { shapes, selected });
  }

  /** A shape in the middle of what is shown. */
  add(kind, mode = 0) {
    const [w, h] = this._size, side = Math.min(w, h) * 0.18;
    const a = this._toRobot(w / 2 - side, h / 2 - side), b = this._toRobot(w / 2 + side, h / 2 + side);
    const points = kind === 'wall' ? [a, [b[0], a[1]]] : rectPoints(boxOf([a, b]));
    this._setShapes([...this.shapes, { kind, mode, points }], this.shapes.length);
  }

  _zoom(factor, [cx, cy]) {
    const scale = Math.max(this._fit, Math.min(this._fit * 12, this._scale * factor)), k = scale / this._scale;
    const ox = cx - this._size[0] / 2, oy = cy - this._size[1] / 2;
    this._pan = [ox - (ox - this._pan[0]) * k, oy - (oy - this._pan[1]) * k];
    this._scale = scale;
    this._zoomed = scale > this._fit * 1.01;
    this._clamp();
  }

  _clamp() {
    const [w, h] = this._turned;
    const limit = (size, view) => Math.max(0, (size * this._scale - view) / 2 + (this._zoomed ? 40 : 0));
    const mx = limit(w, this._size[0]), my = limit(h, this._size[1]);
    this._pan = [Math.max(-mx, Math.min(mx, this._pan[0])), Math.max(-my, Math.min(my, this._pan[1]))];
    this._draw();
  }

  _wheel(ev) {
    if (!this.map || !(ev.ctrlKey || ev.metaKey || this._zoomed || this.tool)) return; // otherwise the page scrolls
    ev.preventDefault();
    this._zoom(Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.002)), this._xy(ev));
  }

  firstUpdated() {
    this.renderRoot.querySelector('canvas').addEventListener('wheel', (ev) => this._wheel(ev), { passive: false });
  }

  render() {
    // At rest, one finger scrolls the page; once zoomed or with a drawing tool, it acts on the map.
    const touch = this._zoomed || this.tool === 'shapes' ? 'none' : 'pan-y';
    const middle = () => [this._size[0] / 2, this._size[1] / 2];
    return html`
      <canvas style="touch-action: ${touch}" @pointerdown=${this._down} @pointermove=${this._move} @pointerup=${this._up} @pointercancel=${this._up}></canvas>
      <div class="zoom">
        <button title=${t('Zoom in')} @click=${() => this._zoom(1.5, middle())}><ha-icon icon="mdi:plus"></ha-icon></button>
        <button title=${t('Zoom out')} @click=${() => this._zoom(1 / 1.5, middle())}><ha-icon icon="mdi:minus"></ha-icon></button>
        ${this._zoomed ? html`<button title=${t('Whole map')} @click=${this._reset}><ha-icon icon="mdi:fit-to-screen-outline"></ha-icon></button>` : nothing}
      </div>
      ${this.position && !this.live ? html`<div class="old"><ha-icon icon="mdi:map-marker-question-outline"></ha-icon>${t('Last known position')}</div>` : nothing}
    `;
  }

  static get styles() {
    return css`
      :host { display: block; position: relative; }
      canvas { display: block; width: 100%; user-select: none; -webkit-user-select: none; }
      .zoom { position: absolute; right: 6px; bottom: 6px; display: flex; flex-direction: column; gap: 6px; }
      button {
        width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
        color: var(--primary-text-color, #212121); background: var(--ha-card-background, var(--card-background-color, #fff)); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
      }
      ha-icon { --mdc-icon-size: 20px; }
      .old {
        position: absolute; left: 6px; bottom: 6px; display: flex; align-items: center; gap: 4px; padding: 3px 10px 3px 6px; border-radius: 12px;
        font-size: 12px; color: #fff; background: rgba(60, 60, 60, 0.75); pointer-events: none;
      }
      .old ha-icon { --mdc-icon-size: 16px; }
    `;
  }
}

/* ==========================================================================
   SHARED PIECES: what to clean, and how
   ========================================================================== */

const SHARED_STYLES = css`
  button, input, select { font: inherit; color: inherit; }
  ha-icon { --mdc-icon-size: 20px; flex: none; }
  .seg { display: flex; gap: 4px; padding: 4px; border-radius: 22px; background: var(--secondary-background-color, #eee); }
  .seg button {
    flex: 1 1 0; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 4px 6px;
    border: none; border-radius: 18px; background: none; cursor: pointer; font-size: 14px;
  }
  .seg.kinds button { flex-direction: column; gap: 0; font-size: 13px; }
  .seg button.on { background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
  .seg button span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .settings { display: flex; flex-wrap: wrap; gap: 8px; }
  .settings label { flex: 1 1 130px; }
  .settings label:first-child { flex-basis: 200px; }
  label.setting { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: var(--secondary-text-color, #727272); }
  label.setting > span { display: flex; align-items: center; gap: 4px; }
  label.setting ha-icon { --mdc-icon-size: 16px; }
  select, input[type='text'], input[type='time'], input[type='date'] {
    box-sizing: border-box; width: 100%; min-height: 40px; padding: 6px 10px; border-radius: 10px; font-size: 14px;
    border: 1px solid var(--divider-color, #ccc); color: var(--primary-text-color, #212121); background: var(--ha-card-background, var(--card-background-color, #fff));
    color-scheme: light dark;
  }
  .hint { font-size: 13px; color: var(--secondary-text-color, #727272); }
  .tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 4px 12px; border-radius: 18px; cursor: pointer; font-size: 14px;
    border: 1px solid var(--divider-color, #ccc); background: none;
  }
  .chip.on { border-color: var(--primary-color, #03a9f4); background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff); }
  .main {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 8px 18px; border: none; border-radius: 22px; cursor: pointer;
    font-weight: 500; background: var(--primary-color, #03a9f4); color: var(--text-primary-color, #fff);
  }
  .main.danger { background: var(--error-color, #db4437); }
  button:disabled { opacity: 0.45; cursor: default; }
  button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .grow { flex: 1; min-width: 0; }
  .error { padding: 8px 12px; border-radius: 10px; font-size: 14px; color: var(--error-color, #db4437); border: 1px solid var(--error-color, #db4437); }
`;

const newPick = () => ({ kind: 'all', rooms: [], zones: [], points: [], route: false, times: 1 });

/** The choices of a job, to change them. */
const pickOf = (job) => ({ ...newPick(), ...clone(job), ...(job.kind === 'point' ? { points: clone([...(job.via || []), job.point]), route: !!job.via } : {}) });

/** On a route, a tap adds a point or removes the one it touches; otherwise it moves the only one. */
function tapPoint(pick, { point, index }) {
  if (!pick.route) return [point];
  if (index >= 0) return pick.points.filter((_, i) => i !== index);
  return pick.points.length < MAX_POINTS ? [...pick.points, point] : pick.points;
}

/** Kind of job, map, and what goes with the kind. `host` has a `_pick`, a `_zone` (selected one) and an `_edit(change)`. */
function kindTemplate(pick, change) {
  return html`<div class="seg kinds" role="tablist">
    ${KINDS.map((kind) => html`
      <button role="tab" aria-selected=${pick.kind === kind} class=${pick.kind === kind ? 'on' : ''} @click=${() => change({ kind })}>
        <ha-icon icon=${KIND_ICON[kind]}></ha-icon><span>${t(KIND_LABEL[kind])}</span>
      </button>`)}
  </div>`;
}

function mapTemplate(o) {
  const { pick, change } = o, picking = pick.kind === 'point' && pick.points.length, trip = !picking && o.trip;
  return html`<ha-plooum-vacuum-map
    .map=${o.map} .route=${o.route || []} .position=${o.position || null} .live=${!!o.live} .dark=${!!o.hass.themes.darkMode}
    .rotation=${o.rotation} .height=${o.height || 0}
    .tool=${{ all: '', rooms: 'rooms', zones: 'shapes', point: 'point' }[pick.kind]}
    .rooms=${pick.kind === 'rooms' ? pick.rooms : []} .points=${picking ? pick.points : trip ? trip.points : []} .passed=${trip ? trip.next : 0}
    .shapes=${o.shapes} .selected=${o.selected}
    @room-tap=${(ev) => change({ rooms: pick.rooms.includes(ev.detail.id) ? pick.rooms.filter((r) => r !== ev.detail.id) : [...pick.rooms, ev.detail.id] })}
    @point-tap=${(ev) => change({ points: tapPoint(pick, picking ? ev.detail : { ...ev.detail, index: -1 }) })}
    @shapes-changed=${(ev) => change({ zones: ev.detail.shapes.map((s) => boxOf(s.points)) }, ev.detail.selected)}
  ></ha-plooum-vacuum-map>`;
}

const zoneShapes = (pick) => (pick.kind === 'zones' ? pick.zones.map((z) => ({ kind: 'zone', mode: 0, points: rectPoints(z) })) : []);

function toolsTemplate(o) {
  const { pick, change, selected } = o;
  const hint = { rooms: 'Tap the rooms on the map.', zones: 'Draw a zone on the map, or add one.', 
    point: pick.route ? 'Tap the points to pass by, in order. The last one is the destination.' : 'Tap the map where the robot should go.' }[pick.kind];
  const empty = (pick.kind === 'rooms' && !pick.rooms.length) || (pick.kind === 'zones' && !pick.zones.length) || (pick.kind === 'point' && !pick.points.length);
  if (pick.kind === 'all') return nothing;
  return html`<div class="tools">
    ${empty ? html`<span class="hint grow">${t(hint)}</span>` : nothing}
    ${pick.kind === 'zones' ? html`
      <button class="chip" ?disabled=${!o.map || pick.zones.length >= MAX_ZONES} @click=${o.add}><ha-icon icon="mdi:plus"></ha-icon>${t('Add a zone')}</button>
      ${pick.zones[selected] ? html`<button class="chip" @click=${() => change({ zones: pick.zones.filter((_, i) => i !== selected) }, -1)}>
        <ha-icon icon="mdi:close"></ha-icon>${t('Remove the zone')}</button>` : nothing}` : nothing}
    ${pick.kind === 'point' && o.trips ? html`
      <button class="chip route ${pick.route ? 'on' : ''}" aria-pressed=${pick.route} @click=${() => change({ route: !pick.route, points: pick.route ? pick.points.slice(-1) : pick.points })}>
        <ha-icon icon="mdi:map-marker-path"></ha-icon>${t('Route')}</button>
      ${pick.route && !empty ? html`
        <button class="chip undo" @click=${() => change({ points: pick.points.slice(0, -1) })}><ha-icon icon="mdi:undo"></ha-icon>${t('Remove the last one')}</button>
        <button class="chip" @click=${() => change({ points: [] })}>${t('Clear')}</button>
        <span class="hint">${t('Tap a point again to remove it.')}</span>` : nothing}` : nothing}
    ${empty || pick.kind === 'point' ? nothing : html`
      <button class="chip" title=${t('Passes')} @click=${() => change({ times: pick.times % MAX_TIMES + 1 })}><ha-icon icon="mdi:repeat"></ha-icon>${t('Passes')} ×${pick.times}</button>
      <button class="chip" @click=${() => change({ rooms: [], zones: [] }, -1)}>${t('Clear')}</button>`}
  </div>`;
}

/** The three settings. `keep`: with a choice that leaves the robot as it is set. */
function settingsTemplate(options, values, set, { keep = false, disabled = false } = {}) {
  const off = { only_sweep: 'water', only_mop: 'suction' }[values.clean_mode];
  return html`<div class="settings">${Object.entries(options).map(([key, list]) => html`
    <label class="setting">
      <span><ha-icon icon=${SETTING_ICON[key]}></ha-icon>${t(SETTING_LABEL[key])}</span>
      <select data-setting=${key} ?disabled=${disabled || off === key} @change=${(ev) => set(key, ev.target.value || null)}>
        ${keep || !list.includes(values[key]) ? html`<option value="" ?selected=${!values[key]}>${keep ? t('As the robot is set') : ''}</option>` : nothing}
        ${list.map((v) => html`<option value=${v} .selected=${values[key] === v}>${t(OPTION_LABEL[v] || v)}</option>`)}
      </select>
    </label>`)}</div>`;
}

/* ==========================================================================
   DIALOG: the planning, the walls
   ========================================================================== */

class HaPlooumVacuumDialog extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      card: { attribute: false },
      view: { type: String }, // 'planning' or 'walls'
      _draft: { state: true },
      _selected: { state: true },
      _shapes: { state: true },
      _error: { state: true },
      _busy: { state: true },
      _sure: { state: true },
      _ask: { state: true },
      _narrow: { state: true },
    };
  }

  constructor() {
    super();
    Object.assign(this, { view: 'planning', _draft: null, _selected: -1, _shapes: null, _error: '', _busy: false, _sure: false, _ask: null });
    this._onKey = (ev) => { if (ev.key === 'Escape') this._back(); };
    this._onResize = () => { this._narrow = window.innerWidth < NARROW; };
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('keydown', this._onKey);
    window.addEventListener('resize', this._onResize);
    this._onResize();
    if (this.view === 'walls') {
      const { walls, nogo } = this.card.map;
      this._shapes = [...walls.map((w) => ({ kind: 'wall', mode: 0, points: [[w[0], w[1]], [w[2], w[3]]] })),
        ...nogo.map((z) => ({ kind: 'nogo', mode: z.mode, points: clone(z.points) }))];
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.removeEventListener('keydown', this._onKey);
    window.removeEventListener('resize', this._onResize);
  }

  _back() {
    if (this._draft) {
      this._draft = null;
      this._error = '';
    } else fire(this, 'dialog-closed');
  }

  async _call(type, data) {
    this._busy = true;
    this._error = '';
    try {
      return [await this.card.ws(type, data)];
    } catch (err) {
      this._error = errorText(err);
      return null;
    } finally {
      this._busy = false;
    }
  }

  // --- planning

  _open(schedule) {
    const settings = { clean_mode: null, suction: null, water: null };
    this._selected = -1;
    this._sure = false;
    this._error = '';
    this._draft = schedule
      ? { id: schedule.id, name: schedule.name, enabled: schedule.enabled, pick: pickOf(schedule.job),
        settings: Object.fromEntries(Object.keys(settings).map((k) => [k, schedule.job[k] || null])), days: [], dates: [], ...clone(schedule.when) }
      : { name: '', enabled: true, pick: { ...newPick(), kind: 'rooms' }, settings, type: 'weekly', days: [0, 1, 2, 3, 4], dates: [], time: '10:00' };
  }

  async _save() {
    const d = this._draft, job = jobOf(d.pick);
    const missing = !job ? { rooms: 'Choose at least one room.', zones: 'Draw at least one zone.', point: 'Choose a point on the map.' }[d.pick.kind]
      : !d.time ? 'Choose a time.' : d.type === 'weekly' && !d.days.length ? 'Choose at least one day.' : d.type === 'dates' && !d.dates.length ? 'Add at least one date.' : '';
    if (missing) {
      this._error = t(missing);
      return;
    }
    const when = d.type === 'weekly' ? { type: d.type, time: d.time, days: d.days } : { type: d.type, time: d.time, dates: d.dates };
    const schedule = { ...(d.id ? { id: d.id } : {}), name: (d.name.trim() || jobText(job, this.card.map)).slice(0, 60), enabled: d.enabled, when,
      job: job.kind === 'point' ? job : { ...job, ...d.settings } };
    if (await this._call('schedule/save', { schedule })) this._draft = null;
  }

  async _remove() {
    if (!this._sure) this._sure = true;
    else if (await this._call('schedule/delete', { schedule_id: this._draft.id })) this._draft = null;
  }

  async _run(schedule, replace = false) {
    this._ask = null;
    if (!replace && this.card.state.busy) {
      this._ask = schedule;
      return;
    }
    if (await this._call('schedule/run', { schedule_id: schedule.id, replace })) fire(this, 'dialog-closed');
  }

  _whenText(when) {
    if (when.type === 'dates') return `${when.dates.map((d) => dateName(this.hass, d)).slice(0, 3).join(', ')}${when.dates.length > 3 ? '…' : ''} · ${when.time}`;
    const key = when.days.join('');
    const days = { '0123456': 'Every day', '01234': 'Mon to Fri', 56: 'Weekend' }[key];
    return `${days ? t(days) : when.days.map((d) => dayName(this.hass, d)).join(' ')} · ${when.time}`;
  }

  _statusOf(s) {
    const last = s.last && s.last.at && (s.last.result === 'started' ? t('Last: done {when}', { when: fmtWhen(this.hass, s.last.due) })
      : t('Last: not done {when}: {reason}', { when: fmtWhen(this.hass, s.last.due), reason: errorText({ code: s.last.reason, message: s.last.reason }) }));
    const now = s.waiting ? t('waiting for the robot') : !s.enabled ? t('off') : s.next ? t('next {when}', { when: fmtWhen(this.hass, s.next) })
      : this.card.planning.enabled ? t('no date left') : '';
    return [now, last].filter(Boolean).join(' · ');
  }

  _listTemplate() {
    const { planning, map } = this.card;
    return html`
      <label class="row"><span class="grow">${t('Run the planned cleanings')}</span>
        <ha-switch .checked=${planning.enabled} @change=${(ev) => this._call('planning', { enabled: ev.target.checked })}></ha-switch></label>
      ${planning.schedules.length ? nothing : html`<p class="hint">${t('No planned cleaning yet.')}</p>`}
      ${planning.schedules.map((s) => html`
        <div class="schedule ${s.enabled && planning.enabled ? '' : 'off'}">
          <button class="open grow" @click=${() => this._open(s)}>
            <ha-icon icon=${KIND_ICON[s.job.kind]}></ha-icon>
            <span class="grow"><b>${s.name}</b><span>${this._whenText(s.when)}</span>
              ${jobText(s.job, map) === s.name ? nothing : html`<span class="hint">${jobText(s.job, map)}</span>`}
              <span class="hint">${this._statusOf(s)}</span></span>
          </button>
          <button class="icon" title=${t('Run now')} ?disabled=${this._busy || !this.card.state.online} @click=${() => this._run(s)}><ha-icon icon="mdi:play"></ha-icon></button>
          <ha-switch .checked=${s.enabled} @change=${(ev) => this._call('schedule/save', { schedule: { ...s, enabled: ev.target.checked } })}></ha-switch>
        </div>
        ${this._ask && this._ask.id === s.id ? busyTemplate(this.card.state, () => this._run(s, true), () => { this._ask = null; }) : nothing}`)}
      <p class="hint">${t('Also check the Ultenic app: cleanings planned there still run.')}</p>`;
  }

  _editTemplate() {
    const d = this._draft, set = (more) => { this._draft = { ...this._draft, ...more }; this._error = ''; };
    const change = (more, selected) => {
      if (selected !== undefined) this._selected = selected;
      set({ pick: { ...this._draft.pick, ...more } });
    };
    const shapes = zoneShapes(d.pick);
    const o = { ...this.card, hass: this.hass, route: [], position: null, trips: 'trip' in this.card.state, pick: d.pick, change, shapes, selected: this._selected, height: this._narrow ? 0 : 340,
      add: () => this.renderRoot.querySelector('ha-plooum-vacuum-map').add('zone') };
    return html`
      <label class="setting"><span>${t('Name')}</span>
        <input type="text" maxlength="60" .value=${d.name} placeholder=${jobOf(d.pick) ? jobText(jobOf(d.pick), this.card.map) : ''} @input=${(ev) => set({ name: ev.target.value })}></label>
      <h3>${t('When')}</h3>
      <div class="seg">${[['weekly', 'Days of the week'], ['dates', 'Dates']].map(([type, label]) => html`
        <button class=${d.type === type ? 'on' : ''} @click=${() => set({ type })}><span>${t(label)}</span></button>`)}</div>
      ${d.type === 'weekly' ? html`<div class="days">${[0, 1, 2, 3, 4, 5, 6].map((n) => html`
          <button class="chip ${d.days.includes(n) ? 'on' : ''}" aria-pressed=${d.days.includes(n)} title=${dayName(this.hass, n, 'long')}
            @click=${() => set({ days: d.days.includes(n) ? d.days.filter((x) => x !== n) : [...d.days, n].sort() })}>${dayName(this.hass, n)}</button>`)}</div>`
        : html`<div class="tools">
          ${d.dates.map((iso) => html`<button class="chip on" title=${t('Remove')} @click=${() => set({ dates: d.dates.filter((x) => x !== iso) })}>${dateName(this.hass, iso)}<ha-icon icon="mdi:close"></ha-icon></button>`)}
          <label class="setting"><span>${t('Add a date')}</span><input type="date" @change=${(ev) => {
            if (ev.target.value && !d.dates.includes(ev.target.value)) set({ dates: [...d.dates, ev.target.value].sort() });
            ev.target.value = '';
          }}></label></div>`}
      <label class="setting time"><span>${t('Time')}</span><input type="time" .value=${d.time} @input=${(ev) => set({ time: ev.target.value.slice(0, 5) })}></label>
      <h3>${t('What')}</h3>
      ${kindTemplate(d.pick, (more) => change(more, -1))}
      ${d.pick.kind === 'all' ? nothing : this.card.map ? mapTemplate(o) : html`<p class="hint">${t('No map yet: it comes once the robot is reachable.')}</p>`}
      ${toolsTemplate(o)}
      ${d.pick.kind === 'point' ? nothing : settingsTemplate(this.card.state.options, d.settings, (key, value) => set({ settings: { ...d.settings, [key]: value } }), { keep: true })}`;
  }

  // --- walls

  async _saveWalls() {
    const walls = this._shapes.filter((s) => s.kind === 'wall').map((s) => s.points.flat());
    const nogo = this._shapes.filter((s) => s.kind === 'nogo').map((s) => ({ mode: s.mode, points: s.points }));
    if (await this._call('walls', { walls, nogo })) fire(this, 'dialog-closed');
  }

  _wallsTemplate() {
    const s = this._shapes[this._selected], map = () => this.renderRoot.querySelector('ha-plooum-vacuum-map');
    const count = (kind) => this._shapes.filter((x) => x.kind === kind).length;
    return html`
      <ha-plooum-vacuum-map .map=${this.card.map} .dark=${!!this.hass.themes.darkMode} .rotation=${this.card.rotation} .height=${this._narrow ? 0 : 460}
        tool="shapes" .canDraw=${false} .hideWalls=${true} .shapes=${this._shapes} .selected=${this._selected}
        @shapes-changed=${(ev) => { this._shapes = ev.detail.shapes; this._selected = ev.detail.selected; }}></ha-plooum-vacuum-map>
      <div class="tools">
        <button class="chip" ?disabled=${count('wall') >= MAX_WALLS} @click=${() => map().add('wall')}><ha-icon icon="mdi:wall"></ha-icon>${t('Add a wall')}</button>
        <button class="chip" ?disabled=${count('nogo') >= MAX_ZONES} @click=${() => map().add('nogo')}><ha-icon icon="mdi:cancel"></ha-icon>${t('Add a no-go zone')}</button>
        ${s ? html`<button class="chip" @click=${() => { this._shapes = this._shapes.filter((x) => x !== s); this._selected = -1; }}><ha-icon icon="mdi:close"></ha-icon>${t('Remove')}</button>` : nothing}
      </div>
      ${s && s.kind === 'nogo' ? html`<div class="seg">${NOGO_LABEL.map((label, mode) => html`
        <button class=${s.mode === mode ? 'on' : ''} @click=${() => { this._shapes = this._shapes.map((x) => (x === s ? { ...s, mode } : x)); }}><span>${t(label)}</span></button>`)}</div>`
        : html`<p class="hint">${t('Tap a wall or a zone to change it.')}</p>`}`;
  }

  render() {
    setLanguage(this.hass);
    const walls = this.view === 'walls', d = this._draft;
    const title = walls ? t('Walls and no-go zones') : !d ? t('Planning') : d.id ? d.name : t('New cleaning');
    return html`
      <div class="backdrop" @click=${() => { if (!d && !walls) this._back(); }}></div>
      <div class="dialog ${this._narrow ? 'narrow' : ''}" role="dialog" aria-modal="true" aria-label=${title}>
        <div class="top">
          <button class="icon" title=${d ? t('Back') : t('Close')} @click=${this._back}><ha-icon icon=${d ? 'mdi:arrow-left' : 'mdi:close'}></ha-icon></button>
          <h2 class="grow">${title}</h2>
        </div>
        <div class="body">${walls ? this._wallsTemplate() : d ? this._editTemplate() : this._listTemplate()}</div>
        ${this._error ? html`<div class="error" role="alert">${this._error}</div>` : nothing}
        <div class="actions">
          ${d && d.id ? html`<button class="chip" ?disabled=${this._busy} @click=${this._remove}><ha-icon icon="mdi:delete"></ha-icon>${this._sure ? t('Delete it?') : t('Delete')}</button>` : nothing}
          <span class="grow"></span>
          ${d || walls ? html`<button class="main save" ?disabled=${this._busy || (walls && !this.card.map.walls_known)} @click=${walls ? this._saveWalls : this._save}>${t('Save')}</button>`
            : html`<button class="main add" @click=${() => this._open(null)}><ha-icon icon="mdi:plus"></ha-icon>${t('Add a cleaning')}</button>`}
        </div>
      </div>`;
  }

  static get styles() {
    return [SHARED_STYLES, BUSY_STYLES, css`
      :host {
        position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center;
        font-family: var(--ha-font-family-body, Roboto, sans-serif); font-size: 14px; color: var(--primary-text-color, #212121);
      }
      .backdrop { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.5); }
      .dialog {
        position: relative; display: flex; flex-direction: column; gap: 10px; box-sizing: border-box; width: min(640px, calc(100vw - 32px)); max-height: calc(100vh - 32px);
        padding: 12px 16px 16px; border-radius: 24px; background: var(--ha-card-background, var(--card-background-color, #fff)); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
      }
      .dialog.narrow {
        width: 100vw; height: 100%; max-height: none; border-radius: 0;
        padding: calc(8px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px));
      }
      .top, .actions, .row { display: flex; align-items: center; gap: 8px; }
      h2 { margin: 0; font-size: 18px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      h3 { margin: 6px 0 0; font-size: 15px; font-weight: 500; }
      .body { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
      .body > * { flex: none; }
      .icon { flex: none; width: 40px; height: 40px; padding: 0; border: none; border-radius: 50%; background: none; cursor: pointer; }
      p { margin: 4px 0; }
      .row { min-height: 44px; }
      .schedule { display: flex; align-items: center; gap: 4px; padding: 4px 8px 4px 0; border-radius: 14px; background: var(--secondary-background-color, #eee); }
      .open { display: flex; align-items: center; gap: 12px; padding: 8px 4px 8px 12px; border: none; background: none; text-align: left; cursor: pointer; }
      .open span { display: block; }
      .off .open { opacity: 0.55; }
      .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
      .days .chip { justify-content: center; padding: 4px 0; font-size: 13px; }
      .time { max-width: 160px; }
    `];
  }
}

/* ==========================================================================
   CARD
   ========================================================================== */

const BUSY_STYLES = css`
  .busy { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 14px; border: 1px solid var(--warning-color, #ffa600); }
  .busy span { flex: 1 1 100%; }
  .busy button { flex: 1 1 auto; justify-content: center; }
`;

function busyTemplate(state, go, leave) {
  return html`<div class="busy" role="alertdialog">
    <span>${t('The robot is busy ({status}).', { status: stateText(state) })}</span>
    <button class="chip" @click=${leave}>${t('Let it finish')}</button>
    <button class="main danger replace" @click=${go}>${t('Cancel it and start')}</button>
  </div>`;
}

class HaPlooumVacuumCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      config: { state: true },
      _state: { state: true },
      _planning: { state: true },
      _map: { state: true },
      _route: { state: true },
      _pick: { state: true },
      _selected: { state: true },
      _error: { state: true },
      _note: { state: true },
      _ask: { state: true },
      _sending: { state: true },
    };
  }

  static getConfigElement() {
    return document.createElement('ha-plooum-vacuum-card-editor');
  }

  static getStubConfig(hass) {
    const found = Object.values((hass && hass.entities) || {}).find((e) => e.platform === 'plooum_vacuum' && e.entity_id.startsWith('vacuum.'));
    return { entity: found ? found.entity_id : '' };
  }

  constructor() {
    super();
    Object.assign(this, { _state: null, _planning: { enabled: true, schedules: [] }, _map: null, _route: [], _pick: newPick(), _selected: -1, _error: '', _note: '', _ask: false, _sending: false });
  }

  connectedCallback() {
    super.connectedCallback();
    if (!HaPlooumVacuumCard.logged) {
      HaPlooumVacuumCard.logged = true;
      console.info(`%c HA-PLOOUM-VACUUM-CARD %c ${CARD_VERSION} `, 'color: white; background: #1565c0; font-weight: 700;', 'color: #1565c0; background: white; font-weight: 700;');
    }
    this._subscribe();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._unsubscribe();
    this._closeDialog();
  }

  setConfig(config) {
    if (!config) throw new Error('Invalid configuration');
    const changed = this.config && this.config.entity !== config.entity;
    this.config = { route: true, settings: true, planning: true, ...config };
    if (changed) {
      this._unsubscribe();
      this._map = this._state = null;
      this._route = [];
      this._pick = newPick();
      this._subscribe();
    }
  }

  getCardSize() {
    return 9;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  willUpdate(changed) {
    if (changed.has('hass')) setLanguage(this.hass);
  }

  updated(changed) {
    if (changed.has('hass')) this._subscribe();
    if (this._dialog) this._refreshDialog();
  }

  // --- engine

  _subscribe() {
    if (this._unsub || this._retry || !this.hass || !this.isConnected || !this.config || !this.config.entity) return;
    const sub = this.hass.connection.subscribeMessage((msg) => { if (this._unsub === sub) this._receive(msg); }, { type: `${WS}subscribe`, entity_id: this.config.entity });
    this._unsub = sub;
    sub.then(() => { if (this._unsub === sub) this._error = ''; }, (err) => {
      if (this._unsub !== sub) return;
      this._error = errorText(err);
      this._again();
    });
  }

  /** The integration is not there (yet), or was reloaded. */
  _again(seconds = 10) {
    this._unsub = null;
    clearTimeout(this._retry);
    this._retry = setTimeout(() => { this._retry = null; this._subscribe(); }, seconds * 1000);
  }

  _unsubscribe() {
    clearTimeout(this._retry);
    this._retry = null;
    const sub = this._unsub;
    this._unsub = null;
    if (sub) sub.then((unsub) => unsub()).catch(() => {});
  }

  _receive(msg) {
    if (msg.closed) {
      const sub = this._unsub;
      this._again(2);
      sub.then((unsub) => unsub()).catch(() => {});
      return;
    }
    if (msg.state) {
      this._state = msg.state;
      if (this._ask && !msg.state.busy) this._ask = false;
    }
    if (msg.planning) this._planning = msg.planning;
    if (msg.route) this._route = [...this._route.slice(0, msg.route.start * 2), ...msg.route.points];
    if ('map' in msg) {
      const turn = this._turn = {};
      if (!msg.map) this._map = null;
      else {
        readMap(msg.map).then((map) => {
          if (this._turn !== turn) return; // a newer one came meanwhile
          this._map = map;
          const rooms = this._pick.rooms.filter((id) => map.rooms.some((r) => r.id === id));
          if (rooms.length !== this._pick.rooms.length) this._pick = { ...this._pick, rooms };
        }).catch((err) => { this._error = String(err); });
      }
    }
  }

  ws(type, data = {}) {
    return this.hass.callWS({ type: WS + type, entity_id: this.config.entity, ...data });
  }

  async _do(type, data) {
    this._note = '';
    this._error = '';
    try {
      return [await this.ws(type, data)];
    } catch (err) {
      if (err && err.code === 'busy') this._ask = true;
      else if (!err || err.code !== 'stopped') this._error = errorText(err);
      return null;
    }
  }

  async _launch(replace = false) {
    const job = jobOf(this._pick);
    if (!job || this._sending) return;
    this._ask = false;
    if (!replace && this._state.busy) {
      this._ask = true;
      return;
    }
    this._sending = true;
    const done = await this._do('run', { job, replace });
    this._sending = false;
    if (!done) return;
    const { refused } = done[0];
    if (refused.length) this._note = t('Setting not taken by the robot: {settings}.', { settings: refused.map((k) => t(SETTING_LABEL[k])).join(', ') });
    this._pick = newPick();
    this._selected = -1;
  }

  // --- dialog

  get _rotation() {
    return (((Math.round(Number(this.config.rotation) / 90) || 0) % 4) + 4) % 4 * 90;
  }

  _openDialog(view) {
    if (this._dialog) return;
    this._dialog = document.createElement('ha-plooum-vacuum-dialog');
    this._dialog.view = view;
    this._dialog.addEventListener('dialog-closed', () => this._closeDialog());
    this._refreshDialog();
    document.body.append(this._dialog);
  }

  _refreshDialog() {
    Object.assign(this._dialog, { hass: this.hass, card: {
      map: this._map, state: this._state, planning: this._planning, rotation: this._rotation, ws: (type, data) => this.ws(type, data),
    } });
  }

  _closeDialog() {
    if (this._dialog) this._dialog.remove();
    this._dialog = null;
  }

  // --- rendering

  _launchText() {
    const { kind, rooms, zones, points } = this._pick;
    if (kind === 'rooms') {
      return rooms.length === 1 ? t('Clean {room}', { room: jobText({ kind, rooms }, this._map) }) : t('Clean {count} rooms', { count: rooms.length });
    }
    if (kind === 'zones') return zones.length > 1 ? t('Clean {count} zones', { count: zones.length }) : t('Clean the zone');
    return kind === 'point' ? t(points.length > 1 ? 'Send it along the route' : 'Send it there') : t('Clean everywhere');
  }

  _planningText() {
    const { enabled, schedules } = this._planning;
    if (!enabled) return t('Planning off');
    const next = schedules.filter((s) => s.next).sort((a, b) => new Date(a.next) - new Date(b.next))[0];
    return next ? t('Next: {name}, {when}', { name: next.name, when: fmtWhen(this.hass, next.next) }) : t('Nothing planned');
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const s = this._state, entity = this.hass.states[this.config.entity];
    const name = this.config.title || (entity && entity.attributes.friendly_name) || this.config.entity || t('Ultenic robot');
    if (!this.config.entity || !s) {
      return html`<ha-card><div class="header"><span class="name grow">${name}</span></div>
        <p class="hint">${this._error || t(this.config.entity ? 'Loading…' : 'Choose a robot in the card\'s settings.')}</p></ha-card>`;
    }
    const change = (more, selected) => {
      if (selected !== undefined) this._selected = selected;
      this._pick = { ...this._pick, ...more };
      this._ask = false;
    };
    const o = { hass: this.hass, map: this._map, route: this.config.route ? this._route : [], position: s.docked ? null : s.position, live: s.position_live, trip: s.trip, trips: 'trip' in s,
      rotation: this._rotation, height: Number(this.config.height) || 0, pick: this._pick, change, shapes: zoneShapes(this._pick), selected: this._selected,
      add: () => this.renderRoot.querySelector('ha-plooum-vacuum-map').add('zone') };
    const off = !s.online, paused = s.status === 'paused', { battery, time, area } = s.values;
    const status = off ? t('Offline') : s.launching ? t(s.busy ? 'Waiting for the robot to stop…' : 'Sending the order…') : stateText(s, this.hass);
    const control = (action, icon, label, disabled = false) => html`
      <button class="control" data-action=${action} ?disabled=${off || disabled} title=${t(label)} @click=${() => this._do('control', { action })}>
        <ha-icon icon=${icon}></ha-icon><span>${t(label)}</span></button>`;
    return html`<ha-card>
      <div class="header ${off ? 'down' : ''}">
        <div class="grow"><div class="name">${name}</div>
          <div class="status">${[status, s.room, s.busy && time ? `${time} min` : '', s.busy && area ? `${area} m²` : ''].filter(Boolean).join(' · ')}</div></div>
        ${battery === null ? nothing : html`<span class="battery ${battery <= 20 ? 'low' : ''}"><ha-icon icon=${batteryIcon(battery, s.docked)}></ha-icon>${battery} %</span>`}
      </div>
      ${s.faults.length ? html`<div class="error">${t('Error {codes}', { codes: s.faults.join(', ') })}</div>` : nothing}
      ${this._map ? mapTemplate(o) : html`<p class="hint">${t(s.live_map ? 'No map yet: it comes once the robot is reachable.' : 'No map: the direct link code is missing from the integration.')}</p>`}
      ${kindTemplate(this._pick, (more) => change(more, -1))}
      ${toolsTemplate(o)}
      ${this.config.settings && this._pick.kind !== 'point' ? settingsTemplate(s.options, s.values, (setting, value) => this._do('set', { setting, value }), { disabled: off }) : nothing}
      ${this._ask ? busyTemplate(s, () => this._launch(true), () => { this._ask = false; })
        : html`<button class="main launch" ?disabled=${off || this._sending || s.launching || !jobOf(this._pick)} @click=${() => this._launch()}>
          <ha-icon icon=${this._pick.kind === 'point' ? 'mdi:map-marker-right' : 'mdi:play'}></ha-icon>${jobOf(this._pick) ? this._launchText() : t(KIND_LABEL[this._pick.kind])}</button>`}
      ${this._error || this._note ? html`<div class="error" role="alert">${this._error || this._note}</div>` : nothing}
      <div class="controls">
        ${paused ? control('resume', 'mdi:play', 'Resume') : control('pause', 'mdi:pause', 'Pause', !s.busy)}
        ${control('stop', 'mdi:stop', 'Stop', !s.busy && !s.launching)}
        ${control('dock', 'mdi:home-import-outline', 'Dock', s.docked || s.status === 'goto_charge')}
        ${control('locate', 'mdi:bell-ring-outline', 'Locate')}
        ${control('empty_bin', 'mdi:delete-empty-outline', 'Empty', !s.docked)}
      </div>
      <div class="footer">
        ${this.config.planning ? html`<button class="planning grow" @click=${() => this._openDialog('planning')}>
          <ha-icon icon="mdi:calendar-clock"></ha-icon><span class="grow">${this._planningText()}</span><ha-icon icon="mdi:chevron-right"></ha-icon></button>` : nothing}
        ${this._map ? html`<button class="walls" title=${t('Walls and no-go zones')} ?disabled=${off || !this._map.walls_known} @click=${() => this._openDialog('walls')}>
          <ha-icon icon="mdi:wall"></ha-icon></button>` : nothing}
      </div>
    </ha-card>`;
  }

  static get styles() {
    return [SHARED_STYLES, BUSY_STYLES, css`
      ha-card { display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; }
      .header { display: flex; align-items: center; gap: 8px; }
      .name { font-size: 18px; font-weight: 500; }
      .status { color: var(--secondary-text-color, #727272); }
      .down .name { opacity: 0.6; text-decoration: line-through; }
      .down .status::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--plooum-unavailable-dot-color, #ef5350); }
      .battery { display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; }
      .battery.low { color: var(--error-color, #db4437); }
      .controls { display: flex; gap: 4px; }
      .control {
        flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 2px; border: none; border-radius: 12px; background: none; cursor: pointer;
      }
      .control ha-icon { --mdc-icon-size: 24px; }
      .control span { max-width: 100%; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .footer { display: flex; gap: 8px; }
      .planning, .walls { min-height: 44px; border: none; border-radius: 14px; background: var(--secondary-background-color, #eee); cursor: pointer; }
      .planning { display: flex; align-items: center; gap: 8px; padding: 6px 12px; text-align: left; font-size: 14px; }
      .walls { width: 48px; padding: 0; }
      p { margin: 0; }
    `];
  }
}

function batteryIcon(level, charging) {
  const step = Math.round(level / 10) * 10;
  if (charging) return step >= 100 ? 'mdi:battery-charging-100' : `mdi:battery-charging-${Math.max(10, step)}`;
  return step >= 100 ? 'mdi:battery' : step < 10 ? 'mdi:battery-alert' : `mdi:battery-${step}`;
}

/* ==========================================================================
   VISUAL EDITOR
   ========================================================================== */

const LABELS = {
  entity: 'Ultenic robot', title: 'Title', rotation: 'Map rotation (degrees)', height: 'Map height (px, automatic if empty)',
  route: 'Show the route', settings: 'Show the settings (mode, suction, water)', planning: 'Show the planning',
};
const SCHEMA = [
  { name: 'entity', required: true, selector: { entity: { filter: { integration: 'plooum_vacuum', domain: 'vacuum' } } } },
  { name: 'title', selector: { text: {} } },
  { name: 'rotation', selector: { select: { mode: 'dropdown', options: ['0', '90', '180', '270'] } } },
  { name: 'height', selector: { number: { min: 150, max: 1200, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
  { name: 'route', selector: { boolean: {} } },
  { name: 'settings', selector: { boolean: {} } },
  { name: 'planning', selector: { boolean: {} } },
];
const ON = { route: true, settings: true, planning: true };

class HaPlooumVacuumCardEditor extends LitElement {
  static get properties() {
    return { hass: { attribute: false }, _config: { state: true } };
  }

  setConfig(config) {
    this._config = config;
  }

  _valueChanged(ev) {
    const config = { ...ev.detail.value };
    for (const key of Object.keys(config)) {
      if (config[key] === '' || config[key] === undefined || config[key] === null || config[key] === ON[key]) delete config[key];
    }
    if (config.rotation !== undefined) config.rotation = Number(config.rotation);
    if (!config.rotation) delete config.rotation;
    this._config = config;
    fire(this, 'config-changed', { config });
  }

  render() {
    if (!this.hass || !this._config) return nothing;
    setLanguage(this.hass);
    return html`
      <ha-form .hass=${this.hass} .data=${{ ...ON, ...this._config, rotation: String(this._config.rotation || 0) }} .schema=${SCHEMA}
        .computeLabel=${(s) => (LABELS[s.name] ? t(LABELS[s.name]) : s.name)} @value-changed=${this._valueChanged}></ha-form>
      <div class="hint"><ha-icon icon="mdi:information-outline"></ha-icon>${t('This card needs the Plooum Vacuum integration (HACS), which drives the robot.')}</div>`;
  }

  static get styles() {
    return css`
      .hint { display: flex; gap: 8px; align-items: flex-start; padding-top: 8px; font-size: 0.9em; color: var(--secondary-text-color); }
      .hint ha-icon { flex: none; --mdc-icon-size: 18px; }
    `;
  }
}

/* ==========================================================================
   HOME ASSISTANT REGISTRATION
   ========================================================================== */
for (const [name, element] of [
  ['ha-plooum-vacuum-map', HaPlooumVacuumMap], ['ha-plooum-vacuum-dialog', HaPlooumVacuumDialog],
  ['ha-plooum-vacuum-card', HaPlooumVacuumCard], ['ha-plooum-vacuum-card-editor', HaPlooumVacuumCardEditor],
]) {
  if (!customElements.get(name)) customElements.define(name, element);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === 'ha-plooum-vacuum-card')) {
  window.customCards.push({
    type: 'ha-plooum-vacuum-card',
    name: 'Ha Plooum Vacuum Card',
    description: 'Live map, rooms, zones and planned cleanings of an Ultenic D10 robot (needs the Plooum Vacuum integration).',
    preview: true,
  });
}
