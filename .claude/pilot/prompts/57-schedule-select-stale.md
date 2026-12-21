# Prompt 57-schedule-select-stale (cartes de programmation : listes déroulantes périmées d'un onglet à l'autre) — voie rapide

Charge les skills `pilot-subagent`, `pr-workflow` et `ha-dev-testing`. Branche **`feature/schedule-select-stale`** depuis `origin/main`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas. Teste dans le navigateur intégré de Claude, ton propre onglet (`tabs_create`), sur le port de ton worktree (`dev/ha.sh status`) ; `ui_test.py` sans interface seulement en repli.

## Bug (vu par l'utilisateur, 2026-12-21, carte cover-schedule 1.3.0)

Dans la boîte de réglages, deux groupes (onglets) ont chacun une fermeture avec une cible différente (Salon → mode « Nuit », Volet Chats → mode « Soirée »). L'utilisateur change la cible dans un onglet, passe à l'autre : la liste déroulante de l'autre onglet **affiche** la valeur choisie dans le premier. Le brouillon et le moteur ont les bonnes valeurs (fermer et rouvrir la carte corrige l'affichage).

Cause probable : les `<option ?selected=${…}>`. Lit réutilise les mêmes `<select>` en changeant d'onglet ; une fois que l'utilisateur a choisi dans un `<select>`, l'attribut `selected` ne change plus l'option choisie (« dirtiness » des options, spec HTML). Corrige avec une liaison de **propriété** : `.selected=${…}` (ou `.value` sur le `<select>` après ses options), partout où c'est `?selected` :
- `src/cards/cover-schedule/ha-plooum-cover-schedule-card.js` (13 occurrences) ;
- `src/cards/climate-schedule/ha-plooum-climate-schedule-card.js` (2 occurrences, même schéma d'onglets).

Vérifie d'abord le bug dans le navigateur (avant la correction), puis la correction.

## Vérifications (strict minimum)

Dans `dev/tests/cover-schedule.json`, un test « dialog: a select keeps each group's value across tabs » (photographie le moteur et le restaure dans `finally`) : dans l'onglet Ground floor, choisis une valeur dans une liste de la fermeture (par exemple le soleil ou le type) **par une vraie sélection** (`select.value = …` + événement `change`) ; passe à l'onglet Bedroom → sa liste affiche la valeur de Bedroom (`select.value` et `selectedOptions[0]`) ; reviens à Ground floor → la valeur choisie. Le test doit échouer sans la correction. `runner.html?suite=cover-schedule&only=across tabs`.

Puis `dev/ui_test.py dev/tests/cards-smoke.json --only cover-schedule:` et `--only climate-schedule:`. `dev/ha.sh stop` à la fin. Pas de capture, pas de doc, pas de `CARD_VERSION`.

## Livraison

PR « Cartes de programmation : listes déroulantes justes d'un onglet à l'autre ». Commits et PR en français, PR terminée par « Assisté par IA. », jamais de trailer `Co-Authored-By: Claude`. Rapport au format de `pilot-subagent` (dis si le test échouait bien avant la correction).
