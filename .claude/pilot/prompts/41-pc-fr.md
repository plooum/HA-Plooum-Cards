# Prompt 41 : pc-fr (VF de la carte pc, modèle de la campagne)

Tu travailles dans ton worktree sur la branche **`feature/pc-fr`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`. Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste dans le **navigateur intégré de Claude, dans ton propre onglet** (`tabs_create`) ; `dev/ui_test.py` sans interface seulement en repli. `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décision de l'utilisateur (2026-12-02) : **toutes les cartes sont traduites en français**, cartes **et éditeurs**, et restent en anglais pour toute autre langue. Cette PR fait la carte **pc** ; elle sert de **modèle** aux PR suivantes (une par carte ou petit groupe), donc vise un code propre et facile à recopier.

## Conception (fixe)

Reprends **exactement** le mécanisme déjà en place dans `src/cards/climate-schedule/ha-plooum-climate-schedule-card.js` (~l. 33–168, lis seulement ce bloc) : textes écrits en anglais dans le code, dictionnaire `FR` (clé = texte anglais, valeur = français), `let LANG`, `setLanguage(hass)` (`hass.locale.language` sinon `hass.language`, `fr*` → `fr`, sinon `en`), `t(text, vars)` avec `{var}`. Pas de module partagé (règle du dépôt : les cartes ne partagent pas de code) : le bloc est recopié en tête de `src/cards/pc/ha-plooum-pc-card.js`, avec le même bandeau de commentaire `LANGUAGES`.

Dans `src/cards/pc/ha-plooum-pc-card.js` (≈ 960 lignes ; lis seulement les sections citées) :

- `setLanguage(this.hass)` là où le hass arrive (carte : `willUpdate` ~l. 314 ; éditeur : `render` ~l. 911) avant tout `t()`.
- Carte : `STATUS_LABELS` (~l. 43) passe par `t()` au moment de l'affichage (garde la table en anglais, traduis à la lecture) ; `_subtitle` (~l. 388, `up {min} min` / `up {h} h {mm}` → `allumé depuis …`) ; `_tempTitle` (~l. 279 : `CPU temperature`, `{gpu} temperature`, `Disk {disk} temperature`, `(hot)`) ; `_dialogTemplate` (~l. 430 : Restart, Shut down, Turn on, Through the PC agent, Wake on LAN, les messages `.info`, l'`aria-label` Close) ; l'`aria-label` de `render` (~l. 504).
- Éditeur : `LABELS` (~l. 863) traduits dans `computeLabel` ; les `title` des blocs `expandable` du `SCHEMA` (~l. 820–855 : ha-form affiche `title` sans passer par `computeLabel`) → fais de `SCHEMA` une fonction `schema()` qui applique `t()` aux titres ; le texte `.hint` (~l. 925).
- **Ne traduis pas** : les noms d'entités / d'appareils / `friendly_name`, les unités (`°C`, `s`), `CPU` / `GPU` / les noms de disques, le message d'erreur d'un service (`_error`), ni la `description` de `window.customCards` (lue avant tout hass).
- Français naturel, vouvoiement, comme le `FR` de climate-schedule (ex. `Shut down` → `Éteindre`, `Restart` → `Redémarrer`, `Turn on` → `Allumer`, `Starting…` → `Démarrage…`, `Through the PC agent` → `Par l'agent PC`).

Autres fichiers :

- `CLAUDE.md`, section **Conventions**, puce « Exception voulue par le propriétaire (2026-11-25) » : réécris-la pour dire que **toutes les cartes ont une VF** (décision du 2026-12-02, campagne carte par carte ; déjà traduites : `climate-schedule`, `pc`), même mécanisme (`FR`, `t()`, `setLanguage`), éditeurs compris, et qu'un texte ajouté à une carte prend sa traduction.
- `docs/pc.md` : une section `## Language` courte, comme celle de `docs/climate-schedule.md`. Pas de README dans cette PR. Pas de `CARD_VERSION`.

## Vérifications (strict minimum)

1. Ajoute **un** test `"pc: French"` dans `dev/tests/cards-smoke.json`, juste après `"pc: renders, …"` (~l. 223), sur le modèle du test français de `dev/tests/climate-schedule.json` (force `S.c.hass = { ...h, locale: { ...h.locale, language: 'fr' } }`) : l'`aria-label` de la carte contient `Allumé`, la boîte de dialogue montre `Redémarrer` et `Éteindre`, le titre d'une infobulle de température contient `Température` ; puis l'éditeur (`T.card.editorRenders` ou équivalent) avec le hass français montre un libellé français (ex. `Icône`) et le titre de bloc `Températures`. `finally` : ferme la boîte de dialogue, remets `S.c.hass = T.hass()`.
2. Lance une fois à la fin : `--only pc:` sur `cards-smoke.json` (l'ancien test anglais doit rester vert) et `dev/tests/pc-temps.json`.
3. Console sans erreur. Pas de capture d'écran.

## Livraison

PR « Carte pc : version française » sur `feature/pc-fr`. Rapport au format de `pilot-subagent`, avec dans une section à part **la recette pour les cartes suivantes** (5–10 lignes : ce qu'il faut toucher, les pièges rencontrés, par ex. les titres `expandable`). Les frictions comptent.
