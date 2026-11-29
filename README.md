# EV Tunisia ⚡

Application web de localisation des bornes de recharge pour voitures électriques en Tunisie.

- **Dépôt GitHub :** https://github.com/Aymen-ben-saad-33/ev-tunisia
- **Site en ligne :** https://aymen-ben-saad-33.github.io/ev-tunisia/

## Auteur

Aymen Ben Saad

> Localisez · Trouvez · Rechargez

## Source des données

L'application utilise l'inventaire initial du dossier [`tunisia_ev_charging_dataset`](./tunisia_ev_charging_dataset), extrait le 12 novembre 2026. La source principale comprend 40 fiches : 13 TotalEnergies, 11 Shell, 6 BYD / Helios, ainsi que des références AGIL, OLA Energy, charge.tn, des municipalités et des lieux partenaires.

Seules 10 fiches disposent de coordonnées GPS exploitables et sont affichées sur la carte. Les 30 autres restent dans la liste sans position inventée. L'inventaire n'est pas exhaustif; les connecteurs vides sont non communiqués et certains détails techniques, dont la fiche Jardins du Lac (TN-002), restent à confirmer auprès des sources. Le dataset ne fournit pas de disponibilité en temps réel, de tarifs, d'horaires ni d'adresses complètes.

Sources : [TotalEnergies](https://services.totalenergies.tn/reseau-de-bornes-de-recharges-electriques), [BYD / Helios](https://byd.tn/byd-borne-recharge), [charge.tn](https://charge.tn/reseaux) et autres sources documentées dans les fiches.

## Fonctionnalités

- Carte interactive Leaflet : seules les stations avec coordonnées GPS vérifiées ont un marqueur.
- Liste des 40 fiches, recherche accent-insensible et filtres par type, puissance, opérateur, gouvernorat et présence sur la carte.
- Détails issus des sources, avec limites explicites, notes, connecteurs et date de vérification.
- Statistiques de l'inventaire et couverture GPS.
- Géolocalisation et distances calculées uniquement pour les stations avec GPS.
- Interface responsive et états vides.

## Lancer le projet

```bash
npm ci
npm run dev
npm run check
npm run build
```

Prérequis : Node.js 20 ou plus. La carte nécessite une connexion Internet pour charger les tuiles OpenStreetMap.

## Stack

Vite + React 18 (JavaScript) · React Router · Leaflet + react-leaflet · CSS Modules et tokens du brand pack. Aucune bibliothèque ajoutée.

## Identité visuelle

Les couleurs, la typographie, les rayons, les espacements et les thèmes clair/sombre proviennent des tokens v1.0 du brand pack, repris dans `src/styles/tokens.css`; `src/styles/app-tokens.css` relie ces tokens aux composants existants. Les logos, icônes Material Outlined, motifs, états vides, favicons et icônes PWA utilisent les ressources correspondantes du pack. Les icônes Material sont accompagnées de leur licence Apache 2.0 dans `src/assets/brand/icons/LICENSE-APACHE-2.0.txt`.

## Où sont utilisées `map()`, `filter()` et `reduce()`

| Module | Fichier | Méthode | Rôle |
|---|---|---|---|
| Données | `src/data/normalizeStations.js` | `map()` | normalise les fiches du JSON source |
| Carte | `src/components/StationMap.jsx` | `filter()` + `map()` | n'affiche que les fiches avec GPS |
| Liste | `src/pages/Explore.jsx` | `filteredStations.map()` | rend les fiches filtrées |
| Recherche | `src/utils/filters.js` | `filter()` | recherche multi-champs et filtres |
| Options | `src/utils/filters.js` | `map()` + `Set` | produit les listes d'opérateurs et gouvernorats |
| Statistiques | `src/utils/stats.js` | `filter()` + `reduce()` + `map()` | calcule couverture, puissances, types et répartitions |
| Distances | `src/context/StationsContext.jsx` | `map()` | calcule la distance uniquement pour une station géolocalisée |
| Vérifications | `scripts/check.mjs` | `filter()` | vérifie les volumes et résultats d'acceptation à partir du JSON |

## Structure

```text
src/
├── data/                       inventaire JSON et normalisation
├── utils/                      filtres, statistiques, formats et géographie
├── context/                    filtres partagés, sélection et position
├── pages/                      Accueil, Carte/Liste, Détail, Statistiques, Profil
└── components/                 navigation, filtres, cartes, graphiques et états
scripts/check.mjs               vérifications d'acceptation
docs/conception.md              document de conception UX/UI
```

Le projet est sous licence MIT; voir [LICENSE](./LICENSE).
