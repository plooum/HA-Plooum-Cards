# Prompt 44-sky-multistatus-fr (VF, campagne)

Tu travailles dans ton worktree sur la branche **`feature/sky-multistatus-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, **`card-i18n`** (la recette, à suivre telle quelle ; modèle : la carte pc, PR #134), `sky-card`. Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste dans le **navigateur intégré de Claude, dans ton propre onglet** (`tabs_create`) ; `dev/ui_test.py` sans interface seulement en repli. `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes en français**, cartes **et éditeurs**, anglais pour toute autre langue. D'autres sous-agents traduisent d'autres cartes en parallèle : **ne touche que les fichiers de tes cartes** (+ leur test dans `cards-smoke.json` et leur `docs/<carte>.md`), pas CLAUDE.md ni les READMEs. Pas de `CARD_VERSION`.

Tes cartes :

- **sky** (`src/cards/sky/ha-plooum-sky-card.js`, 694 l., et `sky-data.js`, 1 189 l. de données) : les textes de la carte et de l'éditeur (`LABELS` ~l. 583), le bandeau du prochain événement ; la date ~l. 488 (`Intl.DateTimeFormat(undefined, …)`) prend la langue de HA. **Noms astronomiques aussi** : planètes, Soleil / Lune, phases, constellations (`CONSTELLATION_NAMES` de `sky-data.js` : noms français usuels, ex. Grande Ourse, Orion, Cassiopée), essaims de météores (~l. 1178 : Quadrantides, Lyrides, Êta Aquarides, Perséides, Orionides, Léonides, Géminides…). Les noms propres d'étoiles (Sirius, Véga…) restent tels quels sauf graphie française établie (Vega → Véga, Betelgeuse → Bételgeuse, Altair → Altaïr). Les noms de données passent par le `FR` de la carte (ou un second dictionnaire `FR_NAMES` dans `sky-data.js` si c'est plus lisible) ; ne change pas la structure des tableaux.
- **multistatus** (`src/cards/multistatus/ha-plooum-multi-status-card.js`, 719 l.) : son éditeur met des `label` dans le schéma (~l. 356–377), que ha-form ignore (piège de CLAUDE.md) sauf pour les `label` d'options de `select` ; traduis-les via `t()` dans le schéma construit au rendu, et vérifie qu'ils s'affichent vraiment (sinon passe par `computeLabel`).

## Vérifications (strict minimum)

1. Un test `"sky: French"` et un test `"multistatus: French"` dans `dev/tests/cards-smoke.json`, juste après le test de chaque carte (forme décrite dans `card-i18n`) : 1–2 textes français de la carte (pour sky : un nom de constellation ou de planète, et le bandeau du prochain événement), puis 1–2 libellés de l'éditeur en français.
2. À la fin : `--only sky:` et `--only multistatus:` sur `cards-smoke.json` (les tests anglais existants restent verts).
3. Console sans erreur. Une capture : `sky-fr.png`, la carte ciel en français (constellations visibles).

## Livraison

PR « Cartes ciel et multistatus : version française » sur `feature/sky-multistatus-fr`. Joins la capture (chemin absolu). Rapport au format de `pilot-subagent`. Les frictions comptent.
