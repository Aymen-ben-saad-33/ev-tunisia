# Architecture et diagrammes UML — EV Tunisia

Cette analyse décrit le code présent dans [src/](../../src/) et le rendu constaté sur l’application locale. Le projet est une application React/Vite en JavaScript (`.jsx`/`.js`), pas une application TypeScript : aucune `interface` TypeScript ni classe de modèle n’est déclarée. Dans le diagramme de classes, les modèles sont donc les formes d’objets réellement construites par `normalizeStations`, le reducer et les fonctions de calcul; les composants et modules sont représentés en UML pour documenter leurs dépendances. Les types des propriétés de données correspondent aux valeurs et transformations explicites du code.

## 1. Navigation

### Routes et composants

| Route hash | Composant de page | Rôle et paramètres |
|---|---|---|
| `#/` | `Home` | Accueil, recherche, indicateurs, deux premières fiches cartographiables de l’inventaire et lien vers la liste. |
| `#/carte` | `Explore` avec `mode="map"` | Carte, recherche/filtres et sélection de station. |
| `#/bornes` | `Explore` avec `mode="list"` | Liste filtrable des stations. |
| `#/bornes/:id` | `StationDetail` | Fiche d’une station identifiée par le paramètre de chemin `id`. |
| `#/statistiques` | `Stats` | Statistiques calculées sur l’inventaire complet. |
| `#/profil` | `Profile` | Informations du projet et bascule du thème. |
| Toute route non reconnue | `Navigate` vers `/` avec `replace` | Redirection vers l’accueil. |

`HashRouter` enveloppe l’application dans [main.jsx](../../src/main.jsx). [App.jsx](../../src/App.jsx) déclare les routes sous un `AppShell` commun. [AppShell.jsx](../../src/components/AppShell.jsx) rend `SideNav` (navigation latérale à partir du breakpoint desktop), `BottomNav` (onglets mobiles), le contenu de route via `Outlet` et le `FilterSheet` partagé. Les cinq destinations principales des navigations sont accueil, carte, bornes, statistiques et profil. La barre mobile est masquée sur `/bornes/:id`; la fiche de détail dispose de ses propres actions fixes.

### Transitions et état de navigation

- Depuis l’accueil, soumettre la recherche conduit à `/bornes`; « Voir tout » et les deux fiches présentées sur l’accueil conduisent à la liste ou à leur détail. Bien que la section soit libellée « Bornes à proximité », `Home` prend les deux premières stations `mapReady` dans l’ordre de l’inventaire, sans calculer les plus proches.
- Dans la liste mobile, une `StationCard` est un lien vers `/bornes/:id`. En vue desktop, elle sélectionne la station sur la carte jumelée. Dans `Explore` en mode carte, un clic sur un marqueur définit `selectedId` et affiche `StationSheet`.
- `StationSheet` ouvre le détail via `/bornes/:id` ou un itinéraire externe via Google Maps. La fiche de détail revient dans l’historique quand il existe; sinon elle conduit à `/bornes`.
- « Sur la carte » depuis le détail appelle `focusStation(id)`, réinitialise les filtres et navigue vers `/carte`; la carte peut alors afficher la station sélectionnée. L’URL du détail contient uniquement l’identifiant `id`; la recherche, les filtres, la sélection et la localisation ne sont pas encodés dans l’URL.
- « Filtres avancés » ouvre `FilterSheet` au-dessus de la route courante. Il se ferme par son bouton, Échap ou clic sur le fond; les filtres ne sont pas réinitialisés à la fermeture. « Réinitialiser » efface la recherche et les filtres sans effacer `selectedId`.
- Sur la carte, « Ma position » demande la géolocalisation du navigateur et recentre Leaflet si la position est reçue. Le refus et les erreurs sont affichés comme notifications.

Le parcours constaté en navigateur local était `#/` → `#/bornes` → `#/bornes/TN-001` → `#/carte`, où le marqueur et la `StationSheet` de la station sélectionnée apparaissaient. Les tuiles externes OpenStreetMap ont échoué à se charger pendant cette vérification; l’interface et ses marqueurs étaient tout de même rendus.

### Diagramme

Fichier source : [01-navigation-flow.mmd](./01-navigation-flow.mmd)

```mermaid
flowchart TD
    Entry["/#/"] --> Home["Home"]
    Map["/carte"] --> ExploreMap["Explore mode=map"]
    List["/bornes"] --> ExploreList["Explore mode=list"]
    Detail["/bornes/:id"] --> StationDetail["StationDetail"]
    Stats["/statistiques"] --> StatsPage["Stats"]
    Profile["/profil"] --> ProfilePage["Profile"]

    Unknown["Toute autre route"] --> Redirect["Navigate vers / (replace)"]
    Redirect --> Entry

    Shell["AppShell"] --> SideNav["SideNav (desktop)"]
    Shell --> BottomNav["BottomNav (mobile)"]
    Shell --> FilterModal["FilterSheet (modal partagé)"]
    Shell --> RouteContent["Outlet"]
    RouteContent --> Home
    RouteContent --> ExploreMap
    RouteContent --> ExploreList
    RouteContent --> StationDetail
    RouteContent --> StatsPage
    RouteContent --> ProfilePage

    SideNav --> Entry
    SideNav --> Map
    SideNav --> List
    SideNav --> Stats
    SideNav --> Profile
    BottomNav --> Entry
    BottomNav --> Map
    BottomNav --> List
    BottomNav --> Stats
    BottomNav --> Profile

    Home -->|"Recherche soumise / Voir tout"| List
    Home -->|"Carte"| Map
    Home -->|"Carte de borne"| Detail
    ExploreList -->|"Carte de borne (mobile)"| Detail
    ExploreList -->|"Sélection d'une borne (desktop)"| MapSheet["StationSheet sur la carte"]
    ExploreMap -->|"Marqueur sélectionné"| MapSheet
    MapSheet -->|"Détails (id)"| Detail
    MapSheet -->|"Itinéraire"| ExternalMap["Google Maps (nouvel onglet)"]
    StationDetail -->|"Retour navigateur; sinon /bornes"| Previous["Écran précédent ou liste"]
    StationDetail -->|"Sur la carte: focusStation(id)"| Map
    StationDetail -->|"Itinéraire"| ExternalMap

    ExploreMap -->|"Filtres avancés"| FilterModal
    ExploreList -->|"Filtres avancés"| FilterModal
    FilterModal -->|"Fermer / Échap / clic fond"| ExploreState["Même route, état de filtres conservé"]
    FilterModal -->|"Réinitialiser"| ExploreState

    ProfilePage -->|"Basculer le thème"| ThemeState["État du thème dans AppShell"]

    classDef route fill:#e8f1ff,stroke:#3166a8,color:#10243a
    class Entry,Map,List,Detail,Stats,Profile,Unknown route
```

## 2. Flux des données

### Sources et transformations

1. [stationsRepository.js](../../src/features/bornes/services/stationsRepository.js) importe l’inventaire statique [tunisia_ev_charging_inventory_updated.json](../../tunisia_ev_charging_dataset/tunisia_ev_charging_inventory_updated.json) et le [GeoJSON](../../tunisia_ev_charging_dataset/tunisia_ev_charging_map_ready.geojson). Il extrait les identifiants `station_id` du GeoJSON puis appelle [normalizeStations](../../src/features/bornes/domain/normalizeStations.js).
2. `normalizeStations` produit les objets station consommés par l’application : identifiants, noms, opérateur, localité/gouvernorat, coordonnées, types, puissances, connecteurs, accès, sources, notes et liens. `mapReady` dépend à la fois des coordonnées et de l’appartenance au GeoJSON. Aucune API métier ne charge ou ne met à jour ces données à l’exécution.
3. [StationsProvider](../../src/app/providers/StationsProvider.jsx) raccorde le provider du domaine bornes au-dessus de toutes les pages. Son reducer détient `query`, `type`, `minPower`, `operator`, `governorate` et `selectedId`; des états React distincts détiennent l’ouverture du panneau de filtres et la `userLocation`.
4. [filters.js](../../src/features/bornes/domain/filters.js) normalise les accents et la casse de la recherche puis filtre le nom, l’opérateur, la localité et le gouvernorat. Il applique ensuite les critères de type, puissance minimale, opérateur, gouvernorat et accès. Les options de gouvernorats et d’opérateurs proviennent de l’inventaire.
5. Si l’utilisateur partage sa position, `stationsWithDistance` ajoute `distanceKm` aux stations `mapReady`, avec `distanceKm` (distance à vol d’oiseau). Les résultats filtrés sont alors triés par distance. `selectedStation` est recherché parmi les résultats filtrés par `selectedId`; une sélection exclue par les filtres n’a donc pas de fiche sélectionnée.
6. [Home](../../src/pages/Home.jsx) calcule ses indicateurs à partir de l’inventaire; sa section « Bornes géolocalisées » affiche des fiches `mapReady`. [Stats](../../src/pages/Stats.jsx) calcule comptages, accès et puissances sur toutes les stations, sans appliquer les filtres. [Explore](../../src/pages/Explore.jsx) rend liste et carte à partir des données filtrées; seuls les marqueurs `mapReady` sont rendus sur [StationMap](../../src/components/StationMap.jsx). [StationDetail](../../src/pages/StationDetail.jsx) résout son `id` dans `stationsWithDistance`, indépendamment du filtrage courant.
7. [StationChargingTools](../../src/components/StationChargingTools.jsx) maintient localement les champs de calcul et utilise [calculateChargeEstimate](../../src/features/bornes/domain/charging.js) pour produire énergie, coût indicatif et durée théorique. Il enregistre également une estimation locale dans le `localStorage` du navigateur, par identifiant de station; rien n’est transmis à l’opérateur.

### États partagés, persistés et réinitialisation

| État | Portée / stockage | Cycle de vie |
|---|---|---|
| Recherche, filtres, `selectedId` | `StationsContext` (mémoire React) | Partagés entre pages. `resetFilters` restaure recherche/filtres initiaux tout en conservant `selectedId`; `focusStation(id)` restaure les filtres initiaux et définit l’identifiant. |
| Panneau de filtres et localisation utilisateur | `StationsContext` (mémoire React) | Le panneau se ferme sans affecter les critères. La localisation ne persiste pas après rechargement. |
| Thème | `AppShell` et `localStorage` (`ev-tunisia-theme`) | À l’initialisation, préférence `light`/`dark` enregistrée, sinon préférence système. Chaque changement applique `document.documentElement.dataset.theme` et met à jour le stockage local. Les erreurs de stockage sont signalées en console. |
| Valeurs de calcul | État local de `StationChargingTools` | Valeurs d’exemple et modifications limitées au composant. Le `key={station.id}` réinitialise les champs lors du changement de station. |
| Réservation virtuelle | `localStorage` (`ev-tunisia:virtual-reservation:<id>`) | Relue au montage du composant et sauvegardée localement; erreurs visibles via l’état « Réessayer ». |
| Langue | Texte fixe dans `Profile` | Français affiché; aucune préférence ou bascule de langue n’est implémentée. |
| Connectivité | `useOnline` lit `navigator.onLine` et écoute `online`/`offline` | `Explore` utilise l’état pour afficher la carte ou un état hors ligne. Les tuiles cartographiques viennent d’OpenStreetMap. |

### Diagramme

Fichier source : [02-data-flow.mmd](./02-data-flow.mmd)

```mermaid
flowchart TD
    Inventory["tunisia_ev_charging_inventory_updated.json"] --> Normalize["normalizeStations(inventory.stations, mapReadyIds)"]
    GeoJSON["tunisia_ev_charging_map_ready.geojson?raw"] --> ParseGeo["JSON.parse; collect properties.station_id"]
    ParseGeo --> Normalize
    Normalize --> Stations["stations.js: normalized stations array"]
    Stations --> Provider["StationsProvider: useReducer + local React state"]
    Provider --> Context["StationsContext value / useStations()"]

    Context --> Filters["filters: query, type, minPower, operator, governorate"]
    Filters --> FilterStations["filterStations: normalized search, then four filters"]
    Stations --> FilterStations
    FilterStations --> Filtered["filteredStations"]
    Context --> UserLocation["userLocation (browser geolocation, in memory)"]
    UserLocation --> Distances["stationsWithDistance: distanceKm for mapReady stations"]
    Stations --> Distances
    Distances --> FilterStations
    UserLocation --> Sort["Sort by distance when a location exists"]
    Filtered --> Sort
    Sort --> ExploreUI["Explore: StationCard list / StationMap markers"]
    Filtered --> Selected["selectedStation: find by selectedId within filteredStations"]
    Context --> Selected
    Selected --> Sheet["StationSheet"]
    ExploreUI -->|"link /bornes/:id"| Detail["StationDetail: find id in stationsWithDistance"]
    Stations --> Detail

    Stations --> HomeStats["Home: countByType + filterStations (minPower 50)"]
    HomeStats --> HomeUI["Home KPI + nearby StationCard"]
    Stations --> AllStats["Stats: total, coverage, type, operator, governorate, power"]
    AllStats --> StatsUI["Stats page visualizations"]
    Detail --> ChargingTools["StationChargingTools"]
    ChargingTools --> Validate["Validation locale des entrées"]
    Validate --> Estimate["calculateChargeEstimate"]
    Estimate --> ResultUI["Énergie, coût et durée théoriques"]
    ChargingTools --> Reservation["localStorage: ev-tunisia:virtual-reservation:<station.id>"]

    SearchUI["SearchBar / FilterChips / FilterSheet"] -->|"callbacks setQuery, setType, etc."| Provider
    FilterSheet -->|"resetFilters"| Provider
    StationMap -->|"onSelect(id)"| Provider
    Detail -->|"focusStation(id): réinitialise les filtres"| Provider

    Theme["AppShell theme state"] --> ThemeStorage["localStorage: ev-tunisia-theme"]
    ThemeStorage --> Theme
    Profile["Profile + ThemeToggle"] --> Theme
    Theme --> Profile
    Theme --> ThemeDOM["document.documentElement.dataset.theme"]

    GeoAPI["navigator.geolocation"] --> UserLocation
    Online["navigator.onLine + online/offline events"] --> Explore["useOnline; active ou remplace la zone carte par état hors ligne"]
    OSM["Tuiles externes OpenStreetMap"] --> StationMap
```

## 3. Modèles, composants et dépendances

`Station` et `source` représentent exactement la forme renvoyée par `normalizeStations`; `initialState`, `userLocation` et `estimate` reprennent les objets/états nommés dans le reducer, le contexte et `StationChargingTools`. Les propriétés absentes ou nullables dans les données peuvent être nulles/indéfinies en exécution; comme le projet n’est pas typé, le diagramme indique le type JavaScript usuel plutôt qu’un contrat TypeScript ajouté.

Les « méthodes » du diagramme sont les composants/fonctions réellement définis dans le code. Les flèches en pointillé indiquent l’utilisation/import d’un module ou composant; la composition `Station`–`StationSource` correspond à la propriété `source` créée dans l’objet normalisé. La relation `normalizeStations` vers `Station` indique le tableau d’objets retourné.

Fichier source : [03-class-diagram.mmd](./03-class-diagram.mmd)

```mermaid
classDiagram
    class Station {
        +string id
        +string name
        +string operator
        +string locality
        +string governorate
        +number|null lat
        +number|null lng
        +boolean hasLocation
        +boolean mapReady
        +string chargerType
        +number[] powerKw
        +number|null maxPowerKw
        +string[] connectors
        +number|null chargingPoints
        +string confidence
        +string notes
        +string[] conflictsOrCaveats
        +string access
        +string coordinatesSource
        +string possibleDuplicateOf
        +StationSource source
        +string lastChecked
        +string directionsUrl
        +string mapsUrl
    }

    class source {
        +string name
        +string url
    }

    class initialState {
        +string query
        +string type
        +number minPower
        +string operator
        +string governorate
        +string|null selectedId
    }

    class userLocation {
        +number lat
        +number lng
    }

    class estimate {
        +number energyKWh
        +number costTnd
        +number|null timeMinutes
    }

    class stations {
        +Station[] default
    }

    class StationsProvider {
        +setQuery(value)
        +setType(value)
        +setMinPower(value)
        +setOperator(value)
        +setGovernorate(value)
        +resetFilters()
        +select(id)
        +focusStation(id)
        +openSheet()
        +closeSheet()
        +setUserLocation(location)
    }

    class useStations {
        +useStations()
    }

    class normalizeStations {
        +normalizeStations(rawStations, mapReadyIds)
    }

    class reducer {
        +reducer(state, action)
    }

    class filterStations {
        +filterStations(stations, filters)
        +getOperators(stations)
        +getGovernorates(stations)
        +countActiveFilters(filters)
    }

    class stats {
        +totalStations(stations)
        +locatedCount(stations)
        +countByGovernorate(stations)
        +countByType(stations)
        +countByOperator(stations)
        +highPowerCount(stations, threshold)
        +lowPowerCount(stations, threshold)
    }

    class distanceKm {
        +distanceKm(a, b)
    }

    class directionsUrl {
        +directionsUrl(station)
    }

    class calculateChargeEstimate {
        +calculateChargeEstimate(input)
    }

    class Explore {
        +Explore(mode)
        +locate()
    }

    class Home {
        +Home()
    }

    class Stats {
        +Stats()
    }

    class Profile {
        +Profile()
    }

    class StationMap {
        +StationMap(stations, selectedId, onSelect, userLocation, onMap, offsetY)
    }

    class StationSheet {
        +StationSheet(station, onClose)
    }

    class StationDetail {
        +StationDetail()
        +goBack()
        +showOnMap()
    }

    class StationChargingTools {
        +StationChargingTools(station)
        +saveVirtualReservation()
    }

    class AppShell {
        +AppShell()
        +getInitialTheme()
        +toggleTheme()
    }

    class ThemeToggle {
        +ThemeToggle(theme, onToggle, className)
    }

    class useMediaQuery {
        +useMediaQuery(query)
    }

    class useOnline {
        +useOnline()
    }

    Station "1" *-- "1" source : source
    stations "1" o-- "31" Station : current normalized inventory
    normalizeStations ..> Station : returns array of
    stations ..> normalizeStations : builds normalized records
    StationsProvider ..> stations : imports default array
    StationsProvider ..> reducer : processes actions
    StationsProvider ..> initialState : reducer state
    StationsProvider "1" --> "0..31" Station : filteredStations
    StationsProvider "1" --> "0..1" Station : selectedStation
    StationsProvider "1" --> "0..1" userLocation : userLocation
    useStations ..> StationsProvider : reads StationsContext
    StationsProvider ..> filterStations : derives filteredStations
    StationsProvider ..> distanceKm : adds distances
    Explore ..> useStations : reads and updates shared state
    Explore ..> StationMap : renders map
    Explore ..> StationSheet : renders selected station
    Explore ..> useMediaQuery : chooses responsive layout
    Explore ..> useOnline : checks browser connectivity
    Home ..> useStations : reads inventory and query
    Home ..> filterStations : computes high-power KPI
    Home ..> stats : computes type KPI
    Stats ..> useStations : reads full inventory
    Stats ..> stats : computes inventory summaries
    Profile ..> useStations : reads inventory
    Profile ..> stats : computes inventory counts
    Profile ..> AppShell : reads Outlet context
    Profile ..> ThemeToggle : renders theme control
    StationMap "1" --> "0..31" Station : mapReady markers
    StationDetail "1" --> "0..1" Station : route id lookup
    StationDetail ..> StationChargingTools : renders calculation form
    StationDetail ..> StationsProvider : focusStation(id)
    StationChargingTools ..> calculateChargeEstimate : calculates estimate
    calculateChargeEstimate ..> estimate : returns
```

## 4. Parcours détaillé : recherche, fiche et carte

Le parcours décrit le chargement statique, une recherche avec filtres, l’ouverture d’une fiche, le calcul local puis le retour vers la carte. La géolocalisation est une branche facultative. « Source » regroupe les ressources statiques et les API du navigateur effectivement utilisées; il n’existe pas de service backend de réservation.

Fichier source : [04-sequence-diagram.mmd](./04-sequence-diagram.mmd)

```mermaid
sequenceDiagram
    actor Utilisateur
    participant UI as UI / composants
    participant Router as React Router (HashRouter)
    participant Store as Store / Service (StationsProvider, filterStations, calculateChargeEstimate, distanceKm)
    participant Source as JSON, GeoJSON, navigateur et OpenStreetMap

    Note over Router,Source: Initialisation: les fichiers de données sont importés statiquement, sans API métier.
    Store->>Source: Lire les imports JSON et GeoJSON de stations.js
    Source-->>Store: Inventaire brut + texte GeoJSON
    Store->>Store: Parser les identifiants puis normalizeStations()
    Store->>Store: StationsProvider initialise son reducer
    Router->>UI: HashRouter résout #/ vers Home dans AppShell
    UI->>Store: useStations() pour les données et le query partagé
    Store-->>UI: stations, stationsWithDistance, query et callbacks
    UI-->>Utilisateur: Accueil, KPI et fiches proches

    Utilisateur->>UI: Saisit une recherche et soumet
    UI->>Store: setQuery(value)
    Store->>Store: reducer met à jour query; filterStations()
    Store-->>UI: filteredStations
    UI->>Router: navigate('/bornes')
    Router-->>UI: Route /bornes: Explore(mode=list)
    UI-->>Utilisateur: Liste filtrée et FilterChips

    Utilisateur->>UI: Ouvre Filtres avancés et choisit type / puissance / opérateur / gouvernorat
    UI->>Store: setType / setMinPower / setOperator / setGovernorate
    Store->>Store: reducer puis filterStations()
    Store-->>UI: filteredStations et activeFilterCount
    UI-->>Utilisateur: Liste mise à jour dans la même route

    Utilisateur->>UI: Ouvre une StationCard
    UI->>Router: Link('/bornes/:id')
    Router-->>UI: StationDetail avec useParams().id
    UI->>Store: useStations(); recherche id dans stationsWithDistance
    Store-->>UI: Station correspondante
    UI-->>Utilisateur: Détail, source, accès et outils de recharge

    Utilisateur->>UI: Modifie capacité, état de charge, cible, tarif ou puissance
    UI->>UI: Valide localement les champs
    UI->>Store: calculateChargeEstimate(input)
    Store-->>UI: energyKWh, costTnd, timeMinutes
    UI-->>Utilisateur: Affiche énergie, coût et durée estimés
    Utilisateur->>UI: Enregistre la réservation virtuelle
    UI->>Source: localStorage.setItem par identifiant de station
    Source-->>UI: Résultat local; aucune demande à l'opérateur

    Utilisateur->>UI: Clique « Sur la carte »
    UI->>Store: focusStation(id), réinitialise filtres et définit selectedId
    UI->>Router: navigate('/carte')
    Router-->>UI: Explore(mode=map)
    UI->>Store: Lit filteredStations et selectedStation
    Store-->>UI: Station sélectionnée visible après remise à zéro des filtres
    UI->>Source: Charge les tuiles OpenStreetMap (si en ligne)
    UI-->>Utilisateur: Marqueur et StationSheet

    opt Géolocalisation utilisateur sur la carte
        Utilisateur->>UI: Clique « Ma position »
        UI->>Source: navigator.geolocation.getCurrentPosition()
        Source-->>UI: Coordonnées ou erreur/refus
        UI->>Store: setUserLocation({lat, lng})
        Store->>Store: distanceKm pour les stations mapReady; tri par distance
        UI-->>Utilisateur: Position, distances et liste triée
    end
```
