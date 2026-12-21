# Prompt 53-cover-schedule-modes (carte de programmation des volets : modes et sens « forcer »)

Tu travailles dans ton worktree de HA-Plooum-Cards sur la branche **`feature/cover-schedule-modes`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, `card-i18n` (la carte est en VF : tout nouveau texte prend sa traduction dans `FR`). Ne change pas `CARD_VERSION`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

**Le moteur est écrit en parallèle** par un autre sous-agent dans `/home/doudou/git/HA-Plooum-CoverScheduler` (branche `feature/modes`, version 0.4.0), d'après le contrat ci-dessous. Ton HA de worktree charge ce clone (lien posé par `dev/ha.sh start`). Ordre :
1. Écris l'interface, la doc et ta suite de tests d'après le contrat ; `npm run build` doit passer.
2. Puis **arrête-toi** avec, dans les Questions ouvertes, « prêt pour les tests, en attente du moteur » (ne regarde pas où en est le moteur, n'attends pas). Le pilote te relance quand le moteur est prêt ; alors seulement : `dev/ha.sh start` (ou `restart`), tests, PR.

## Objectif

Décisions de l'utilisateur (2026-12-21), exigences fixes :

- Un **mode** est un ensemble de positions de volets ; il peut être **partagé** par tous les groupes ou par certains seulement.
- Le planificateur a **trois sens** : ouvrir (ne baisse jamais un volet), fermer (ne le monte jamais), **forcer** (amène le volet à sa position).
- Un mode s'exécute à la main (bouton) **en forçant**.
- Un volet absent d'un mode n'est pas bougé par ce mode. Les portes retiennent toujours un volet qui descendrait.

## Le contrat du moteur (0.4.0)

- `get` / `subscribe` : `config.modes` = `[{ id, name, groups, positions }]`. `groups` : `null` = tous les groupes, sinon une liste d'ids (vide permise). `positions` : `{ "cover.x": 0..100 }`, volet absent = pas bougé. 20 modes au plus, noms uniques.
- `mode/save` `{ mode }` (sans `id` : création) → le mode nettoyé (volets hors portée retirés). `mode/delete` `{ mode_id }`. `mode/apply` `{ mode_id, group_id?, direction? }` (`direction` : `open` / `close` / `force`, défaut `force`). Les refus arrivent en erreurs websocket avec un message lisible : affiche-le tel quel (supprimer un mode utilisé par un événement, retirer de sa portée un groupe qui l'utilise, nom en double).
- Événements : tout événement (ouverture, fermeture, en plus) accepte `mode: <id>` ou `null` ; avec un mode, `position` est ignorée. Le mode doit être dans la portée du groupe ; un groupe pas encore enregistré ne peut viser que des modes `groups: null`.
- Événements en plus : `action` `open` / `close` / **`force`** ; un `force` avec le soleil porte `sun_direction: "rising" | "setting"` (défaut `setting`).
- Événements renvoyés (statut, `preview`) : `{ at, action, position, extra, mode }`. `next_open` / `next_close` ne comptent pas les `force`.
- Entités : un appareil `Mode <nom>` par mode avec `button.mode_<nom>_apply`.
- Compatibilité : avec un moteur plus ancien, `config.modes` est absent → l'interface des modes est cachée, et la carte n'envoie `mode` / `sun_direction` que lorsqu'ils servent (comme `extra` et `positions` aujourd'hui, voir `enginePlan` / `engineGroup`).

## Conception (fixe) de la carte

Fichier `src/cards/cover-schedule/ha-plooum-cover-schedule-card.js` (~1 750 lignes). À lire : le bloc `FR` (l. 34–130), les helpers `fullEvent` / `engineEvent` / `newExtra` / `fullPlan` / `enginePlan` / `draftOf` / `engineGroup` (l. 175–265), `_renderRow` (~l. 440), le dialogue (`_openDialog`, `_select`, `_dialogTemplate` ~l. 500–780), `_planTemplate` / `_eventTemplate` (~l. 905–985), `_previewTemplate`.

1. **Onglet « Modes »** dans la barre d'onglets du dialogue, après les groupes et avant **+** (icône `mdi:palette-swatch-outline` + texte « Modes »). Il édite **un mode à la fois**, comme un groupe : en haut, une puce par mode et **+ New mode** ; dessous, le formulaire du mode choisi :
   - **Name** ;
   - **Groups** : case « All groups » (`groups: null`) ; décochée, une puce par groupe à cocher ;
   - **Positions** : pour chaque groupe de la portée, ses volets ; chaque volet a une case « Included » et un curseur 0–100 (pas de 5) ; décoché = absent du mode ;
   - **Use current positions** : coche et règle chaque volet de la portée sur sa position actuelle (`current_position` dans `hass.states`, 0 si `closed` sans position, ignoré s'il est indisponible) ;
   - **Apply now** (`mode/apply` en forçant, sur le mode enregistré ; désactivé tant que le mode n'est pas enregistré ou a des changements) ;
   - en bas, la même barre que pour un groupe : **Save** / **Cancel** / **Delete** (avec la confirmation existante), l'erreur du moteur affichée telle quelle. Garde le même mécanisme de brouillon et de « non enregistré » (point sur l'onglet) que pour les groupes ; changer d'onglet avec des changements demande la même confirmation.
2. **Cible d'un événement** (`_eventTemplate`) : un sélecteur « Target » : « Position » ou un des modes disponibles pour ce groupe (enregistrés, portée `null` ou qui contient l'id du groupe). Avec un mode, le curseur de position est caché. `fullEvent` / `engineEvent` portent `mode` (envoyé seulement s'il est choisi).
3. **Sens des événements en plus** : le sélecteur d'action propose Opening / Closing / **Forced** (`force`, icône `mdi:swap-vertical`). Un `force` avec le soleil ajoute un sélecteur « Sun rising » / « Sun setting » (`sun_direction`), et `sunLabel` suit ce sens. Les événements principaux restent Opening / Closing.
4. La ligne d'aide sous le plan (`hint`) dit aussi : « Forced moves the covers to the position either way. » (une phrase de plus, traduite).
5. **Prochains jours** : un événement forcé a l'icône `mdi:swap-vertical` ; un événement avec un mode a le nom du mode en `title`.
6. **Ligne d'un groupe sur la carte** : une puce par mode disponible pour ce groupe (sous la frise) ; un clic applique le mode **à ce groupe seulement** (`mode/apply` avec `group_id`), en forçant. Pas de puces si aucun mode.
7. Doc : `docs/cover-schedule.md` (onglet Modes, cible d'un événement, Forced, puces ; « Needs Plooum Cover Scheduler 0.4.0 »), une ligne dans README.md et README.fr.md (même phrase, comme pour #165).

## Vérifications (strict minimum)

Dans `dev/tests/cover-schedule.json` (chaque test photographie le moteur et le restaure dans `finally`, comme les tests existants ; supprime aussi tes modes), dans le navigateur intégré, ton propre onglet, `runner.html?suite=cover-schedule` :
1. « modes: create a shared mode, current positions, apply now, delete » : nouveau mode, « All groups », « Use current positions » remplit les curseurs, Save → le moteur l'a ; change une position, Save, Apply now → le volet y va ; Delete → il n'existe plus.
2. « modes: an event targets a mode, a forced extra event » : dans Bedroom, la fermeture vise le mode ; un événement en plus Forced avec le soleil et Sun rising ; Save → le moteur a `mode` et `action: force` + `sun_direction: rising`. Puis supprimer le mode est refusé et l'erreur s'affiche.
3. « card: a mode chip applies the mode to its group » : la puce de la ligne Ground floor applique le mode à ce groupe seulement (le volet de Bedroom ne bouge pas).

Puis `dev/ui_test.py dev/tests/cards-smoke.json --only cover-schedule:` avec, dans le test « cover-schedule: French », un texte de l'onglet Modes en français. `dev/ha.sh stop` à la fin.

Captures (2) : `dev/shots/modes-tab.png` (l'onglet Modes avec un mode partagé et ses positions) et `dev/shots/forced-event.png` (un événement en plus Forced avec le soleil et une cible mode).

## Livraison

PR « Carte volets : modes partagés et sens forcé » sur `feature/cover-schedule-modes`. Ouvre-la, ne la fusionne jamais. Rapport au format de `pilot-subagent`. Les frictions comptent.
