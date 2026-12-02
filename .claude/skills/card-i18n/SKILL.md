---
name: card-i18n
description: Traduire une carte et son éditeur en français (VF, dictionnaire FR / t() / setLanguage) - mécanisme, pièges, test français. À charger pour toute tâche qui ajoute ou modifie des textes affichés d'une carte, ou qui traduit une carte.
---

# VF des cartes

Toutes les cartes ont une VF, cartes **et éditeurs** (CLAUDE.md, **Conventions**). Modèles : `src/cards/climate-schedule/` (bloc `LANGUAGES`, ~l. 33–168) et `src/cards/pc/` (PR #134).

## Mécanisme (recopié dans chaque carte, pas de module partagé)

- Bloc `LANGUAGES` en tête du fichier : `FR` (clé = texte anglais exact, valeur = français ; clé absente → anglais), `let LANG`, `setLanguage(hass)`, `t(text, vars)` avec `{var}`.
- `setLanguage(this.hass)` dans la carte (`willUpdate` quand `hass` change) et au début du `render` de l'éditeur, avant tout `t()`.
- Les tables de libellés (`STATUS_LABELS`, `LABELS`) restent en anglais et se traduisent **à l'affichage** : `t(STATUS_LABELS[s])`, `computeLabel` → `t(LABELS[name], { value: DEFAULTS[name] })`. Jamais de table construite au chargement du module (`LANG` vaut encore `en`).
- ha-form n'envoie pas les `title` des blocs `expandable` (ni les `label` des options de `select`) à `computeLabel` : `SCHEMA` devient `schema = () => [...]` avec `t()` dedans, `.schema=${schema()}`.

- Une carte avec un `shouldUpdate` qui ignore un changement de `hass` seul (sky) : appelle `setLanguage` dans `shouldUpdate` et redessine quand `LANG` change.
- Des noms calculés par des méthodes statiques que les tests lisent en anglais (événements de sky) : garde le texte anglais et ajoute la clé à traduire à côté (`{ name, tr: [key, vars] }`), traduite à l'affichage (#139). Des noms en double dans des données (constellations) : un tableau français parallèle plutôt qu'un dictionnaire.
- Un éditeur dont le `computeLabel` lit déjà `s.label` (multistatus) : `t(s.label || s.name)` suffit.

## Pièges

- Valeur dans un texte : `{value}` dans la clé et `t(key, { value })` ; jamais une clé construite avec `${}` (elle change avec la valeur et n'est jamais trouvée).
- Phrase avec une balise (`<code>`) : deux `t()` autour de la balise, pas d'`unsafeHTML`.
- Un paramètre ou une variable nommé `t` (`.map((t) => …)`, `_badge(t)`) masque le traducteur : renomme-le dès qu'il appelle `t()` dedans. Les `const t = …` locaux aussi (`_renderScene3d` de floorplan : `const t = toRad(...)`, #145) : `grep -n "const t = \|let t = \|(t) =>"` avant de commencer.
- Un `sed` de masse sur une plage de lignes touche aussi la ligne identique ailleurs (l'éditeur) : relis `git diff` après chaque `sed`.
- Ne traduis pas : noms d'entités / d'appareils / `friendly_name`, unités, `value:` des options, erreurs renvoyées par HA, `description` de `window.customCards` (lue avant tout hass), logs console.
- Dates affichées : `toLocale…(hass.locale.language, …)` ; ne touche pas aux formats qui servent au parsing.
- Le fichier ne porte pas toujours le nom du dossier (`button-badge/ha-plooum-buttonbadge-card.js`) : `ls` le dossier d'abord.
- Traduis avec `Edit` plutôt qu'avec un script de patch : un remplacement écrit en Python a produit `t(\'…\')` et cassé le build (« Unterminated string constant », PR #136).
- Éditeur écrit à la main (dpad, button-badge) : `<label>`, `<option>`, `placeholder`, `.label` des pickers et titres de section passent tous par `t()`. Carte sans texte propre (dpad, berlin-clock) : le test français ne vérifie que l'éditeur.
- Français : « Couleur quand allumé / actif » (pas « Couleur allumé »), vouvoiement, termes de HA (« Icône », « Entité », « Afficher … »), pas de redite avec le texte voisin (« Allumé · depuis 12 min », pas « Allumé · allumé depuis 12 min »).

## Test français (un par carte, dans `dev/tests/cards-smoke.json`, juste après le test de la carte)

- Carte : `S.fr = { ...T.hass(), locale: { ...T.hass().locale, language: 'fr' } }; S.c.hass = S.fr; await S.c.updateComplete;` puis 1–2 textes français.
- Éditeur : `T.card.editorRenders` force le hass anglais ; crée-le à la main : `S.ed = await customElements.get('<type>').getConfigElement(); S.ed.hass = S.fr; S.ed.setConfig(S.c.config); S.c.parentNode.append(S.ed); await S.ed.updateComplete;` puis `ha-form.computeLabel({ name })` / `JSON.stringify(ha-form.schema)` ou le texte de l'éditeur sur mesure.
- `finally` : `S.ed.remove()`, `S.c.hass = T.hass()`. Dans le JSON : `\\s` et `\"`. `cards-smoke.json` est du JSONC (commentaires `//` en tête) : ne le valide pas avec `json.load`.
- Un texte de la carte qui n'apparaît que dans un cas de repli (entité introuvable, onglet vide) : force ce cas dans le test (`setConfig` avec une entité absente, `hass.states` surchargé) plutôt que de ne tester que l'éditeur.
- Docs : une section `## Language` courte dans `docs/<carte>.md` (voir `docs/pc.md`).
