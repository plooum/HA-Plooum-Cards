# CLAUDE.md

Ce fichier donne à Claude Code (claude.ai/code) les consignes pour travailler dans ce dépôt.

## Commandes

```bash
npm install     # install dependencies
npm run build   # rollup -c — regenerates ha-plooum-cards.js and its sourcemap at the repo root
```

`compil.sh` enchaîne les deux. Il n'y a ni lint ni tests unitaires : les cartes se testent dans un Home Assistant local, voir **Testing** plus bas.

Le bundle compilé (`ha-plooum-cards.js` / `.js.map`) n'est **pas** versionné (gitignored). En local, lance `npm run build` après toute modification sous `src/` pour que le HA de dev le serve. Sur GitHub, [build.yml](.github/workflows/build.yml) le construit à chaque push et chaque PR (artefact téléchargeable) et l'attache à chaque release publiée : HACS le télécharge depuis les assets de la release. [validate.yml](.github/workflows/validate.yml) lance les vérifications HACS.

## Architecture

C'est un unique plugin Lovelace HACS (Home Assistant Community Store) qui regroupe plusieurs cartes personnalisées indépendantes dans un seul fichier JS.

- **Point d'entrée unique** : [src/index.js](src/index.js) importe chaque module de carte pour qu'il s'enregistre. Rollup ([rollup.config.mjs](rollup.config.mjs)) l'assemble en un seul fichier IIFE, `ha-plooum-cards.js`, l'unique ressource que HACS / Home Assistant charge (déclarée dans [hacs.json](hacs.json), livrée comme asset de release).
- **Chaque carte est entièrement autonome** dans `src/cards/<card-name>/`, en un seul fichier `.js` écrit avec `lit` (`LitElement`, `html`, `css`). Un fichier de carte définit, dans l'ordre :
  1. La classe de la carte (`static getConfigElement()`, `static getStubConfig()`, `setConfig()`, `render()`, `static get styles()`).
  2. Une classe d'éditeur associée (`<Card>Editor`) qui implémente l'interface visuelle de configuration (`setConfig()`, `_valueChanged()` qui émet des événements `config-changed`, `render()`).
  3. Un bloc d'enregistrement en bas de fichier : `customElements.define('ha-plooum-<name>-card', ...)` et `customElements.define('ha-plooum-<name>-card-editor', ...)`, chacun protégé par `if (!customElements.get(...))` pour éviter le double enregistrement, puis l'ajout d'une entrée (`type`, `name`, `description`, `preview`) dans `window.customCards`.
- Les cartes ne partagent ni code ni état : il n'y a pas de couche de composants ou d'utilitaires commune. Toute ressemblance entre cartes (sélecteurs de couleur, sélecteurs d'entité dans les éditeurs…) est dupliquée dans chaque carte plutôt que factorisée.
- Une nouvelle carte garde le nom de dossier et le slug de l'élément personnalisé `ha-plooum-<name>-card` identiques (ex. `src/cards/dpad/` → `ha-plooum-dpad-card`). Certaines cartes existantes ne le font pas : `tabbed/` → `ha-plooum-tabs-card`, et `button/` définit aussi les alias `ha-plooum-buttonbadge-card`, `ha-plooum-gridicons-card` et `ha-plooum-multi-status-card` (les anciennes cartes boutons, que la carte bouton dessine en convertissant leur configuration à la volée). Ne renomme jamais un élément existant : les tableaux de bord des utilisateurs le référencent. Seule exception : une demande explicite du propriétaire, livrée comme changement cassant annoncé dans les notes de release (la carte `habitat` est devenue `ha-plooum-vivarium-card`, son option `habitat` `vivarium_type`, sans alias).

### Conventions

- **Tout est en français dans ce dépôt, sauf le code et la documentation utilisateur** (décision du 2026-10-14).
  - Restent en anglais : le code (identifiants, commentaires, textes affichés par les cartes et leurs éditeurs : libellés, infobulles, messages), [README.md](README.md) et `docs/*.md`. [README.fr.md](README.fr.md) reste en français.
  - Exception voulue par le propriétaire : **toutes les cartes ont une VF** (décision du 2026-12-02, traduites carte par carte ; déjà faites : `climate-schedule`, `cover-schedule`, `pc`). Cartes **et éditeurs** : les textes restent écrits en anglais dans le code et passent par un dictionnaire anglais → français de la carte (`FR`, `t()`, `setLanguage(hass)`), choisi d'après la langue de l'utilisateur HA (`hass.locale.language`) ; toute autre langue reste en anglais. Un texte ajouté à une carte prend aussi sa traduction.
  - Passent en français : ce fichier, les skills du projet, les fichiers du pilote, les prompts, les titres et descriptions de PR, les messages de commit, les notes de release.
- **Le README existe en deux langues** : [README.md](README.md) en anglais (affiché par GitHub et HACS) et [README.fr.md](README.fr.md) en français, chacun renvoyant vers l'autre en haut. Toute modification de l'un doit être faite dans l'autre, dans la même PR.
- Les problèmes hors périmètre repérés en travaillant vont dans [TODO.md](TODO.md), pas dans des tâches de fond ni des worktrees lancés à part.

### Ajouter une nouvelle carte

1. Crée `src/cards/<card-name>/` avec le fichier source de la carte, selon le schéma classe / éditeur / enregistrement ci-dessus (garde-fous `customElements.get` compris).
2. Ajoute une ligne d'import dans [src/index.js](src/index.js) : `import './cards/<card-name>/<file>.js';`.
3. Lance `npm run build`.
4. Ajoute une ligne (et une courte description avec un aperçu) dans [README.md](README.md) et [README.fr.md](README.fr.md), et un fichier `docs/<card-name>.md` qui documente ses paramètres de configuration.
5. Ajoute-lui une vue dans [dev/ha-config/dashboards/plooum-test.yaml](dev/ha-config/dashboards/plooum-test.yaml) (et une carte dans la vue `all`), branchée sur les entités de test.

Aucune autre configuration (ni nouvelle config Rollup, ni nouvelle ressource HACS) n'est nécessaire : toutes les cartes sont livrées dans le même bundle.

## Workflow Git

Toute modification passe par une pull request : code, docs, READMEs, ce fichier, [TODO.md](TODO.md), les skills de `.claude/skills/`, workflows, changements de `CARD_VERSION`. Rien n'est commité directement sur `main`, à une exception : le passage de relais et les prompts du pilote dans `.claude/pilot/` (voir **Mode pilote**) sont commités et poussés directement sur `main`. C'est un gitflow léger, sans branches `develop` ni `release`.

1. Crée une branche `feature/<name>` depuis un `main` à jour (`git fetch`, `git pull --ff-only`). Le nom de la branche ne doit pas contenir `tags/` (ex. `feature/semver-tags`) : HACS retire `tags/` des URL qu'il télécharge, sa validation échoue donc sur une telle branche.
2. Commite dessus et pousse la branche. Une fonctionnalité ou un correctif par PR : plusieurs éléments du TODO donnent plusieurs PR.
3. Ouvre une PR vers `main` avec `gh pr create` et vérifie que sa CI (Build, Validate) passe. Titre et description de la PR, ainsi que messages de commit, en français.
4. Attends l'approbation explicite du propriétaire. Ne fusionne jamais une PR avant.
5. Une fois approuvée : si `main` a bougé (hors commits qui ne touchent que `.claude/pilot/`, qui ne changent rien à ce que la CI vérifie), rebase la branche sur `origin/main` et repousse-la (le force-push est permis sur la branche de fonctionnalité uniquement) pour que la CI tourne sur le résultat réel. Puis **squash-merge** : `gh pr merge <N> --squash --delete-branch`, sujet `<titre de la PR> (#<N>)`. Chaque PR devient un seul commit sur `main`.
6. En local : `git checkout main`, `git pull --ff-only`, `git branch -D feature/<name>` (`-D` : une branche squashée n'est pas un ancêtre de `main`). Vérifie les runs Build et Validate sur `main`.

### Releases

Les tags s'appellent `V<major>.<minor>.<patch>` (légers) et suivent le versionnement sémantique depuis `V1.0.0` (les tags `V0.0.NN` sont antérieurs) : incrémente la version majeure pour un changement cassant des tableaux de bord utilisateurs (carte, élément ou option renommé, option supprimée), la mineure pour une nouvelle fonctionnalité, le patch pour de simples correctifs. Ils se posent sur `main` une fois les PR fusionnées ; lance d'abord `git fetch --tags`. La release GitHub porte le nom du tag et ses notes sont en français, comme [README.fr.md](README.fr.md). Un changement de `CARD_VERSION` passe par sa propre PR comme tout changement ; une nouvelle carte sort avec son `CARD_VERSION` initial.

La publication de la release déclenche [build.yml](.github/workflows/build.yml), qui construit le bundle et y attache `ha-plooum-cards.js` et son `.map` : vérifie que le run a réussi et que les deux assets sont sur la release.

Vérifie aussi que la nouvelle release est **en tête de la liste** que renvoie GitHub : `gh api repos/plooum/HA-Plooum-Cards/releases --jq '.[0].tag_name'` doit donner le nouveau tag. HACS prend la première release de cette liste (hors brouillons et prereleases) comme dernière version, et GitHub trie les tags en `V` majuscule comme du texte : quand un numéro passe de 9 à 10 (`V1.9.0` → `V1.10.0`, `V1.10.9` → `V1.10.10`), l'ancienne release reste devant et HACS ne propose pas la mise à jour. Dans ce cas, avec l'accord du propriétaire, supprime la ou les releases qui la précèdent (`gh release delete <tag> --yes`, sans `--cleanup-tag` : le tag reste), comme `V1.9.0` à la sortie de `V1.10.0`.

## Mode pilote

Quand l'utilisateur dit à un agent qu'il est **le pilote** (« tu es le pilote »), celui-ci prend ce rôle pour la session sans autre consigne : il charge le skill global `pilot` (de [plooum/claude-pilot](https://github.com/plooum/claude-pilot) ; sur une nouvelle machine : `git clone https://github.com/plooum/claude-pilot ~/.local/opt/claude-pilot && ~/.local/opt/claude-pilot/install.sh`) **et** le skill du projet [pilot-ha-plooum](.claude/skills/pilot-ha-plooum/SKILL.md), puis lit le passage de relais [.claude/pilot/HANDOFF.md](.claude/pilot/HANDOFF.md) et fait tourner la boucle : il écrit les prompts, lance des sous-agents (surtout Sonnet), relit et fait itérer leurs PR, transforme leurs frictions en skills et tient le passage de relais à jour. Il ne demande à l'utilisateur que les décisions qui lui reviennent et les approbations de fusion.

Les skills du projet vivent dans `.claude/skills/` (`pilot-ha-plooum`, `pr-workflow`, `ha-dev-testing`, `floorplan-card`, …). Les sous-agents les chargent quand leur description correspond ; ils chargent `pr-workflow` avec le skill global `pilot-subagent`.

## Testing

Les cartes se testent dans un vrai Home Assistant Core local (sans Docker : l'utilisateur n'est pas dans le groupe `docker`) qui vit dans [dev/](dev/). Sa configuration, ses entités de test et ses tableaux de bord sont versionnés ; son état d'exécution (`.storage`, base de données, venv, token, logs) est gitignored.

### Le démarrer

```bash
dev/ha.sh start     # first run: installs HA (uv venv, Python 3.14), onboards, creates the token and the /plooum-edit dashboard (~10 s afterwards)
dev/ha.sh status | stop | restart | logs [n]
dev/ha.sh reset     # wipes runtime state only (git clean -X on dev/ha-config); next start re-onboards
```

HA écoute sur 127.0.0.1 uniquement. Vérifie s'il tourne déjà (`dev/ha.sh status`) avant de le démarrer.

**Une instance par checkout.** Le HA du checkout principal est sur **8123**. Un worktree git a le sien : `dev/ha.sh start` lancé dans le worktree prend le premier port libre à partir de 8124 (gardé dans `dev/.ha-port`, gitignored ; `HA_PORT=<n>` en force un), s'initialise en ~7 s et sert le bundle **de ce worktree** (`npm run build` dedans). Le venv et `node_modules` sont ceux du checkout principal, liés par `dev/ha.sh start` / `dev/ha.sh setup` (le checkout principal a donc besoin d'un `npm install` et d'un premier `dev/ha.sh start`/`install`). `dev/shot.py`, `dev/ui_test.py`, `dev/api.sh` et `dev/bootstrap.py` suivent le checkout où ils se trouvent (son `dev/.ha-port` et son `dev/.ha-token` ; `--url` / `HA_URL` forcent autre chose). `dev/ha.sh list` montre toutes les instances qui tournent (port, pid, checkout) ; `dev/ha.sh stop` n'arrête que celle de ce checkout. Arrête-la avant de supprimer le worktree. Chaque instance prend ~270 Mo. La langue de l'utilisateur de dev est réglée sur l'anglais par `dev/bootstrap.py` (quelle que soit la langue du navigateur), ses identifiants de test s'y trouvent ; un token longue durée est écrit dans `dev/.ha-token`.

### Boucle modifier → tester

1. Modifie `src/…`, lance `npm run build`.
2. Recharge la page. Pas de redémarrage de HA : l'intégration personnalisée `plooum_dev` ([dev/ha-config/custom_components/plooum_dev](dev/ha-config/custom_components/plooum_dev/__init__.py)) sert le `ha-plooum-cards.js` du dépôt (et son `.map`) sur `/plooum_dev/` avec `Cache-Control: no-store`, déclaré comme ressource Lovelace exactement comme une installation HACS.
3. Ne redémarre HA (`dev/ha.sh restart`) qu'après une modification de `configuration.yaml`. Les tableaux de bord YAML sont relus au rechargement de la page.

### Tableaux de bord

- `/plooum-test/<view>` : tableau de bord YAML ([plooum-test.yaml](dev/ha-config/dashboards/plooum-test.yaml)) avec une vue `all` qui montre toutes les cartes, et une vue par carte pour les cas ciblés (`/plooum-test/vivarium` est une vue en sections qui couvre chaque sévérité, chaque style de bandeau et chaque cas de repli, y compris les cellules de grille étroites et basses ; `/plooum-test/button` est une vue en sections qui couvre la carte bouton (boutons allumé, éteint, indisponible, introuvable, nom seul, pastille, rangée d'icônes, tuiles d'état empilée et condensée, confirmation, double toucher) ; `/plooum-test/button-badge`, `/plooum-test/gridicons` et `/plooum-test/multistatus` gardent les configurations des anciens types (alias) ; `/plooum-test/multistatus` couvre les éléments allumés, éteints, indisponibles, à entité manquante et SVG ; `/plooum-test/group` est une vue en sections sous le thème Plooum Lagon ([dev/ha-config/themes/](dev/ha-config/themes/), chargé par `frontend: themes` ; copie du thème publié par le dépôt [HA-Plooum-Themes](https://github.com/plooum/HA-Plooum-Themes), à modifier d'abord là-bas), qui pose des groupes en verre sur ses halos ; `/plooum-test/floorplan` est une vue panneau pleine largeur avec un plan à deux étages écrit à la main, avec caméras et terrasse, le même plan en 3D, en 3D avec écrans flottants (`screen_mode: billboard`), un plan généré à partir des zones, et une carte « 3D models » avec chaque modèle 3D et chaque variante ; les caméras du jardin et du salon projettent leur image). `/plooum-test/camera` est une vue en sections avec la caméra à flux HD + SD + aperçu et ses pannes, une caméra MJPEG, une caméra manquante et une indisponible (suite `dev/tests/camera.json`, à lancer dans le panneau : le Chrome sans interface ne redessine pas les images MJPEG pour le canevas). Mets les cas de régression d'une carte dans sa vue.
- `/plooum-edit/<view>?edit=1` : copie du même tableau de bord en mode stockage, le seul où l'on peut ouvrir les **éditeurs de carte** (clic sur « Modifier » sur une carte). Il est initialisé depuis le fichier YAML seulement s'il n'existe pas ; pour le réinitialiser, `dev/ha.sh reset`.

### Navigateur : utiliser le panneau navigateur intégré

L'utilisateur veut regarder, donc pilote le navigateur intégré de Claude Code (`mcp__Claude_Browser__*`) : `preview_start` avec `url: http://127.0.0.1:8123/plooum-test/all` (le port de l'instance du checkout, `dev/ha.sh status` ; avec plusieurs instances, un onglet par instance : `tabs_create`, puis `navigate` avec son `tabId`, et n'agis jamais que sur ton propre onglet). La connexion est automatique (fournisseur `trusted_networks` avec contournement pour 127.0.0.1). Utilise `read_console_messages` (onlyErrors) pour repérer les erreurs de carte, et `javascript_tool` pour inspecter le shadow DOM ou simuler une saisie. Le tampon de console du panneau n'est pas vidé entre deux chargements de page : il garde d'anciens messages, comme les échecs de websocket pendant un redémarrage de HA. Pour une vérification propre des erreurs, lance `dev/shot.py`.

[dev/shot.py](dev/shot.py) est la solution de repli sans interface (Chrome système via Playwright), quand le panneau n'est pas disponible ou pour des vérifications scriptées. Il fait une capture d'écran, peut recadrer sur un élément, évalue du JS, et sort avec le code 1 si la page a journalisé des erreurs :

```bash
dev/.venv/bin/python dev/shot.py /plooum-test/multistatus -e ha-plooum-multi-status-card -o dev/shots/ms.png --js "1+1"
```

### Suites de tests d'interface

[dev/ui_test.py](dev/ui_test.py) lance toute la liste de tests d'une fonctionnalité en une commande, dans un seul Chrome sans interface, avec des assertions : `dev/.venv/bin/python dev/ui_test.py dev/tests/<suite>.json [--only <name>]` affiche PASS / FAIL par test, l'étape en échec et les erreurs de console, et sort avec le code 1 au moindre échec. Les suites vivent dans [dev/tests/](dev/tests/) (JSON : des tests faits d'étapes `js` / `assert` / `shot`) ; leurs helpers (ouvrir la boîte de dialogue d'un éditeur, glisser, attendre une condition, spécificités du floorplan) sont dans [dev/ui_helpers.js](dev/ui_helpers.js). Le skill `ha-dev-testing` documente le format.

**En direct dans le panneau navigateur.** Les étapes sont exécutées par [dev/ui_runner.js](dev/ui_runner.js), que `ui_test.py` charge sans interface et que le panneau peut aussi ouvrir : `http://127.0.0.1:<port>/plooum_dev/runner.html?suite=<name>[&only=<substring>][&pause=<ms>]` (servi par `plooum_dev`, suites prises dans `dev/tests/`). Il exécute chaque test dans une iframe de même origine à la taille d'écran du test (réduite pour tenir dans le panneau), affiche PASS / FAIL en direct, et finit par `window.uiResult` (`{ passed, failed, errors, summary, tests }`, aussi dans le titre de la page). Quand l'utilisateur regarde, lance les suites là (`pause=300` pour suivre) ; les étapes `shot` y sont ignorées.

**Suite de fumée** (environ 10 s, toutes les cartes : chacune s'affiche, réagit une fois et son éditeur s'affiche) : `dev/.venv/bin/python dev/ui_test.py dev/tests/cards-smoke.json`. Un test par carte, sur sa propre `/plooum-test/<view>` ; elle restaure les états qu'elle change. **Après une modification, ne lance que les tests de ce qui a changé** : le test de la carte touchée (`--only <carte>:`, par exemple `--only sky:`) et la suite de la fonctionnalité ; la suite complète, seulement sur demande de l'utilisateur (décision du 2026-10-15).

### Entités de test (toutes dans [configuration.yaml](dev/ha-config/configuration.yaml))

| Entité | Usage | Piloté par |
| :--- | :--- | :--- |
| `light.living_room_light` | cible de bascule | `input_boolean.living_room_light` |
| `switch.tv_plug` | cible de bascule, **devient `unavailable`** | `input_boolean.tv_plug`, disponibilité : `input_boolean.tv_plug_available` |
| `sensor.living_room_temperature` / `sensor.living_room_humidity` | valeurs numériques (°C, %) | `input_number.living_room_temperature` / `input_number.living_room_humidity` |
| `sensor.outdoor_temperature` / `sensor.outdoor_humidity`, `sensor.bedroom_humidity`, `sensor.kitchen_humidity` | carte bande climat (°C, %) : extérieur (83 %) et chambre (64 %) au-dessus du seuil de 60 % | `input_number.outdoor_temperature` / `input_number.outdoor_humidity` / `input_number.bedroom_humidity` / `input_number.kitchen_humidity` |
| `cover.living_room_cover` / `cover.bedroom_cover` | volets à position (open/close/stop/set_position) | `input_number.*_cover_position` |
| `cover.kitchen_cover` / `cover.hallway_cover` | volets à position sur les murs extérieurs que voit la caméra du jardin (mur est de la cuisine, mur sud du couloir) ; dessinés dans sa fausse image (`WINDOWS` dans `camera.py`) | `input_number.kitchen_cover_position` / `input_number.hallway_cover_position` |
| `cover.living_room_cover`, `cover.kitchen_cover`, `cover.hallway_cover`, `cover.bedroom_cover` (programmation) | groupes du vrai moteur [HA-Plooum-CoverScheduler](https://github.com/plooum/HA-Plooum-CoverScheduler), que `dev/ha.sh` lie depuis `../HA-Plooum-CoverScheduler` (à cloner à côté du dépôt ; `COVER_SCHEDULER_DIR` en force un autre) ; `dev/bootstrap.py` crée une fois les groupes Ground floor (salon, cuisine, couloir : 7 h, 9 h le week-end, fermeture au crépuscule civil, le volet du salon retenu par `binary_sensor.front_door`) et Bedroom (lever pas avant 7 h 30 à 50 %, coucher) | automatisme : `switch.<groupe>_automation`, tout de suite : `button.<groupe>_open_now` / `_close_now` ; carte de programmation des volets : vue `/plooum-test/cover-schedule`, suite `dev/tests/cover-schedule.json` (chaque test restaure les groupes du moteur) |
| `button.ptz_up/down/left/right` | `press` du D-Pad | chaque appui incrémente `counter.ptz_presses` |
| `select.ptz_preset` | préréglages de caméra : reste à `unknown` comme le `move_to_preset` d'une caméra ONVIF / Tapo, mais accepte `select_option` | chaque choix incrémente `counter.ptz_presses` |
| `script.test_script` | actions de script | chaque exécution incrémente `counter.script_runs` |
| `input_boolean.aquarium_pump/co2/uv`, `input_boolean.mower` | booléens simples | eux-mêmes |
| `light.kitchen_light` / `light.bedroom_light` | cibles de bascule | `input_boolean.kitchen_light` / `input_boolean.bedroom_light` |
| `sensor.kitchen_temperature` / `sensor.bedroom_temperature` | valeurs numériques (°C) | `input_number.kitchen_temperature` / `input_number.bedroom_temperature` |
| `binary_sensor.front_door` (door) / `binary_sensor.hallway_motion` (motion) | capteurs binaires avec une classe d'appareil | `input_boolean.front_door_open` / `input_boolean.hallway_motion` |
| `camera.garden_camera`, `camera.driveway_camera` (scènes extérieures), `camera.living_room_camera`, `camera.kitchen_camera`, `camera.garage_camera` (scènes intérieures) | fausses caméras ([camera.py](dev/ha-config/custom_components/plooum_dev/camera.py)) : nom et horloge dessinés sur chaque image ; `camera.living_room_camera` filme le salon de l'intérieur et `camera.garden_camera` la maison depuis le jardin à travers un grand-angle (`distortion: -0.25`), pour de vrai (sol ou terrain en damier, murs rayés, depuis leur pose sur la vue floorplan) : projetées en 3D, leurs images doivent tomber exactement sur la pièce / les façades et le terrain, et les coins de leurs carreaux sont des points connus pour la mise en correspondance de points de l'éditeur ; `camera.garage_camera` **devient `unavailable`** | disponibilité : `input_boolean.garage_camera_available` |
| `camera.porch_camera` / `camera.porch_camera_sd` | caméras à **vrai flux** pour la carte caméra : HLS en direct (HD 1280×720 / SD 480×270, mire et heure) produit par ffmpeg tant que HA tourne ([hls.py](dev/ha-config/custom_components/plooum_dev/hls.py), servi sur `/plooum_dev/hls/`, lu par l'intégration `stream` comme un RTSP) ; leurs images fixes sont dessinées | panne : `input_select.porch_camera_fault` / `porch_camera_sd_fault` (`unavailable`, `error` : flux et images en échec, `black` : flux noir) |
| `image.porch_camera_preview` | faux aperçu CamPreview de `camera.porch_camera` | nouvelle image : `input_button.garden_preview_update` |
| actions `plooum_camrecorder.*`, `switch.porch_camera_recording` | faux Plooum CamRecorder ([camrecorder.py](dev/ha-config/custom_components/plooum_dev/camrecorder.py)) : `snapshot`, `record`, `start_recording`, `stop_recording` (n'écrivent rien) ; l'interrupteur d'enregistrement (attributs `camera_entity`, `started`) n'existe que pour `camera.porch_camera` | présence : `input_boolean.camrecorder_installed` ; ce qui aurait été enregistré : `counter.camrecorder_photos` / `counter.camrecorder_videos` |
| `image.garden_camera_preview` | faux aperçu de `camera.garden_camera`, comme le fait l'intégration [HA-Plooum-CamPreview](https://github.com/plooum/HA-Plooum-CamPreview) ([image.py](dev/ha-config/custom_components/plooum_dev/image.py)) : sa dernière bonne image, attributs `camera_entity`, `status`, `moved` ; projeté par la caméra du jardin (`preview_entity`) | nouvelle image : `input_button.garden_preview_update` ; caméra tournée (`moved`, l'image ne change plus) : `input_boolean.garden_preview_moved` |
| `input_select.garden_camera_fault` | panne de `camera.garden_camera` alors que son entité reste disponible : `error` (plus d'image, l'URL d'instantané échoue) ou `black` (images noires) ; `none` par défaut | lui-même |
| `sensor.aquarium_temperature` (150L), `sensor.aquarium_60l_temperature` (60L) | mesures de la carte vivarium (°C) | `input_number.aquarium_temperature` / `input_number.aquarium_60_temperature` |
| `sensor.aquarium_ph` | mesure de la carte vivarium, **non numérique** (`calibrating`) quand `input_boolean.aquarium_ph_calibrating` est activé | `input_number.aquarium_ph` |
| `input_number.aquarium_nitrate` | mesure personnalisée de la carte vivarium (mg/L) | lui-même |
| `light.aquarium_light` | lumière variable, son niveau (%) est un `input_number`, 0 = éteinte | `input_number.aquarium_light_level` |
| `input_boolean.aquarium_60_air` | un actionneur critique, éteint au départ | lui-même |
| `sensor.terrarium_temperature` / `sensor.terrarium_humidity` | mesures de la carte vivarium (°C, %) | `input_number.terrarium_*` |
| `switch.terrarium_heat_lamp` / `switch.terrarium_mister` / `switch.terrarium_uvb` | actionneurs de la carte vivarium ; `switch.terrarium_uvb` **devient `unavailable`** | `input_boolean.terrarium_*`, disponibilité : `input_boolean.terrarium_uvb_available` |
| `sensor.pond_temperature` / `switch.pond_uv` | mesure et actionneur du bassin | `input_number.pond_temperature` / `input_boolean.pond_uv` |
| `sensor.car_battery` / `sensor.car_location` | voiture de la carte floorplan (modèle 3D) : batterie (%) et localisation, `home` ou `not_home` | `input_number.car_battery` / `input_boolean.car_home` |
| `binary_sensor.car_plugged` / `binary_sensor.car_charging` | voiture branchée / en charge (charge seulement si branchée) | `input_boolean.car_plugged` / `input_boolean.car_charging` |
| `climate.living_room_thermostat` / `climate.bedroom_thermostat` / `climate.kitchen_thermostat` | thermostats `generic_thermostat` de la carte de programmation, pilotés par le vrai moteur [HA-Plooum-ClimateScheduler](https://github.com/plooum/HA-Plooum-ClimateScheduler) que `dev/ha.sh` lie depuis `../HA-Plooum-ClimateScheduler` (à cloner à côté du dépôt ; `CLIMATE_SCHEDULER_DIR` en force un autre) ; `dev/bootstrap.py` crée une fois les programmes Living room et Bedroom et le profil Holidays ; la cuisine n'est dans aucun programme | chauffage : `input_boolean.*_heater` ; paramètres de créneau de test : `input_boolean.heating_eco_mode` (mode éco) et `input_number.heating_hysteresis` (0–3, pas 0,5) ; profil : `select.climate_scheduler_profile` ; vue `/plooum-test/climate-schedule`, suite `dev/tests/climate-schedule.json` (chaque test restaure la configuration du moteur) |
| `switch.pellet_stove` | poêle à pellets de la carte floorplan (modèle 3D) : ses flammes s'animent quand il est allumé | `input_boolean.pellet_stove` |
| `binary_sensor.bureau_en_ligne` / `binary_sensor.nas_en_ligne` / `binary_sensor.ia_en_ligne`, `button.<pc>_eteindre` / `button.<pc>_redemarrer`, `sensor.<pc>_temperature_cpu` / `_gpu` / `_disque_<disque>` | faux agents PC de la carte pc ([pc.py](dev/ha-config/custom_components/plooum_dev/pc.py)), mêmes appareil, noms, `unique_id` et attributs (`pending`, `hostname`, `since`…) que l'agent de SiteWeb ; extinction en 3 s, démarrage en 4 s ; `bureau` et `ia` démarrent allumés, `nas` éteint. Températures fixes (indisponibles PC éteint) : `bureau` CPU 86,4 (chaud) / GPU 54,2 / nvme0 41 ; `nas` CPU 38 / sda 33 / sdb 57 (chaud) / sdc 35 ; `ia` CPU 47,5 | `bureau` se réveille par `wake_on_lan.send_magic_packet` sur `02:00:00:00:00:01` (`wake_on_lan:` est activé), `nas` par `button.nas_wake_on_lan`, `ia` jamais (sauf redémarrage) ; état en mémoire, remis à zéro par `dev/ha.sh restart` |

**Vidéos de test** (carte galerie) : `media_source:` et `homeassistant: media_dirs: rec_cam_entree` (chemin donné par `!env_var PLOOUM_MEDIA_DIR`, exporté par `dev/ha.sh start`, donc HA doit être lancé par `dev/ha.sh`). `dev/make_videos.sh` (appelé par `dev/ha.sh start`, ffmpeg requis) génère dans `dev/ha-config/media/rec_cam_entree/videos/` (gitignoré) des clips de 5 s aux dates relatives à aujourd'hui : aujourd'hui 3 clips, J-1 dossier vide, J-2 2 clips + `notes.txt` (ignoré), J-5 1 clip ; et dans `.../epoch/` (même media_dir) des fichiers à plat nommés en timestamps Unix `<début>-<fin>.mp4` : aujourd'hui 08:15:00 + 90 s et 14:30:00 + 6 s, J-3 22:50:00 + 1200 s (passe minuit) ; et dans `.../camrecorder/` l'arborescence de Plooum CamRecorder (`<caméra>/photos|videos/<jour>/…`, photos `HH-MM-SS.jpg`) : `garden_camera` (aujourd'hui 2 photos + 1 vidéo, J-2 1 photo), `porch_camera` (aujourd'hui 2 vidéos + 1 photo), `attic_camera` sans entité caméra (J-1 1 vidéo). À relancer à la main si la date a changé sans redémarrage de HA. Vue `/plooum-test/gallery`, suite `dev/tests/gallery.json`.

`switch.does_not_exist` et `camera.does_not_exist` sont référencées exprès mais n'existent pas (cas de l'entité manquante).

`dev/bootstrap.py` range aussi ces entités dans des étages et des zones (Ground Floor : Living Room, Kitchen, Hallway ; Upstairs : Bedroom, Bathroom — vide exprès), pour les cartes qui lisent le registre des zones (le plan généré de la carte floorplan). Modifie `AREAS` dedans et lance `dev/.venv/bin/python dev/bootstrap.py` pour les changer ; il ne fait qu'ajouter et réaffecter, donc supprime des zones par l'interface ou avec `dev/ha.sh reset`.

`image_upload:` est activé pour le bouton **Capture** de l'éditeur floorplan (l'image de référence d'une caméra, servie sur `/api/image/serve/<id>/original`) ; les images envoyées vivent dans l'état d'exécution, donc `dev/ha.sh reset` les supprime et le tableau de bord YAML ne peut pas en référencer une.

Change des états et vérifie que les actions se sont déclenchées avec [dev/api.sh](dev/api.sh) :

```bash
dev/api.sh POST services/input_boolean/turn_off '{"entity_id":"input_boolean.tv_plug_available"}'   # switch.tv_plug → unavailable
dev/api.sh POST services/input_number/set_value '{"entity_id":"input_number.living_room_temperature","value":-3.5}'
dev/api.sh GET states/counter.ptz_presses        # did the D-Pad click call button.press?
dev/api.sh POST states/sensor.fake '{"state":"unknown"}'   # arbitrary state, not persisted, no services
```

Les cartes se mettent à jour en direct par le websocket ; aucun rechargement n'est nécessaire après un changement d'état.

### Quoi vérifier pour une modification de carte

- Le rendu dans chaque état pertinent : allumé / éteint / `unavailable` / `unknown` / entité manquante, et valeurs non numériques pour les capteurs.
- Les actions : clique dans le panneau, puis vérifie l'entité ou le compteur sous-jacent avec `dev/api.sh`.
- L'éditeur dans `/plooum-edit` : ouvre-le, change un champ et confirme la charge utile de `config-changed`. Le `<input type="color">` natif ouvre une boîte de dialogue du système que le panneau ne peut pas piloter : fixe plutôt `.value` et déclenche un événement `input` via `javascript_tool`.
- Aucune erreur dans la console.

### Pièges (HA 2026.10)

- Sur un tableau de bord, une carte dont `setConfig` échoue ou qui n'est pas définie devient une `hui-error-card` **invisible hors du mode édition**. Un emplacement vide signale une carte cassée : vérifie avec `?edit=1` ou cherche `hui-error-card` dans le DOM.
- Le frontend utilise un polyfill de registre d'éléments personnalisés à portée limitée. Charger le bundle par `frontend: extra_module_url` l'exécute avant le polyfill et les cartes ne sont jamais trouvées : garde-le comme ressource Lovelace.
- `http:` en YAML est déprécié : il devient une configuration « en attente » à confirmer dans l'interface, avec retour arrière automatique. `dev/ha.sh` initialise `.storage/http` à la place.
- Sans `recorder:`, chaque chargement de page journalise un rejet `unknown_command` (`recorder/info`). Il reste activé pour garder la console propre.
- `/lovelace` redirige vers la nouvelle page `/home/overview`, qui n'est pas un tableau de bord Lovelace modifiable ; utilise `/plooum-edit`.
- `ha-form` ignore une clé `label` dans les entrées du schéma ; les libellés passent par `.computeLabel`.
