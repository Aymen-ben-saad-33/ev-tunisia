# refactor-baseline.md

## KPI
AC: 20 | DC: 10 | MIXED: 1 | >=50kW: 8 | GPS: 31/31

## Routes
- / -> Home
- /carte -> Explore (mode map)
- /bornes -> Explore (mode list)
- /bornes/:id -> StationDetail
- /statistiques -> Stats
- /profil -> Profile

## Scripts
- check: node scripts/check.mjs
- dev: vite
- build: vite build

## Etat initial
- npm run check: passe
- npm run build: passe avec les dependances installees

## Captures (6)
- [ ] Home
- [ ] Carte / Explore
- [ ] Stations
- [ ] StationDetail
- [ ] Stats
- [ ] Profil

## Contrats a preserver
- StationsProvider expose 27 membres (liste exacte: voir StationsContext.jsx Phase 0)
- data/stations.js exporte default stations; aucun inventoryMetadata exporte actuellement
- Landing.module.css: aucun fichier Landing.module.css dans l'archive; Home.module.css est conserve intact
