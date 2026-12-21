# Prompt 55-cover-scheduler-capture (moteur Plooum Cover Scheduler : enregistrer les positions actuelles dans un mode)

Tu travailles dans le dépôt voisin **`/home/doudou/git/HA-Plooum-CoverScheduler`** (pas de worktree : directement dans ce clone), sur la branche **`feature/capture-mode`**, à partir d'un `main` à jour (`git fetch`, `git pull --ff-only` ; `main` = 0.4.0, les modes). Charge le skill `pilot-subagent`. Mêmes conventions que HA-Plooum-Cards : code, README.md et textes en anglais ; README.fr.md, `docs/CONCEPTION.md`, commits, PR et rapport en français ; PR terminée par « Assisté par IA. », **jamais** de trailer `Co-Authored-By: Claude`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

Un autre sous-agent écrit en parallèle l'appui long sur les puces de mode de la carte, **d'après le contrat ci-dessous** : respecte-le à la lettre. Si tu dois t'en écarter, arrête-toi et signale-le.

## Objectif

Demande de l'utilisateur (2026-12-21) : pouvoir **appeler une action qui enregistre dans un mode l'état actuel des volets d'un groupe** (par exemple : un toucher applique le mode « Soirée », un appui long enregistre la position actuelle des volets dans « Soirée »).

## Conception (fixe) : le contrat

### Règle (fonction pure dans `schedule.py`, testable sans HA)

`capture_positions(positions, covers, current)` → les nouvelles `positions` du mode :
- `positions` : celles du mode ; `covers` : les volets du groupe (dans l'ordre du groupe) ; `current` : `{volet: position 0..100 ou None}` (None = indisponible / inconnue).
- Les volets de `covers` **déjà dans le mode** prennent leur position actuelle. **Si aucun volet de `covers` n'est dans le mode**, tous les volets de `covers` y entrent (un mode vide ou qui ne connaît pas encore ce groupe se remplit d'un coup).
- Un volet à `None` garde sa valeur (ou n'entre pas, s'il n'y était pas).
- Les volets des autres groupes ne changent pas.

Position actuelle d'un volet (dans `engine.py`) : l'attribut `current_position` (arrondi à l'entier) ; sans cet attribut, `closed` → 0, `open` → 100 ; tout autre état (`unavailable`, `unknown`, `opening`, `closing`, entité absente) → `None`.

### Moteur

`Scheduler.capture_mode(mode_id, group_id=None) -> dict` : applique la règle à chaque groupe de la portée du mode (ou seulement à `group_id`, qui doit être dans la portée : sinon la même erreur que `apply_mode`, `mode 'X' does not apply to group 'Y'`), puis enregistre comme `save_mode` (stockage, `notify()`) et renvoie le mode nettoyé.

### API

| Quoi | Paramètres | Résultat |
| :--- | :--- | :--- |
| websocket `plooum_cover_scheduler/mode/capture` | `mode_id`, `group_id` (facultatif, `null` permis) | le mode enregistré |
| action `plooum_cover_scheduler.capture_mode` | `mode` (nom ou id, requis), `group` (nom ou id, facultatif) | — |

L'action se déclare comme `apply_mode` (`__init__.py`, `const.py` `SERVICE_CAPTURE_MODE`, `services.yaml`, `strings.json`, `translations/en.json` et `fr.json` : « Save current positions in a mode » / « Enregistrer les positions actuelles dans un mode », `icons.json`). Pas de nouvelle entité.

### Fichiers

`schedule.py`, `engine.py`, `websocket.py`, `__init__.py`, `const.py`, `services.yaml`, `strings.json`, `translations/*.json`, `icons.json`, `manifest.json` → **0.5.0**, `tests/test_schedule.py`, `docs/CONCEPTION.md` (la règle, décision du 2026-12-21), README.md et README.fr.md (section Actions, avec un exemple de carte bouton : `tap_action` → `apply_mode`, `hold_action` → `capture_mode` avec `confirmation: true`).

## Vérifications (strict minimum)

Tests unitaires (`/home/doudou/git/HA-Plooum-Cards/dev/.venv/bin/python -m unittest discover tests`) de `capture_positions` :
1. volets du groupe déjà dans le mode mis à jour, les autres volets du mode intacts, un volet du groupe absent du mode n'entre pas ;
2. aucun volet du groupe dans le mode → tous y entrent ;
3. un volet à `None` garde sa valeur.

En direct, une fois, sur le HA de dev du checkout principal de HA-Plooum-Cards (`http://127.0.0.1:8123`, il charge ce clone ; `/home/doudou/git/HA-Plooum-Cards/dev/ha.sh restart` après tes changements ; script websocket modèle : `/home/doudou/git/HA-Plooum-Cards/dev/shots/ws_cover_test.py`, à copier sous un autre nom) :
4. un mode partagé qui contient `cover.kitchen_cover` ; place `input_number.kitchen_cover_position` à 40 et `input_number.hallway_cover_position` à 70 ; action `capture_mode` avec `group: Ground floor` → le mode a cuisine 40, et pas le couloir.
5. `mode/capture` d'un mode vide avec le `group_id` de Ground floor → ses trois volets y sont, à leur position.
6. `mode/capture` avec un groupe hors de la portée → refusé.

Remets les positions et supprime tes modes de test. Captures : aucune.

## Livraison

PR « Enregistrer les positions actuelles dans un mode » sur `feature/capture-mode` dans plooum/HA-Plooum-CoverScheduler. Ouvre-la, ne la fusionne jamais. Rapport au format de `pilot-subagent` (sortie des tests unitaires et du script collée). Les frictions comptent.
