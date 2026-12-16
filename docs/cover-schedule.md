# Ha Plooum Cover Schedule Card

`type: custom:ha-plooum-cover-schedule-card`

Opens and closes groups of roller shutters at a time of day or with the sun. The card is the interface of the **[Plooum Cover Scheduler](https://github.com/plooum/HA-Plooum-CoverScheduler)** integration, which stores the groups and moves the covers, even when no dashboard is open: install it first (HACS, custom repository, category *Integration*), then add it in *Settings → Devices & services*.

![Cover schedule card](previews/cover-schedule.png)

## On the card

- One row per **group** (covers driven together, a room or a floor for instance): its next opening (↑) and closing (↓), and a strip of today with the part of the day the covers are open and the current time.
- The **switch** turns the group's automation on or off (also `switch.<group>_automation`).
- **↑ / ↓** open or close the group now, to today's positions.
- A cover held up by an open door, or waiting because it is unavailable, gets a line under its group.
- **Settings** (or a tap on a group's name) opens the settings.

## The settings

A tab per group, **+** to create one, then:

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
- **Options**: **Stagger**, the seconds between two covers of the group; **Random shift**, ± minutes that move the times a little every day, for a lived-in look when you are away.
- **Coming days**: the opening and closing of the next seven days, computed by the integration as you edit.

Changes are kept until **Save**; **Cancel** drops them. **Delete** removes the group: its covers no longer move by themselves.

The covers move only at the times shown: a cover moved by hand stays where it is until the next one. See the [integration's README](https://github.com/plooum/HA-Plooum-CoverScheduler#how-it-behaves) for the details.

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
