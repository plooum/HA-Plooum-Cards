import { LitElement, html, css, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";

const CARD_VERSION = '1.4.0';

const DAY_SECONDS = 86400;

// File name / folder name formats. A pattern holds {start:FMT} (required) and {end:FMT}; the rest is
// literal. FMT tokens: X (Unix s), x (Unix ms), YYYY MM DD HH mm ss. The extension is ignored.
const FMT_TOKEN_RE = /X|x|YYYY|MM|DD|HH|mm|ss/g;
const FMT_DIGITS = { X: '\\d{9,11}', x: '\\d{12,14}', YYYY: '\\d{4}', MM: '\\d{2}', DD: '\\d{2}', HH: '\\d{2}', mm: '\\d{2}', ss: '\\d{2}' };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const DEFAULT_FILE_FORMAT = 'auto';
const DEFAULT_FOLDER_FORMAT = 'YYYY-MM-DD';
// The last one is a Plooum CamRecorder photo (<HH-MM-SS>.jpg in a day folder).
const AUTO_FORMATS = ['{start:HH:mm:ss}-{end:HH:mm:ss}', '{start:X}-{end:X}', '{start:HH-mm-ss}'];

// Plooum CamRecorder layout: <root>/<camera>/photos|videos/<day folder>/<file>.
const CAMRECORDER_KINDS = { photos: 'photo', videos: 'video' };
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp)$/i;

// 'photo' for a still image, 'video' otherwise (a media browser item).
const kindOf = (item) => (item.media_class === 'image' || String(item.media_content_type || '').startsWith('image/')
  || IMAGE_EXT_RE.test(String(item.title || '')) ? 'photo' : 'video');

// Pattern -> { re, groups: [{ role: 'start' | 'end', tok }] } (throws on an invalid pattern).
function compileFormat(pattern) {
  const groups = [];
  const seen = new Set();
  let src = '';
  let last = 0;
  const place = /\{(start|end):([^{}]*)\}/g;
  const literal = (s) => {
    if (/[{}]/.test(s)) throw new Error(`Invalid format "${pattern}": unknown placeholder (use {start:FMT} and {end:FMT})`);
    return escapeRe(s);
  };
  let m;
  while ((m = place.exec(pattern))) {
    src += literal(pattern.slice(last, m.index));
    last = m.index + m[0].length;
    const role = m[1];
    if (seen.has(role)) throw new Error(`Invalid format "${pattern}": {${role}:…} appears twice`);
    seen.add(role);
    let pos = 0;
    let tok;
    FMT_TOKEN_RE.lastIndex = 0;
    while ((tok = FMT_TOKEN_RE.exec(m[2]))) {
      const lit = m[2].slice(pos, tok.index);
      if (/[A-Za-z]/.test(lit)) throw new Error(`Invalid format "${pattern}": unknown token "${lit}" (use X x YYYY MM DD HH mm ss)`);
      src += escapeRe(lit) + `(${FMT_DIGITS[tok[0]]})`;
      groups.push({ role, tok: tok[0] });
      pos = tok.index + tok[0].length;
    }
    const rest = m[2].slice(pos);
    if (/[A-Za-z]/.test(rest)) throw new Error(`Invalid format "${pattern}": unknown token "${rest}" (use X x YYYY MM DD HH mm ss)`);
    src += escapeRe(rest);
    if (!groups.some((g) => g.role === role)) throw new Error(`Invalid format "${pattern}": {${role}:…} has no token`);
  }
  src += literal(pattern.slice(last));
  if (!seen.has('start')) throw new Error(`Invalid format "${pattern}": {start:FMT} is required`);
  return { re: new RegExp(`^${src}(?:\\.[A-Za-z0-9]+)?$`), groups };
}

// Filename format option -> list of compiled patterns ('' / 'auto' = both built-in ones).
function compileFileFormats(format) {
  const f = String(format || '').trim();
  return (!f || f === DEFAULT_FILE_FORMAT ? AUTO_FORMATS : [f]).map(compileFormat);
}

// Day folder format option -> compiled pattern (must give the year, month and day).
function compileFolderFormat(format) {
  const f = String(format || '').trim() || DEFAULT_FOLDER_FORMAT;
  const c = compileFormat(`{start:${f}}`);
  const toks = c.groups.map((g) => g.tok);
  if (!['YYYY', 'MM', 'DD'].every((t) => toks.includes(t))) throw new Error(`Invalid folder_format "${f}": YYYY, MM and DD are required`);
  return c;
}

// Values captured for one role: { epoch } (seconds) or { date?, secs } of a wall clock.
function readRole(match, groups, role) {
  const f = {};
  groups.forEach((g, i) => { if (g.role === role) f[g.tok] = match[i + 1]; });
  if (f.X !== undefined) return { epoch: +f.X };
  if (f.x !== undefined) return { epoch: Math.floor(+f.x / 1000) };
  const n = (k) => (f[k] === undefined ? 0 : +f[k]);
  return {
    date: f.YYYY !== undefined && f.MM !== undefined && f.DD !== undefined ? `${f.YYYY}-${f.MM}-${f.DD}` : null,
    secs: n('HH') * 3600 + n('mm') * 60 + n('ss'),
  };
}

const pad2 = (n) => String(n).padStart(2, '0');
const hmsOf = (secs) => `${pad2(Math.floor(secs / 3600) % 24)}:${pad2(Math.floor(secs / 60) % 60)}:${pad2(secs % 60)}`;

function dayDiff(a, b) { // whole days from date a to date b ("YYYY-MM-DD")
  return Math.round((Date.parse(b) - Date.parse(a)) / (DAY_SECONDS * 1000));
}

// Unix seconds -> { date, secs } on the wall clock of `timeZone` (undefined = browser).
function localClock(t, timeZone) {
  const opts = { hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' };
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat('en-CA', { ...opts, timeZone });
  } catch (err) {
    fmt = new Intl.DateTimeFormat('en-CA', opts);
  }
  const o = {};
  for (const p of fmt.formatToParts(new Date(t * 1000))) o[p.type] = p.value;
  const hh = o.hour === '24' ? '00' : o.hour;
  return { date: `${o.year}-${o.month}-${o.day}`, secs: +hh * 3600 + +o.minute * 60 + +o.second };
}
/* ==========================================================================
   LANGUAGES: English, French when Home Assistant's language is French
   ========================================================================== */

// English text -> French. A missing key shows the English text.
const FR = {
  "This video can't be played": 'Cette vidéo ne peut pas être lue',
  "This photo can't be shown": 'Cette photo ne peut pas être affichée',
  'Photos': 'Photos',
  'Videos': 'Vidéos',
  'Photo': 'Photo',
  'Video': 'Vidéo',
  'Download': 'Télécharger',
  'Delete': 'Supprimer',
  'Cancel': 'Annuler',
  'Delete this photo ({label})? It cannot be undone.': 'Supprimer cette photo ({label}) ? Ce sera définitif.',
  'Delete this video ({label})? It cannot be undone.': 'Supprimer cette vidéo ({label}) ? Ce sera définitif.',
  'Photo deleted': 'Photo supprimée',
  'Video deleted': 'Vidéo supprimée',
  'Delete failed: {error}': 'Échec de la suppression : {error}',
  'Download failed: {error}': 'Échec du téléchargement : {error}',
  'Show the download button': 'Afficher le bouton de téléchargement',
  'Show the delete button (administrators only)': 'Afficher le bouton de suppression (administrateurs seulement)',
  'Loading…': 'Chargement…',
  'Could not browse the recordings: {error}': 'Impossible de parcourir les enregistrements : {error}',
  'No recordings': 'Aucun enregistrement',
  'Today': "Aujourd'hui",
  'Previous day': 'Jour précédent',
  'Next day': 'Jour suivant',
  'Media source folder (media-source://…)': 'Dossier de la source média (media-source://…)',
  'File name format (blank = auto)': 'Format des noms de fichier (vide = auto)',
  'Day folder format': 'Format des dossiers de jour',
  'Play the selected clip when the card opens': "Lire la vidéo sélectionnée à l'ouverture de la carte",
  'Muted': 'Son coupé',
  'Show the 24 h timeline': 'Afficher la frise de 24 h',
  'Thumbnail width': 'Largeur des vignettes',
  'Timeline color': 'Couleur de la frise',
  'Use theme accent color': "Utiliser la couleur d'accent du thème",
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

const MAX_THUMB_JOBS = 2;
const THUMB_TIMEOUT_MS = 15000;

/* ==========================================================================
   MAIN CARD : ha-plooum-gallery-card
   ========================================================================== */
class HaPlooumGalleryCard extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      config: { type: Object },
      _days: { state: true },       // [{ date, id }] ascending, null until loaded
      _dayIdx: { state: true },     // index in _days of the displayed day
      _clips: { state: true },      // clips of the displayed day, ascending
      _sel: { state: true },        // selected clip
      _src: { state: true },        // playable URL of the selected clip
      _playError: { state: true },
      _prevIdx: { state: true },    // nearest earlier / later day with videos, -1 = none
      _nextIdx: { state: true },
      _loading: { state: true },
      _error: { state: true },
      _thumbs: { state: true },     // media_content_id -> data URL
      _cams: { state: true },       // CamRecorder cameras [{ key, name }] by name, null for a plain folder
      _hidden: { state: true },     // filters turned off: 'cam:<key>', 'kind:photo', 'kind:video'
      _notice: { state: true },     // short message over the player (download / delete result)
    };
  }

  static getConfigElement() {
    return document.createElement("ha-plooum-gallery-card-editor");
  }

  static getStubConfig() {
    return { media_source: 'media-source://media_source/local' };
  }

  // Parses a clip name with a `filename_format` option ('' / 'auto' = both built-in formats; a compiled
  // list from compileFileFormats is accepted too). Unix times are read in `timeZone` (undefined =
  // browser), wall-clock tokens as they are. Returns { start, end (seconds since midnight, may pass
  // 86400), label, time, date } (date = day of the start, null when the name does not give it), or null
  // when the title is not a clip name.
  static parseClip(title, timeZone, format) {
    const name = String(title || '').trim();
    const formats = Array.isArray(format) ? format : compileFileFormats(format);
    for (const { re, groups } of formats) {
      const m = re.exec(name);
      if (!m) continue;
      const s = readRole(m, groups, 'start');
      const e = groups.some((g) => g.role === 'end') ? readRole(m, groups, 'end') : null;
      let date;
      let start;
      let end;
      let startLabel;
      let endLabel;
      if (s.epoch !== undefined) {
        const a = localClock(s.epoch, timeZone);
        const dur = e ? Math.max((e.epoch !== undefined ? e.epoch : s.epoch) - s.epoch, 0) : 0;
        ({ date, secs: start } = a);
        end = start + dur;
        startLabel = hmsOf(start);
        endLabel = hmsOf(localClock(s.epoch + dur, timeZone).secs);
      } else {
        ({ date, secs: start } = s);
        end = e ? (e.epoch !== undefined ? localClock(e.epoch, timeZone).secs : e.secs + (e.date && date ? dayDiff(date, e.date) * DAY_SECONDS : 0)) : start;
        end = Math.max(end, start);
        startLabel = hmsOf(start);
        endLabel = hmsOf(end);
      }
      return { start, end, label: e ? `${startLabel} – ${endLabel}` : startLabel, time: startLabel.slice(0, 5), date };
    }
    return null;
  }

  // Day of a folder name given the `folder_format` option (compiled by compileFolderFormat), or null.
  static parseFolder(title, compiled) {
    const m = compiled.re.exec(String(title || '').trim());
    return m ? readRole(m, compiled.groups, 'start').date : null;
  }

  // Time zone clip names are read in: HA's when the user's profile follows the server, else the browser's.
  _timeZone() {
    return this.hass?.locale?.time_zone === 'server' ? this.hass?.config?.time_zone : undefined;
  }

  constructor() {
    super();
    this._days = null;
    this._dayIdx = -1;
    this._clips = [];
    this._sel = null;
    this._src = null;
    this._playError = false;
    this._prevIdx = -1;
    this._nextIdx = -1;
    this._loading = true;
    this._error = null;
    this._thumbs = {};
    this._cams = null;
    this._hidden = new Set();
    this._dayCache = new Map();   // date -> clips
    this._thumbCache = new Map(); // media_content_id -> data URL | false (failed)
    this._thumbQueue = [];
    this._thumbActive = 0;
    this._nav = 0;                // navigation token: a stale async result is dropped
    this._started = false;
    this._firstOpen = true;
  }

  setConfig(config) {
    if (!config || !config.media_source) {
      throw new Error('media_source is required');
    }
    const fileFormats = compileFileFormats(config.filename_format);
    const folderFormat = compileFolderFormat(config.folder_format);
    const first = !this.config;
    const changed = this.config && ['media_source', 'filename_format', 'folder_format'].some((k) => this.config[k] !== config[k]);
    this._fileFormats = fileFormats;
    this._folderFormat = folderFormat;
    this.config = { autoplay: false, muted: true, thumb_size: 140, show_timeline: true, show_download: true, show_delete: true, ...config };
    if (changed) {
      this._hidden = new Set();
      this._dayCache.clear();
      this._started = false;
      this._firstOpen = true;
    }
    if (!first && changed && this.hass) this._start();
  }

  getCardSize() {
    return 6;
  }

  connectedCallback() {
    super.connectedCallback();
    console.info(
      `%c HA-PLOOUM-GALLERY-CARD %c ${CARD_VERSION} `,
      'color: white; background: #e53935; font-weight: 700;',
      'color: #e53935; background: white; font-weight: 700;'
    );
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._io?.disconnect();
    this._io = null;
    clearTimeout(this._noticeTimer);
    this._confirmOverlay?.close();
  }

  updated(changed) {
    if (changed.has('hass') && this.hass && !this._started && this.config) this._start();
    this._observeThumbs();
  }

  /* ---------- media browsing ---------- */

  _browse(id) {
    return this.hass.callWS({ type: 'media_source/browse_media', media_content_id: id });
  }

  // Display name of a CamRecorder camera folder: its camera entity's name, else the folder name.
  _camName(key) {
    const st = this.hass?.states?.[`camera.${key}`];
    return st?.attributes?.friendly_name || key.replace(/_/g, ' ');
  }

  // Sorts the children of a folder that holds day folders (and flat files) into `entry(date)`.
  // `cam` / `kind` tag what comes from a CamRecorder camera folder (null for a plain folder).
  _collect(children, entry, cam, kind) {
    const tz = this._timeZone();
    for (const c of children || []) {
      const title = String(c.title || '').trim();
      const folderDate = c.can_play ? null : HaPlooumGalleryCard.parseFolder(title, this._folderFormat);
      if (folderDate) {
        entry(folderDate).sources.push({ id: c.media_content_id, cam, kind });
      } else if (c.can_play) {
        const p = HaPlooumGalleryCard.parseClip(title, tz, this._fileFormats);
        if (p?.date) entry(p.date).flat.push({ id: c.media_content_id, ...p, file: title, cam, kind: kind || kindOf(c) });
      }
    }
  }

  // The cameras of a Plooum CamRecorder folder: [{ key, folders: [{ id, kind }] }], empty when the
  // folder is not laid out that way.
  async _camRecorderCams(root) {
    const dirs = (root.children || []).filter((c) => c.can_expand && !c.can_play);
    const cams = await Promise.all(dirs.map(async (d) => {
      const res = await this._browse(d.media_content_id).catch(() => ({ children: [] }));
      const folders = (res.children || [])
        .filter((c) => c.can_expand && CAMRECORDER_KINDS[String(c.title || '').trim().toLowerCase()])
        .map((c) => ({ id: c.media_content_id, kind: CAMRECORDER_KINDS[String(c.title).trim().toLowerCase()] }));
      return { key: String(d.title || '').trim(), folders };
    }));
    return cams.filter((c) => c.folders.length);
  }

  // Loads the day list, then opens the most recent day that has recordings.
  async _start() {
    this._started = true;
    const nav = ++this._nav;
    this._loading = true;
    this._error = null;
    try {
      const root = await this._browse(this.config.media_source);
      if (nav !== this._nav) return;
      const byDate = new Map();
      const entry = (date) => {
        if (!byDate.has(date)) byDate.set(date, { date, sources: [], flat: [] });
        return byDate.get(date);
      };
      this._collect(root.children, entry, null, null);
      // Nothing dated at the top: maybe a Plooum CamRecorder folder (one folder per camera).
      let cams = null;
      if (!byDate.size) {
        const found = await this._camRecorderCams(root);
        if (nav !== this._nav) return;
        if (found.length) {
          const lists = await Promise.all(found.flatMap((cam) => cam.folders.map(async (f) => ({
            cam: cam.key, kind: f.kind, res: await this._browse(f.id).catch(() => ({ children: [] })),
          }))));
          if (nav !== this._nav) return;
          for (const { cam, kind, res } of lists) this._collect(res.children, entry, cam, kind);
          cams = found.map((c) => ({ key: c.key, name: this._camName(c.key) }))
            .sort((a, b) => a.name.localeCompare(b.name));
        }
      }
      this._cams = cams;
      this._days = [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
      const idx = await this._scan(this._days.length, -1);
      if (nav !== this._nav) return;
      if (idx < 0) {
        this._dayIdx = -1;
        this._clips = [];
        this._sel = null;
        this._src = null;
        this._prevIdx = this._nextIdx = -1;
      } else {
        await this._showDay(idx, nav);
      }
    } catch (e) {
      if (nav === this._nav) this._error = e?.message || String(e);
    }
    if (nav === this._nav) this._loading = false;
  }

  // Clips of a day (cached).
  async _dayClips(idx) {
    const day = this._days[idx];
    if (this._dayCache.has(day.date)) return this._dayCache.get(day.date);
    const tz = this._timeZone();
    const lists = await Promise.all(day.sources.map(async (s) => ({ s, res: await this._browse(s.id) })));
    const clips = lists
      .flatMap(({ s, res }) => (res.children || [])
        .filter((c) => c.can_play)
        .map((c) => ({ c, p: HaPlooumGalleryCard.parseClip(c.title, tz, this._fileFormats) }))
        .filter((x) => x.p)
        .map((x) => ({ id: x.c.media_content_id, ...x.p, file: x.c.title, cam: s.cam, kind: s.kind || kindOf(x.c) })))
      .concat(day.flat)
      .map((c) => ({ ...c, day: day.date }))
      .sort((a, b) => a.start - b.start || a.end - b.end);
    this._dayCache.set(day.date, clips);
    return clips;
  }

  // Nearest day with videos from `from` (excluded) in direction dir (-1 earlier, +1 later), or -1.
  async _scan(from, dir) {
    for (let i = from + dir; i >= 0 && i < this._days.length; i += dir) {
      if ((await this._dayClips(i)).length) return i;
    }
    return -1;
  }

  async _showDay(idx, nav = ++this._nav) {
    const clips = await this._dayClips(idx);
    if (nav !== this._nav) return;
    this._dayIdx = idx;
    this._clips = clips;
    this._thumbQueue = [];
    if (typeof IntersectionObserver === 'undefined') this._queueThumbs();
    const play = this._firstOpen ? this.config.autoplay : false;
    this._firstOpen = false;
    this._select(clips[clips.length - 1], play);
    const [prev, next] = await Promise.all([this._scan(idx, -1), this._scan(idx, 1)]);
    if (nav !== this._nav) return;
    this._prevIdx = prev;
    this._nextIdx = next;
  }

  async _go(idx) {
    if (idx < 0) return;
    this._error = null;
    try {
      await this._showDay(idx);
    } catch (e) {
      this._error = e?.message || String(e);
    }
  }

  async _today() {
    this._started = true;
    this._firstOpen = false;
    this._dayCache.clear();
    await this._start();
  }

  /* ---------- playback ---------- */

  // The signed URL expires: it is resolved when the clip is selected.
  async _select(clip, play = true) {
    this._sel = clip || null;
    this._playError = false;
    this._src = null;
    if (!clip) return;
    const token = (this._selToken = (this._selToken || 0) + 1);
    try {
      const res = await this.hass.callWS({ type: 'media_source/resolve_media', media_content_id: clip.id });
      if (token !== this._selToken) return;
      this._src = this.hass.hassUrl ? this.hass.hassUrl(res.url) : res.url;
      if (play) {
        await this.updateComplete;
        this.renderRoot.querySelector('video')?.play?.().catch(() => {});
      }
    } catch (e) {
      if (token === this._selToken) this._playError = true;
    }
  }

  /* ---------- download / delete ---------- */

  // Name of a downloaded file: <camera>_<YYYY-MM-DD>_<HH-MM-SS>.<ext> (no camera for a plain folder).
  static downloadName(clip) {
    const ext = (String(clip.file || clip.id).match(/\.([A-Za-z0-9]+)$/) || [])[1] || (clip.kind === 'photo' ? 'jpg' : 'mp4');
    const time = String(clip.label || '').slice(0, 8).replace(/:/g, '-');
    return [clip.cam, clip.day || clip.date, time].filter(Boolean).join('_') + `.${ext}`;
  }

  _notify(text) {
    this._notice = text;
    clearTimeout(this._noticeTimer);
    this._noticeTimer = setTimeout(() => { this._notice = null; }, 4000);
  }

  // The file itself, through a signed URL (no login header needed: works in the companion app too).
  async _download(clip) {
    if (!clip) return;
    try {
      const res = await this.hass.callWS({ type: 'media_source/resolve_media', media_content_id: clip.id });
      const a = document.createElement('a');
      a.href = this.hass.hassUrl ? this.hass.hassUrl(res.url) : res.url;
      a.download = HaPlooumGalleryCard.downloadName(clip);
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (e) {
      this._notify(t('Download failed: {error}', { error: e?.message || e }));
    }
  }

  _canDelete() {
    return this.config.show_delete !== false && !!this.hass?.user?.is_admin;
  }

  // Asks first, in a dialog over the page (a browser confirm() does nothing in the companion app).
  _askDelete(clip) {
    if (!clip || this._confirmOverlay) return;
    const openedAt = Date.now();
    const overlay = document.createElement('div');
    overlay.className = 'plooum-gallery-confirm';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;'
      + 'background:rgba(0,0,0,0.5);padding:16px;box-sizing:border-box;';
    const dialog = document.createElement('div');
    dialog.style.cssText = 'background:var(--card-background-color,#fff);color:var(--primary-text-color,#000);'
      + 'border-radius:var(--ha-card-border-radius,16px);padding:20px 20px 12px;max-width:400px;width:100%;'
      + 'box-sizing:border-box;box-shadow:0 8px 32px rgba(0,0,0,0.4);font-family:inherit;';
    const text = document.createElement('div');
    text.textContent = t(clip.kind === 'photo' ? 'Delete this photo ({label})? It cannot be undone.' : 'Delete this video ({label})? It cannot be undone.', { label: clip.label });
    text.style.cssText = 'font-size:16px;line-height:1.4;margin-bottom:16px;';
    const buttons = document.createElement('div');
    buttons.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;';
    const button = (label, color) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = `background:transparent;border:none;cursor:pointer;padding:10px 16px;border-radius:8px;font-size:14px;font-weight:500;text-transform:uppercase;color:${color};`;
      return b;
    };
    const cancel = button(t('Cancel'), 'var(--secondary-text-color,#727272)');
    const ok = button(t('Delete'), 'var(--error-color,#db4437)');
    ok.className = 'delete';
    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      this._confirmOverlay = null;
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    // Ignore a click right after opening (the ghost click of the touch that opened it).
    const guarded = (fn) => (e) => { e.stopPropagation(); if (Date.now() - openedAt >= 350) fn(); };
    cancel.addEventListener('click', guarded(close));
    ok.addEventListener('click', guarded(() => { close(); this._delete(clip); }));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) guarded(close)(e); });
    buttons.append(cancel, ok);
    dialog.append(text, buttons);
    overlay.append(dialog);
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(overlay);
    this._confirmOverlay = { close };
  }

  async _delete(clip) {
    try {
      await this.hass.callWS({ type: 'media_source/local_source/remove', media_content_id: clip.id });
    } catch (e) {
      this._notify(t('Delete failed: {error}', { error: e?.message || e }));
      return;
    }
    this._notify(t(clip.kind === 'photo' ? 'Photo deleted' : 'Video deleted'));
    const i = this._clips.indexOf(clip);
    const clips = this._clips.filter((c) => c !== clip);
    this._thumbCache.delete(clip.id);
    if (!clips.length) {
      // The day is empty now: back to the list of days.
      this._dayCache.clear();
      this._firstOpen = false;
      await this._start();
      return;
    }
    this._clips = clips;
    this._dayCache.set(clip.day, clips);
    if (this._sel === clip) this._select(clips[Math.max(i - 1, 0)], false);
  }

  /* ---------- thumbnails ---------- */

  // Thumbnails are made when they come near the screen (all at once without IntersectionObserver).
  _observeThumbs() {
    if (typeof IntersectionObserver === 'undefined') return;
    if (!this._io) {
      this._observed = new WeakSet();
      this._io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          this._io.unobserve(e.target);
          const clip = this._clips.find((c) => c.id === e.target.dataset.id);
          if (clip && !this._thumbCache.has(clip.id) && !this._thumbQueue.includes(clip)) this._thumbQueue.push(clip);
        }
        this._pumpThumbs();
      }, { rootMargin: '200px' });
    }
    for (const el of this.renderRoot.querySelectorAll('.thumb[data-id]')) {
      if (this._observed.has(el) || this._thumbCache.has(el.dataset.id)) continue;
      this._observed.add(el);
      this._io.observe(el);
    }
  }

  _queueThumbs() {
    for (const clip of [...this._clips].reverse()) {
      if (!this._thumbCache.has(clip.id) && !this._thumbQueue.includes(clip)) this._thumbQueue.push(clip);
    }
    this._pumpThumbs();
  }

  _pumpThumbs() {
    while (this._thumbActive < MAX_THUMB_JOBS && this._thumbQueue.length) {
      const clip = this._thumbQueue.shift();
      if (this._thumbCache.has(clip.id)) continue;
      this._thumbActive++;
      this._extract(clip)
        .catch(() => false)
        .then((url) => {
          this._thumbCache.set(clip.id, url);
          if (url) this._thumbs = { ...this._thumbs, [clip.id]: url };
          this._thumbActive--;
          this._pumpThumbs();
        });
    }
  }

  // A small copy of the photo, or a frame of the clip, drawn in a canvas off screen.
  async _extract(clip) {
    const res = await this.hass.callWS({ type: 'media_source/resolve_media', media_content_id: clip.id });
    const url = this.hass.hassUrl ? this.hass.hassUrl(res.url) : res.url;
    const draw = (src, w, h) => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = Math.round(320 * ((h || 9) / (w || 16)));
      canvas.getContext('2d').drawImage(src, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.7);
    };
    if (clip.kind === 'photo') {
      return new Promise((resolve, reject) => {
        const img = new Image();
        const timer = setTimeout(() => { img.src = ''; reject(new Error('timeout')); }, THUMB_TIMEOUT_MS);
        img.onload = () => {
          clearTimeout(timer);
          try { resolve(draw(img, img.naturalWidth, img.naturalHeight)); } catch (e) { reject(e); }
        };
        img.onerror = () => { clearTimeout(timer); reject(new Error('image error')); };
        img.src = url;
      });
    }
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      let done = false;
      const finish = (fn, val) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        v.removeAttribute('src');
        v.load();
        fn(val);
      };
      const timer = setTimeout(() => finish(reject, new Error('timeout')), THUMB_TIMEOUT_MS);
      v.muted = true;
      v.preload = 'metadata';
      v.addEventListener('error', () => finish(reject, new Error('video error')));
      v.addEventListener('loadedmetadata', () => {
        const d = Number.isFinite(v.duration) ? v.duration : 2;
        v.currentTime = Math.min(1, d / 2);
      });
      v.addEventListener('seeked', () => {
        try {
          finish(resolve, draw(v, v.videoWidth, v.videoHeight));
        } catch (e) {
          finish(reject, e);
        }
      });
      v.src = url;
    });
  }

  /* ---------- rendering ---------- */

  _dayLabel() {
    const date = this._days?.[this._dayIdx]?.date;
    if (!date) return '';
    const [y, m, d] = date.split('-').map(Number);
    try {
      return new Date(y, m - 1, d).toLocaleDateString(this.hass?.locale?.language || undefined, { day: 'numeric', month: 'long' });
    } catch (e) {
      return date;
    }
  }

  // Clips the filters let through.
  _visible() {
    return this._clips.filter((c) => !this._hidden.has(`kind:${c.kind}`) && !(c.cam && this._hidden.has(`cam:${c.cam}`)));
  }

  // One group per camera that has recordings this day (a single unnamed group for a plain folder).
  _groups(clips) {
    if (!this._cams) return [{ key: null, name: null, clips }];
    return this._cams
      .map((cam) => ({ ...cam, clips: clips.filter((c) => c.cam === cam.key) }))
      .filter((g) => g.clips.length);
  }

  _toggle(filter) {
    const hidden = new Set(this._hidden);
    if (hidden.has(filter)) hidden.delete(filter);
    else hidden.add(filter);
    this._hidden = hidden;
  }

  // Filter chips: the cameras (when several have recordings this day), photos / videos (when both).
  _renderFilters() {
    const kinds = new Set(this._clips.map((c) => c.kind));
    const cams = this._cams ? this._cams.filter((cam) => this._clips.some((c) => c.cam === cam.key)) : [];
    if (cams.length < 2 && kinds.size < 2) return nothing;
    const chip = (filter, label, icon) => {
      const on = !this._hidden.has(filter);
      return html`<button class="chip ${on ? 'on' : ''}" data-filter=${filter} aria-pressed=${on ? 'true' : 'false'}
          @click=${() => this._toggle(filter)}>${icon ? html`<ha-icon icon=${icon}></ha-icon>` : nothing}${label}</button>`;
    };
    return html`
      <div class="filters">
        ${cams.length > 1 ? cams.map((cam) => chip(`cam:${cam.key}`, cam.name)) : nothing}
        ${kinds.size > 1 ? html`
          ${chip('kind:photo', t('Photos'), 'mdi:camera')}
          ${chip('kind:video', t('Videos'), 'mdi:video')}
        ` : nothing}
      </div>
    `;
  }

  _renderTimeline(groups) {
    if (!this.config.show_timeline || !groups.length) return nothing;
    return html`
      <div class="timeline">
        ${groups.map((g) => html`
          ${g.name ? html`<div class="lane-name">${g.name}</div>` : nothing}
          <div class="track" data-cam=${g.key || ''}>
            ${g.clips.map((c) => html`
              <div class="seg ${c.kind === 'photo' ? 'photo' : ''} ${this._sel === c ? 'sel' : ''}"
                   style="left: ${(c.start / DAY_SECONDS) * 100}%; width: ${((Math.min(c.end, DAY_SECONDS) - c.start) / DAY_SECONDS) * 100}%"
                   title=${c.label}
                   @click=${() => this._select(c)}></div>
            `)}
          </div>
        `)}
        <div class="ticks">
          ${[0, 6, 12, 18, 24].map((h) => html`<span style="left: ${(h / 24) * 100}%">${String(h).padStart(2, '0')}h</span>`)}
        </div>
      </div>
    `;
  }

  _renderPlayer() {
    const photo = this._sel?.kind === 'photo';
    let player;
    if (this._playError) player = html`<div class="player msg">${t(photo ? "This photo can't be shown" : "This video can't be played")}</div>`;
    else if (!this._src) player = html`<div class="player msg">${this._sel ? t('Loading…') : ''}</div>`;
    else if (photo) player = html`<img class="player photo" src=${this._src} alt=${this._sel.label} @error=${() => { this._playError = true; }} />`;
    else {
      player = html`<video class="player" controls playsinline
        .muted=${this.config.muted}
        src=${this._src}
        @error=${() => { this._playError = true; }}></video>`;
    }
    const cam = this._sel?.cam && this._cams?.find((c) => c.key === this._sel.cam);
    const sel = this._sel;
    const download = sel && this.config.show_download !== false;
    const del = sel && this._canDelete();
    return html`
      <div class="stage">
        ${player}
        ${cam ? html`<div class="caption">${cam.name} · ${sel.label}</div>` : nothing}
        ${download || del ? html`
          <div class="actions">
            ${download ? html`<button class="act download" title=${t('Download')} aria-label=${t('Download')}
                @click=${() => this._download(sel)}><ha-icon icon="mdi:download"></ha-icon></button>` : nothing}
            ${del ? html`<button class="act delete" title=${t('Delete')} aria-label=${t('Delete')}
                @click=${() => this._askDelete(sel)}><ha-icon icon="mdi:delete"></ha-icon></button>` : nothing}
          </div>
        ` : nothing}
        ${this._notice ? html`<div class="notice">${this._notice}</div>` : nothing}
      </div>
    `;
  }

  _renderThumbs(clips, mixed) {
    return html`
      <div class="grid" style="--thumb: ${Number(this.config.thumb_size) || 140}px">
        ${repeat([...clips].reverse(), (c) => c.id, (c) => html`
          <button class="thumb ${this._sel === c ? 'sel' : ''} ${c.kind}" data-id=${c.id} title=${c.label}
                  aria-label=${`${t(c.kind === 'photo' ? 'Photo' : 'Video')} ${c.label}`}
                  @click=${() => this._select(c)}
                  style=${this._thumbs[c.id] ? `background-image: url(${this._thumbs[c.id]})` : ''}>
            <span class="time">${mixed || c.kind === 'photo' ? html`<ha-icon icon=${c.kind === 'photo' ? 'mdi:camera' : 'mdi:video'}></ha-icon>` : nothing}${c.time}</span>
          </button>
        `)}
      </div>
    `;
  }

  render() {
    if (!this.config) return nothing;
    setLanguage(this.hass);
    const empty = this._days && this._dayIdx < 0 && !this._loading && !this._error;
    const groups = this._dayIdx >= 0 ? this._groups(this._visible()) : [];
    const mixed = new Set(this._clips.map((c) => c.kind)).size > 1;
    return html`
      <ha-card style="--tl-color: ${this.config.timeline_color || 'var(--accent-color)'}">
        ${this._error ? html`<div class="msg err">${t('Could not browse the recordings: {error}', { error: this._error })}</div>` : nothing}
        ${this._loading && this._dayIdx < 0 ? html`<div class="msg">${t('Loading…')}</div>` : nothing}
        ${empty ? html`<div class="msg">${t('No recordings')}</div>` : nothing}
        ${this._dayIdx >= 0 ? html`
          ${this._renderPlayer()}
          <div class="bar">
            <button class="today" @click=${() => this._today()}>${t('Today')}</button>
            <span class="spacer"></span>
            <button class="prev" ?disabled=${this._prevIdx < 0} @click=${() => this._go(this._prevIdx)} aria-label=${t('Previous day')}>‹</button>
            <span class="date">${this._dayLabel()}</span>
            <button class="next" ?disabled=${this._nextIdx < 0} @click=${() => this._go(this._nextIdx)} aria-label=${t('Next day')}>›</button>
          </div>
          ${this._renderFilters()}
          ${this._renderTimeline(groups)}
          ${groups.map((g) => html`
            <div class="group" data-cam=${g.key || ''}>
              ${g.name ? html`<div class="group-name">${g.name} <span class="count">${g.clips.length}</span></div>` : nothing}
              ${this._renderThumbs(g.clips, mixed)}
            </div>
          `)}
        ` : nothing}
      </ha-card>
    `;
  }

  static get styles() {
    return css`
      ha-card { padding: 12px; overflow: hidden; }
      .msg { padding: 16px; text-align: center; color: var(--secondary-text-color); }
      .msg.err { color: var(--error-color); }
      .player { display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; border-radius: 8px; }
      .player.msg { display: flex; align-items: center; justify-content: center; color: #ccc; }
      .player.photo { object-fit: contain; }
      .actions { position: absolute; top: 8px; right: 8px; display: flex; gap: 6px; }
      .act {
        display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0;
        border-radius: 50%; color: #fff; background: rgba(0, 0, 0, 0.55);
      }
      .act:hover { background: rgba(0, 0, 0, 0.75); }
      .act.delete:hover { color: var(--error-color, #db4437); }
      .act ha-icon { --mdc-icon-size: 20px; }
      .notice {
        position: absolute; left: 50%; bottom: 56px; transform: translateX(-50%); max-width: calc(100% - 32px);
        padding: 6px 12px; border-radius: 8px; font-size: 0.9em; color: #fff; background: rgba(0, 0, 0, 0.75); pointer-events: none;
      }
      .stage { position: relative; }
      .caption {
        position: absolute; top: 8px; left: 8px; max-width: calc(100% - 104px); padding: 2px 8px;
        border-radius: 6px; font-size: 0.85em; color: #fff; background: rgba(0, 0, 0, 0.55);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none;
      }
      .filters { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px; }
      .chip {
        display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 16px;
        font-size: 0.85em; opacity: 0.5; border: 1px solid var(--divider-color);
      }
      .chip.on { opacity: 1; border-color: var(--tl-color); }
      .chip ha-icon { --mdc-icon-size: 16px; }
      .lane-name { font-size: 0.75em; color: var(--secondary-text-color); padding: 4px 0 2px; }
      .group-name { font-weight: 500; padding: 12px 0 0; }
      .group-name .count { font-weight: normal; font-size: 0.85em; color: var(--secondary-text-color); }
      .bar { display: flex; align-items: center; gap: 4px; padding: 10px 0 6px; }
      .spacer { flex: 1; }
      .date { min-width: 7em; text-align: center; font-weight: 500; }
      button {
        font: inherit; cursor: pointer; color: var(--primary-text-color);
        background: var(--secondary-background-color); border: none; border-radius: 8px; padding: 6px 12px;
      }
      button:disabled { opacity: 0.4; cursor: default; }
      .prev, .next { padding: 6px 12px; font-size: 1.2em; line-height: 1; }
      .timeline { padding: 6px 0 4px; }
      .track {
        position: relative; height: 18px; border-radius: 6px;
        background: var(--secondary-background-color);
        background-image: repeating-linear-gradient(to right, transparent 0 calc(25% - 1px), var(--divider-color) calc(25% - 1px) 25%);
      }
      .seg {
        position: absolute; top: 2px; bottom: 2px; min-width: 4px; border-radius: 3px;
        background: var(--tl-color); opacity: 0.45; cursor: pointer;
      }
      .seg.sel { opacity: 1; }
      .seg.photo { top: 4px; bottom: 4px; min-width: 10px; border-radius: 50%; transform: translateX(-50%); }
      .ticks { position: relative; height: 1.2em; font-size: 0.75em; color: var(--secondary-text-color); }
      .ticks span { position: absolute; transform: translateX(-50%); }
      .ticks span:first-child { transform: none; }
      .ticks span:last-child { transform: translateX(-100%); }
      .grid { display: grid; grid-template-columns: repeat(auto-fill, var(--thumb)); gap: 8px; padding-top: 8px; }
      .thumb {
        position: relative; width: var(--thumb); aspect-ratio: 16 / 9; padding: 0; overflow: hidden;
        background-color: var(--secondary-background-color); background-size: cover; background-position: center;
        border: 2px solid transparent;
      }
      .thumb.sel { border-color: var(--tl-color); }
      .time {
        position: absolute; left: 0; right: 0; bottom: 0; padding: 2px 6px; text-align: left;
        display: flex; align-items: center; gap: 4px;
        font-size: 0.8em; color: #fff; background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
      }
      .time ha-icon { --mdc-icon-size: 14px; }
    `;
  }
}

/* ==========================================================================
   EDITOR : ha-plooum-gallery-card-editor
   ========================================================================== */
const schema = () => [
  { name: 'media_source', selector: { text: {} } },
  { name: 'filename_format', selector: { text: {} } },
  { name: 'folder_format', selector: { text: {} } },
  { name: 'autoplay', selector: { boolean: {} } },
  { name: 'muted', selector: { boolean: {} } },
  { name: 'show_timeline', selector: { boolean: {} } },
  { name: 'thumb_size', selector: { number: { min: 60, max: 400, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
  { name: 'show_download', selector: { boolean: {} } },
  { name: 'show_delete', selector: { boolean: {} } },
];
const labels = () => ({
  media_source: 'Media source folder (media-source://…)',
  filename_format: 'File name format (blank = auto)',
  folder_format: 'Day folder format',
  autoplay: 'Play the selected clip when the card opens',
  muted: 'Muted',
  show_timeline: 'Show the 24 h timeline',
  thumb_size: 'Thumbnail width',
  show_download: 'Show the download button',
  show_delete: 'Show the delete button (administrators only)',
});

class HaPlooumGalleryCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      _config: { state: true },
    };
  }

  setConfig(config) {
    this._config = config;
  }

  _emit(config) {
    for (const key of Object.keys(config)) {
      if (config[key] === '' || config[key] === undefined) delete config[key];
    }
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
  }

  _valueChanged(ev) {
    this._emit({ ...ev.detail.value, ...(this._config?.timeline_color ? { timeline_color: this._config.timeline_color } : {}) });
  }

  _colorChanged(ev) {
    this._emit({ ...this._config, timeline_color: ev.target.value });
  }

  _colorCleared() {
    const config = { ...this._config };
    delete config.timeline_color;
    this._emit(config);
  }

  render() {
    if (!this.hass || !this._config) return nothing;
    setLanguage(this.hass);
    const data = { folder_format: DEFAULT_FOLDER_FORMAT, autoplay: false, muted: true, thumb_size: 140, show_timeline: true, show_download: true, show_delete: true, ...this._config };
    return html`
      <div class="editor">
        <ha-form
          .hass=${this.hass}
          .data=${data}
          .schema=${schema()}
          .computeLabel=${(s) => t(labels()[s.name] || s.name)}
          @value-changed=${this._valueChanged}
        ></ha-form>
        <div class="color">
          <label for="tl-color">${t('Timeline color')}</label>
          <input id="tl-color" type="color"
                 .value=${/^#[0-9a-f]{6}$/i.test(this._config.timeline_color || '') ? this._config.timeline_color : '#ff9800'}
                 @input=${this._colorChanged} />
          <ha-button @click=${this._colorCleared}>${t('Use theme accent color')}</ha-button>
        </div>
      </div>
    `;
  }

  static get styles() {
    return css`
      .color { display: flex; align-items: center; gap: 12px; padding-top: 8px; }
      .color label { flex: 1; }
      .color input { width: 48px; height: 32px; padding: 0; border: none; background: none; }
    `;
  }
}

/* ==========================================================================
   HOME ASSISTANT REGISTRATION
   ========================================================================== */
if (!customElements.get("ha-plooum-gallery-card")) {
  customElements.define("ha-plooum-gallery-card", HaPlooumGalleryCard);
}
if (!customElements.get("ha-plooum-gallery-card-editor")) {
  customElements.define("ha-plooum-gallery-card-editor", HaPlooumGalleryCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === "ha-plooum-gallery-card")) {
  window.customCards.push({
    type: "ha-plooum-gallery-card",
    name: "Ha Plooum Gallery Card",
    description: "Browse recorded videos and photos by day, grouped by camera for Plooum CamRecorder: player, 24 h timeline and thumbnails.",
    preview: false,
  });
}
