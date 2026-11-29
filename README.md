# EV Tunisia ⚡

Application web de localisation des bornes de recharge pour voitures électriques en Tunisie.

- **Dépôt GitHub :** https://github.com/Aymen-ben-saad-33/ev-tunisia
- **Site en ligne :** https://aymen-ben-saad-33.github.io/ev-tunisia/

## Auteur

Aymen Ben Saad

> Localisez · Trouvez · Rechargez

## Source des données

L'application utilise la mise à jour du 29 novembre 2026 dans [`tunisia_ev_charging_dataset`](./tunisia_ev_charging_dataset) :

- `tunisia_ev_charging_inventory_updated.json` : inventaire filtré de 31 fiches avec coordonnées, correspondant aux identifiants du GeoJSON.
- `tunisia_ev_charging_inventory_updated.csv` : export tabulaire des mêmes 31 fiches.
- `tunisia_ev_charging_map_ready.geojson` : les 31 positions affichées sur la carte. Les fiches sans coordonnées de l'inventaire d'origine ont été exclues du JSON et du CSV.

Les 31 fiches ne représentent pas nécessairement 31 stations publiques uniques et confirmées : certains accès sont réservés (clients, adhérents ou sur autorisation) et des doublons sont possibles. La précision des positions et des caractéristiques n'a pas toujours été vérifiée sur le terrain; les sources et réserves sont indiquées dans les fiches. Les positions Open Charge Map sont attribuées à Open Charge Map Contributors sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Sources principales : [TotalEnergies](https://services.totalenergies.tn/reseau-de-bornes-de-recharges-electriques), [BYD / Helios](https://byd.tn/byd-borne-recharge), [charge.tn](https://charge.tn/reseaux), [Open Charge Map](https://openchargemap.org), [ANME](https://anme.anme.com.tn/fr/actualites/mise-en-place-de-deux-bornes-de-recharge-pour-vehicules-electriques-sfax) et [Electromaps](https://www.electromaps.com/en/charging-stations/tunisia).

Le dataset ne fournit pas de disponibilité en temps réel, de tarifs, d'horaires ni d'adresses complètes.
Les puissances multiples d'une fiche sont affichées séparément et ne sont pas additionnées; les filtres utilisent la puissance publiée maximale.

## Fonctionnalités

- Carte interactive Leaflet : les 31 fiches conservées dans l'inventaire ont chacune un marqueur; les coordonnées ne sont pas toutes vérifiées sur le terrain.
- Liste des 31 fiches, recherche accent-insensible et filtres par type, puissance, opérateur et gouvernorat.
- Détails issus des sources, avec limites explicites, notes, connecteurs et date de vérification.
- Estimation de l'énergie, du coût (tarif indicatif modifiable de 0,60 TND/kWh) et de la durée; une réservation virtuelle peut être enregistrée localement, sans être transmise ni confirmée par l'opérateur.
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
| Données | `src/data/normalizeStations.js` | `map()` | normalise le JSON filtré et les identifiants GeoJSON |
| Carte | `src/components/StationMap.jsx` | `filter()` + `map()` | n'affiche que les fiches cartographiables |
| Liste | `src/pages/Explore.jsx` | `filteredStations.map()` | rend les fiches filtrées |
| Recherche | `src/utils/filters.js` | `filter()` | recherche multi-champs et filtres |
| Options | `src/utils/filters.js` | `map()` + `Set` | produit les listes d'opérateurs et gouvernorats |
| Statistiques | `src/utils/stats.js` | `filter()` + `reduce()` + `map()` | calcule couverture, puissances, types et répartitions |
| Distances | `src/context/StationsContext.jsx` | `map()` | calcule la distance uniquement pour une station géolocalisée |
| Vérifications | `scripts/check.mjs` | `filter()` | vérifie le JSON, les marqueurs GeoJSON et les résultats de recherche |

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
