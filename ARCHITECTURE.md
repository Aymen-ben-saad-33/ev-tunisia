# EV Tunisia — Application Architecture & System Design

> **Localisez · Trouvez · Rechargez**
> Client-side Progressive Web Application for discovering electric vehicle charging stations in Tunisia, filtering by vehicle connector compatibility, estimating charging sessions, exploring network statistics, and navigating in-app with a 3D first-person driving view.

---

## 1. System Overview & Architectural Principles

EV Tunisia is a **zero-backend, privacy-first Single-Page Application (SPA)** deployed statically (compatible with GitHub Pages via relative `base: './'` and `HashRouter`). All station inventory data is bundled locally and normalized at startup, while live road routing and map tiles are fetched directly from public geospatial services with resilient offline/error fallbacks.

### Core Principles
- **Feature-first modularity:** Business logic (`domain/`, `services/`, `hooks/`, `context/`) is isolated under `src/features/*`, separate from UI primitives (`src/components/`) and route screens (`src/pages/`).
- **Honest, deterministic data:** Never invents live availability, connector compatibility, or station specs. Missing connector or power data is explicitly represented as unknown.
- **Privacy by design:** No accounts, no tracking, no backend telemetry. User preferences (`ev-tunisia-theme`) and personal vehicle profiles (`ev-tunisia-vehicle-v1`) stay strictly in browser `localStorage`.
- **Performance by default:** Aggressive route & sub-feature code splitting, hover/focus/idle prefetching, `WeakMap`-cached aggregations, and a single active map renderer at any time.

---

## 2. High-Level System Architecture

```mermaid
flowchart TD
  User["User (Mobile / Tablet / Desktop Browser)"] --> Shell["AppShell (SideNav / BottomNav / Theme / Toaster)"]
  Shell --> Router["React Router (HashRouter + Route Prefetcher)"]

  Router --> Home["Home (/ )"]
  Router --> Explore["Explore (/carte, /bornes)"]
  Router --> Detail["StationDetail (/bornes/:id Modal/Page)"]
  Router --> Stats["Stats (/statistiques)"]
  Router --> Profile["Profile (/parametres)"]

  subgraph State["Shared Application State"]
    SP["StationsProvider (Context + Reducer)"]
    LS["Browser localStorage (theme, ev-tunisia-vehicle-v1)"]
    Repo["stationsRepository.js (Normalized 31-Station Dataset)"]
    SP <--> LS
    Repo --> SP
  end

  Home --> SP
  Explore --> SP
  Detail --> SP
  Stats --> SP
  Profile --> SP

  subgraph Maps["Hybrid Map & Navigation Engine"]
    Leaflet["StationMap (Leaflet 2D — Exploration & Fallback)"]
    MapLibre["TripMap3D (MapLibre GL JS — 3D Overview & Driving)"]
    NavHook["useDrivingNavigation (Single GPS Watcher + Progress)"]
    RouteHook["useRoute + routingService (OSRM + Cache + Throttle)"]
    NavHook --> MapLibre
    NavHook --> Leaflet
    RouteHook --> NavHook
  end

  Explore --> Maps

  subgraph Analytics["Statistiques Engine (Code-Split)"]
    NetStats["computeNetworkStats (WeakMap Cached)"]
    Charts["StatsChartsSection (Lazy Recharts)"]
    Table["StationsDataTable (Lazy Desktop-Only TanStack Table)"]
  end

  Stats --> Analytics

  subgraph External["External Services (Client-Side Fetch)"]
    OSM["OpenStreetMap Raster Tiles"]
    OFM["OpenFreeMap Vector Styles (Liberty / Dark)"]
    OSRM["OSRM Public Routing & Table API"]
  end

  Leaflet --> OSM
  MapLibre --> OFM
  RouteHook --> OSRM
```

---

## 3. Technology Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework & Build** | React `18.3.1`, Vite `7.3.8` | Component architecture, ESM bundling, code splitting |
| **Routing** | `react-router-dom` `7.18.7` (`HashRouter`) | SPA routing + modal background location pattern |
| **Styling & UI** | CSS Modules, Tailwind CSS `4.3.5`, Radix UI `1.8.3`, shadcn/ui adapters, Sonner `2.0.8` | Layered design tokens, accessible primitives, toasts |
| **Typography & Icons** | `@fontsource/inter` `5.3.0`, Brand SVG Icon Pack (`src/components/icons/Icon.jsx`) | Self-hosted Inter font, consistent vector icons |
| **2D Exploration Map** | Leaflet `1.9.4`, `react-leaflet` `4.2.1` | Fast 2D station exploration, pins, and WebGL fallback |
| **3D Driving Map** | MapLibre GL JS `6.21.0` (lazy-loaded) | 3D buildings, pitched first-person driving view, Arabic RTL labels |
| **Data Visualization** | Recharts `3.8.0` (lazy-loaded) | Interactive dimension bar charts, access donut, power breakdown |
| **Inventory Table** | `@tanstack/react-table` `9.3.1` (lazy-loaded, desktop-only) | Sortable, searchable, paginated station table |
| **Verification** | Node.js `scripts/check.mjs` | Zero-dependency deterministic domain & dataset test suite |

---

## 4. Directory & Module Structure

```text
ev-tunisia/
├── tunisia_ev_charging_dataset/        # Source JSON, CSV, and GeoJSON inventory (31 stations)
├── scripts/
│   └── check.mjs                       # Offline deterministic unit & dataset verification suite
├── src/
│   ├── main.jsx                        # Entry point: ErrorBoundary -> HashRouter -> StationsProvider -> App
│   ├── App.jsx                         # Route table, modal detail overlay, idle route prewarming
│   ├── app/
│   │   ├── AppErrorBoundary.jsx        # Top-level graceful crash recovery UI
│   │   ├── routePrefetch.js            # Cached dynamic-import loaders for React.lazy & prefetching
│   │   └── providers/                  # Provider re-export layer
│   ├── pages/                          # Route-level screens
│   │   ├── Home.jsx                    # Landing hero, quick search, KPIs, geolocated preview
│   │   ├── Explore.jsx                 # /carte (map) & /bornes (list) + split desktop two-pane view
│   │   ├── StationDetail.jsx           # Station specifications, source, compatibility, charging estimator
│   │   ├── Stats.jsx                   # Instant KPI shell + lazy charts + desktop-only lazy table
│   │   └── Profile.jsx                 # Paramètres: Mon véhicule, Apparence, Langue, À propos
│   ├── components/                     # Reusable app components & shadcn/ui adapters
│   │   ├── AppShell.jsx                # Persistent shell (SideNav, BottomNav, FilterSheet, Toaster)
│   │   ├── StationMap.jsx              # Lazy Leaflet 2D map renderer
│   │   ├── StationCard.jsx             # Memoized station list card (default & compact variants)
│   │   ├── VehicleProfileCard.jsx      # Compact vehicle row + categorized AC/DC connector selector
│   │   ├── DrivingTopPanel.jsx         # Turn-by-turn maneuver HUD during driving mode
│   │   ├── DrivingBottomPanel.jsx      # Live ETA, distance, pause/resume, recenter, end-trip HUD
│   │   ├── RouteBanner.jsx             # Trip overview panel before starting navigation
│   │   ├── ArrivalCard.jsx             # Destination arrival confirmation card
│   │   ├── icons/                      # Brand SVG icon renderer + path map
│   │   └── ui/                         # shadcn/ui + Radix primitives (card, chart, field, item, etc.)
│   ├── features/
│   │   ├── bornes/                     # Core charging-station domain
│   │   │   ├── context/                # StationsContext & StationsProvider
│   │   │   ├── domain/                 # Pure logic: filters, vehicle, charging, navigation, recommend, sorting
│   │   │   ├── hooks/                  # useStations, useGeolocation, useRoute, useDrivingNavigation
│   │   │   └── services/               # stationsRepository (dataset), routingService (OSRM)
│   │   ├── navigation/                 # 3D Driving View subsystem
│   │   │   ├── components/TripMap3D.jsx
│   │   │   ├── domain/camera.js        # Bearing smoothing, adaptive zoom, padding, GeoJSON conversion
│   │   │   ├── hooks/useDrivingCamera.js
│   │   │   └── services/mapStyleService.js  # OpenFreeMap styles, 3D dark buildings, cached WebGL probe
│   │   └── statistiques/               # Analytics subsystem
│   │       ├── components/             # StatsKpiCards, StatsChartsSection, StatsDimensionChart, StationsDataTable
│   │       └── domain/                 # computeNetworkStats (WeakMap cache), kpis, inventoryDisclosure
│   ├── hooks/                          # Generic UI hooks (useMediaQuery, useOnline)
│   ├── shared/utils/format.js          # French/Tunisia locale formatting (kW, TND, distances, Africa/Tunis ETA)
│   └── styles/                         # Tokenized CSS architecture (brand, tokens, app-tokens, shadcn, base)
```

---

## 5. Routing, Code Splitting & Navigation Pipeline

### Route Map (`src/App.jsx`)
| Route | Component | Loading Strategy | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `Home` | Eager (in main bundle) | Immediate landing paint |
| `/carte` | `Explore mode="map"` | Lazy (`Explore` + lazy `StationMap` / `TripMap3D`) | Full-screen map (mobile) / map-only (desktop) |
| `/bornes` | `Explore mode="list"` | Lazy (`Explore`) | List (mobile) / split list + map (desktop `≥ 1024px`) |
| `/bornes/:id` | `StationDetail` | Lazy (`StationDetail`) | Opens as modal over `backgroundLocation` when navigated from cards |
| `/statistiques` | `Stats` | Lazy (`6.35 kB` shell + lazy `StatsChartsSection` + lazy desktop `StationsDataTable`) | Instant header & KPI paint; `0 kB` table JS on mobile |
| `/parametres` | `Profile` | Lazy (`Profile`) | `/profil` redirects to `/parametres` |

### Smooth Navigation Architecture
- **Shared Prefetch Registry (`src/app/routePrefetch.js`):** Each lazy route shares a single cached dynamic-import promise between `React.lazy()` and `prefetchRoute()`.
- **Proactive Prefetching:**
  - `SideNav` (`onPointerEnter` / `onFocus`), `BottomNav` (`onPointerDown` / `onFocus`), and `StationCard` links trigger `prefetchRoute()` before click completion.
  - `App.jsx` gently prewarms `Stats`, `Profile`, and `Explore` on `requestIdleCallback` after initial paint.
- **Flicker-Free Transitions:** `AppShell` wraps `<Outlet />` in a GPU-composited `140 ms` entrance stage (`opacity` + `4px` `translateY`, disabled under `prefers-reduced-motion`). `/carte` and `/bornes` share the same transition key (`explore`) so switching between Map and List never flickers.

---

## 6. State Management & Data Flow

`StationsProvider` (`src/features/bornes/context/StationsProvider.jsx`) owns all shared station, filter, vehicle, and trip state, exposing a stable memoized API via `useStations()`.

### Single-Pass Filtering & Compatibility Pipeline

```mermaid
flowchart LR
  Raw["31 Normalized Stations"] --> Dist["stationsWithDistance\n(+ distanceKm + compatibility)"]
  Dist --> Base["baseFilteredStations\n(search, type, power, operator, governorate, access, sort)"]
  Base --> Part["partitionStationsByCompatibility()\n(Single Pass)"]
  Part --> Compat["compatible[]"]
  Part --> Unknown["unknown[]"]
  Part --> Incompat["incompatible[]"]
  Base -->|"compatibleOnly = false"| Active["filteredStations"]
  Compat -->|"compatibleOnly = true"| Active
```

### Local Persistence Contract (`localStorage`)
| Key | Schema / Values | Managed By |
| :--- | :--- | :--- |
| `ev-tunisia-theme` | `'light' \| 'dark'` | `AppShell.jsx` |
| `ev-tunisia-vehicle-v1` | `{ version: 1, brand, model, year, connectors[], maxAcKw, maxDcKw }` | `src/features/bornes/domain/vehicle.js` |

---

## 7. Hybrid Map & 3D Driving Navigation System

To deliver a native automotive GPS experience without paying MapLibre's bundle cost on standard pages, EV Tunisia uses a **Hybrid Dual-Engine Architecture** with a strict **single-active-renderer** invariant:

1. **Standard Exploration (`tripMode === 'idle'`):** Renders lightweight **Leaflet** (`StationMap.jsx`, ~162 kB lazy chunk) with OpenStreetMap tiles and custom EV Tunisia pins.
2. **Trip Overview & First-Person 3D Driving (`routeStation != null` & WebGL supported):** Cleanly unmounts Leaflet and mounts **MapLibre GL JS** (`TripMap3D.jsx`, lazy-loaded only when starting a route).
3. **Automatic Fallback:** `isWebGLSupported()` (cached at module level) plus MapLibre error / WebGL context-loss / style-load handlers automatically fall back to Leaflet 2D while preserving the active destination, route, and trip state.

### Navigation State Machine

```mermaid
stateDiagram-v2
  [*] --> idle : Standard Map / List
  idle --> preview : User clicks "Itinéraire"
  preview --> driving : User clicks "Démarrer"
  driving --> paused : Pause / GPS wait
  paused --> driving : Reprendre
  driving --> arrived : Distance <= arrival threshold (real GPS fix)
  preview --> idle : Fermer
  driving --> idle : Terminer
  arrived --> idle : Terminer
```

### Key Navigation Subsystems
- **Routing (`routingService.js`):** Queries OSRM `/route/v1/driving/` and `/table/v1/driving/` with `lng,lat` encoding, GeoJSON `[lng,lat] → [lat,lng]` conversion, in-memory route/matrix caching, a **1-second global request throttle**, a **15-second reroute cooldown**, and automatic straight-line Haversine fallback when offline.
- **Live GPS & Progress (`useDrivingNavigation.js` + `navigation.js`):** Single `navigator.geolocation.watchPosition` watcher (never duplicated), polyline projection, turn-by-turn French OSRM maneuver formatting, off-route detection (accuracy-aware), destination arrival detection (ignores seeded/inaccurate fixes), and Screen Wake Lock management.
- **3D Camera (`camera.js` + `useDrivingCamera.js`):** Smooth bearing interpolation (`smoothBearing`), speed- & accuracy-adaptive zoom (`computeDrivingZoom`), bottom-center vehicle focal offset (`computeDrivingPadding`), pitch `55°–65°` in driving mode vs. `0°–25°` in overview, and Arabic RTL text plugin support for Tunisia road labels.

---

## 8. Vehicle Profile & Smart Compatibility Engine

### Categorized Charging Standards (`src/features/bornes/domain/vehicle.js`)
Connectors are strictly separated into two categories and never conflated:
- **Recharge AC (Courant alternatif):** `Type 2`, `Type 1`, `GB/T AC`
- **Recharge DC (Courant continu):** `CCS2` (*CCS Combo 2*), `CHAdeMO`, `GB/T DC`

### Three-State Compatibility Contract
`getStationCompatibility(station, vehicle)` returns one of three explicit states:
1. **`compatible`:** Confirmed overlap between normalized station connectors and vehicle connectors.
2. **`incompatible`:** Both station and vehicle have explicit connectors, with zero overlap (`GB/T AC` never matches `GB/T DC`).
3. **`unknown`:** Station has no connector metadata (e.g. `connector_types: []`) or the vehicle has an unresolved legacy `'GB/T'` entry.

### Safe Legacy Migration
Existing `ev-tunisia-vehicle-v1` profiles containing ambiguous `'GB/T'` remain readable (`legacyAmbiguousGbt: true`) without silently expanding into both `GB/T AC` and `GB/T DC`. Compatibility stays conservative (`unknown`) until the user explicitly chooses `GB/T AC` and/or `GB/T DC` in **Paramètres**.

### Clean Bornes List UX (`Explore.jsx`)
- **Filter OFF:** Full station list with zero repetitive red/green compatibility badges on cards.
- **Filter ON (`Compatible avec mon véhicule`):**
  - Primary list displays **only confirmed compatible stations** (`Bornes compatibles · X résultats`), with no duplicate green badge on every card.
  - Missing-connector stations appear in a collapsed-by-default **Compatibilité à vérifier · X bornes** section with a neutral info explanation.
  - Non-compatible stations stay hidden unless the user explicitly enables **Afficher aussi les bornes non compatibles**, rendered in a separate muted section below.
  - When `0` confirmed stations match, a dedicated empty state offers **Afficher toutes les bornes**, **Modifier mon véhicule**, and an inline toggle for unknown-connector stations.

---

## 9. Statistiques Analytics Architecture

To eliminate route-transition lag and layout shifts on `/statistiques`:
- **Cached Aggregation (`computeNetworkStats.js`):** Single-pass computation cached in a `WeakMap` keyed by the immutable `stations` array reference — revisiting `/statistiques` performs `0 ms` of aggregation.
- **Three-Tier Chunk Split:**
  1. `Stats.js` (`~6.4 kB` raw / `2.2 kB` gzip): Page header, 4 KPI cards (`StatsKpiCards`), connector counts, and source transparency — paints immediately.
  2. `StatsChartsSection.js` (`~391 kB` raw / `116 kB` gzip): Lazy-loaded Recharts chunk (`StatsDimensionChart`, access donut, power bar chart) behind dimension-reserved skeletons (`CLS = 0.0000`), with a crisp `220 ms` intro animation played once per session.
  3. `StationsDataTable.js` (`~65 kB` raw / `20 kB` gzip): Lazy-loaded `@tanstack/react-table` chunk mounted **only when viewport `≥ 768 px`** — mobile devices download `0 kB` of table code.

---

## 10. Design System & Accessibility

### Layered CSS Token Architecture (`src/styles/`)
1. `brand-tokens.css` — Core EV Tunisia palette (`#40E182` primary green, `#0D7A3E` dark green, neutrals, semantic statuses).
2. `tokens.css` — Light & dark theme surface/text/border/shadow/motion tokens (`[data-theme="dark"]`).
3. `app-tokens.css` — Layout spacing, typography scale (`Inter`), radii, z-index layers, navigation clearances.
4. `shadcn-theme.css` — Maps EV Tunisia tokens into Tailwind v4 / shadcn semantic variables (`--card`, `--popover`, `--chart-1..4`).
5. `base.css` — Global reset, fluid typography classes (`.type-h-xl` … `.type-caption`), Leaflet overrides, and `@media (prefers-reduced-motion: reduce)` global safeguard.

### Accessibility & Responsive Standards
- **Touch targets:** Minimum `44 × 44 px` interactive controls across mobile and desktop.
- **Keyboard & Screen Readers:** Skip-to-content link, `:focus-visible` outlines, semantic landmarks (`<main>`, `<nav>`, `<aside>`, `<fieldset>`), `aria-pressed` / `aria-expanded` / `aria-live="polite"` announcements, and accessible text summaries for all charts.
- **Motion:** Subtle `140–220 ms` transitions that respect `prefers-reduced-motion: reduce`.

---

## 11. Build, Testing & Verification

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Local Vite development server with HMR |
| `npm run check` | Runs `scripts/check.mjs`: validates all 31 JSON + GeoJSON records, power/type KPIs, duplicate disclosures, charging calculator math, OSRM coordinate order/throttling/caching, maneuver formatting, off-route & arrival thresholds, 3D camera math, vehicle validation, legacy `GB/T` migration, and 3-bucket compatibility partitioning |
| `npm run build` | Production Vite build (`dist/`) with code-split chunks and gzip reporting |
| `npm run preview` | Serves the production `dist/` bundle locally for smoke & performance verification |

### Production Bundle Profile (Key Chunks)
- **Initial Shell (`index.js`):** ~`536 kB` (`154 kB` gzip) — React, Router, Radix UI, Sonner, core tokens/styles.
- **Route Entry Chunks:** `Stats` (`6.35 kB`), `StationDetail` (`18.46 kB`), `Profile` (`18.65 kB`), `Explore` (`52.81 kB`).
- **On-Demand Heavy Subsystems:** `StationsDataTable` (`64.94 kB`, desktop-only), `StationMap` (`161.82 kB`), `StatsChartsSection` (`390.77 kB`), `TripMap3D` (`1,101 kB`, loaded only when entering 3D Trip/Driving mode).
