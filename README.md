# HA Plooum Cards

**English** | [Français](https://github.com/plooum/HA-Plooum-Cards/blob/main/README.fr.md)

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/default)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

A collection of custom Lovelace cards for Home Assistant, packaged as **a single HACS plugin**. One install, one JavaScript resource, and each card is then available on its own in the Lovelace editor's card picker. Every card and its visual editor speak English or French, following Home Assistant's language. On every card, an unavailable or missing device looks the same: greyed, struck through, with a red dot, and a tap opens its details instead of sending it an order.

## Included cards

| Card | Lovelace type | Docs |
| :--- | :--- | :--- |
| Ha Plooum Berlin Clock Card | `custom:ha-plooum-berlin-clock-card` | [docs/berlin-clock.md](docs/berlin-clock.md) |
| Ha Plooum Button Card | `custom:ha-plooum-button-card` | [docs/button.md](docs/button.md) |
| Ha Plooum Camera Card | `custom:ha-plooum-camera-card` | [docs/camera.md](docs/camera.md) |
| Ha Plooum Climate Band Card | `custom:ha-plooum-climate-band-card` | [docs/climate-band.md](docs/climate-band.md) |
| Ha Plooum Climate Schedule Card | `custom:ha-plooum-climate-schedule-card` | [docs/climate-schedule.md](docs/climate-schedule.md) |
| Ha Plooum Cover Card | `custom:ha-plooum-cover-card` | [docs/cover.md](docs/cover.md) |
| Ha Plooum Cover Schedule Card | `custom:ha-plooum-cover-schedule-card` | [docs/cover-schedule.md](docs/cover-schedule.md) |
| Ha Plooum D-Pad Card | `custom:ha-plooum-dpad-card` | [docs/dpad.md](docs/dpad.md) |
| Ha Plooum Floorplan Card | `custom:ha-plooum-floorplan-card` | [docs/floorplan.md](docs/floorplan.md) |
| Ha Plooum Gallery Card | `custom:ha-plooum-gallery-card` | [docs/gallery.md](docs/gallery.md) |
| Ha Plooum Group Card | `custom:ha-plooum-group-card` | [docs/group.md](docs/group.md) |
| Ha Plooum PC Card | `custom:ha-plooum-pc-card` | [docs/pc.md](docs/pc.md) |
| Ha Plooum Sky Card | `custom:ha-plooum-sky-card` | [docs/sky.md](docs/sky.md) |
| Ha Plooum Tabs Card | `custom:ha-plooum-tabs-card` | [docs/tabbed.md](docs/tabbed.md) |
| Ha Plooum Room Temp & Humidity Card | `custom:ha-plooum-temp-humidity-card` | [docs/temp-humidity.md](docs/temp-humidity.md) |
| Ha Plooum Vacuum Card | `custom:ha-plooum-vacuum-card` | [docs/vacuum.md](docs/vacuum.md) |
| HA Plooum Vivarium Card | `custom:ha-plooum-vivarium-card` | [docs/vivarium.md](docs/vivarium.md) |

---

### Ha Plooum Berlin Clock Card
The time as a Berlin clock (Mengenlehreuhr): 24 lamps read from top to bottom, with classic or theme colors.

![Berlin Clock preview](docs/previews/berlin-clock.png)

### Ha Plooum Button Card
One card for every button: a button with an icon, a name and badges on its corners, a row of icons that each act on their own, or a status tile with a main value (a temperature) above a few indicators. Each part has its own tap, hold and double tap actions, with an optional confirmation. A press is felt: the tile sinks and springs back with a ripple, the phone vibrates, a ring fills during a hold, and the icon pulses until the device has answered (it shakes if the order failed). An unavailable or missing device stands out: greyed, struck through, with a red dot, and a tap opens its details instead of sending it an order. It replaces the Button Badge, GridIcons and Multi Status cards, whose dashboards keep working: their editor offers to convert them.

![Button preview](docs/previews/button.png)

### Ha Plooum Camera Card
A live camera that plays as soon as it shows, with a digital zoom (wheel, pinch, double tap) and a button to turn the sound on or off. Photo and video buttons save on the Home Assistant server through [Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder). When the camera fails or turns black, the card shows its fallback stream (SD), then its last good picture ([Plooum CamPreview](https://github.com/plooum/HA-Plooum-CamPreview)) with the reason, and comes back to the camera by itself.

![Camera preview](docs/previews/camera.png)

### Ha Plooum Climate Band Card
Every room's temperature and humidity in one smoked glass capsule: its color glides with the temperature and glows softly around it, a water table rises with the humidity, and a humidity above the threshold pulses in red. Too narrow (a phone), it splits into two centered lines. A tap on a room opens its history: temperature and humidity over 6 h, 24 h, 7 or 30 days.

![Climate Band preview](docs/previews/climate-band.png)

### Ha Plooum Climate Schedule Card
Week schedules for your thermostats, with profiles shared by the whole house (Default, Holidays…). The card shows each program's current and next temperature and the manual overrides; its week view lets you draw slots, paint them with a palette, move their edges and copy a day onto others, on a phone too with a round + button to add a slot. Slots can also set switches and numbers, such as a stove's eco mode and hysteresis, shown as icons at their bottom. In English or French, following Home Assistant's language. Needs the [Plooum Climate Scheduler](https://github.com/plooum/HA-Plooum-ClimateScheduler) integration, which stores and applies the schedules.

![Climate schedule preview](docs/previews/climate-schedule.png)

### Ha Plooum Cover Card
Controls several roller shutters side by side, with vertical sliders, action icons and a safety lock.

![Cover preview](docs/previews/cover.png)

### Ha Plooum Cover Schedule Card
Opens and closes groups of roller shutters at a time of day or with the sun: sunrise, sunset, the civil, nautical or astronomical twilight (pitch dark) or any sun elevation, with an offset and bounds (*not before 07:30*), a position (for the group or a single cover), extra openings and closings (half-closed at dusk, then closed at 23:00), modes shared by some or all groups (a set of positions, applied by an event or by a tap, with an optional version for when you are away) and forced events that move the covers either way, a weekend plan, doors that hold a cover up, covers picked room by room, and the times of the coming days as you edit. The card shows each group's next opening and closing on a strip of the day, with buttons to open or close now. In English or French, following Home Assistant's language. Needs the [Plooum Cover Scheduler](https://github.com/plooum/HA-Plooum-CoverScheduler) integration, which stores the groups and moves the covers.

![Cover schedule preview](docs/previews/cover-schedule.png)

### Ha Plooum D-Pad Card
A remote-control style directional pad, ideal for camera PTZ control.

![D-Pad preview](docs/previews/dpad.png)

### Ha Plooum Floorplan Card
A living plan of the house: lit rooms glow around their lamps, the floor takes the color of the temperature, and shutters close over the windows. With no configuration, the plan is generated from your Home Assistant areas; the editor then lets you draw your rooms and drag and drop your entities onto them, even if they are poorly organized in Home Assistant.

In **3D**, the same plan becomes a model of the house and garden, with an automatically generated roof: each camera's picture is shown on a screen placed in front of it, where it is looking, or in a floating thumbnail that always stays readable. A camera can also project its picture onto the floor and walls it films. Entities can also stand as 3D models seen through the walls: an aquarium (lit, with bubbles from its air pump and CO2), an electric car (a Dacia Spring or other shapes, shown only when home, with its battery level and whether it charges) or a pellet stove whose flames dance while it heats. The 3D view darkens at night, lit lamps glow and the windows of lit rooms shine. Cameras are placed and aimed in the plan editor, which shows the plan over the camera's picture and can compute its orientation from a few points marked on the picture.

![Floorplan preview](docs/previews/floorplan.png)

![3D view preview](docs/previews/floorplan-3d.png)

### Ha Plooum Gallery Card
Browse the videos and photos a camera recorded into a media folder: player, 24 h timeline and thumbnails, day by day. Pointed at a [Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder) folder, it shows the photos and videos of all your cameras, grouped by camera. Each recording can be downloaded or deleted.

![Gallery preview](docs/previews/gallery.png)

### Ha Plooum Group Card
A group of cards on a pane of frosted glass: a title, then any cards (Plooum's or Home Assistant's) in a grid, over a blurred and tinted background. Goes with the dark teal theme Plooum Lagon, installed with HACS from [HA Plooum Themes](https://github.com/plooum/HA-Plooum-Themes).

![Group preview](docs/previews/group.png)

### Ha Plooum PC Card
A single button for a computer run by the Plooum PC agent. A tap opens a dialog with the actions its state allows: turn it on (Wake on LAN) when it is off, restart it or shut it down when it is on. Badges on its edges show the CPU, GPU and disk temperatures the agent publishes, orange when hot; the dialog lists them all. An action can ask first: a second tap, or a PIN code.

![PC preview](docs/previews/pc.png)

![PC temperature badges](docs/previews/pc-temps.png)

### Ha Plooum Sky Card
The sky above the house as a dome: bright stars, constellations, planets, the Moon with its phase and the Sun, on a background that follows day, twilight and night. Drag the sky sideways to move the time by up to 6 hours. A line under the dome announces the next sky event (eclipse, conjunction, opposition, full Moon or supermoon, equinox or solstice, meteor shower); tap it to jump to the event when it is within 6 hours.

![Sky preview](docs/previews/sky.png)

### Ha Plooum Tabs Card
Organizes other cards into tabs, keeping their state in memory (ideal for camera streams).

*(no preview available for this card)*

### Ha Plooum Room Temp & Humidity Card
A compact temperature/humidity card with a main icon and fine-grained actions per sensor.

![Temp & Humidity preview](docs/previews/temp-humidity.png)

### Ha Plooum Vacuum Card
Drives an Ultenic D10 robot vacuum from its live map: tap the rooms to clean, draw zones, send it to a point, see it move and its route, change the cleaning mode, the suction and the water flow, edit its walls and no-go zones. A planning runs cleanings on days of the week or on dates, each with its rooms or zones and its settings. In English or French, following Home Assistant's language. Needs the [Plooum Vacuum](https://github.com/plooum/HA-Plooum-Vacuum) integration, which talks to the robot on the local network.

![Vacuum preview](docs/previews/vacuum.png)

### HA Plooum Vivarium Card
An aquarium, a pond or a terrarium at a glance: its measures with their target range, its equipment (light, CO2, air pump, UV, heating...) and, in a banner at the top, what needs your attention ("Too hot · since 14:20", "UV unavailable"...). The card folds into a single line when it runs out of room, or with a click.

![Vivarium preview](docs/previews/vivarium.png)

---

## Installation

### Method 1: HACS (recommended)
1. Open **HACS** in Home Assistant.
2. Go to **Frontend**.
3. Click the three dots in the top right corner > **Custom repositories**.
4. Add this repository's URL (`https://github.com/plooum/HA-Plooum-Cards`) and choose the **Plugin** category.
5. Click **Add**, search for `HA Plooum Cards`, then click **Download**.
6. Reload your browser.

### Method 2: Manual install
1. Download the `ha-plooum-cards.js` file from the latest release.
2. Copy it into your `www` folder (e.g. `/config/www/ha-plooum-cards.js`).
3. Add the resource in **Settings > Dashboards > Resources**:
   ```yaml
   resources:
     - url: /local/ha-plooum-cards.js
       type: module
   ```

Once the resource is loaded, each card shows up separately in the Lovelace editor's card picker (**Add card** button): you pick the cards you want one by one, like any other custom card.

---

## Development

All the cards are compiled together into a single file (`ha-plooum-cards.js`) with [Rollup](https://rollupjs.org/), from a single entry point ([src/index.js](src/index.js)) that imports every card. Each card stays independent: its own source file, its own custom element, its own entry in `window.customCards`.

```
src/
├── index.js                  # entry point: imports every card
└── cards/
    ├── berlin-clock/
    ├── button/
    ├── camera/
    ├── climate-band/
    ├── climate-schedule/
    ├── cover/
    ├── cover-schedule/
    ├── dpad/
    ├── floorplan/
    ├── gallery/
    ├── group/
    ├── pc/
    ├── sky/
    ├── tabbed/
    ├── temp-humidity/
    ├── vacuum/
    └── vivarium/
```

### Build locally

```bash
npm install
npm run build
```

This regenerates `ha-plooum-cards.js` (and its sourcemap) at the root of the repository. This file is not versioned: GitHub Actions builds it on every push and every PR, and automatically attaches it to each published release.

### Test locally

The [dev/](dev/) folder contains a development Home Assistant (no Docker), with test entities and a dashboard that shows every card:

```bash
dev/ha.sh start   # then open http://127.0.0.1:8123/plooum-test/all
```

After an `npm run build`, just reload the page. The details (entities, dashboards, commands) are in [CLAUDE.md](CLAUDE.md#testing).

### Add a new card

1. Create a `src/cards/<card-name>/` folder containing the card's source file (with its own `customElements.define(...)` and `window.customCards.push(...)`, keeping the `if (!customElements.get(...))` existence guards to avoid duplicates).
2. Add an import line in [src/index.js](src/index.js):
   ```js
   import './cards/<card-name>/<file>.js';
   ```
3. Run `npm run build`.
4. Add a row to the table above (in both `README.md` and `README.fr.md`) and a `docs/<card-name>.md` file.

No other configuration (no new `rollup.config.mjs`, no new HACS resource) is needed: everything stays in the same bundle.

---

## License

[GPL-3.0](LICENSE)
