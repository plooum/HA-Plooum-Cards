import { LitElement, html, css } from "lit";

const CARD_VERSION = '1.1.0';

/* ==========================================================================
   LANGUAGES: English, French when Home Assistant's language is French
   ========================================================================== */

// English text -> French. A missing key shows the English text.
const FR = {
  '{entity}: entity not found': '{entity} : entité introuvable',
  '{name}: {state}': '{name} : {state}',
  'Icon': 'Icône',
  'Action type': "Type d'action",
  'No action': 'Aucune action',
  'Press Button (Button / Switch)': 'Appuyer (bouton / interrupteur)',
  'Toggle Entity': "Basculer l'entité",
  'Execute a Script': 'Exécuter un script',
  'Navigate': 'Naviguer',
  'Entity': 'Entité',
  'Script to execute': 'Script à exécuter',
  'Navigation path': 'Chemin de navigation',
  'Global Settings': 'Réglages généraux',
  'Theme': 'Thème',
  'Round (Default)': 'Rond (par défaut)',
  'Square': 'Carré',
  'Minimalist (Transparent)': 'Minimaliste (transparent)',
  'Card alignment': 'Alignement de la carte',
  'Left': 'Gauche',
  'Center': 'Centre',
  'Right': 'Droite',
  'Total card size': 'Taille totale de la carte',
  'Icons size': 'Taille des icônes',
  'Card padding': 'Marge intérieure de la carte',
  'Background color (Round/Square)': 'Couleur de fond (rond / carré)',
  'Icons color': 'Couleur des icônes',
  'Buttons Configuration': 'Configuration des boutons',
  '⬆️ Up Button': '⬆️ Bouton haut',
  '⬅️ Left Button': '⬅️ Bouton gauche',
  '⏺️ Center Button': '⏺️ Bouton central',
  '➡️ Right Button': '➡️ Bouton droit',
  '⬇️ Down Button': '⬇️ Bouton bas',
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

/* ==========================================================================
   MAIN CARD : ha-plooum-dpad-card
   ========================================================================== */
class HaPlooumDpadCard extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      config: { type: Object },
    };
  }

  static getConfigElement() {
    return document.createElement("ha-plooum-dpad-card-editor");
  }

  static getStubConfig() {
    return {
      theme: "round",
      card_size: "200px",
      icon_size: "44px",
      bg_color: "rgba(0, 0, 0, 0.3)",
      icon_color: "#ffffff",
      card_alignment: "center",
      card_padding: "0",
      
      // Default configurations for the 5 buttons
      up_icon: "mdi:chevron-up",
      up_action_type: "press",
      
      left_icon: "mdi:chevron-left",
      left_action_type: "press",
      
      center_icon: "mdi:checkbox-blank-circle-outline",
      center_action_type: "execute_script",
      
      right_icon: "mdi:chevron-right",
      right_action_type: "press",
      
      down_icon: "mdi:chevron-down",
      down_action_type: "press",
    };
  }

  connectedCallback() {
    super.connectedCallback();
    console.info(
      `%c HA-PLOOUM-DPAD-CARD %c ${CARD_VERSION} `,
      'color: white; background: #03a9f4; font-weight: 700;',
      'color: #03a9f4; background: white; font-weight: 700;'
    );
  }

  setConfig(config) {
    if (!config) {
      throw new Error("Invalid configuration");
    }
    this.config = { ...config };
  }

  // --- Action Handler ---
  _handleAction(btnKey) {
    const actionType = this.config[`${btnKey}_action_type`] || "none";
    if (actionType === "none") return;
    // An unavailable target gets no order: its details open instead.
    const target = this._targetOf(btnKey);
    const down = downReason(this.hass, target);
    if (down) {
      if (down === "unavailable") this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: target }, bubbles: true, composed: true }));
      return;
    }

    if (actionType === "toggle") {
      const entity = this.config[`${btnKey}_entity`];
      if (entity) {
        const domain = entity.split(".")[0];
        this.hass.callService(domain, "toggle", { entity_id: entity });
      }
    } 
    else if (actionType === "press") {
      const entity = this.config[`${btnKey}_entity`];
      if (entity) {
        const domain = entity.split(".")[0];
        // Typical service for a button domain is 'press', but we support others dynamically
        const service = domain === "button" ? "press" : "turn_on"; 
        this.hass.callService(domain, service, { entity_id: entity });
      }
    } 
    else if (actionType === "navigate") {
      const path = this.config[`${btnKey}_path`];
      if (path) {
        window.history.pushState(null, "", path);
        window.dispatchEvent(new CustomEvent("location-changed"));
      }
    } 
    else if (actionType === "execute_script") {
      const scriptEntity = this.config[`${btnKey}_script`];
      if (scriptEntity) {
        const scriptId = scriptEntity.replace("script.", "");
        this.hass.callService("script", scriptId);
      }
    }
  }

  /** The entity a button acts on (toggle, press), or null. */
  _targetOf(btnKey) {
    const type = this.config[`${btnKey}_action_type`];
    return type === "toggle" || type === "press" ? this.config[`${btnKey}_entity`] || null : null;
  }

  render() {
    if (!this.config || !this.hass) return html``;

    const theme = this.config.theme || "round";
    const cardSize = this.config.card_size || "200px";
    const iconSize = this.config.icon_size || "44px";
    const bgColor = this.config.bg_color || "rgba(0, 0, 0, 0.3)";
    const iconColor = this.config.icon_color || "#ffffff";
    const alignment = this.config.card_alignment || "center";
    const cardPadding = this.config.card_padding !== undefined ? this.config.card_padding : "0";

    // Alignment logic for the outer container
    const alignMap = {
      "left": "flex-start",
      "center": "center",
      "right": "flex-end"
    };
    const justifyContent = alignMap[alignment] || "center";

    const renderButton = (btnKey, defaultIcon, gridArea) => {
      const icon = this.config[`${btnKey}_icon`] || defaultIcon;
      const target = this._targetOf(btnKey);
      const down = downReason(this.hass, target);
      return html`
        <div class="remote-btn ${down ? "down" : ""}" style="grid-area: ${gridArea};"
             title=${down ? downTitle(this.hass, target, down) : ""}
             @pointerup="${(e) => { e.stopPropagation(); this._handleAction(btnKey); }}"
             @contextmenu="${(e) => e.preventDefault()}">
          <span class=${down ? "plooum-down" : "icon-wrap"}><ha-icon icon="${icon}" style="--mdc-icon-size: ${iconSize}; color:${iconColor};"></ha-icon></span>
        </div>
      `;
    };

    return html`
      <ha-card class="plooum-remote-card" style="justify-content: ${justifyContent}; padding:${cardPadding};">
        <div class="remote-container theme-${theme}" 
             style="--card-size: ${cardSize}; --bg-color:${bgColor};">
          ${renderButton("up", "mdi:chevron-up", "up")}
          ${renderButton("left", "mdi:chevron-left", "left")}
          ${renderButton("center", "mdi:checkbox-blank-circle-outline", "center")}
          ${renderButton("right", "mdi:chevron-right", "right")}
          ${renderButton("down", "mdi:chevron-down", "down")}
        </div>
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
      .plooum-remote-card {
        background: transparent;
        border: none;
        box-shadow: none;
        display: flex;
        width: 100%;
        box-sizing: border-box;
      }
      .remote-container {
        display: grid;
        /* Use minmax(0, 1fr) so that oversized icons do not shift the grid */
        grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-template-rows: repeat(3, minmax(0, 1fr));
        grid-template-areas: 
          ". up ."
          "left center right"
          ". down .";
        width: var(--card-size);
        height: var(--card-size);
        position: relative;
        touch-action: manipulation;
        user-select: none;
        -webkit-user-select: none;
      }
      
      /* THEMES */
      .theme-round {
        background-color: var(--bg-color);
        border-radius: 50%;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      }
      .theme-square {
        background-color: var(--bg-color);
        border-radius: 16px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      }
      .theme-minimal {
        background-color: transparent;
      }

      /* BUTTONS */
      .remote-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 50%;
        transition: background-color 0.2s ease;
        /* Optional, but guards against visual overflow if the icon is huge */
        width: 100%;
        height: 100%;
      }
      .icon-wrap {
        display: flex;
      }
      .remote-btn ha-icon {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .remote-btn:active {
        background-color: rgba(255, 255, 255, 0.15);
      }
    `;
  }
}

/* ==========================================================================
   CARD EDITOR
   ========================================================================== */
class HaPlooumDpadCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { type: Object },
      _config: { type: Object },
    };
  }

  connectedCallback() {
    super.connectedCallback();
    this._loadHAElements();
  }

  async _loadHAElements() {
    if (customElements.get("ha-entity-picker") && customElements.get("ha-selector")) return;
    if (window.loadCardHelpers) {
      const helpers = await window.loadCardHelpers();
      if (helpers) {
        await helpers.createCardElement({ type: "button" });
        this.requestUpdate();
      }
    }
  }

  setConfig(config) {
    this._config = config;
  }

  _valueChanged(ev, key) {
    if (!this._config || !this.hass) return;
    let newValue = ev.detail && ev.detail.value !== undefined ? ev.detail.value : ev.target?.value;
    if (this._config[key] === newValue) return;

    const newConfig = { ...this._config, [key]: newValue };
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: newConfig }, bubbles: true, composed: true }));
  }

  _renderColorPicker(labelTitle, key, defaultColor) {
    const val = this._config[key] !== undefined ? this._config[key] : defaultColor;
    let hexColor = "#000000";
    if (val && val.match(/^#[0-9A-Fa-f]{6}$/)) hexColor = val;
    else if (val && val.match(/^#[0-9A-Fa-f]{3}$/)) hexColor = "#" + val[1] + val[1] + val[2] + val[2] + val[3] + val[3];

    return html`
      <div class="input-field">
        <label>${labelTitle}</label>
        <div class="color-input-group">
          <input type="color" .value=${hexColor} @input=${(e) => this._valueChanged(e, key)} />
          <input type="text" .value=${val} placeholder=${defaultColor} @input=${(e) => this._valueChanged(e, key)} />
        </div>
      </div>
    `;
  }

  _renderButtonSection(btnKey, labelTitle) {
    const typeKey = `${btnKey}_action_type`;
    const entityKey = `${btnKey}_entity`;
    const scriptKey = `${btnKey}_script`;
    const pathKey = `${btnKey}_path`;
    const iconKey = `${btnKey}_icon`;

    const actionType = this._config[typeKey] || "none";

    return html`
      <div class="button-section">
        <h4>${labelTitle}</h4>
        
        <ha-icon-picker
          .label=${t("Icon")}
          .hass=${this.hass}
          .value=${this._config[iconKey] || ""}
          @value-changed=${(e) => this._valueChanged(e, iconKey)}
        ></ha-icon-picker>

        <div class="input-field" style="margin-top: 8px;">
          <label>${t('Action type')}</label>
          <select .value=${actionType} @change=${(e) => this._valueChanged(e, typeKey)}>
            <option value="none">${t('No action')}</option>
            <option value="press">${t('Press Button (Button / Switch)')}</option>
            <option value="toggle">${t('Toggle Entity')}</option>
            <option value="execute_script">${t('Execute a Script')}</option>
            <option value="navigate">${t('Navigate')}</option>
          </select>
        </div>

        ${(actionType === "toggle" || actionType === "press") ? html`
          <ha-entity-picker
            style="margin-top: 8px;"
            .label=${t("Entity")}
            .hass=${this.hass}
            .value=${this._config[entityKey] || ""}
            @value-changed=${(e) => this._valueChanged(e, entityKey)}
            allow-custom-entity
          ></ha-entity-picker>
        ` : ""}

        ${actionType === "execute_script" ? html`
          <ha-entity-picker
            style="margin-top: 8px;"
            .label=${t("Script to execute")}
            .hass=${this.hass}
            .value=${this._config[scriptKey] || ""}
            .includeDomains=${["script"]}
            @value-changed=${(e) => this._valueChanged(e, scriptKey)}
            allow-custom-entity
          ></ha-entity-picker>
        ` : ""}

        ${actionType === "navigate" ? html`
          <div class="input-field" style="margin-top: 8px;">
            <label>${t('Navigation path')}</label>
            <input type="text" placeholder="/lovelace/home" .value=${this._config[pathKey] || ""} @input=${(e) => this._valueChanged(e, pathKey)} />
          </div>
        ` : ""}
      </div>
    `;
  }

  render() {
    if (!this.hass || !this._config) return html``;
    setLanguage(this.hass);

    return html`
      <div class="card-config">
        <h3>${t('Global Settings')}</h3>

        <div class="input-field">
          <label>${t('Theme')}</label>
          <select .value=${this._config.theme || "round"} @change=${(e) => this._valueChanged(e, "theme")}>
            <option value="round">${t('Round (Default)')}</option>
            <option value="square">${t('Square')}</option>
            <option value="minimal">${t('Minimalist (Transparent)')}</option>
          </select>
        </div>

        <div class="input-field">
          <label>${t('Card alignment')}</label>
          <select .value=${this._config.card_alignment || "center"} @change=${(e) => this._valueChanged(e, "card_alignment")}>
            <option value="left">${t('Left')}</option>
            <option value="center">${t('Center')}</option>
            <option value="right">${t('Right')}</option>
          </select>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 8px;">
          <div class="input-field" style="flex: 1;">
            <label>${t('Total card size')}</label>
            <input type="text" placeholder="200px" .value=${this._config.card_size || "200px"} @input=${(e) => this._valueChanged(e, "card_size")} />
          </div>
          <div class="input-field" style="flex: 1;">
            <label>${t('Icons size')}</label>
            <input type="text" placeholder="44px" .value=${this._config.icon_size || "44px"} @input=${(e) => this._valueChanged(e, "icon_size")} />
          </div>
        </div>

        <div class="input-field">
          <label>${t('Card padding')}</label>
          <input type="text" placeholder="0" .value=${this._config.card_padding !== undefined ? this._config.card_padding : "0"} @input=${(e) => this._valueChanged(e, "card_padding")} />
        </div>

        ${this._renderColorPicker(t("Background color (Round/Square)"), "bg_color", "rgba(0, 0, 0, 0.3)")}
        ${this._renderColorPicker(t("Icons color"), "icon_color", "#ffffff")}

        <hr />
        <h3>${t('Buttons Configuration')}</h3>

        ${this._renderButtonSection("up", t("⬆️ Up Button"))}
        ${this._renderButtonSection("left", t("⬅️ Left Button"))}
        ${this._renderButtonSection("center", t("⏺️ Center Button"))}
        ${this._renderButtonSection("right", t("➡️ Right Button"))}
        ${this._renderButtonSection("down", t("⬇️ Down Button"))}
      </div>
    `;
  }

  static get styles() {
    return css`
      .card-config {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 8px 0;
      }
      h3 {
        margin: 12px 0 4px 0;
        font-size: 1.1em;
        color: var(--primary-text-color);
      }
      .button-section {
        border-left: 3px solid var(--primary-color);
        padding: 8px 12px;
        background: var(--secondary-background-color);
        border-radius: 0 8px 8px 0;
        margin-bottom: 8px;
      }
      .button-section h4 {
        margin: 0 0 12px 0;
        color: var(--primary-text-color);
      }
      .input-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin-bottom: 8px;
      }
      .input-field label {
        font-size: 0.85em;
        color: var(--secondary-text-color);
      }
      .color-input-group {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .color-input-group input[type="color"] {
        -webkit-appearance: none;
        border: none;
        width: 38px;
        height: 38px;
        border-radius: 4px;
        cursor: pointer;
        padding: 0;
        background: none;
      }
      .color-input-group input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
      .color-input-group input[type="color"]::-webkit-color-swatch {
        border: 1px solid var(--divider-color, #ccc);
        border-radius: 4px;
      }
      .color-input-group input[type="text"], input[type="text"], select {
        width: 100%;
        padding: 10px;
        border-radius: 4px;
        border: 1px solid var(--divider-color, #ccc);
        background: var(--card-background-color, #fff);
        color: var(--primary-text-color, #000);
        box-sizing: border-box;
        font-size: 14px;
      }
      ha-entity-picker, ha-icon-picker, ha-selector {
        width: 100%;
        display: block;
      }
      hr {
        border: none;
        border-top: 1px solid var(--divider-color);
        margin: 8px 0;
      }
    `;
  }
}

/* ==========================================================================
   HOME ASSISTANT REGISTRATION
   ========================================================================== */
if (!customElements.get('ha-plooum-dpad-card')) {
  customElements.define('ha-plooum-dpad-card', HaPlooumDpadCard);
}
if (!customElements.get('ha-plooum-dpad-card-editor')) {
  customElements.define('ha-plooum-dpad-card-editor', HaPlooumDpadCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some(card => card.type === 'ha-plooum-dpad-card')) {
  window.customCards.push({
    type: 'ha-plooum-dpad-card',
    name: 'Ha Plooum D-Pad Card',
    description: 'A customizable D-Pad style remote control card for cameras and more.',
    preview: true,
  });
}