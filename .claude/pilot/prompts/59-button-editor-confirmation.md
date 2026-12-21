# Prompt 59-button-editor-confirmation (éditeur de la carte Plooum Button : demander une confirmation)

Charge les skills `pilot-subagent`, `pr-workflow`, `ha-dev-testing` et `card-i18n`. Branche **`feature/button-editor-confirmation`** depuis `origin/main`. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas. Teste dans le navigateur intégré de Claude, ton propre onglet (`tabs_create`), sur le port de ton worktree (`dev/ha.sh status`) ; `ui_test.py` sans interface seulement en repli.

## Objectif

Demande de l'utilisateur (2026-12-21) : régler la **confirmation** d'une action depuis l'éditeur visuel de la carte Plooum Button. La carte la gère déjà (`action.confirmation` : `true` ou `{ text }`, voir `_confirmation` ~l. 485 et `_showConfirmation` ~l. 665 ; doc `docs/button.md` l. 67), mais le sélecteur `ui_action` de HA ne la montre pas : il faut aujourd'hui l'écrire en YAML. L'utilisateur s'en sert sur un bandeau `ha-plooum-gridicons-card` (alias : l'éditeur édite la config convertie, `setConfig` ~l. 1185, et `convertGridIcons` transforme déjà `hold_confirmation` / `hold_confirmation_text` en `hold_action.confirmation`, ~l. 251).

## Conception (fixe)

Fichier `src/cards/button/ha-plooum-button-card.js`, classe `HaPlooumButtonCardEditor` (~l. 1155–1505) : `_schemaMain` (actions de la carte ~l. 1231), `_schemaBadge` (~l. 1265), `_schemaItem` (~l. 1280), `_form` (~l. 1285), `render` (~l. 1392).

1. Après **chaque** champ `ui_action` (carte : toucher, appui long, double toucher ; pastille : toucher, appui long ; icône : toucher, appui long), deux champs, **seulement si l'action existe et n'est pas `none`** :
   - « Ask for confirmation » (booléen) ;
   - coché : « Confirmation text (optional) » (texte).
2. Ce sont des champs virtuels du formulaire (par exemple `tap_action__confirm` / `tap_action__confirm_text`) : un seul helper les **dérive** de `action.confirmation` pour `.data` et les **replie** dans l'action au changement (coché sans texte → `confirmation: true` ; avec texte → `{ text }` ; décoché → la clé `confirmation` disparaît), puis les retire de la config émise. Un seul helper partagé par les trois formulaires (carte, pastille, icône), pas de code recopié.
3. VF des deux libellés (skill `card-i18n`) : « Demander une confirmation », « Texte de confirmation (facultatif) ».
4. Doc : `docs/button.md`, une phrase près de la l. 67 (la confirmation se règle aussi dans l'éditeur). Pas de README, pas de `CARD_VERSION`.

## Vérifications (strict minimum)

Dans `dev/tests/cards-smoke.json`, un test « button: editor confirmation » juste après les tests `button:` (éditeur ouvert sur la vue `/plooum-test/gridicons`, comme `T.card.editorRenders` le fait, voir `dev/ui_helpers.js` l. 180) :
1. une icône du bandeau gridicons : cocher « Ask for confirmation » sur l'appui long et saisir un texte → la charge utile de `config-changed` a `items[n].hold_action.confirmation = { text: … }` et aucune clé `__confirm` ;
2. décocher → plus de `confirmation` ;
3. le formulaire d'une action `none` n'a pas la case.

Si aucune icône de `/plooum-test/gridicons` n'a d'appui long, donne-lui une action dans le test (pas dans le YAML du tableau de bord). Puis `dev/ui_test.py dev/tests/cards-smoke.json --only button` (les tests `button:` et le nouveau ; le test français de la carte s'il existe). `dev/ha.sh stop` à la fin.

Capture (1) : `dev/shots/button-confirmation.png` (l'éditeur d'une icône avec la case cochée et le texte).

## Livraison

PR « Carte bouton : confirmation d'une action dans l'éditeur ». Commits et PR en français, PR terminée par « Assisté par IA. », jamais de trailer `Co-Authored-By: Claude`. Rapport au format de `pilot-subagent`. Les frictions comptent.
