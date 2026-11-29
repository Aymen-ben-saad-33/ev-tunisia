# EV Tunisia ⚡

Application web de **localisation et de gestion des bornes de recharge pour voitures électriques en Tunisie**.
Projet « Ds – Projet » · module *Maîtriser le développement d'applications informatiques : Programmation Avancée*.

## Auteur

Aymen Ben Saad

> Localisez · Trouvez · Rechargez

| Accueil | Liste | Filtres | Détail | Statistiques | État vide |
|---|---|---|---|---|---|
| ![Accueil](docs/screenshots/accueil.png) | ![Liste](docs/screenshots/liste.png) | ![Filtres](docs/screenshots/filtres.png) | ![Détail](docs/screenshots/detail.png) | ![Statistiques](docs/screenshots/statistiques.png) | ![État vide](docs/screenshots/etat-vide.png) |

Version desktop (deux panneaux) : ![Desktop](docs/screenshots/desktop-carte.png)

## Fonctionnalités

- Carte interactive de la Tunisie (Leaflet / OpenStreetMap) avec un marqueur par borne (vert = disponible, rouge = indisponible, foncé = sélectionnée)
- Liste des bornes et page de détail (puissance, prix, connecteurs, horaires, adresse)
- Recherche par nom ou par ville (insensible à la casse et aux accents)
- Filtres : disponibilité, puissance minimale (≥ 22 / 50 / 100 kW), ville
- Statistiques du réseau calculées automatiquement (nombre de bornes, puissance totale, disponibles, prix moyen, puissance par ville)
- Bouton « Ma position » (géolocalisation, refus géré) et lien « Itinéraire » vers Google Maps
- États vides : aucun résultat, connexion indisponible
- Responsive : mobile first, deux panneaux à partir de 1024 px, thème clair/sombre automatique (tokens du brand pack)
- Accessibilité : HTML sémantique, focus visible, zones tactiles de 44 px, fenêtre de filtres utilisable au clavier (Échap pour fermer)

## Lancer le projet

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production dans dist/
npm run preview    # prévisualiser le build
npm run check      # vérifie les calculs (map / filter / reduce) : 10 bornes, 488 kW, 6 disponibles, 0,60 TND
```

Prérequis : Node.js 18 ou plus. La carte a besoin d'Internet pour charger les tuiles OpenStreetMap.

## Stack

Vite + React 18 (JavaScript) · react-router-dom v6 (`HashRouter`, compatible GitHub Pages) · Leaflet + react-leaflet ·
@fontsource/inter · CSS pur avec variables (`tokens.css` du brand pack) + CSS Modules. Aucune autre bibliothèque.

## Où sont utilisées `map()`, `filter()` et `reduce()`

| Module | Fichier | Méthode | Rôle |
|---|---|---|---|
| Cartographique | `src/components/StationMap.jsx` | `stations.map()` | un marqueur Leaflet par borne |
| Bornes | `src/pages/Explore.jsx` | `filteredStations.map()` | génère les `StationCard` de la liste |
| Bornes | `src/pages/Home.jsx` | `kpis.map()`, `filter()` | cartes KPI, bornes disponibles à proximité |
| Bornes | `src/pages/StationDetail.jsx` | `tiles.map()` | tuiles Puissance / Prix / Connecteurs / Horaires |
| Recherche | `src/utils/filters.js` | **`filter()`** ×4 | nom ou ville, disponibilité, puissance, ville |
| Recherche | `src/utils/filters.js` | `map()` | liste des villes (`getCities`) |
| Recherche | `src/components/FilterSheet.jsx`, `FilterChips.jsx` | `map()` | chips et boutons radio des filtres |
| Statistique | `src/utils/stats.js` | **`reduce()`** | puissance totale, prix moyen, puissance par ville, maximum |
| Statistique | `src/utils/stats.js` | `filter()` | nombre de bornes disponibles |
| Statistique | `src/utils/stats.js` | `map()` + `sort()` | classement des villes par puissance |
| Statistique | `src/components/BarChartCard.jsx` | `rows.map()` | barres du graphique |
| État global | `src/context/StationsContext.jsx` | `map()`, `filter()` | ajoute la distance à chaque borne, applique les filtres |

## Structure

```
src/
├── App.jsx, main.jsx            routes et point d'entrée
├── context/StationsContext.jsx  état partagé (recherche, filtres, borne sélectionnée, position)
├── data/stations.js             10 bornes (données d'exemple)
├── utils/                       filters.js · stats.js · format.js · geo.js (fonctions pures)
├── hooks/                       useMediaQuery · useOnline
├── pages/                       Home · Explore (carte + liste) · StationDetail · Stats · Profile
├── components/                  AppShell, BottomNav, SideNav, SearchBar, StationCard, StationMap, Pin,
│                                FilterSheet, FilterChips, KpiCard, BarChartCard, AvailabilityCard, EmptyState…
├── components/icons/            Icon.jsx + iconPaths.js (brand pack)
├── assets/                      logos et illustrations des états vides (brand pack)
└── styles/                      tokens.css (brand pack) · base.css
scripts/check.mjs                vérifications d'acceptation
docs/conception.md               document de conception UX/UI
```

## Design

Maquettes et design system dans Figma : https://www.figma.com/design/1MVfpmXGWQsJSbnppOSodE
Couleurs, typographie (Inter), icônes et logos viennent du brand pack EV Tunisia v1.0.
Règle d'accessibilité : jamais de texte blanc sur le vert `#40E182` (contraste 1,71:1), on utilise `#252525`.

## Notes

- Les données sont **fictives** (coordonnées GPS approximatives). À grande échelle, les marqueurs d'une même ville se chevauchent : zoomez ou sélectionnez une borne dans la liste.
- Déploiement GitHub Pages : `npm run build`, puis publier le dossier `dist/` (le `HashRouter` et `base: './'` évitent les erreurs 404).

## Git

```bash
git init
git add .
git commit -m "feat: application EV Tunisia (React, Leaflet, map/filter/reduce)"
git branch -M main
git remote add origin https://github.com/<utilisateur>/ev-tunisia.git
git push -u origin main
```
