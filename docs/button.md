# Ha Plooum Button Card

`type: custom:ha-plooum-button-card`

One card for every button of your dashboard. Depending on what you give it, it is:

- **a button**: an icon and a name, colored by the entity's state, with optional **badges** on its corners (each an entity of its own, with its own actions);
- **a row of icons**: several entities side by side, each with its own actions (what the GridIcons card did);
- **a status tile**: a name and a main value (a temperature…) above a few indicators (what the Multi Status card did).

All three mix freely: a button can have a value, a row of icons and badges.

![Button preview](previews/button.png)

## How it behaves

### A press you can feel

- The tile sinks under the finger and springs back when released, with a ripple from where it was touched; an icon shrinks and bounces back.
- The phone vibrates lightly (through the Home Assistant companion app, or the browser where it allows it), a little more on a hold, twice on a failure.
- During a hold, a ring fills around the icon (or the tile's border lights up): when it is full, the hold action runs.
- After an order (toggle, action), the icon **pulses until the device has answered**, then pops once. If the order fails, the tile shakes and Home Assistant shows the error.

### An unavailable device stands out

An entity that is `unavailable`, `unknown` or doesn't exist is drawn **greyed and struck through, with a red dot**:

- its icon turns grey, a diagonal line crosses it and a red dot sits on its corner;
- a button's name fades; a button without an icon has its name struck through;
- a badge turns grey, its icon struck through;
- the tooltip says why (`TV Plug: Unavailable`, `switch.tv: entity not found`).

A tap on an unavailable device doesn't send it an order that would get lost: it opens its details (more-info) instead. On a missing entity, the icon shakes.

The colors can be changed with the theme variables `--plooum-unavailable-color` (grey, `#9e9e9e`) and `--plooum-unavailable-dot-color` (red, `#ef5350`).

## Configuration

Every option is set in the visual editor.

### The card

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | string | **Required** | `custom:ha-plooum-button-card` |
| `entity` | string | | The button's entity: its state colors the icon and the name, and the default tap acts on it. |
| `name` | string | | The text of the button, or the tile's title. |
| `icon` | string | the entity's icon | The button's icon (`mdi:…`). |
| `icon_off` | string | `icon` | Another icon when the entity is inactive. |
| `active_color` | string | `#FFC107` | Color of the icon and name when the entity is active. |
| `inactive_color` | string | `#FFFFFF` | Color when it is inactive (`off`, `closed`, `idle`, `standby`, `not_home`, `docked`, `paused`, `locked`). |
| `value_entity` | string | | Shows this entity's value under the name (a temperature…). |
| `value_unit` | string | the entity's unit | Unit shown after the value. |
| `value_decimals` | number | `1` | Decimals of the value. |
| `layout` | string | `stacked` | With a value: `stacked` (name above the value) or `condensed` (name and value on one line, 56 px high; when the line is too narrow, the name becomes a small tab on the top border). |
| `badge_position` | string | `left` | With `condensed`: where that tab sits, `left` or `right`. |
| `icon_size` | string | `24px` (`28px` for a row of icons alone) | Size of the icons. |
| `font_size` | string | `13px` | Size of the name. |
| `alignment` | string | `space-around` | How the row of icons is spread: `space-around`, `space-between`, `center`, `flex-start`, `flex-end`. |
| `tap_action` | action | toggle (light, switch…) or more-info | What a tap does. |
| `hold_action` | action | none | What a hold (half a second) does. |
| `double_tap_action` | action | none | What a double tap does. Without it, a tap runs at once. |
| `badges` | list | | The badges, see below. |
| `badge` | object | | One badge (the older form, still read): shown before the `badges`. The editor moves it into `badges`. |
| `items` | list | | The row of icons, see below. |

Actions are Home Assistant's standard ones (`toggle`, `more-info`, `navigate`, `url`, `perform-action`, `none`), with their `confirmation` (`true` or `{ text: … }`) that asks first; the editor sets it too, with an "Ask for confirmation" switch (and an optional text) under each action. A `toggle` acts on `target.entity_id` when given, on the card's entity otherwise.

### The badges (`badges`)

Each badge sits astride a corner of the tile. Several badges in the same corner line up along the top or bottom edge, towards the middle: the first one in the corner.

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `position` | string | `top-right` | Its corner: `top-right`, `top-left`, `bottom-right` or `bottom-left`. |
| `entity` | string | | Its entity: active, its background takes `active_color`. |
| `icon` | string | | Its icon. |
| `size` | string | `20px` | Size of its icon. |
| `active_color` | string | `#FFC107` | Background when active. |
| `inactive_color` | string | `rgba(255, 255, 255, 0.25)` | Background when inactive. |
| `tap_action`, `hold_action` | action | toggle / none | Its own actions. |

### The icons (`items`)

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `entity` | string | | The icon's entity. |
| `icon` | string | the entity's icon | Its icon. |
| `icon_off` | string | `icon` | Another icon when inactive. |
| `svg` | string | | A custom SVG instead of the icon; `${color}` is replaced by the state color. The old `(color) => \`…\`` form is read too. |
| `active_color` / `inactive_color` | string | `#FFC107` / `#FFFFFF` | Its colors. |
| `size` | string | the card's `icon_size` | Its size. |
| `new_row` | boolean | `false` | Starts a new row of icons. |
| `tap_action`, `hold_action`, `double_tap_action` | action | | Its own actions. **Without a `tap_action`, a tap on the icon does the card's tap action** (or, when the card has none, toggles the icon's entity). `tap_action: { action: none }` makes it a plain indicator: a tap on it goes to the card. |

An icon can also be written as a bare entity id (`- switch.pump`): it then shows the entity's own icon.

A button with an icon and a name shows the name centered over the tile, beside the icon; a button with an icon only shows it centered. Like any card, its size in a sections view is set with Home Assistant's `grid_options`; its height follows its content (a row of icons that wraps makes it taller).

## Examples

A button with three badges, two in the top right corner and one in the bottom right corner:

```yaml
type: custom:ha-plooum-button-card
entity: light.living_room
name: Living Room
icon: mdi:ceiling-light
hold_action: { action: more-info }
badges:
  - entity: switch.tv_plug
    icon: mdi:television
    tap_action: { action: toggle }
  - entity: binary_sensor.window
    icon: mdi:window-open-variant
  - entity: sensor.motion
    icon: mdi:motion-sensor
    position: bottom-right
```

A row of icons:

```yaml
type: custom:ha-plooum-button-card
icon_size: 28px
items:
  - { entity: lawn_mower.robot, icon: mdi:robot-mower, active_color: "#66bb6a", tap_action: { action: toggle } }
  - { entity: switch.pool_pump, icon: mdi:pump, active_color: "#00bcd4", tap_action: { action: toggle } }
  - icon: mdi:cog
    tap_action: { action: navigate, navigation_path: /config/dashboard }
```

A status tile that opens its page:

```yaml
type: custom:ha-plooum-button-card
name: Aquarium
value_entity: sensor.aquarium_temperature
tap_action: { action: navigate, navigation_path: /dashboard-home/aquarium }
items:
  - { entity: light.aquarium, icon: mdi:lightbulb, icon_off: mdi:lightbulb-off, active_color: "#fdd835", tap_action: { action: none } }
  - { entity: switch.co2, icon: mdi:molecule-co2, active_color: "#29b6f6", tap_action: { action: none } }
```

A script that asks first, and a light on a double tap:

```yaml
type: custom:ha-plooum-button-card
name: Good night
icon: mdi:weather-night
tap_action:
  action: perform-action
  perform_action: script.good_night
  confirmation: { text: Turn everything off? }
double_tap_action: { action: toggle, target: { entity_id: light.bedroom } }
```

## The older button cards

The **Button Badge** (`custom:ha-plooum-buttonbadge-card`), **GridIcons** (`custom:ha-plooum-gridicons-card`) and **Multi Status** (`custom:ha-plooum-multi-status-card`) cards are now drawn by this card. Your dashboards keep working: their options are read and converted on the fly, and they take the new look and behavior. They no longer appear in the card picker.

Their editor is this card's editor, with a **Convert to the Plooum Button card** button on top that switches the card to `custom:ha-plooum-button-card`. Once you edit one of them, its options are saved in this card's format (the old type still reads it).

What changes:

- the look is the same for all three (tile, fonts, colors);
- an unavailable or missing entity is greyed and struck through instead of colored (the Multi Status card's `color_unavailable` is no longer used);
- the Button Badge card's `text_padding_left`, `icon_padding_left` and `icon_align` and the GridIcons card's `padding` are no longer used: the layout is the same for every button;
- a tap on an unavailable device opens its details instead of sending it an order.

## Language

The card and its editor speak French when your Home Assistant profile's language is French, English otherwise. Names and states that come from Home Assistant are shown as they are.
