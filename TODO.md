# TODO

Issues noticed while working on something else. Each item should be fixable on its own.
- `dev/tests/floorplan-lighting.json` : le test « lamps and windows show which lights are on » échoue sur `main` (étape 2 : « a lamp per light, off: grey, no halo, seen through the roof »), vu le 2026-11-15.
- `dev/tests/floorplan-roof-editor.json` : le test « auto zones match the automatic roof » échoue sur `main` (étape 6 : « Rooms in several zones », reçu `{"zones":3,"same":false,"counts":[4]}`), vu le 2026-12-02 pendant la VF de l'éditeur floorplan (#149), identique avec le bundle d'avant.
- `dev/tests/gallery.json`, `dev/tests/camera.json` et les tests `gallery: renders…` / `camera: renders…` de `cards-smoke.json` ont besoin de `ffmpeg` (clips de test, flux des caméras) : ils échouent sur une machine qui n'en a pas (le portable, 2026-12-02). Installer `ffmpeg`, ou faire sauter ces tests avec un message clair quand il manque.
