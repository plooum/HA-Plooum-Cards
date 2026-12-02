# Prompt 50-pc-confirmation (carte pc : confirmation ou code PIN avant une action)

Tu travailles dans ton worktree sur la branche **`feature/pc-confirmation`**, à partir d'un `main` à jour. Charge les skills : `pilot-subagent`, `pr-workflow`, `ha-dev-testing`, `card-i18n` (la carte pc est en VF : tout nouveau texte prend sa traduction). Démarre ton propre HA (`dev/ha.sh start`, puis `npm run build`) et teste avec `dev/ui_test.py` (sans interface ; le panneau navigateur est partagé entre plusieurs sous-agents). `dev/ha.sh stop` à la fin. Ouvre la PR, ne la fusionne jamais. Une question que tu ne peux pas trancher : arrête-toi et signale-la (Questions ouvertes), n'attends pas.

## Objectif

Décisions de l'utilisateur (2026-12-02), exigences fixes : la carte pc (`src/cards/pc/ha-plooum-pc-card.js`) peut demander une **confirmation** ou un **code PIN** avant une action, ou **rien** (le comportement actuel, par défaut). Le message de confirmation est **personnalisable**, avec un message par défaut en français et en anglais (selon la langue de HA, mécanisme `FR` / `t()` déjà dans le fichier).

## Conception (fixe)

Options (toutes facultatives) :

| Option | Valeurs | Défaut |
| :--- | :--- | :--- |
| `confirmation` | `none`, `tap`, `pin` | `none` (rien ne change pour les tableaux de bord existants) |
| `confirmation_actions` | liste parmi `shutdown`, `reboot`, `wake` | `[shutdown, reboot]` |
| `confirmation_text` | texte, avec `{name}` (nom du PC) et `{action}` (verbe de l'action, en minuscules, dans la langue de HA) | message par défaut ci-dessous |
| `pin` | chaîne de chiffres | aucun ; `confirmation: pin` sans `pin` se comporte comme `tap` |

- **`tap`** : au premier clic sur une action concernée, le bouton passe en état « à confirmer » : son libellé devient le message (défaut EN `{Action} {name}?` → `Shut down bureau?` ; FR `Éteindre {name} ?`, `Redémarrer {name} ?`, `Allumer {name} ?`), son détail `Tap again to confirm` / `Touchez de nouveau pour confirmer`, avec un compte à rebours visible de **4 s** (une barre ou des secondes). Un second clic dans le délai lance l'action ; sinon le bouton revient à la normale. Un clic sur une autre action annule la première. Fermer la boîte de dialogue annule.
- **`pin`** : au clic, la boîte de dialogue affiche à la place des actions un petit pavé : le message (défaut EN `Enter the PIN to shut down {name}` ; FR `Code pour éteindre {name}`), les chiffres saisis masqués (●), un pavé 0–9 avec effacer, `OK` et `Cancel` / `Annuler` ; le clavier physique marche aussi (chiffres, Retour arrière, Entrée, Échap). Mauvais code : le champ se vide, `Wrong PIN` / `Code incorrect`, petite secousse. Bon code : l'action part.
- Le PIN est vérifié dans le navigateur : la doc le présente comme un **garde-fou contre les erreurs, pas une sécurité** (la config du tableau de bord est lisible par ses utilisateurs, et le service reste appelable sans la carte).
- Un seul point d'entrée : `_run(action)` (~l. 401) passe par une méthode `_confirm(action)` qui décide (rien / tap / pin) ; l'exécution actuelle devient `_execute(action)`. Le bouton est rendu par `_action(...)` (~l. 478).
- Éditeur : un bloc `expandable` « Confirmation » (`schema()`, ~l. 885 ; titres traduits) : `confirmation` (select : None / Tap again / PIN code), `confirmation_actions` (select multiple : Shut down / Restart / Turn on), `confirmation_text`, `pin` (texte). Libellés dans `LABELS` + `FR`.
- `docs/pc.md` : les quatre options dans le tableau, une courte section « Confirmation » avec un exemple et l'avertissement sur le PIN. `README.md` / `README.fr.md` : rien. Pas de `CARD_VERSION`.

## Vérifications (strict minimum)

Une suite `dev/tests/pc-confirm.json` (sur `/plooum-test/pc`, carte `bureau` allumée, ses boutons trouvés comme dans le test `pc: renders…` de `cards-smoke.json`), 3 tests, avec un `finally` qui ferme la boîte de dialogue et remet `bureau` allumé (comme ce test) :
1. `tap` (via `setConfig`) : un clic sur Restart ne fait rien (`_status` reste `on`, le bouton montre le message), un second clic → `restarting`.
2. `pin: "1234"` : un mauvais code → `Code incorrect` en hass français, l'état ne change pas ; `1234` + OK → `restarting`.
3. `tap` avec le délai écoulé (raccourcis-le dans le test si tu l'as rendu paramétrable par une propriété, sinon attends 4,5 s) : le bouton revient à la normale et un clic ne lance rien.

Puis : `--only pc:` sur `cards-smoke.json`, `dev/tests/pc-temps.json`. Console sans erreur. Deux captures : `pc-confirm-tap.png` (bouton en attente de confirmation) et `pc-confirm-pin.png` (pavé PIN), en français.

## Livraison

PR « Carte pc : confirmation ou code PIN avant une action » sur `feature/pc-confirmation`. Joins les captures (chemins absolus). Rapport au format de `pilot-subagent`. Les frictions comptent.
