# Conception UX / UI — EV Tunisia

Auteur : Aymen Ben Saad

## 1. Besoin
Les conducteurs de voitures électriques en Tunisie ont du mal à savoir **où se trouvent les bornes**, **lesquelles sont disponibles** et **à quelle puissance / quel prix** elles fonctionnent. EV Tunisia centralise ces informations dans une application web simple, utilisable sur mobile comme sur ordinateur.

Objectifs : visualiser les bornes sur une carte, consulter la liste, rechercher par nom ou ville, filtrer par disponibilité, consulter les caractéristiques techniques, afficher des statistiques du réseau, calculer automatiquement des indicateurs.

## 2. Personas
**Amine, 29 ans, ingénieur à Tunis.** Il part le week-end à Sfax avec sa voiture électrique. Besoin : trouver une borne rapide (≥ 50 kW) **disponible** sur le trajet. Frustration : arriver devant une borne hors service.

**Salma, 41 ans, cadre à Sousse.** Elle vient d'acheter son premier véhicule électrique. Besoin : comprendre le prix et la puissance de chaque borne près de chez elle. Frustration : des informations dispersées.

## 3. User stories par module
| Module | User story | Méthode JS |
|---|---|---|
| Cartographique | En tant que conducteur, je veux voir toutes les bornes sur la carte de la Tunisie. | `map()` |
| Bornes | Je veux consulter la liste et les caractéristiques de chaque borne. | `map()` |
| Recherche | Je veux chercher par nom ou ville et filtrer par disponibilité et puissance. | `filter()` |
| Statistique | Je veux connaître le nombre de bornes, la puissance totale, les bornes disponibles et le prix moyen. | `reduce()` |

## 4. Architecture de l'information
Navigation à 4 onglets : **Accueil · Carte (et Liste) · Statistiques · Profil**.
Accueil → Carte / Liste → Détail d'une borne. Les filtres s'ouvrent dans une bottom sheet depuis la barre de recherche.

## 5. User flows
1. **Trouver une borne rapide disponible à Sousse** : Accueil → recherche « sousse » → Filtres (Disponibles + ≥ 50 kW) → Afficher N bornes → carte ou liste → Détail → Itinéraire.
2. **Voir les bornes près de moi** : Carte → bouton « Ma position » → la carte se centre et les distances apparaissent.
3. **Aucun résultat** : recherche sans résultat → état vide → « Réinitialiser les filtres ».
4. **Hors connexion** : Carte sans réseau → état « Connexion indisponible » → « Réessayer ».

## 6. Écrans
Accueil · Carte (pins + bottom sheet) · Liste · Détail d'une borne · Filtres avancés · Statistiques · États vides · Profil (placeholder).
Wireframes → maquettes haute fidélité dans Figma (page « Maquettes »).

## 7. Design system
- **Couleurs** : vert primaire `#40E182`, encre `#252525`, états (disponible = vert, occupée = ambre, hors service = rouge). Variables sémantiques dans `tokens.css`, thème sombre automatique.
- **Typographie** : Inter — Heading XL 28/34 · Heading L 22/28 · Heading M 18/24 · Body L 16/24 · Body M 14/20 · Body S 12/16 · Label M/S · KPI 24/28.
- **Icônes** : Material Symbols (24 px), version pleine pour l'onglet actif.
- **Composants** : Button, Chip, StatusBadge, KpiCard, SearchBar, StationCard, Pin, BottomNav, FilterSheet, EmptyState.
- **Accessibilité** : contrastes vérifiés, statut toujours affiché par un point **et** du texte, focus visible, zones tactiles de 44 px.

## 8. Test d'utilisabilité (à réaliser)
3 à 5 personnes, 3 tâches : (1) trouver une borne disponible ≥ 50 kW à Sfax, (2) lire le prix d'une borne, (3) comprendre combien de bornes sont disponibles dans le réseau. Mesurer le temps et les erreurs, puis corriger.
