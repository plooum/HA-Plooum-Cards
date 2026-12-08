# HA Plooum Gallery Card

`type: custom:ha-plooum-gallery-card`

Browses the videos and photos a camera recorded into a Home Assistant media folder (`media_source`), one day at a time: a player, a 24 h timeline and a grid of thumbnails. It opens on the most recent day that has recordings.

Pointed at a [Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder) folder, it shows the photos and videos of **all the cameras in one card, grouped by camera**: see [Plooum CamRecorder](#plooum-camrecorder).

## File layout

The card accepts two organizations of the recordings, and a mix of both. Photos (JPEG, PNG, WebP, GIF, BMP) and videos can sit side by side.

1. One folder per day, holding one file per recording, both named after their date and time:

```
<media_source>/<YYYY-MM-DD>/<HH:MM:SS>-<HH:MM:SS>.<ext>
e.g. rec_cam_entree/videos/2026-07-11/10:32:20-10:35:20.mp4
```

2. Flat files named after the start and the end of the clip as Unix timestamps (seconds), directly in `media_source` (or inside a day folder):

```
<media_source>/<start epoch>-<end epoch>.<ext>
e.g. rec_cam_entree/videos/1794032417-1794032495.mp4
```

This is what `path_datetime_format: X` of camera-gallery-card produces. A clip belongs to the day of its start, in Home Assistant's time zone when your profile follows the server time zone, otherwise in the browser's. A clip that runs past midnight stops at 24 h on the timeline. An epoch clip inside a day folder stays in that day.

The file name gives the start and the end of the clip. Folders and files that do not match are ignored. There are no favorites and no continuous playback.

## File naming

By default (`filename_format` blank or `auto`) the card tries both layouts above: `{start:HH:mm:ss}-{end:HH:mm:ss}` and `{start:X}-{end:X}`, plus `{start:HH-mm-ss}` (the photos of Plooum CamRecorder), with day folders named `YYYY-MM-DD`. If your recorder names its files differently, set the format yourself.

A format is a pattern in which `{start:FMT}` is required and `{end:FMT}` is optional; everything else is literal text. The extension is ignored. `FMT` is made of these tokens (any other letter is an error and makes the card fail to load, as does a missing `{start:…}`):

| Token | Meaning |
| :--- | :--- |
| `X` | Unix time in seconds (read in Home Assistant's time zone when your profile follows the server, else the browser's) |
| `x` | Unix time in milliseconds (same time zone rule) |
| `YYYY` `MM` `DD` | Year, month, day, as written in the name (local wall-clock time, no conversion) |
| `HH` `mm` `ss` | Hour (24 h), minute, second, as written in the name (no conversion) |

If the format gives no date (no `X` / `x`, nor `YYYY` + `MM` + `DD`), the date comes from the day folder; such a file placed directly in `media_source` is ignored. Without `{end:…}` the clip ends where it starts (a minimal-width segment on the timeline) and its label is the start time only.

Examples:

| `filename_format` | Matches |
| :--- | :--- |
| `{start:X}-{end:X}` | `1794032417-1794032495.mp4` (this is what `path_datetime_format: X` of camera-gallery-card produces) |
| `{start:HH:mm:ss}-{end:HH:mm:ss}` | `07:20:17-07:23:00.mp4` inside a day folder |
| `rec_{start:YYYYMMDD_HHmmss}` | `rec_20261107_072017.mp4` (07:20:17 on 2026-11-07, no end) |

`folder_format` (default `YYYY-MM-DD`) names the day folders with the date tokens `YYYY`, `MM` and `DD` (all three are required), e.g. `DD.MM.YYYY`.

## Plooum CamRecorder

[Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder) saves photos and videos of every camera as:

```
<folder>/<camera>/photos/<YYYY-MM-DD>/<HH-MM-SS>.jpg
<folder>/<camera>/videos/<YYYY-MM-DD>/<start epoch>-<end epoch>.mp4
```

Point `media_source` at `<folder>` (the one that holds a folder per camera) and the card recognizes it by itself: nothing else to set. It then shows, for the displayed day, the photos and videos of every camera, **grouped by camera**:

- one timeline lane per camera, with its name above it;
- one section of thumbnails per camera, titled with its name and its number of recordings;
- the camera's name and the time over the player.

A camera is named after its camera entity (`camera.<folder name>`), or after its folder when there is no such entity. Cameras are sorted by name; a camera with nothing on the displayed day is left out. A new camera shows up by itself with its first recording.

```yaml
type: custom:ha-plooum-gallery-card
media_source: media-source://media_source/plooum_camrecorder
```

The media id depends on how the folder is declared: `media-source://media_source/local/plooum_camrecorder` when it is inside the default media folder, `media-source://media_source/<name>` when it is a media folder of its own (`homeassistant: media_dirs:`). The media browser shows the right one.

To show only one camera, point `media_source` at its `videos` or `photos` folder (one kind) instead.

## Layout

1. The player: the selected recording, the most recent of the day when the card opens. A video starts playing only with `autoplay`; a photo is shown whole.
2. A bar: **Today** (back to the most recent day that has recordings), then `‹` / the displayed date / `›`, which jump to the previous / next day that has recordings (empty folders are skipped) and are disabled at either end.
3. Filters, when there is something to filter: one chip per camera (when several have recordings that day) and **Photos** / **Videos** (when the day has both). A tap hides or shows them, in the timeline and in the thumbnails.
4. A 24 h timeline with a mark every 6 h, one segment per clip (at least 4 px wide so that it stays clickable) and one dot per photo; one lane per camera for Plooum CamRecorder. The selected recording is solid, the others dimmed. Hover for its time; click to show it.
5. The thumbnails, most recent first, with the start time (`HH:MM`), and a camera icon on photos (a video icon on videos too when the day has both). Click to show it.

Over the player, two buttons act on the shown recording:

- **Download** (`mdi:download`) saves the file on your computer or phone, named `<camera>_<YYYY-MM-DD>_<HH-MM-SS>.<ext>` (without the camera for a plain folder).
- **Delete** (`mdi:delete`) removes the file from Home Assistant's media folder, after a confirmation: it cannot be undone. Only administrators see it (Home Assistant only lets them delete media). The card then shows the recording just before it, or the most recent day that still has recordings.

Thumbnails are made in your browser when they come near the screen (a small copy of each photo, one frame of each video, two at a time) and kept in memory. A video that cannot be played shows "This video can't be played", a photo that cannot be shown "This photo can't be shown".

## Language

The card and its editor speak French when your Home Assistant profile's language is French, English otherwise.

## Configuration Parameters

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | string | **Required** | `custom:ha-plooum-gallery-card` |
| `media_source` | string | **Required** | The media source folder that holds the day folders, e.g. `media-source://media_source/rec_cam_entree/videos`, or a Plooum CamRecorder folder (one folder per camera), see [Plooum CamRecorder](#plooum-camrecorder) |
| `filename_format` | string | `auto` | Pattern of the recording file names, see [File naming](#file-naming). Blank or `auto` accepts both layouts above |
| `folder_format` | string | `YYYY-MM-DD` | Pattern of the day folder names (date tokens only) |
| `autoplay` | boolean | `false` | Play the selected video when the card opens |
| `muted` | boolean | `true` | Mute the player |
| `thumb_size` | number | `140` | Width of the thumbnails, in px |
| `show_timeline` | boolean | `true` | Show the 24 h timeline |
| `show_download` | boolean | `true` | Show the download button over the player |
| `show_delete` | boolean | `true` | Show the delete button over the player (administrators only) |
| `timeline_color` | string | `var(--accent-color)` | Color of the timeline segments, of the selected thumbnail and of the active filters |

## Example

```yaml
type: custom:ha-plooum-gallery-card
media_source: media-source://media_source/rec_cam_entree/videos
thumb_size: 160
timeline_color: "#ff9800"
```

The folder must be declared in Home Assistant (`homeassistant: media_dirs:` in `configuration.yaml`, or the Media folder add-on) and readable through the media browser.
