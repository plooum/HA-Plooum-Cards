# Prompt 52-cover-scheduler-modes (moteur Plooum Cover Scheduler : modes et sens « forcer »)

Tu travailles dans le dépôt voisin **`/home/doudou/git/HA-Plooum-CoverScheduler`** (pas de worktree : directement dans ce clone), sur la branche **`feature/modes`**, à partir d'un `main` à jour (`git fetch`, `git pull --ff-only`). Charge le skill `pilot-subagent`. Mêmes conventions que HA-Plooum-Cards : code, README.md et textes en anglais ; README.fr.md, `docs/CONCEPTION.md`, commits, PR et rapport en français ; PR terminée par « Assisté par IA. », **jamais** de trailer `Co-Authored-By: Claude`. Push en HTTPS (`git config credential.helper '!gh auth git-credential'` est déjà réglé). Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

Un autre sous-agent écrit en parallèle l'interface dans la carte de HA-Plooum-Cards **d'après le contrat ci-dessous** : respecte-le à la lettre (noms des champs, des commandes, des erreurs). Si tu dois t'en écarter, arrête-toi et signale-le.

## Objectif

Des **modes** : un mode est un ensemble de positions de volets, que le planificateur peut appliquer à un événement et qu'on peut exécuter à la main. Décisions de l'utilisateur (2026-12-21), exigences fixes :

- Un mode peut être **partagé** par tous les groupes ou par certains seulement.
- Le planificateur a **trois sens** : ouvrir, fermer, **forcer**. Ouvrir ne baisse jamais un volet, fermer ne le monte jamais (déjà en 0.3.0, `schedule.moves`), forcer amène le volet à sa position quel que soit le sens.
- Exécuter un mode à la main (bouton, action) applique ses positions **en forçant**.
- Un volet absent d'un mode n'est pas bougé par ce mode.
- Les portes retiennent toujours un volet qui descendrait, même en forçant (sécurité).
- Supprimer un mode utilisé par un événement est refusé.

## Conception (fixe) : le contrat

### Modèle

`config` = `{ "groups": [...], "modes": [...] }`, stocké dans le même `Store`.

```json
{ "id": "a1b2c3d4e5f6", "name": "Night", "groups": null, "positions": { "cover.salon": 0, "cover.chats": 35 } }
```

- `name` : non vide, unique (sans tenir compte de la casse) parmi les modes. 20 modes au plus.
- `groups` : `null` = tous les groupes (y compris ceux créés plus tard) ; sinon une liste d'ids de groupes existants (liste vide permise : le mode ne s'applique à rien).
- `positions` : `{volet: 0..100}` ; à l'enregistrement, ne garde que les volets des groupes de sa portée (les autres sont retirés sans erreur).
- Quand un groupe perd un volet, le volet sort des `positions` de tous les modes ; quand un groupe est supprimé, son id sort des listes `groups`.
- Fonctions pures de validation dans `schedule.py` (comme `validate_plan`) pour qu'elles soient testables sans HA, par exemple `validate_mode(mode, group_ids, covers_by_group)`.

### Événements

- Tout événement (ouverture, fermeture principales, événements en plus) accepte `"mode": "<id du mode>"` ou `null`. Avec un mode, `position` est gardée mais ignorée. À l'enregistrement d'un groupe : le mode doit exister et sa portée doit contenir le groupe (`null`, ou une liste qui contient son id) ; un groupe nouveau (sans id) ne peut viser que des modes `groups: null`. Message d'erreur clair sinon.
- `action` des **événements en plus** : `open`, `close` ou **`force`**. L'ouverture et la fermeture principales restent `open` / `close`.
- Un événement `force` avec le soleil a `"sun_direction": "rising" | "setting"` (défaut `setting`) ; `open` = soleil montant, `close` = descendant comme aujourd'hui.
- `schedule.moves(action, current, target)` : `force` → bouge dès que `current != target` (position inconnue : bouge).
- Position d'un volet à un événement (`GroupRunner.position_of`) : événement avec mode → position du volet dans le mode ; **volet absent du mode → pas bougé, pas mis en attente** ; sinon, comme aujourd'hui (position propre pour l'ouverture et la fermeture principales, puis position de l'événement).
- `Event` gagne `mode: str | None` ; `as_dict()` ajoute `"mode"`.
- `next_open` / `next_close` (et leurs capteurs) ne comptent que `open` / `close` ; `next` compte tout.
- Portes : la règle actuelle (un volet qui descend attend que la porte se ferme) vaut pour les trois sens et pour l'exécution manuelle.

### Exécution manuelle

- `Scheduler.apply_mode(mode_id, group_id=None, direction="force")` : chaque groupe de la portée du mode (ou seulement `group_id`, qui doit être dans la portée), échelonné comme un événement ; ne touche pas à `last_run`.
- Action `plooum_cover_scheduler.apply_mode` : `mode` (nom ou id, requis), `group` (nom ou id, facultatif), `direction` (`open` / `close` / `force`, défaut `force`). `services.yaml`, `strings.json`, `translations/en.json` et `fr.json`.
- Un **appareil par mode**, nommé `Mode <nom>` (identifiant `(DOMAIN, "mode_<id>")`), avec un bouton (`translation_key` `apply_mode`, « Apply » / « Appliquer ») : `button.mode_<nom>_apply`. Créé, renommé et supprimé avec le mode (comme les appareils de groupe : voir `GROUP_ENTITIES`, `SIGNAL_GROUP_ADDED`, `delete_group`, `save_group`). Appuyer = `apply_mode(id)` en forçant.

### API websocket (`websocket.py`)

| Type | Paramètres | Résultat |
| :--- | :--- | :--- |
| `get` / `subscribe` | — | `config` contient maintenant `modes` |
| `mode/save` | `mode` (sans `id` : création) | le mode nettoyé |
| `mode/delete` | `mode_id` | — ; refusé (erreur qui nomme les groupes) si un événement l'utilise |
| `mode/apply` | `mode_id`, `group_id` (facultatif), `direction` (facultatif, `force`) | — |

- `mode/save` qui retire de la portée un groupe dont un événement utilise ce mode : refusé, même message.
- `group/save` et `preview` : les événements portent `mode`, et les événements en plus `force` + `sun_direction` ; le schéma `_GROUP` laisse déjà passer les plans en `dict`.

### Fichiers

`schedule.py` (validation, `moves`, `Event`, `day_events` pour `sun_direction`), `engine.py` (modes dans `Scheduler`, stockage, `position_of`, `apply_mode`, nettoyage à l'enregistrement / suppression d'un groupe), `websocket.py`, `button.py` (+ la création des entités de mode), `const.py`, `__init__.py` (action), `services.yaml`, `strings.json`, `translations/*.json`, `manifest.json` → **0.4.0**, `tests/test_schedule.py`, `docs/CONCEPTION.md` (modèle, sens, API, décisions du 2026-12-21), README.md et README.fr.md (sections Fonctionnement, Entités, Actions).

## Vérifications (strict minimum)

Tests unitaires (`/home/doudou/git/HA-Plooum-Cards/dev/.venv/bin/python -m unittest discover tests`, le venv a `astral`) :
1. `validate_mode` : portée `null` / liste, volets hors portée retirés, nom vide refusé.
2. `moves` avec `force` (monte et descend ; égal : ne bouge pas).
3. Un événement en plus `force` avec le soleil et `sun_direction: rising` tombe au lever (08:38 le 2026-12-16 à Paris, comme les tests existants).

En direct, une fois : le HA de dev du checkout principal de HA-Plooum-Cards (`http://127.0.0.1:8123`) charge ce clone (lien `dev/ha-config/custom_components/plooum_cover_scheduler`). Après tes changements : `/home/doudou/git/HA-Plooum-Cards/dev/ha.sh restart`. Un script websocket modèle est dans `/home/doudou/git/HA-Plooum-Cards/dev/shots/ws_cover_test.py` (jeton : `dev/.ha-token`) : copie-le dans `dev/shots/` sous un autre nom et adapte-le ; il emprunte le groupe « Ground floor » et le restaure. Une vérification chacune :
4. `mode/save` d'un mode partagé (`groups: null`) qui monte `cover.kitchen_cover` et baisse `cover.hallway_cover`, puis `mode/apply` → positions exactes (positions des volets : `input_number.<volet>_position`).
5. Un groupe dont l'ouverture vise un mode : `group/run` `open` → le volet plus bas monte, le volet déjà plus haut ne baisse pas.
6. `mode/delete` d'un mode utilisé → refusé.
7. `button.mode_<nom>_apply` existe et `button.press` applique le mode.
8. `input_boolean.front_door_open` à `on` : appliquer un mode qui baisse `cover.living_room_cover` le laisse en haut, en attente `door`.

Remets ensuite les groupes et supprime tes modes de test. Captures : aucune.

## Livraison

PR « Modes de volets partagés, et un sens forcé » sur `feature/modes` dans plooum/HA-Plooum-CoverScheduler. Ouvre-la, ne la fusionne jamais. Rapport au format de `pilot-subagent` (sortie des tests unitaires et du script collée). Les frictions comptent.
