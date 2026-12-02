# Prompt 45-tabbed-cover-fr (VF, campagne)

Tu travailles dans ton worktree sur la branche **`feature/tabbed-cover-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, **`card-i18n`** (la recette, à suivre telle quelle ; modèles : PR #134 pour un éditeur ha-form, PR #136 pour un éditeur écrit à la main). Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste dans le **navigateur intégré de Claude, dans ton propre onglet** (`tabs_create`) ; `dev/ui_test.py` sans interface seulement en repli. `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes en français**, cartes **et éditeurs**, anglais pour toute autre langue. D'autres sous-agents traduisent d'autres cartes en parallèle : **ne touche que les fichiers de tes cartes** (+ leur test dans `cards-smoke.json` et leur `docs/<carte>.md`), pas CLAUDE.md ni les READMEs. Pas de `CARD_VERSION`.

Tes cartes (éditeurs écrits à la main, sans `computeLabel` ; lis chaque fichier en entier) :

- **tabbed** (`src/cards/tabbed/ha-plooum-tabbed-card.js`, 800 l. ; élément `ha-plooum-tabs-card`, doc `docs/tabbed.md` ou `docs/tabs.md` : `ls docs`).
- **cover** (`src/cards/cover/ha-plooum-cover-card.js`, 887 l.) : états du volet (ouvert, fermé, en ouverture…, position en %), boutons et infobulles, messages, éditeur.

## Vérifications (strict minimum)

1. Un test `"tabbed: French"` et un test `"cover: French"` dans `dev/tests/cards-smoke.json`, juste après le test de chaque carte (forme décrite dans `card-i18n`) : 1–2 textes français de la carte s'il y en a, puis 1–2 libellés de l'éditeur.
2. À la fin : `--only tabbed:` et `--only cover:` sur `cards-smoke.json` (les tests anglais existants restent verts).
3. Console sans erreur. Pas de capture.

## Livraison

PR « Cartes onglets et volet : version française » sur `feature/tabbed-cover-fr`. Rapport au format de `pilot-subagent`. Les frictions comptent.
