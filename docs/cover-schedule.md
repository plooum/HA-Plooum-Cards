# Ha Plooum Cover Schedule Card

`type: custom:ha-plooum-cover-schedule-card`

Opens and closes groups of roller shutters at a time of day or with the sun. The card is the interface of the **[Plooum Cover Scheduler](https://github.com/plooum/HA-Plooum-CoverScheduler)** integration, which stores the groups and moves the covers, even when no dashboard is open: install it first (HACS, custom repository, category *Integration*), then add it in *Settings → Devices & services*.

![Cover schedule card](previews/cover-schedule.png)

## On the card

- One row per **group** (covers driven together, a room or a floor for instance): its next opening (↑) and closing (↓), and a strip of today with the part of the day the covers are open, a tick per extra event and the current time.
- The **switch** turns the group's automation on or off (also `switch.<group>_automation`).
- **↑ / ↓** open or close the group now, to today's positions.
- A cover held up by an open door, or waiting because it is unavailable, gets a line under its group.
- A **chip per mode** under the strip (the modes the group can use): a tap forces the group's covers to the mode's positions. Needs Plooum Cover Scheduler 0.4.0.
- **Away** (top right, for the whole house): tap it when you leave, and again when you are back. The covers move at once to the Away version of the last mode applied to their group, then every mode uses its Away version, when it has one, until you are back. A cover moved by hand since stays put, and so do the groups whose automation is off or whose last event was a plain position. The modes with an Away version have a small house icon on their chip. Also `switch.cover_scheduler_away`, for your automations (its id follows Home Assistant's language). Shown once there is a mode; needs Plooum Cover Scheduler 0.7.0.
- **Settings** (or a tap on a group's name) opens the settings.

## The settings

A tab per group, a **Modes** tab (see below), **+** to create a group, then:

- **Name** and **Automation on**.
- **Covers**: listed by floor and room (Home Assistant's areas; the covers without a room last), with a **search** field. Tick a room to add all its covers at once, or open it to pick them one by one. A cover belongs to one group: the covers of other groups are listed apart, under **In other groups**.
- **Covers of the group**: a line per cover, with its door and its own positions when it has some. The gear opens its settings:
  - **Door**: a door (`binary_sensor`, `input_boolean`) that holds the cover up: it is not lowered while the door is open, and closes when the door does.
  - **When opening** / **When closing**: the cover's own position, instead of the group's (*As the group*). For a shutter that stops at 15 % in the evening to let the cats through, for instance. It applies on weekdays and on the weekend. Needs Plooum Cover Scheduler 0.2.0.
  - **×** takes the cover out of the group.
- **Opening** and **Closing**, for every day or, with **Different plan on the weekend**, Monday to Friday and the weekend:
  - **Not automatic**, **At a time**, or **With the sun**: sunrise / sunset, the civil dawn or dusk (−6°: lights needed), nautical (−12°), astronomical (−18°: pitch dark), or a **sun elevation** of your choice (5° for a sun already a little up), with an **offset** in minutes.
  - **Not before** / **Not after** (sun only): bounds, such as *sunrise but not before 07:30*, or *pitch dark but not after 22:00* (in June the sky never gets pitch dark: without a bound, the covers close at solar midnight, around 01:50 in Paris).
  - **Position**: where the covers go (100 % open, 0 % closed; 50 % for a half-open bedroom).
  - **Target**: *Position*, or one of the modes the group can use: the event then moves each cover of the mode to its position, and the position slider goes away (needs Plooum Cover Scheduler 0.4.0).
- **Add an event**: more openings and closings in the plan (up to 8), for a shutter half-closed at dusk to let the cats in, then closed at 23:00. Each one is an **Opening** or a **Closing** (the sun rises for an opening, sets for a closing), at a time or with the sun, with its bounds and position; **×** removes it. A cover's own position does not apply to them. Needs Plooum Cover Scheduler 0.3.0. An extra event can also be **Forced**: it moves the covers to the position either way, up or down (needs Plooum Cover Scheduler 0.4.0). A forced event with the sun picks **Sun rising** or **Sun setting**, which decides the sun labels and the times.
- **Modes** (tab): a mode is a set of cover positions (*Night*, *Cats out*, *Sun protection*), edited one at a time like a group: a chip per mode, **New mode** to create one, then:
  - **Name**.
  - **Groups**: **All groups**, or the groups that can use it (a mode shared by every group, or by some).
  - **Positions**: for each cover of those groups, **Included** and a 0 to 100 % slider. A cover that is not included is not moved by the mode.
  - **Standard** / **Away**: the positions used all the time, and an optional second set for when Away is on. **Define an Away version** starts from the standard positions; **Remove the Away version** goes back to a single set (needs Plooum Cover Scheduler 0.7.0).
  - **Use current positions** sets every cover of the groups to where it is now (unavailable covers are skipped), in the version shown.
  - **Apply now** forces the covers to the mode's positions (enabled once the mode is saved, for the version in force: turn Away on to try the Away one).
  - **Save**, **Cancel** and **Delete**: the integration refuses to delete a mode an event uses, to take away a group that uses it, or to reuse a name; its message is shown as is. Needs Plooum Cover Scheduler 0.4.0.
- **Options**: **Stagger**, the seconds between two covers of the group; **Random shift**, ± minutes that move the times a little every day, for a lived-in look when you are away.
- **Coming days**: the opening, closing and extra events of the next seven days, computed by the integration as you edit. A forced event has a ⇅ icon; an event that targets a mode shows the mode's name when hovered.

Changes are kept until **Save**; **Cancel** drops them. **Delete** removes the group: its covers no longer move by themselves.

The covers move only at the times shown: a cover moved by hand stays where it is until the next one. An opening never lowers a cover and a closing never raises one: a shutter closed by hand before a half-closing at dusk stays closed (Plooum Cover Scheduler 0.3.0). See the [integration's README](https://github.com/plooum/HA-Plooum-CoverScheduler#how-it-behaves) for the details.

## Language

The card speaks French when your Home Assistant profile's language is French, English otherwise.

## Options

| Option | Default | Description |
| :--- | :--- | :--- |
| `title` | `Shutters` | Title of the card. |
| `groups` | all | Groups shown, by name or id (the visual editor lists them). |

```yaml
type: custom:ha-plooum-cover-schedule-card
title: Upstairs
groups:
  - Bedroom
  - Kids
```
