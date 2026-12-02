# Prompt 42-small-cards-fr (VF, campagne)

Tu travailles dans ton worktree sur la branche **`feature/small-cards-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`. Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste dans le **navigateur intégré de Claude, dans ton propre onglet** (`tabs_create`) ; `dev/ui_test.py` sans interface seulement en repli. `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes sont traduites en français**, cartes **et éditeurs**, anglais pour toute autre langue. D'autres sous-agents font les autres cartes en parallèle (la carte pc en ce moment, qui réécrit aussi la règle de CLAUDE.md) : **ne touche que les fichiers de tes cartes**, pas CLAUDE.md ni les READMEs.

Tes cartes : **berlin-clock** (`src/cards/berlin-clock/`, 282 l.), **group** (`src/cards/group/`, 431 l.), **dpad** (`src/cards/dpad/`, 482 l.), **button-badge** (`src/cards/button-badge/`, 613 l.). Petits fichiers : lis-les en entier.

## Conception (fixe)

- Reprends **exactement** le mécanisme de `src/cards/climate-schedule/ha-plooum-climate-schedule-card.js` (~l. 33–168, lis seulement ce bloc) : textes écrits en anglais dans le code, dictionnaire `FR` (clé = texte anglais, valeur = français ; une clé absente affiche l'anglais), `let LANG`, `setLanguage(hass)` (`hass.locale.language` sinon `hass.language`, `fr*` → `fr`), `t(text, vars)` avec `{var}`. **Recopié** en tête de chaque fichier de carte (pas de module partagé : règle du dépôt), même bandeau de commentaire `LANGUAGES`.
- `setLanguage(this.hass)` là où le hass arrive, dans la carte (`willUpdate` / `set hass` / début de `render`) **et** dans l'éditeur (début de `render`), avant tout `t()`.
- Traduis **tout texte que voit l'utilisateur** : contenu affiché, `title` / `aria-label` / infobulles, messages d'erreur ou d'information de la carte, libellés de l'éditeur (`LABELS` via `computeLabel`, ou les libellés écrits à la main dans un éditeur sur mesure), `label` des options de `select`, textes `.hint`. Les tables de libellés restent en anglais et passent par `t()` **à l'affichage** (pas de table construite au chargement du module, `LANG` n'y est pas encore connu). Un `SCHEMA` ha-form avec des `title` de bloc `expandable` ou des `label` d'options devient une fonction `schema()` qui applique `t()`.
- **Ne traduis pas** : noms d'entités / d'appareils / `friendly_name`, unités, valeurs de configuration (`value:` des options), messages d'erreur renvoyés par HA, `description` de `window.customCards`, logs console.
- Dates et heures formatées : passe la langue de HA (`hass.locale.language`) à `toLocale…` / `Intl` quand c'est de l'affichage, sans changer les formats qui servent au parsing.
- Français naturel, vouvoiement, termes de Home Assistant en français (ex. « Titre », « Icône », « Entité », « Couleur », « Afficher … »).
- Docs : une courte section `## Language` dans chaque `docs/<carte>.md`, comme celle de `docs/climate-schedule.md`. Pas de `CARD_VERSION`, pas de README.

Notes : dpad et button-badge ont un éditeur écrit à la main (pas de `computeLabel`) : traduis ses libellés en place. group : `getStubConfig` renvoie `title: 'Group'` ; laisse-le en anglais (il est écrit dans la config de l'utilisateur).

## Recette (du sous-agent de la carte pc, PR #134 : lis son diff, `gh pr diff 134`, c'est le modèle)

- Une valeur dans un libellé : `{value}` dans la clé (`'Color when on ({value})'`) et `t(key, { value })`, jamais une clé construite avec `${}`.
- Une phrase avec une balise (`<code>`) : deux `t()` autour de la balise, pas d'`unsafeHTML`.
- **Piège** : un paramètre ou une variable nommé `t` (ex. `.map((t) => …)` qui appelle `t()` dedans) masque le traducteur : renomme-le.
- Test de l'éditeur en français : `T.card.editorRenders` force le hass anglais ; crée l'éditeur à la main comme le test `pc: French` de #134 (`getConfigElement()`, `hass` français, `setConfig`, ajout au DOM), puis lis les libellés (`ha-form.computeLabel({name})`, `JSON.stringify(ha-form.schema)`, ou le texte de l'éditeur sur mesure).
- Dans les JSON de tests, `\\s` et `\"`.
- Le garde-fou refuse les commandes Bash composites (heredoc + chemin, `sed -i` à guillemets imbriqués) : utilise `Edit`, ou un script écrit avec `Write` et lancé seul.

## Vérifications (strict minimum)

1. Pour **chaque** carte, ajoute **un** test `"<carte>: French"` dans `dev/tests/cards-smoke.json`, juste après le test existant de la carte, sur le modèle du test français de `dev/tests/climate-schedule.json` (`S.c.hass = { ...h, locale: { ...h.locale, language: 'fr' } }`) : 1–2 textes français de la carte, puis l'éditeur (`T.card.editorRenders` de `dev/ui_helpers.js` ~l. 180, ou équivalent) avec le hass français montre 1–2 libellés français. `finally` : remets `S.c.hass = T.hass()`.
2. Lance une fois à la fin `cards-smoke.json` avec `--only <carte>:` pour chacune (les tests anglais existants doivent rester verts).
3. Console sans erreur. Pas de capture d'écran.

## Livraison

PR « Cartes berlin-clock, group, dpad et button-badge : version française » sur `feature/small-cards-fr`. Rapport au format de `pilot-subagent`. Les frictions comptent.
