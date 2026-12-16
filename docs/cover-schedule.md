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
- **Covers**: tap to add or remove. A cover belongs to one group: the covers of other groups are greyed.
- **Opening** and **Closing**, for every day or, with **Different plan on the weekend**, Monday to Friday and the weekend:
  - **Not automatic**, **At a time**, or **With the sun**: sunrise / sunset, the civil dawn or dusk (−6°: lights needed), nautical (−12°), astronomical (−18°: pitch dark), or a **sun elevation** of your choice (5° for a sun already a little up), with an **offset** in minutes.
  - **Not before** / **Not after** (sun only): bounds, such as *sunrise but not before 07:30*, or *pitch dark but not after 22:00* (in June the sky never gets pitch dark: without a bound, the covers close at solar midnight, around 01:50 in Paris).
  - **Position**: where the covers go (100 % open, 0 % closed; 50 % for a half-open bedroom).
- **Doors**: a cover tied to a door (`binary_sensor`, `input_boolean`) is not lowered while the door is open; it closes when the door does.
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
