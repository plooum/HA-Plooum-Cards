# Prompt 51-floorplan-editor-fr (VF, campagne : l'éditeur de la carte floorplan)

Tu travailles dans ton worktree sur la branche **`feature/floorplan-editor-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, **`card-i18n`**, `floorplan-card`. Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste avec `dev/ui_test.py` (sans interface). `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes en français**, cartes **et éditeurs**. La carte floorplan est traduite (PR #145 : lis son diff, `gh pr diff 145`, c'est ton point de départ) ; **cette PR traduit son éditeur** : `class HaPlooumFloorplanCardEditor` (~l. 6910 à la fin de `src/cards/floorplan/ha-plooum-floorplan-card.js`, ≈ 2 700 lignes : lis par sections, grep les textes). Le bloc `LANGUAGES` (`FR`, `t()`, `setLanguage`) est déjà en tête du fichier : ajoute tes clés dans le même `FR` (une section `// editor`). Ne touche que ce fichier, son test dans `dev/tests/cards-smoke.json` et `docs/floorplan.md` (retire « The visual editor is still in English for now » de la section `## Language`). Pas de `CARD_VERSION`.

## Conception (fixe)

- `setLanguage(this.hass)` au début du `render` de l'éditeur (et de ses sous-rendus appelés hors `render` s'il y en a, ex. une boîte de dialogue rendue à part).
- Tout texte visible de l'éditeur : calques / outils / palettes, libellés des champs (ha-form `computeLabel`, `title` des `expandable`, `label` des options : `schema()` comme dans `card-i18n`), boutons, infobulles, aides, messages (ex. ~l. 8054 « No picture: the camera is unavailable. »), vue caméra / mise en correspondance de points, éditeur de toits.
- Restes repérés par #145 : `PALETTE_FILTERS` (~l. 58 : Suggested, Lights, Covers…) et `MOVED_MESSAGE` (~l. 114) sont des constantes du module : traduis-les **à l'affichage** dans l'éditeur ; la clé de cache `_autoKey` de l'éditeur doit contenir `LANG` (comme celle de la carte).
- **Ne change aucun identifiant, sélecteur CSS, `data-*` ni valeur de config** : d'autres suites (`dev/tests/floorplan-*.json`) pilotent l'éditeur en anglais et doivent rester vertes. Si une suite cherche un élément par son texte anglais, laisse-la telle quelle (elle tourne avec le hass anglais).
- Piège : grep `const t = \|let t = \|(t) =>` dans les parties que tu touches : une variable locale `t` masque le traducteur (#145 a renommé `tl` dans `_renderScene3d`).

## Vérifications (strict minimum)

1. Un test `"floorplan: French editor"` dans `dev/tests/cards-smoke.json`, juste après `"floorplan: French"` : éditeur créé à la main avec un hass français (forme de `card-i18n`), 3–4 textes français : un calque ou un outil, un libellé de champ, un filtre de palette, un titre de bloc.
2. À la fin : `--only floorplan:` sur `cards-smoke.json`, et les suites d'éditeur `dev/tests/floorplan-roof-editor.json`, `floorplan-models.json`, `floorplan-setup-view.json` (elles doivent rester vertes en anglais).
3. Console sans erreur. Une capture : `floorplan-editor-fr.png`, l'éditeur en français (ouvre-le dans `/plooum-edit` avec un hass français forcé, ou crée-le à la main dans la page).

## Livraison

PR « Carte floorplan : version française (l'éditeur) » sur `feature/floorplan-editor-fr`. Joins la capture (chemin absolu). Rapport au format de `pilot-subagent`. Les frictions comptent.
