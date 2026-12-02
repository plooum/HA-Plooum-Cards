# Ha Plooum Floorplan Card

`type: custom:ha-plooum-floorplan-card`

A live floor plan of your home. Draw your rooms, drop your devices where they really are, and the plan comes alive: lit rooms glow around their lamps, floors take the color of the room temperature, shutters close on the windows, open doors turn red and rooms with motion pulse.

Switch it to **3D** and the same plan becomes a model of your home and garden, with a generated roof, where each camera shows its picture on a screen placed in front of it, where it looks (or on a floating screen that stays readable), and can even project it onto the floor and walls it films.

![Floorplan preview](previews/floorplan.png)

![3D view preview](previews/floorplan-3d.png)

## Features

- **Zero configuration to start**: with no `floors`, the plan is generated from your Home Assistant floors and areas, with each area's entities placed in its room. The card picker preview already shows your home.
- **Visual plan editor**: draw rooms by dragging on a grid, move and resize them, and drag entities from a searchable list onto the plan. Your areas don't need to be right: an entity belongs to the room it is dropped in, wherever Home Assistant thinks it is.
- **Roles guessed from the entity**: lights glow (and so does any plug or switch marked as a light), `temperature` / `humidity` sensors feed the room, covers become windows, `door` / `window` / `opening` binary sensors show alerts, `motion` / `occupancy` / `presence` sensors make the room pulse. Nothing to map by hand.
- **Interactive plan**: tap a device to toggle it (hold for its details), drag a shutter along its window to set its position, tap a room to zoom on it and list its devices with their controls, and the pictures of its cameras (the plan grows taller if the room needs it). Tap another room to switch to it; close with the panel's ✕, `Escape` or a tap outside the rooms.
- **Several floors**, switched with chips at the top of the card.
- **Every state stays readable**: unavailable devices blink in grey, an entity that no longer exists shows as an orange dashed `?`.
- **Cameras**: on the plan, a cone shows where each camera looks (up to the first wall). Hover a camera with the mouse to preview its picture next to it; tap it to keep the preview open (tap the camera again, the preview's ✕, `Escape` or the plan to close it). A tap on the preview opens the camera's live view: the plan itself only shows snapshots. With `camera_previews: always`, a small thumbnail stays next to each camera, refreshed every 5 minutes (its ↻ button reloads it now), on the side set by the camera's `preview_position`. In 3D, its picture is shown on a screen in front of it or on a floating screen, and can be projected onto the floor and walls. The editor shows the plan over the camera's picture: drag the corners of the house onto the same corners in the picture: they stay pinned there, and the picture is projected to fit them.
- **3D view** (the **2D / 3D** switch at the top of the card): the floors are stacked, outer walls get their windows and shutters, a hip roof is generated over the home, and outdoor rooms (garden, terrace) lie on the lawn.
- **3D models**: an entity can stand for an aquarium, a car or a pellet stove in 3D (`model`), animated by its state, and seen through walls and roofs.

## The 3D view

- **Drag** to turn around the home, **scroll** or **pinch** to zoom, **right-drag**, **Shift + drag** or drag with two fingers to pan. **Double-click** or the 🏠 button (or `Escape`) frames the whole home again.
- The chips at the top choose what is shown: a floor shows it and the floors below without their roof, with the walls facing you cut low like a dollhouse; the roof chip shows the whole home closed. Indoor cameras are only shown when their floor is open.
- **Camera screens** (`screen_mode`):
  - `world` (default): a screen stands in the scene in front of each camera, as far as its first wall. Seen from the front, a screen is flipped so that it stays readable.
  - `billboard`: each picture floats flat on the view next to its camera, linked to it by a line, and keeps the same readable size whatever the zoom. Screens move aside so as not to overlap.
  - `none`: no screens; the camera bar still flies to each camera.
- **Tap a camera's screen** to fly right behind the camera, facing its picture, which switches to the live stream (its snapshot stays shown, with a spinner, until the stream's first picture); tap it again to open the camera's details. While zoomed on a camera, the `←` / `→` keys go to the previous / next one.
- **Camera bar**: the chips at the bottom of the view list every camera of the home. A tap flies to that camera, opening its floor first if needed (an indoor camera only shows when its floor is open).
- **Projection** (`projection: true` on a camera): the camera's picture is cast onto the floor and walls of its room, or outdoors onto the ground, the outdoor rooms of its floor and the outer walls and roof slopes facing it, the way a projector standing where the camera is would light them. You see what the camera films right where it is in the home. The camera's setting must be right for the picture to fall in place: check it with the editor's camera view (below). Outdoors, the house hides from the camera what lies behind it (the ground behind it, a wall behind another wing): the picture doesn't go there. Nor does it go onto a wall or roof slope the camera sees at a grazing angle (less than 10° between its line of sight and the surface, fading in up to 20°), where it would only be a smear of stretched pixels: the surface keeps its own color. The floor has no such fade, whatever the angle, so the ground stays visible far from the camera: its picture stops 30 m from the camera (walls and roof slopes: 25 m), fading over the last 30 %. A wide-angle lens bends straight lines (barrel distortion): the camera's `distortion` (fitted by the editor's camera view) straightens the picture as it is projected, and the corners pinned in the camera view make it fall exactly on them. Anything standing in the room is flattened onto the floor. The screen of a projecting camera is smaller and faint, so that it doesn't hide its own projection.
- Screens show a snapshot refreshed every 3 s (`refresh_interval`), or the live stream with `camera_view: live`.
- **Projected pictures** (`projection_picture`): a camera lined up in the editor matches the picture it was lined up on; once the camera turns (PTZ, a knock), a fresh picture would fall askew. So **Capture** a reference picture in the editor's camera view: by default (`frozen`) the camera always projects that picture. With `live`, it projects a snapshot taken every 5 minutes instead, but only as long as it still looks like the reference (their edges are compared, not their colors, so the light of the day doesn't matter): a snapshot that differs too much is not projected, and the camera's screen shows **Camera moved? Re-align it**. Black or failed snapshots are skipped: the last good picture stays. Gray night (infrared) pictures are checked like the others: one that matches is projected. `snapshot` projects the latest snapshot, refreshed every `refresh_interval`, as do cameras without a reference picture.
- **Windows on a projected facade** (`projected_windows`): the projected picture already shows the real windows and shutters, so a window drawn on top of it would hide and double them. On a facade an outdoor camera projects onto (the window falls in its picture), only the **outer side** of a window follows `projected_windows`; the inner side and the windows of other facades are drawn as usual.
- Room names on the floor, with their temperature and humidity, turn by quarter turns to read upright from where you look.
- **Day and night** (`lighting`): by default the scene follows the sun (`sun.sun`): it darkens through the twilight, from 6° above the horizon to 6° below it, to a night where what gives its own light stands out. `day` or `night` keeps it so. Camera pictures and screens, room names, fire and lamps are never dimmed.
- **Lights**: each light (or entity with `light: true`) hangs as a lamp under its ceiling, glowing in its color with a halo while on, grey while off. Like the models, lamps show through walls and roofs (`see_through`): a lit one stands out clearly. The windows of a room with a light on glow warm, from outside too.
- Grid units are taken as meters: walls are 2.5 high (`wall_height`). The roof is generated, a best effort, unless you draw it with `roofs` (below): the plan says nothing about it, so a hip roof is generated over each part of the home that no floor covers. A part that leans against a floor above (a strip along its wall, a wing ending against it) gets a lean-to roof rising to that wall instead.

## 3D models (`model`)

Give an entity of the plan a `model` and it stands in the 3D view as that object, where it is placed, its front facing `direction` (degrees clockwise from the top of the plan, `180` by default: facing down the plan). Models are seen **through walls and roofs**: what hides them lets them show, faint (turn it off with `see_through: false`). The 2D plan doesn't change: the entity keeps its icon or badge there, and a model's entity doesn't count in its room's temperature, humidity, lights or presence.

- **Aquarium** (`model: aquarium`), on its stand, with sand, rocks, plants and a few fish. Its size (`variant`): `nano` (45 cm long), `small` (60 cm), `medium` (100 cm, default) or `large` (150 cm); its depth and height follow its length, and `length` sets another one. Optional entities light it up and animate it:
  - `temperature_entity`: a digital thermometer on the front glass shows its temperature. Without it, the thermometer reads the aquarium's own entity when that is a temperature sensor.
  - `light_entity`: a flat lamp hung over the tank by two thin cables up to the ceiling. While on, its underside glows, a halo (like a ceiling lamp's, seen through walls and roofs) surrounds it and rays of light fall into the water and shimmer gently, by day as by night; while off, the lamp is dark and the water duller.
  - `air_entity`: an air pump beside the stand and an air stone in the tank; while on, bubbles rise from it.
  - `co2_entity`: a CO2 bottle beside the stand and a diffuser in the tank; while on, a mist of fine bubbles rises from the diffuser and the drop checker on the glass turns green (blue without CO2).
- **Car** (`model: car`), `variant` `dacia_spring` (default), `city`, `sedan` or `suv`, in its `color`. With a location (`location_entity`, or the entity itself when it is a `device_tracker` or a `person`), the car only shows at its place when that location is `home`. An electric car shows its battery on a badge floating over its roof: its level (`battery_entity`, or the car's own entity when it is a battery or a percentage), in red below 20 %, orange below 50 %, green above, with a bolt while it charges (`charging_entity`) or a plug while it is plugged in (`plug_entity`). Plugged in, a cable hangs from its charge port (in the front grille of a Dacia Spring, on the rear left wing of the others), with a light pulsing green while it charges, steady blue otherwise. Both entities can be binary sensors (`on`) or the charge and plug states of a car integration (`charging` / `charge_in_progress`, `plugged`…).
- **Pellet stove** (`model: pellet_stove`), `variant` `slim` (default: flat and tall), `cylinder` or `classic` (boxy, with a stone top), with its flue pipe up to the ceiling. While its entity heats, flames dance behind its glass and its glow warms the floor: a thermostat (`climate`) while its `hvac_action` is `heating` (or when it isn't off, without one), a sensor (its power) above `0`, anything else when on.

```yaml
entities:
  - { entity: light.aquarium, x: 2, y: 4.6, model: aquarium, variant: large, direction: 0, temperature_entity: sensor.aquarium_temperature, light_entity: light.aquarium, co2_entity: switch.aquarium_co2, air_entity: switch.aquarium_air }
  - { entity: climate.pellet_stove, x: 0.4, y: 2.5, model: pellet_stove, variant: cylinder, direction: 90 }
  - { entity: sensor.spring_battery, x: 14, y: 2.5, model: car, variant: dacia_spring, color: "#e8eaec", location_entity: device_tracker.spring, charging_entity: binary_sensor.spring_charging, plug_entity: binary_sensor.spring_plugged }
```

In the editor, select the entity and choose its **3D model**: its options follow.

## Drawn roof (`roofs`)

By default the roof is generated. Set `roofs` to draw it yourself, as rectangular **roof zones** (in plan units, like rooms). Without `roofs`, the generated roof is unchanged; with it, only your zones are roofed (`roofs: []` shows no roof at all).

You don't have to write it by hand: the editor draws it (step 11 of [Using the editor](#using-the-editor)).

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `x`, `y`, `w`, `h` | number | **Required** | The zone's rectangle, `w` and `h` greater than 0. |
| `slopes` | number | `4` | Number of slopes, see below. |
| `direction` | string | `south` | `north` (top of the plan), `east`, `south` or `west`; its meaning depends on `slopes`. |
| `pitch` | number | `35` | Slope angle in degrees, from 5 to 60. Ignored for `0`. |

| `slopes` | Roof | `direction` |
| :--- | :--- | :--- |
| `0` | Flat roof (no tiles) | ignored |
| `1` | Shed: one slope, a vertical wall under its high side and a triangle on each side | the side the slope faces (runs down towards) |
| `2` | Gable: two slopes, a vertical gable wall at each end | the slopes face `direction` and its opposite (`north` is `south`, `east` is `west`) |
| `3` | Three slopes and one vertical gable end (the lean-to) | the side **without** a slope, the one against a wall |
| `4` | Hip: four slopes | ignored |

A zone stands on the highest floor whose rooms cover its center (the ground floor if none), starting at that floor's wall top, and follows that floor's chips: the roof chip shows it, a floor chip hides it. Eaves overhang; under a gable or a high wall the roof stops flush with the wall. Projected pictures of outdoor cameras fall on the slopes and walls facing them.

```yaml
type: custom:ha-plooum-floorplan-card
view: 3d
roofs:
  - { x: 0, y: 0, w: 8, h: 4, slopes: 2, direction: south }              # gable over the upstairs
  - { x: 8, y: 0, w: 3, h: 5, slopes: 1, direction: east, pitch: 20 }    # shed over the wing
  - { x: 0, y: 4, w: 8, h: 1, slopes: 3, direction: north }              # strip against the upstairs wall
floors: [...]
```

## Using the editor

1. Add the card: the plan generated from your areas appears. Fix it, or click **Blank plan** to start from scratch.
2. **Draw a room**: drag on an empty spot of the grid. A drag that starts on a wall draws a room that shares it. Rooms snap to a half-unit grid.
3. **Move / resize a room**: drag it from the inside (its devices move with it); select it to get resize handles on its corners. Rename it and give it an icon in the form below the plan.
4. **Place an entity**: drag it from the list onto the plan, or click it to drop it in the middle of the selected room. Filter the list (Lights, Covers, Sensors…) or search by name, entity id or area. Tap the list's **Entities** header to fold it away (the editor remembers it on this device).
5. **Covers stick to the nearest wall** and are drawn as windows: drop them on or near a wall.
6. **Cameras** (the **Cameras** filter lists them): drop one where it is mounted, for instance on an outer wall. It first looks at the middle of its room, or away from the home outdoors. Select it and drag the round handle in front of it to aim it, or set its direction and field of view in the form. Its 3D settings (tilt, height, size and distance of its screen, projection) and the camera view below are folded in the **Advanced: 3D and projection** panel, under the form. A camera on an outer wall looking out is an outdoor camera.
   - **Camera view**: in the **Advanced** panel, the camera's picture with your plan drawn over it as the camera sees it with these settings (the outline of its room's floor, the corners and tops of its walls; for an outdoor camera, the outer walls facing it and the outlines of the outdoor rooms, minus what the house hides from it). The settings are right when the lines follow the room in the picture. With a lens distortion, the lines curve like the picture's.
   - **Line it up by dragging**: drag a round handle (a corner of the floor or the top of a wall) onto the same corner in the picture: it is pinned there when you let go, and **stays exactly where you dropped it**, whatever you pin next. Pin them in any order, as many as you like (up to 16). An outdoor camera only offers the 4 corners of the facade it sees best (the outer wall facing it that is largest in the picture): these 4 are enough. An indoor one offers the corners of its room. While you drag, a magnifier above your finger shows the picture zoomed around the corner, and a small plan shows which corner of the house you are placing (it also blinks on the editor's plan). The camera's settings (direction, tilt, then field of view and height from two pins, the picture's horizontal scale from four, lens distortion from five) follow the pins quietly, and place the corners you didn't pin; then the picture is warped so that each pinned corner falls exactly on its pin, here and projected in 3D. A plan measured a little wrong or a wide-angle lens no longer get in the way: the warp makes up for them (straight lines between badly placed pins may bend a little). Corners just out of the picture wait on its edge, dashed: drag them in. Tap a pin to remove it, or **Unpin** them all; with nothing pinned, dragging the picture itself turns the camera. Each drag is one undo step.
   - **Capture** (needs Home Assistant's *Image upload* integration, part of `default_config:`): keeps the camera's current picture as its reference picture, uploaded to Home Assistant. The camera view then shows it (the header says *reference picture*), you line the camera up on it, and it is the picture projected in 3D (see `projection_picture`). If the camera's current picture no longer looks like it, the camera view warns that the camera moved: capture a new one and line it up again. The 🗑 button forgets the reference picture.
   - **Setup view**: while you line up a camera with `projection` on (its **Advanced** panel open), the 3D view shows the projection from a point of view made for checking it, instead of the default framing. An outdoor camera is seen facing the facade offered for pinning (named by the side it faces: *south facade*), a little above it; an indoor camera from above, looking down at the middle of its room, with only its floor shown and no roof. A badge at the top-left of the 3D view says so (`Setup · <camera> — <facade or room>`). The view is set after each change to the alignment (a corner dropped, a pin removed, **Unpin**, the picture dragged, **Capture** or forgetting the reference picture, and changes to the direction, field of view, tilt, height or projection fields), not when you merely open the panel or select the camera, and it follows the preview as it reloads. Move the 3D view yourself (drag, wheel, zoom buttons, the home button, a camera chip) and it is a normal 3D view again: the badge reads *Free view* with a **Setup view** button that takes you back, and the next change to the alignment does the same. When the setup ends (panel folded, another camera or a room selected, projection turned off, dialog closed), the card goes back to the view it had. Only the preview in the editor dialog is affected, never the cards of your dashboard.
     In the editor dialog's preview, the card being edited is the one that takes this view. When the dialog shows no preview beside the editor (a narrow screen, such as a phone), a **Setup** / **3D preview** switch appears above the camera view: **3D preview** (titled *Projection preview*) replaces the camera view with a 3D view of the card in the setup view, so you can check the effect of an alignment made in **Setup**.
7. **Outdoor rooms**: draw a room for the garden or the terrace and tick **Outdoor**: it gets no walls and no roof.
   **Rooms that aren't rectangles** (an L-shaped living room, the garden all around the home): draw them as several rooms with the same name. Rooms of a floor with the same name (all indoor, or all outdoor) make a single room: its name and climate are shown once (in its largest zone), its sensors, lights and devices are those of all its zones, a tap on any zone opens its panel, and no wall is drawn between its zones (in 2D and 3D).
8. **Remove an entity**: drag it out of the plan, or select it and click **Remove from plan**.
9. **Undo** (button or `Ctrl+Z`) reverts the last changes. With the plan focused, arrows move the selection, `Shift` + arrows resize a room, `Delete` removes it.
10. **Floors**: `+ Floor` adds one (floors are stacked in this order in 3D, the first one on the ground); `+ Same walls` adds one with the same walls as the current floor (its indoor rooms, renamed `Room 1`, `Room 2`…, without their entities). Select no room nor entity to rename or delete the current floor.
11. **Roof**: the **Roof** chip, after the floors, switches the plan to the roof layer (the entity list and `+ Same walls` give way to it). The outer walls of every floor are drawn as guides (the ground floor solid, the floors above dashed and lighter), the outdoor rooms faintly. The roof is shown as **zones**, pre-filled from the generated roof (a hip roof, or a lean-to against the floor above), each with a glyph: an arrow down every slope, a dashed ridge for 2 and 3 slopes, *flat* for none, and its pitch. Draw a zone like a room: drag on the grid, move it by its inside, resize it by the corner handles of the selected zone; `+ Roof zone` adds a 3 × 3 zone in the middle of the plan. Select a zone to choose its **Slopes** (flat, 1 slope, 2 slopes, 3 slopes, 4 slopes), its **Direction** (not for flat and 4 slopes; a line under the field says what it means for the chosen type) and its **Pitch** (5 to 60°, not for flat), or **Delete zone**. Nothing is written until you change something: the first change saves the whole list, pre-filled zones included, as `roofs`, and the preview shows the new roof in 3D. **Automatic roof** (shown while `roofs` is set) removes `roofs`, back to the generated roof. Everything is undoable. Deleting every zone leaves `roofs: []`: no roof.

**From my areas** regenerates the whole plan from your areas (after confirmation).

## Language

The card (labels, tooltips, messages, texts drawn in the 3D view) speaks French when your Home Assistant profile's language is French, English otherwise. Area, floor, room and entity names, and anything you typed in the configuration, are shown as they are. The visual editor is still in English for now.

## Configuration Parameters

The editor writes this configuration for you; it can also be written by hand. Positions and sizes are in grid units (one square of the editor grid); `x` grows to the right and `y` downwards.

### Card

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | string | **Required** | `custom:ha-plooum-floorplan-card` |
| `title` | string | — | Title shown above the plan. |
| `temp_min` | number | `17` (`63` in °F) | Temperature shown as a blue floor. |
| `temp_max` | number | `27` (`81` in °F) | Temperature shown as a red floor. |
| `climate_display` | string | `thermometer` | In 3D, how a room shows its temperature and humidity (when the roof is off): `thermometer` (a glass jar and thermometer on the floor, see below) or `label` (a line in the room's floor label). |
| `humidity_max` | number | `60` | Humidity (%) from which a room is too humid: its jar's water turns violet, with bubbles. |
| `view` | string | `2d` | View shown when the card opens: `2d` or `3d`. |
| `roof` | boolean | `true` | In 3D, start with the whole home closed, with its roof. `false` starts on the top floor, open. |
| `see_through` | boolean | `true` | In 3D, the models (`model`) and the lamps show through the walls and roofs that hide them (faint, a lit lamp clearer). |
| `lighting` | string | `sun` | Daylight in 3D: `sun` (follows `sun.sun`: darker at night, no change without it), `day` or `night`. |
| `wall_height` | number | `2.5` | Wall height in 3D, in grid units. |
| `camera_view` | string | `snapshot` | Pictures of the 3D floating screens: `snapshot` (an image refreshed every `refresh_interval`) or `live` (the live stream). The screens standing in the scene always show snapshots, and the screen zoomed on the live stream. The 2D plan always shows snapshots: a tap on a preview opens the live view. |
| `camera_previews` | string | `hover` | Camera previews on the 2D plan: `hover` (shown while the mouse is on a camera, or after a tap on it) or `always` (also a small thumbnail next to each camera at all times, refreshed every 5 minutes; thumbnails are kept on the device (browser storage, a few dozen KB), so opening the dashboard again or switching views shows them at once without loading them again until they are 5 minutes old; a snapshot that fails or comes out black keeps the previous one, and an unavailable camera shows its last picture greyed). A tap on a thumbnail opens the camera's live view; its ↻ button (top right, shown on hover with a mouse) reloads the picture now. Thumbnails try to hide nothing: not each other, nor the markers, windows and room names. They move a little away from their camera (linked to it by a dashed line) or shrink if needed. Set `preview_position` on a camera to choose its side. |
| `refresh_interval` | number | `3` | Seconds between two snapshots of a camera (3D screens, 2D previews and the room panel). |
| `projection_picture` | string | `frozen` | Picture projected by the cameras with `projection: true` and a reference picture (`reference_picture`, see the editor's **Capture**): `frozen` (always the reference picture), `live` (a snapshot taken every 5 minutes, as long as it still looks like the reference; otherwise the last good one stays and the camera shows *Camera moved? Re-align it*) or `snapshot` (the latest snapshot, every `refresh_interval`, unchecked). Cameras without a reference picture always project the latest snapshot; cameras with a `preview_entity` project their preview instead. In the editor, under **Advanced** in the card settings. |
| `projected_windows` | string | `overlay` | How the outer side of a window shows on a facade an outdoor camera projects onto (one it sees at less than 20°, where its picture fades out, doesn't count: the window is drawn as usual): `overlay` (the window, with the projected picture cast over it at 70 %, so the shutter shows through), `solid` (the window opaque, over the picture), `outline` (only the window's outline and the shutter's bottom edge) or `hidden` (nothing: the picture alone). The inner side is unchanged. In the editor, under **Advanced** in the card settings. |
| `screen_mode` | string | `world` | Camera screens in 3D: `world` (in the scene, in front of the camera), `billboard` (floating flat on the view next to the camera) or `none`. |
| `floors` | list | generated | The plan, one item per floor (see below). Leave it out to generate the plan from your areas. |

### Floor (`floors` items)

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `name` | string | Name shown on the floor chip. |
| `rooms` | list | Rooms of the floor (see below). |
| `entities` | list | Entities placed on the floor (see below). |

### Room (`rooms` items)

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `name` | string | Room name, shown in its top-left corner. Rooms with the same name make one room drawn as several zones (see **Rooms that aren't rectangles** above). |
| `icon` | string | Optional MDI icon shown before the name. |
| `x`, `y` | number | Top-left corner. |
| `w`, `h` | number | Width and height. |
| `outdoor` | boolean | Garden, terrace…: no walls and no roof. |
| `temperature` | string | Optional temperature sensor of the room, without placing it on the plan (added to the sensors placed in the room). The plan generated from your areas takes the area's own temperature sensor (set in the area's settings). |
| `humidity` | string | Optional humidity sensor of the room, without placing it on the plan, as `temperature`. |

Walls shared by two rooms are drawn thin; outer walls are drawn thick.

### Entity (`entities` items)

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `entity` | string | Entity id. |
| `x`, `y` | number | Position. An entity belongs to the (smallest) room containing it. |
| `name` | string | Optional name, instead of the friendly name. |
| `icon` | string | Optional icon, instead of the state icon. |
| `light` | boolean | Lights up its room like a light: `true` for an on/off device that isn't a `light.*` (a plug powering a lamp, a switch, an input boolean…), `false` to stop a `light.*` from glowing. Default: `true` for `light.*` only. |
| `length` | number | Covers: window length, default `1.5`. Aquariums: their length, default that of their size (`variant`). |
| `model` | string | In 3D, the object this entity stands for: `aquarium`, `car` or `pellet_stove` (see [3D models](#3d-models-model)). Not for covers and cameras. |
| `variant` | string | Models: `medium`, `nano`, `small` or `large` for an aquarium; `dacia_spring`, `city`, `sedan` or `suv` for a car; `slim`, `cylinder` or `classic` for a pellet stove. Default: the first one. |
| `color` | string or list | Cars only: body color, a CSS color (`"#2b4a7a"`) or `[r, g, b]`. Default light grey. |
| `location_entity` | string | Cars only: where the car is (a `device_tracker`, a `person`…): it only shows when its state is `home`. |
| `battery_entity` | string | Cars only: its battery level (%), shown on a badge over its roof. Default: its own entity, when it is a battery or a percentage. |
| `charging_entity`, `plug_entity` | string | Cars only: whether it charges / is plugged in: `on`, or a charge / plug state (`charging`, `charge_in_progress`, `plugged`, `plugged_in`…). |
| `temperature_entity` | string | Aquariums only: the temperature its thermometer shows on the glass. Default: its own entity, when it is a temperature sensor. |
| `light_entity`, `co2_entity`, `air_entity` | string | Aquariums only: its light, CO2 and air pump, each shown and animated while on. |
| `floor_length` | boolean | Covers only: the window goes down to the floor (French window, bay window), in 3D. Default `false`. |
| `direction` | number | Cameras: where it looks, in degrees clockwise from the top of the plan (`0` up, `90` right). Default: the middle of its room, or away from the home outdoors. Models: where its front faces, default `180`. |
| `fov` | number | Cameras only: horizontal field of view, default `90`. |
| `tilt` | number | Cameras only: degrees looking down, default `15`. |
| `height` | number | Cameras only: height above the floor, default `2.2`. |
| `screen_size` | number | Cameras only: max width of its screen in 3D, default `2.4`. |
| `screen_distance` | number | Cameras only: max distance from the camera to its screen in 3D, default `2.5` (the screen always stops before the first wall). |
| `preview_position` | string | Cameras only: side of the camera where its preview goes on the 2D plan (the preview shown on hover or tap, and the thumbnail of `camera_previews: always`): `auto` (default), `top`, `bottom`, `left` or `right`. In `auto`, the preview goes on the side with the most room, and the thumbnail where it hides the least (see `camera_previews`). |
| `distortion` | number | Cameras only: lens distortion, `0` (default) for none, negative for the barrel distortion of wide-angle lenses (straight lines bulge out from the center; around `-0.1` to `-0.4`), positive for a pincushion one. From `-0.9` to `0.3`. Fitted by the editor's camera view from five pinned corners. |
| `x_scale` | number | Cameras only: horizontal scale of the picture, for a stream scaled to another ratio than the camera's sensor (or with non-square pixels), where everything shows narrower (`< 1`) or wider (`> 1`). From `0.7` to `1.4`, default `1`. Fitted by the editor's camera view from four pinned corners. |
| `stretch_x`, `stretch_y`, `stretch_z` | number | Cameras only: the plan's width, depth and wall height as this camera sees them (`1.03`: 3% more), around the middle of the floor's rooms. From `0.7` to `1.3`, default `1`. Only this camera's picture follows. Kept for older configurations: the pinned corners (`pins`) now make up for a plan measured wrong. |
| `shift_x`, `shift_y` | number | Cameras only: shift of the plan as this camera sees it, after the stretch. From `-2` to `2`, default `0`. Kept for older configurations, as the stretch. |
| `pins` | list | Cameras only: corners pinned in the editor's camera view, `{ x, y, z, u, v }` each: a point of the plan (`z` above the floor) and where it shows in the picture (`u`, `v` from `0` to `1` across and down it). The picture is warped so that each one falls exactly on its point, in the camera view and projected in 3D. Up to 16. |
| `projection` | boolean | Cameras only: in 3D, project the picture onto what the camera sees: the floor and walls of its room, or outdoors the ground, the outer walls and the roof. Default `false`. |
| `preview_entity` | string | Cameras only: an image entity of the [Plooum CamPreview](https://github.com/plooum/HA-Plooum-CamPreview) integration (`image.<camera>_preview`), the camera's last good picture, taken regularly on the Home Assistant side with black pictures and pictures of a turned camera left out. When set: the 2D thumbnails (`camera_previews: always`) show it, and their reload button asks the integration for a new one; while the camera is unavailable, or answers no picture or only black ones while its entity stays available (a camera offline behind an integration that doesn't notice), its screens (2D preview, 3D screens, room panel) show it with why (the camera's state, or *No picture*) and the time of the picture, and come back to the camera's own picture as soon as it answers again; with `projection: true`, the camera projects it, whatever `projection_picture`, and its screen shows **Camera moved? Re-align it** while the preview reports the camera turned. It also stands in for the camera's picture until its first snapshot has loaded. Falls back to the usual pictures while the entity is missing or has no picture yet. In the editor, with the camera's direction and field of view. |
| `reference_picture` | string | Cameras only: id of the picture uploaded with the editor's **Capture** (Home Assistant's image upload), on which the camera is lined up and which it projects (see `projection_picture`). |

**Room climate jar (3D).** With the roof off, each indoor room shows a misted glass jar standing at its temperature sensor (else its humidity sensor, else the room's centre), drawn flat over the view and sized by its distance (it is not hidden by the walls). The water is as high as the humidity (light blue; violet with rising bubbles from `humidity_max`), and the glass mists up from 35 % to 65 %. A thermometer through the jar has a liquid column as high as the temperature (between `temp_min` and `temp_max`) and the colour of the floor. A frosted glass tag beside it reads the two values. A room with only a temperature shows the thermometer alone, one with only a humidity the jar alone. The room's floor label then keeps just its name.

How each entity is shown:

| Entity | On the plan |
| :--- | :--- |
| `light.*`, or any on/off entity with `light: true` | Icon; when on, a glow around it in the light's color (warm white without one), as bright as the light. |
| `sensor.*` with `device_class: temperature` | Room temperature (average if several) and floor color. Outside any room: a value badge. |
| `sensor.*` with `device_class: humidity` | Room humidity (average if several), next to its temperature in its label, its panel and on its floor in 3D. Outside any room: a value badge. |
| other `sensor.*` | A value badge. |
| `cover.*` on a wall | A window with its shutter; drag along it to set the position. Off a wall: an icon. |
| `binary_sensor.*` door / window / opening | Icon, red when open. |
| `binary_sensor.*` motion / occupancy / presence | Icon; the room outline pulses when detected. |
| `climate.*` | Icon; its current temperature is used when the room has no temperature sensor. |
| `camera.*` | Icon and view cone. In 3D: the camera and its picture on a screen in front of it (or floating next to it), projected onto the room with `projection: true`. |
| anything else | Icon, highlighted when active. |

A tap toggles lights, switches, fans and input booleans, runs scenes, scripts and buttons, shows a camera's preview, and opens the details of anything else. A long press always opens the details.

## Example

```yaml
type: custom:ha-plooum-floorplan-card
title: Home
view: 3d
floors:
  - name: Ground floor
    rooms:
      - { name: Living room, icon: "mdi:sofa", x: 0, y: 0, w: 7, h: 5 }
      - { name: Kitchen, icon: "mdi:stove", x: 7, y: 0, w: 4, h: 3 }
      - { name: Hallway, x: 7, y: 3, w: 4, h: 2 }
      - { name: Garden, icon: "mdi:flower", x: 0, y: 5, w: 11, h: 4, outdoor: true }
    entities:
      - { entity: light.living_room, x: 3, y: 2.5 }
      - { entity: sensor.living_room_temperature, x: 6, y: 1 }
      - { entity: cover.living_room, x: 3.5, y: 0, length: 2.5 }  # on the top wall
      - { entity: light.kitchen, x: 9, y: 1.5 }
      - { entity: binary_sensor.front_door, x: 10.25, y: 4.25 }
      - { entity: binary_sensor.hallway_motion, x: 8, y: 4 }
      - { entity: sensor.outdoor_temperature, x: 12, y: 2 }       # outside: a badge
      - { entity: camera.garden, x: 3.5, y: 5, direction: 180 }  # on the outer wall, looking at the garden
      - { entity: camera.living_room, x: 0.25, y: 0.25, direction: 135, fov: 110, tilt: 20, projection: true }
  - name: Upstairs
    rooms:
      - { name: Bedroom, icon: "mdi:bed", x: 0, y: 0, w: 5, h: 4 }
    entities:
      - { entity: light.bedroom, x: 2.5, y: 2 }
      - { entity: cover.bedroom, x: 0, y: 2 }                     # on the left wall
```
