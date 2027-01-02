# Ha Plooum Vacuum Card

`type: custom:ha-plooum-vacuum-card`

Drives an Ultenic D10 robot vacuum from its live map. The card is the interface of the **[Plooum Vacuum](https://github.com/plooum/HA-Plooum-Vacuum)** integration, which talks to the robot on the local network and runs the planning, even when no dashboard is open: install it first (HACS, custom repository, category *Integration*), then add it in *Settings → Devices & services*.

![Vacuum card](previews/vacuum.png)

## On the card

- **The map**: rooms, walls, dock, the route of the cleaning and the robot, which moves as it goes. Grey with a *?*: its last known position. Pinch or use **+ / −** to zoom; once zoomed, one finger moves the map (at rest it scrolls the page).
- **What to do**:
  - **Whole home**;
  - **Rooms**: tap them on the map;
  - **Zones** (10 at most): draw them with a finger, or **Add a zone**; tap a zone to move it or drag its corners;
  - **Go to**: tap the point where the robot should go. It stops there, without cleaning. When it cannot get there, it stops where it is and the card tells how far it is from the point.
  - **Route**, under *Go to*: tap the points to pass by, in order; the last one is the destination. Tap a point again to remove it. Between two points the robot finds its own way around the furniture, and it stops for a moment at each.
- **Passes**: ×1 to ×3, for rooms and zones.
- **Cleaning mode**, **Suction**, **Water flow**: the robot's own settings, changed at once.
- Nothing leaves before the large button is pressed. When the robot is already busy, the card asks whether to cancel what it is doing first.
- **Pause / Resume**, **Stop**, **Dock**, **Locate** (the robot speaks), **Empty** (its bin, into the dock).
- **The wall button** opens the robot's virtual walls and no-go zones (no entry, no vacuuming, no mopping). Saving replaces the robot's list.

## The planning

The line at the bottom shows the next planned cleaning and opens the planning: a switch for the whole planning, one per cleaning, a button to run it now, and what happened last time. For each cleaning:

- **When**: days of the week, or one or several dates, and a time (Home Assistant's time zone).
- **What**: the whole home, rooms, zones or a point (or a route), picked on the map.
- Its cleaning mode, suction, water flow and passes, or *As the robot is set*.

A cleaning whose time comes while the robot is busy waits for it, two hours at most. Cleanings planned in the Ultenic app still run: delete them there.

## Language

English or French, following the language of the Home Assistant user.

## Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `entity` | string | **required** | The robot's `vacuum` entity (Plooum Vacuum) |
| `title` | string | the robot's name | Title of the card |
| `rotation` | number | `0` | Turns the map: `0`, `90`, `180` or `270` degrees |
| `height` | number | automatic | Height of the map in px |
| `route` | boolean | `true` | Shows the route |
| `settings` | boolean | `true` | Shows the cleaning mode, suction and water flow |
| `planning` | boolean | `true` | Shows the planning |

```yaml
type: custom:ha-plooum-vacuum-card
entity: vacuum.ultenic_d10
rotation: 90
```

To start a cleaning from another card (a button for instance), use the integration's actions: `plooum_vacuum.clean_rooms`, `clean_zones`, `go_to`, `run_schedule`…
