#!/usr/bin/env bash
# Test recordings for the gallery card: 5 s H.264 clips named <HH:MM:SS>-<HH:MM:SS>.mp4 in
# $PLOOUM_MEDIA_DIR/videos/<YYYY-MM-DD>/ (default dev/ha-config/media/rec_cam_entree), dates relative
# to today. Idempotent: only missing clips are made, generated day folders older than 6 days are removed.
#   today: 3 clips; D-1: empty folder; D-2: 2 clips + notes.txt (must be ignored); D-5: 1 clip.
set -euo pipefail
DEV="$(cd "$(dirname "$0")" && pwd)"
ROOT="${PLOOUM_MEDIA_DIR:-$DEV/ha-config/media/rec_cam_entree}/videos"
mkdir -p "$ROOT"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found: no test videos" >&2; exit 0; }

# Generated day folders older than 6 days.
OLDEST="$(date -d '-6 days' +%F)"
for d in "$ROOT"/????-??-??; do
  [[ -d "$d" ]] || continue
  [[ "$(basename "$d")" < "$OLDEST" ]] && rm -rf "$d"
done

day() { date -d "-$1 days" +%F; }

clip() { # <days ago> <name without extension>
  local dir="$ROOT/$(day "$1")" f="$2.mp4"
  mkdir -p "$dir"
  [[ -s "$dir/$f" ]] && return 0
  local src="testsrc=size=320x180:rate=15:duration=5"
  # The ":" of the time separate the filter options: escape them. Font from fontconfig when present.
  local text="${2%%-*}" font=""
  text="${text//:/\\:}"
  command -v fc-match >/dev/null && font="fontfile=$(fc-match -f '%{file}' sans):"
  # Fall back to the bare test pattern if drawtext is unavailable.
  ffmpeg -loglevel error -y -f lavfi -i "$src" \
    -vf "drawtext=${font}text='${text}':x=(w-tw)/2:y=h-40:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$dir/$f" 2>/dev/null \
  || ffmpeg -loglevel error -y -f lavfi -i "$src" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$dir/$f"
}

clip 0 "07:20:00-07:23:00"
clip 0 "12:05:10-12:08:10"
clip 0 "18:40:00-18:43:00"
mkdir -p "$ROOT/$(day 1)"
clip 2 "09:00:00-09:03:00"
clip 2 "21:15:30-21:18:30"
echo "Not a recording." > "$ROOT/$(day 2)/notes.txt"
clip 5 "03:10:00-03:13:00"

# Flat files named <start epoch>-<end epoch>.mp4 in rec_cam_entree/epoch/ (start in local time).
#   today: 08:15:00 + 90 s and 14:30:00 + 6 s; D-3: 22:50:00 + 1200 s (crosses midnight).
EROOT="$(dirname "$ROOT")/epoch"
mkdir -p "$EROOT"
OLDEST_EPOCH="$(date -d "$OLDEST 00:00:00" +%s)"
for f in "$EROOT"/*.mp4; do
  [[ -f "$f" ]] || continue
  n="$(basename "$f")"
  (( ${n%%-*} < OLDEST_EPOCH )) && rm -f "$f"
done

epoch_clip() { # <days ago> <HH:MM:SS> <duration in s>
  local s e f text
  s="$(date -d "$(day "$1") $2" +%s)"
  e=$((s + $3))
  f="$EROOT/$s-$e.mp4"
  [[ -s "$f" ]] && return 0
  text="${2%:*}"
  text="${text//:/\\:}"
  local src="testsrc=size=320x180:rate=15:duration=5" font=""
  command -v fc-match >/dev/null && font="fontfile=$(fc-match -f '%{file}' sans):"
  ffmpeg -loglevel error -y -f lavfi -i "$src" \
    -vf "drawtext=${font}text='${text}':x=(w-tw)/2:y=h-40:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$f" 2>/dev/null \
  || ffmpeg -loglevel error -y -f lavfi -i "$src" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$f"
}

epoch_clip 0 "08:15:00" 90
epoch_clip 0 "14:30:00" 6
epoch_clip 3 "22:50:00" 1200

# Plooum CamRecorder layout in rec_cam_entree/camrecorder/ (media-source://media_source/rec_cam_entree/camrecorder):
#   <camera>/photos/<YYYY-MM-DD>/<HH-MM-SS>.jpg and <camera>/videos/<YYYY-MM-DD>/<start epoch>-<end epoch>.mp4
#   garden_camera: today photos 09:30:00 and 16:45:10, video 10:00:00 + 60 s; D-2 photo 08:00:00.
#   porch_camera:  today videos 07:05:00 + 30 s and 19:20:00 + 45 s, photo 19:21:00.
#   attic_camera (no camera entity: its folder name is shown): D-1 video 13:00:00 + 20 s.
CROOT="$(dirname "$ROOT")/camrecorder"
for d in "$CROOT"/*/*/????-??-??; do
  [[ -d "$d" ]] || continue
  [[ "$(basename "$d")" < "$OLDEST" ]] && rm -rf "$d"
done

draw() { # drawtext filter for a label, empty without fontconfig
  local text="${1//:/\\:}" font=""
  command -v fc-match >/dev/null && font="fontfile=$(fc-match -f '%{file}' sans):"
  echo "drawtext=${font}text='${text}':x=(w-tw)/2:y=h-40:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6"
}

cr_photo() { # <camera> <days ago> <HH:MM:SS>
  local dir="$CROOT/$1/photos/$(day "$2")" f
  f="$dir/${3//:/-}.jpg"
  mkdir -p "$dir"
  [[ -s "$f" ]] && return 0
  ffmpeg -loglevel error -y -f lavfi -i "smptebars=size=320x180" -frames:v 1 -vf "$(draw "$1 $3")" "$f" 2>/dev/null \
  || ffmpeg -loglevel error -y -f lavfi -i "smptebars=size=320x180" -frames:v 1 "$f"
}

cr_video() { # <camera> <days ago> <HH:MM:SS> <duration in s>
  local dir="$CROOT/$1/videos/$(day "$2")" s f
  s="$(date -d "$(day "$2") $3" +%s)"
  f="$dir/$s-$((s + $4)).mp4"
  mkdir -p "$dir"
  [[ -s "$f" ]] && return 0
  ffmpeg -loglevel error -y -f lavfi -i "testsrc=size=320x180:rate=15:duration=5" -vf "$(draw "$1 $3")" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$f" 2>/dev/null \
  || ffmpeg -loglevel error -y -f lavfi -i "testsrc=size=320x180:rate=15:duration=5" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$f"
}

cr_photo garden_camera 0 "09:30:00"
cr_photo garden_camera 0 "16:45:10"
cr_video garden_camera 0 "10:00:00" 60
cr_photo garden_camera 2 "08:00:00"
cr_video porch_camera 0 "07:05:00" 30
cr_video porch_camera 0 "19:20:00" 45
cr_photo porch_camera 0 "19:21:00"
cr_video attic_camera 1 "13:00:00" 20
