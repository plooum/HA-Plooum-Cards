# Prompt 46-gridicons-climate-band-fr (VF, campagne)

Tu travailles dans ton worktree sur la branche **`feature/gridicons-climate-band-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, **`card-i18n`** (la recette, à suivre telle quelle ; modèles : PR #134 pour un éditeur ha-form, #136 / #140 pour un éditeur écrit à la main, #139 pour des noms calculés par des méthodes statiques). Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste avec `dev/ui_test.py` (sans interface ; le panneau navigateur est partagé entre plusieurs sous-agents, n'y lance pas de suite longue). `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes en français**, cartes **et éditeurs**, anglais pour toute autre langue. D'autres sous-agents traduisent d'autres cartes en parallèle : **ne touche que les fichiers de tes cartes** (+ leur test dans `dev/tests/cards-smoke.json` et leur `docs/<carte>.md`), pas CLAUDE.md ni les READMEs. Pas de `CARD_VERSION`.

Tes cartes (lis chaque fichier par sections : textes du rendu, messages, éditeur) :

- **gridicons** (`src/cards/gridicons/ha-plooum-gridicons-card.js`, 1 003 l.) : éditeur écrit à la main (pas de `computeLabel`).
- **climate-band** (`src/cards/climate-band/ha-plooum-climate-band-card.js`, 1 098 l.) : textes de la bande, alertes (seuil d'humidité), historique, éditeur (`LABELS`). Ses dates (~l. 329–333, ~l. 482) suivent déjà la langue de HA : n'y touche pas.

## Vérifications (strict minimum)

1. Un test `"<carte>: French"` par carte dans `dev/tests/cards-smoke.json` (JSONC : commentaires `//` en tête), juste après le test existant de la carte (forme décrite dans `card-i18n`) : 1–2 textes français **de la carte** (force un état qui les montre si besoin, ex. avec `dev/api.sh` ou en surchargeant `hass.states` dans le test), puis 1–2 libellés de l'éditeur.
2. À la fin : `--only <carte>:` sur `cards-smoke.json` pour chaque carte (les tests anglais existants restent verts).
3. Console sans erreur. Pas de capture.

## Livraison

PR « Cartes gridicons et bande climat : version française » sur `feature/gridicons-climate-band-fr`. Rapport au format de `pilot-subagent`. Les frictions comptent.
