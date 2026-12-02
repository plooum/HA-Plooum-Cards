# Prompt 49-floorplan-card-fr (VF, campagne : la carte floorplan, sans son éditeur)

Tu travailles dans ton worktree sur la branche **`feature/floorplan-card-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, **`card-i18n`** (la recette, à suivre telle quelle ; modèles : PR #134, #139), `floorplan-card`. Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste avec `dev/ui_test.py` (sans interface ; le panneau navigateur est partagé entre plusieurs sous-agents). `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes en français**, anglais pour toute autre langue. La carte floorplan (`src/cards/floorplan/ha-plooum-floorplan-card.js`, ≈ 9 600 lignes) se fait en **deux PR** : **celle-ci traduit tout sauf l'éditeur** (lignes 1 à ~6845, jusqu'à `class HaPlooumFloorplanCardEditor`) ; une PR suivante traduira l'éditeur. **Ne touche pas à l'éditeur** (sauf pour y appeler `setLanguage` si c'est indispensable, ce qui ne devrait pas l'être). Ne touche que ce fichier, son test dans `dev/tests/cards-smoke.json` et `docs/floorplan.md`. Pas de CLAUDE.md, pas de README, pas de `CARD_VERSION`.

## Conception (fixe)

- Bloc `LANGUAGES` en tête du fichier, comme `card-i18n` (l'éditeur s'en servira ensuite : un seul `FR` pour tout le fichier).
- `setLanguage(this.hass)` dans la carte (`willUpdate` quand `hass` change ; si un rendu 3D est mis en cache et ne se refait pas sur un changement de `hass`, invalide le cache quand `LANG` change, comme sky dans #139).
- À traduire : tout texte affiché par la carte, **y compris celui dessiné sur canvas** (`fillText` : étiquettes, messages de caméra, ex. ~l. 1361, 1489, 4955, 5029 : grep `fillText`), `title` / `aria-label` / infobulles (~24 attributs), messages d'erreur ou d'attente de la carte, bocal climat (« trop humide »…), noms par défaut des étages / pièces générés par la carte s'il y en a. **Pas** les noms de zones, d'étages ou d'entités venus de HA ni la config de l'utilisateur.
- Les textes canvas mis en cache par clé (`key`) : ajoute `LANG` à la clé, sinon la langue ne change pas.

## Vérifications (strict minimum)

1. Un test `"floorplan: French"` dans `dev/tests/cards-smoke.json`, juste après `"floorplan: renders, reacts, editor"` (~l. 426) : hass français forcé, puis 2–3 textes français de la carte (un attribut `title` / `aria-label`, et un texte d'état ou un message ; pour un texte canvas, vérifie la valeur passée, ex. via la clé du cache ou la fonction qui le produit). Pas de vérification de l'éditeur.
2. À la fin : `--only floorplan:` sur `cards-smoke.json` (le test anglais reste vert) et `dev/tests/floorplan-climate.json`.
3. Console sans erreur. Une capture : `floorplan-fr.png`, la vue 3D en français (étiquettes ou bocal visibles).

## Livraison

PR « Carte floorplan : version française (la carte) » sur `feature/floorplan-card-fr`. Joins la capture (chemin absolu). Rapport au format de `pilot-subagent`, avec la liste des textes de l'éditeur que tu as vus mais pas traduits s'il y en a. Les frictions comptent.
