# HA Plooum Cards

[English](https://github.com/plooum/HA-Plooum-Cards/blob/main/README.md) | **Français**

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/default)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)

Une collection de cartes Lovelace personnalisées pour Home Assistant, packagée comme **une seule extension HACS**. Une installation, une resource JavaScript, puis chaque carte est disponible indépendamment dans le sélecteur de cartes de l'éditeur Lovelace. Chaque carte et son éditeur visuel parlent français ou anglais, selon la langue de Home Assistant. Sur toutes les cartes, un appareil indisponible ou introuvable a le même aspect : grisé, barré, avec un point rouge, et un toucher ouvre son détail au lieu de lui envoyer un ordre.

## Cartes incluses

| Carte | Type Lovelace | Doc |
| :--- | :--- | :--- |
| Ha Plooum Berlin Clock Card | `custom:ha-plooum-berlin-clock-card` | [docs/berlin-clock.md](docs/berlin-clock.md) |
| Ha Plooum Button Card | `custom:ha-plooum-button-card` | [docs/button.md](docs/button.md) |
| Ha Plooum Camera Card | `custom:ha-plooum-camera-card` | [docs/camera.md](docs/camera.md) |
| Ha Plooum Climate Band Card | `custom:ha-plooum-climate-band-card` | [docs/climate-band.md](docs/climate-band.md) |
| Ha Plooum Climate Schedule Card | `custom:ha-plooum-climate-schedule-card` | [docs/climate-schedule.md](docs/climate-schedule.md) |
| Ha Plooum Cover Card | `custom:ha-plooum-cover-card` | [docs/cover.md](docs/cover.md) |
| Ha Plooum Cover Schedule Card | `custom:ha-plooum-cover-schedule-card` | [docs/cover-schedule.md](docs/cover-schedule.md) |
| Ha Plooum D-Pad Card | `custom:ha-plooum-dpad-card` | [docs/dpad.md](docs/dpad.md) |
| Ha Plooum Floorplan Card | `custom:ha-plooum-floorplan-card` | [docs/floorplan.md](docs/floorplan.md) |
| Ha Plooum Gallery Card | `custom:ha-plooum-gallery-card` | [docs/gallery.md](docs/gallery.md) |
| Ha Plooum Group Card | `custom:ha-plooum-group-card` | [docs/group.md](docs/group.md) |
| Ha Plooum PC Card | `custom:ha-plooum-pc-card` | [docs/pc.md](docs/pc.md) |
| Ha Plooum Sky Card | `custom:ha-plooum-sky-card` | [docs/sky.md](docs/sky.md) |
| Ha Plooum Tabs Card | `custom:ha-plooum-tabs-card` | [docs/tabbed.md](docs/tabbed.md) |
| Ha Plooum Room Temp & Humidity Card | `custom:ha-plooum-temp-humidity-card` | [docs/temp-humidity.md](docs/temp-humidity.md) |
| Ha Plooum Vacuum Card | `custom:ha-plooum-vacuum-card` | [docs/vacuum.md](docs/vacuum.md) |
| HA Plooum Vivarium Card | `custom:ha-plooum-vivarium-card` | [docs/vivarium.md](docs/vivarium.md) |

---

### Ha Plooum Berlin Clock Card
L'heure sous forme d'horloge de Berlin (Mengenlehreuhr) : 24 lampes à lire de haut en bas, couleurs classiques ou du thème.

![Berlin Clock preview](docs/previews/berlin-clock.png)

### Ha Plooum Button Card
Une seule carte pour tous les boutons : un bouton avec icône, nom et pastilles sur ses coins, une rangée d'icônes qui agissent chacune de leur côté, ou une tuile d'état avec une valeur principale (une température) au-dessus de quelques indicateurs. Chaque partie a ses actions au toucher, au maintien et au double toucher, avec une confirmation au besoin. Un appui se sent : la tuile s'enfonce et rebondit avec une onde, le téléphone vibre, un anneau se remplit pendant un maintien, et l'icône pulse jusqu'à la réponse de l'appareil (elle tremble si l'ordre a échoué). Un appareil indisponible ou introuvable saute aux yeux : grisé, barré, avec un point rouge, et un toucher ouvre son détail au lieu de lui envoyer un ordre. Elle remplace les cartes Button Badge, GridIcons et Multi Status, dont les tableaux de bord continuent de marcher : leur éditeur propose de les convertir.

![Button preview](docs/previews/button.png)

### Ha Plooum Camera Card
Une caméra en direct qui se lance dès l'affichage, avec un zoom numérique (molette, pincement, double appui) et un bouton pour couper ou rétablir le son. Des boutons photo et vidéo les enregistrent sur le serveur Home Assistant grâce à [Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder). Quand la caméra tombe en panne ou passe au noir, la carte affiche son flux de secours (SD), puis sa dernière bonne image ([Plooum CamPreview](https://github.com/plooum/HA-Plooum-CamPreview)) avec la raison, et revient d'elle-même à la caméra.

![Camera preview](docs/previews/camera.png)

### Ha Plooum Climate Band Card
La température et l'humidité de chaque pièce dans une seule gélule de verre fumé : sa couleur suit la température et rayonne doucement autour d'elle, une nappe d'eau monte avec l'humidité, et une humidité au-dessus du seuil pulse en rouge. Trop étroite (téléphone), elle passe sur deux lignes centrées. Un appui sur une pièce ouvre son historique : température et humidité sur 6 h, 24 h, 7 ou 30 jours.

![Climate Band preview](docs/previews/climate-band.png)

### Ha Plooum Climate Schedule Card
Programmation hebdomadaire de vos thermostats, avec des profils communs à toute la maison (Défaut, Vacances…). La carte montre la température actuelle et la suivante de chaque programme, et les dérogations manuelles ; sa vue de la semaine permet de dessiner des créneaux, de les peindre avec une palette, de déplacer leurs bords et de copier un jour sur d'autres, sur téléphone aussi avec un bouton + rond pour ajouter un créneau. Les créneaux peuvent aussi régler des interrupteurs et des nombres, comme le mode éco et l'hystérésis d'un poêle, affichés en icônes en bas des créneaux. En français ou en anglais, selon la langue de Home Assistant. Nécessite l'intégration [Plooum Climate Scheduler](https://github.com/plooum/HA-Plooum-ClimateScheduler), qui enregistre et applique les programmes.

![Climate schedule preview](docs/previews/climate-schedule.png)

### Ha Plooum Cover Card
Contrôle de plusieurs volets roulants côte à côte avec sliders verticaux, icônes d'action et verrouillage de sécurité.

![Cover preview](docs/previews/cover.png)

### Ha Plooum Cover Schedule Card
Ouvre et ferme des groupes de volets roulants à heure fixe ou selon le soleil : lever, coucher, crépuscule civil, nautique ou astronomique (nuit noire) ou n'importe quelle hauteur du soleil, avec un décalage et des bornes (*pas avant 7 h 30*), une position (pour le groupe ou un seul volet), des ouvertures et fermetures en plus (entrouvert au crépuscule, puis fermé à 23 h), des modes partagés par tous les groupes ou certains (un ensemble de positions, appliqué par un événement ou d'un toucher, avec une version facultative pour les absences) et des événements forcés qui amènent les volets à leur position dans un sens comme dans l'autre, un plan week-end, des portes qui retiennent un volet en haut, des volets choisis pièce par pièce, et les heures des prochains jours pendant le réglage. La carte montre la prochaine ouverture et la prochaine fermeture de chaque groupe sur une frise de la journée, avec des boutons pour ouvrir ou fermer tout de suite. En français ou en anglais, selon la langue de Home Assistant. Nécessite l'intégration [Plooum Cover Scheduler](https://github.com/plooum/HA-Plooum-CoverScheduler), qui garde les groupes et fait bouger les volets.

![Cover schedule preview](docs/previews/cover-schedule.png)

### Ha Plooum D-Pad Card
Pavé directionnel façon télécommande, idéal pour le contrôle PTZ de caméras.

![D-Pad preview](docs/previews/dpad.png)

### Ha Plooum Floorplan Card
Plan vivant de la maison : les pièces éclairées rayonnent autour de leurs lampes, le sol prend la couleur de la température, les volets se ferment sur les fenêtres. Sans configuration, le plan est généré depuis tes pièces Home Assistant ; l'éditeur permet ensuite de dessiner tes pièces et d'y glisser-déposer tes entités, même si elles sont mal rangées dans Home Assistant.

En **3D**, le même plan devient une maquette de la maison et du jardin, avec un toit généré automatiquement : l'image de chaque caméra s'affiche sur un écran placé devant elle, là où elle regarde, ou dans une vignette flottante toujours lisible. Une caméra peut aussi projeter son image sur le sol et les murs qu'elle filme. Des entités peuvent aussi prendre la forme d'objets 3D visibles à travers les murs : un aquarium (éclairé, avec les bulles de son bulleur et de son CO2), une voiture électrique (une Dacia Spring ou d'autres formes, affichée seulement quand elle est à la maison, avec le niveau de sa batterie et sa charge) ou un poêle à pellets dont les flammes dansent quand il chauffe. La vue 3D s'assombrit la nuit, les lampes allumées brillent et les fenêtres des pièces éclairées s'illuminent. Les caméras se placent et s'orientent dans l'éditeur du plan, qui montre le plan par-dessus l'image de la caméra et sait calculer son orientation à partir de quelques points repérés sur l'image.

![Floorplan preview](docs/previews/floorplan.png)

![3D view preview](docs/previews/floorplan-3d.png)

### Ha Plooum Gallery Card
Parcourt les vidéos et photos enregistrées par une caméra dans un dossier media : lecteur, frise de 24 h et vignettes, jour par jour. Sur un dossier [Plooum CamRecorder](https://github.com/plooum/HA-Plooum-CamRecorder), elle montre les photos et vidéos de toutes les caméras, regroupées par caméra. Chaque enregistrement peut être téléchargé ou supprimé.

![Gallery preview](docs/previews/gallery.png)

### Ha Plooum Group Card
Un groupe de cartes sur un panneau de verre dépoli : un titre, puis n'importe quelles cartes (Plooum ou de Home Assistant) en grille, sur un fond flouté et teinté. Va avec le thème bleu canard Plooum Lagon, à installer avec HACS depuis [HA Plooum Themes](https://github.com/plooum/HA-Plooum-Themes).

![Group preview](docs/previews/group.png)

### Ha Plooum PC Card
Un simple bouton pour un ordinateur géré par l'agent PC Plooum. Un tap ouvre une fenêtre avec les actions que permet son état : l'allumer (Wake on LAN) quand il est éteint, le redémarrer ou l'éteindre quand il est allumé. Des pastilles sur ses bords montrent les températures du CPU, du GPU et des disques que publie l'agent, en orange quand elles sont élevées ; la fenêtre les liste toutes. Une action peut demander d'abord une confirmation : un second appui, ou un code PIN.

![PC preview](docs/previews/pc.png)

![PC temperature badges](docs/previews/pc-temps.png)

### Ha Plooum Sky Card
Le ciel au-dessus de la maison en dôme : étoiles brillantes, constellations, planètes, Lune avec sa phase et Soleil, sur un fond qui suit le jour, le crépuscule et la nuit. On fait défiler le temps de ±6 h en faisant tourner le ciel au doigt. Une ligne sous le dôme annonce le prochain événement du ciel (éclipse, conjonction, opposition, pleine Lune ou super-lune, équinoxe ou solstice, pluie d'étoiles filantes) ; un tap dessus amène le dôme sur l'événement quand il tombe dans les 6 h.

![Sky preview](docs/previews/sky.png)

### Ha Plooum Tabs Card
Organise d'autres cartes en onglets, en gardant leur état en mémoire (idéal pour les flux caméra).

*(pas d'aperçu disponible pour cette carte)*

### Ha Plooum Room Temp & Humidity Card
Carte compacte température/humidité avec icône principale et actions granulaires par capteur.

![Temp & Humidity preview](docs/previews/temp-humidity.png)

### Ha Plooum Vacuum Card
Pilote un robot aspirateur Ultenic D10 depuis sa carte en direct : toucher les pièces à nettoyer, tracer des zones, l'envoyer à un point, le voir se déplacer avec son trajet, changer le mode de nettoyage, l'aspiration et le débit d'eau, modifier ses murs et zones interdites. Un planning lance des nettoyages certains jours de la semaine ou à des dates, chacun avec ses pièces ou zones et ses réglages. En français ou en anglais, selon la langue de Home Assistant. Nécessite l'intégration [Plooum Vacuum](https://github.com/plooum/HA-Plooum-Vacuum), qui parle au robot sur le réseau local.

![Vacuum preview](docs/previews/vacuum.png)

### HA Plooum Vivarium Card
Un aquarium, un bassin ou un terrarium d'un coup d'œil : ses mesures avec leur plage cible, ses équipements (lumière, CO2, pompe à air, UV, chauffage...) et, dans un bandeau en haut, ce qui demande ton attention (« Trop chaud · depuis 14:20 », « UV indisponible »...). La carte se replie sur une seule ligne quand elle manque de place, ou d'un clic.

![Vivarium preview](docs/previews/vivarium.png)

---

## Installation

### Méthode 1 : HACS (recommandé)
1. Ouvre **HACS** dans Home Assistant.
2. Va dans **Frontend**.
3. Clique sur les trois points en haut à droite > **Dépôts personnalisés (Custom repositories)**.
4. Ajoute l'URL de ce dépôt (`https://github.com/plooum/HA-Plooum-Cards`) et choisis la catégorie **Plugin**.
5. Clique sur **Ajouter**, recherche `HA Plooum Cards`, puis clique sur **Télécharger**.
6. Recharge ton navigateur.

### Méthode 2 : Installation manuelle
1. Télécharge le fichier `ha-plooum-cards.js` depuis la dernière release.
2. Copie-le dans ton répertoire `www` (ex. `/config/www/ha-plooum-cards.js`).
3. Ajoute la resource dans **Paramètres > Tableaux de bord > Ressources** :
   ```yaml
   resources:
     - url: /local/ha-plooum-cards.js
       type: module
   ```

Une fois la resource chargée, chaque carte apparaît séparément dans le sélecteur de cartes de l'éditeur Lovelace (bouton **Ajouter une carte**) — tu choisis la carte voulue une par une, comme avec n'importe quelle carte custom.

---

## Développement

Toutes les cartes sont compilées ensemble en un seul fichier (`ha-plooum-cards.js`) via [Rollup](https://rollupjs.org/), à partir d'un point d'entrée unique ([src/index.js](src/index.js)) qui importe chaque carte. Chaque carte reste indépendante : son propre fichier source, son propre custom element, son propre enregistrement dans `window.customCards`.

```
src/
├── index.js                  # point d'entrée : importe toutes les cartes
└── cards/
    ├── berlin-clock/
    ├── button/
    ├── camera/
    ├── climate-band/
    ├── climate-schedule/
    ├── cover/
    ├── cover-schedule/
    ├── dpad/
    ├── floorplan/
    ├── gallery/
    ├── group/
    ├── pc/
    ├── sky/
    ├── tabbed/
    ├── temp-humidity/
    ├── vacuum/
    └── vivarium/
```

### Builder localement

```bash
npm install
npm run build
```

Cela régénère `ha-plooum-cards.js` (et sa sourcemap) à la racine du dépôt. Ce fichier n'est pas versionné : GitHub Actions le compile à chaque push et chaque PR, et le joint automatiquement à chaque release publiée.

### Tester localement

Le dossier [dev/](dev/) contient un Home Assistant de développement (sans Docker), avec des entités de test et un dashboard qui affiche toutes les cartes :

```bash
dev/ha.sh start   # puis ouvrir http://127.0.0.1:8123/plooum-test/all
```

Après un `npm run build`, il suffit de recharger la page. Le détail (entités, dashboards, commandes) est dans [CLAUDE.md](CLAUDE.md#testing).

### Ajouter une nouvelle carte

1. Crée un dossier `src/cards/<nom-carte>/` contenant le fichier source de la carte (avec son propre `customElements.define(...)` et son `window.customCards.push(...)`, en gardant les gardes d'existence `if (!customElements.get(...))` pour éviter les doublons).
2. Ajoute une ligne d'import dans [src/index.js](src/index.js) :
   ```js
   import './cards/<nom-carte>/<fichier>.js';
   ```
3. Lance `npm run build`.
4. Ajoute une entrée dans le tableau ci-dessus (dans `README.md` et `README.fr.md`) et un fichier `docs/<nom-carte>.md`.

Aucune autre configuration (pas de nouveau `rollup.config.mjs`, pas de nouvelle resource HACS) n'est nécessaire : tout reste dans le même bundle.

---

## Licence

[GPL-3.0](LICENSE)
