# Prompt 56-cover-schedule-capture (carte volets : appui long sur une puce de mode)

Charge les skills `pilot-subagent`, `pr-workflow`, `ha-dev-testing` et `card-i18n`. Branche **`feature/cover-schedule-capture`** depuis `origin/main`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Demande de l'utilisateur (2026-12-21) : sur la carte, **un toucher sur une puce de mode applique le mode** (déjà fait, `_applyMode`), **un appui long ouvre une fenêtre qui propose d'enregistrer l'état actuel des volets du groupe dans ce mode**.

## Le moteur (écrit en parallèle par un autre sous-agent, Plooum Cover Scheduler 0.5.0)

- websocket `plooum_cover_scheduler/mode/capture` `{ mode_id, group_id }` → le mode enregistré (`{ id, name, groups, positions }`), et `subscribe` renvoie la nouvelle config. Refus en erreur websocket lisible (à afficher tel quel). Avec un moteur 0.4.0, la commande n'existe pas : l'erreur `Unknown command` s'affiche dans la fenêtre, rien de plus à faire.
- Règle : les volets du groupe **déjà dans le mode** prennent leur position actuelle ; **si aucun volet du groupe n'est dans le mode**, tous y entrent ; un volet indisponible garde sa valeur (ou n'entre pas). Position actuelle : `current_position`, sinon `closed` → 0, `open` → 100, tout autre état → indisponible. Les autres groupes du mode ne changent pas.

Tu peux écrire et tester l'interface sans le moteur ; **avant tes tests de bout en bout, arrête-toi** avec « en attente du moteur » dans ton rapport : le pilote te relancera (`SendMessage`) quand la PR du moteur sera prête (ton HA de worktree charge le clone voisin `~/git/HA-Plooum-CoverScheduler` tel qu'il est sorti : `dev/ha.sh restart` alors).

## Conception (fixe)

Fichier `src/cards/cover-schedule/ha-plooum-cover-schedule-card.js`. À lire : le bloc `FR` (l. 34–140), `_applyMode` (~l. 479), les puces `.mode-chip` dans la ligne d'un groupe (~l. 555), `_currentPosition` (~l. 700), `_renderDialog` / l'hôte fixe du dialogue (~l. 600–630) et les styles `.mode-chip` (~l. 1450).

1. **Appui long** sur `.mode-chip` (500 ms, pointer events : `pointerdown` arme un minuteur, `pointerup` / `pointerleave` / `pointercancel` / un déplacement de plus de ~10 px l'annulent). Un appui long **n'applique pas** le mode (le `click` qui suit est ignoré). Pour Android (l'utilisateur teste dans l'appli HA) : `contextmenu` empêché sur la puce, `user-select: none`, `-webkit-touch-callout: none`, `touch-action: manipulation`.
2. **Fenêtre** : une petite boîte modale dans le même hôte fixe que le dialogue (ou un second hôte du même genre), titre « Save positions in {name} », la phrase « The current positions of the {group} covers will be saved in this mode. », puis la liste des volets **que la règle va enregistrer** (nom de l'entité et position actuelle `NN %` ; calcul pour l'affichage seulement, le moteur fait l'enregistrement) ; « Cancel » et « Save » (`mode/capture` avec `mode_id` et `group_id`) ; l'erreur du moteur sous la liste ; fermeture par Cancel, Échap ou un clic sur le fond. Après un enregistrement réussi, la fenêtre se ferme.
3. `title` de la puce : « {name} — tap to apply, hold to save the current positions ».
4. VF de chaque texte ajouté (skill `card-i18n`).
5. Doc : `docs/cover-schedule.md` (puces de mode : appui long, « Needs Plooum Cover Scheduler 0.5.0 »), et dans README.md / README.fr.md la phrase des modes gagne « un appui long y enregistre les positions actuelles » / « a long press saves the current positions in it ». Pas de `CARD_VERSION`.

## Vérifications (strict minimum)

Dans `dev/tests/cover-schedule.json`, un test « card: a long press on a mode chip saves the current positions » (photographie le moteur et le restaure dans `finally`, supprime ton mode), dans le navigateur intégré, ton propre onglet, `runner.html?suite=cover-schedule&only=long press` : un mode partagé avec `cover.kitchen_cover` à 0 ; `input_number.kitchen_cover_position` à 40 ; appui long simulé (`pointerdown`, attente 600 ms, `pointerup`, `click`) sur la puce de Ground floor → la fenêtre liste la cuisine à 40 %, aucun volet n'a bougé ; Save → le moteur a cuisine 40 et la fenêtre est fermée.

Puis `dev/ui_test.py dev/tests/cards-smoke.json --only cover-schedule:` avec, dans « cover-schedule: French », le `title` français d'une puce. `dev/ha.sh stop` à la fin.

Capture (1) : `dev/shots/capture-dialog.png` (la fenêtre ouverte au-dessus de la carte).

## Livraison

PR « Carte volets : appui long pour enregistrer un mode » sur `feature/cover-schedule-capture`. Ouvre-la, ne la fusionne jamais. Rapport au format de `pilot-subagent`. Les frictions comptent.
