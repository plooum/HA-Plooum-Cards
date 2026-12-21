# Prompt 58-cover-scheduler-groups (moteur Plooum Cover Scheduler : plusieurs groupes dans les actions) — voie rapide

Tu travailles dans le dépôt voisin **`/home/doudou/git/HA-Plooum-CoverScheduler`** (pas de worktree : directement dans ce clone), sur la branche **`feature/several-groups`**, à partir d'un `main` à jour (`git fetch`, `git pull --ff-only` ; `main` = 0.5.0). Charge le skill `pilot-subagent`. Code, README.md et textes en anglais ; README.fr.md, `docs/CONCEPTION.md`, commits, PR et rapport en français ; PR terminée par « Assisté par IA. », **jamais** de trailer `Co-Authored-By: Claude`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la, n'attends pas.

## Objectif

Demande de l'utilisateur (2026-12-21) : pouvoir donner **plusieurs groupes** au champ `group` des actions `apply_mode` et `capture_mode` (aujourd'hui un seul : il appelle `apply_mode` avec `mode: Soirée`, `group: Salon` depuis l'éditeur d'action de HA et veut ajouter `Volet Chats`).

## Conception (fixe)

- `group` accepte **une chaîne ou une liste** de noms ou d'ids (`cv.ensure_list` de `cv.string`) : les configurations existantes (`group: Salon`) restent valables. Absent ou liste vide = tous les groupes du mode, comme aujourd'hui.
- `services.yaml` : `group` en sélecteur `text` avec `multiple: true` (l'éditeur d'action propose alors d'ajouter une ligne par groupe), exemple en liste. Descriptions de `group` dans `strings.json`, `translations/en.json` et `fr.json` : « One or more groups of the mode (default: all its groups). » / « Un ou plusieurs groupes du mode (par défaut : tous ses groupes). »
- `__init__.py` : résous chaque entrée (`find_group`) ; un groupe inconnu → `ServiceValidationError` qui le nomme ; ids en double ignorés.
- `engine.py` : `apply_mode(mode_id, group_id=None, …)` et `capture_mode(mode_id, group_id=None)` acceptent aussi une **liste** d'ids (garde `str | None` pour le websocket et la carte, inchangés) ; chaque groupe doit être dans la portée du mode, sinon l'erreur actuelle (`mode 'X' does not apply to group 'Y'`) pour le premier hors portée, et rien n'est appliqué ni enregistré. `capture_mode` avec des groupes donnés : `fill` vrai pour chacun (comme avec un seul groupe).
- `manifest.json` → **0.6.0**. README.md / README.fr.md (section Actions et l'exemple de carte bouton : `group` en liste), `docs/CONCEPTION.md` (une phrase, décision du 2026-12-21).

## Vérifications (strict minimum)

Tests unitaires existants (`/home/doudou/git/HA-Plooum-Cards/dev/.venv/bin/python -m unittest discover tests`) : toujours verts. En direct, une fois, sur le HA de dev du checkout principal de HA-Plooum-Cards (`http://127.0.0.1:8123`, il charge ce clone ; `/home/doudou/git/HA-Plooum-Cards/dev/ha.sh restart` après tes changements ; `dev/api.sh` pour les actions) :
1. un mode partagé qui met `cover.kitchen_cover` et `cover.bedroom_cover` à 30 ; `apply_mode` avec `group: [Ground floor, Bedroom]` → les deux à 30 (attends l'échelonnement) ;
2. `apply_mode` avec `group: Bedroom` (chaîne) → marche encore ;
3. `group: [Bedroom, Nope]` → refusé, rien n'a bougé.

Remets les positions et supprime ton mode. Captures : aucune.

## Livraison

PR « Plusieurs groupes dans les actions apply_mode et capture_mode » sur `feature/several-groups` dans plooum/HA-Plooum-CoverScheduler. Rapport au format de `pilot-subagent`, court.
