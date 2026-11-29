// Onglets de la barre de navigation mobile
export const TAB_ITEMS = [
  { to: '/', label: 'Accueil', icon: 'electric_car', isActive: (p) => p === '/' },
  { to: '/carte', label: 'Carte', icon: 'map', isActive: (p) => p.startsWith('/carte') },
  { to: '/bornes', label: 'Bornes', icon: 'ev_station', isActive: (p) => p.startsWith('/bornes') },
  { to: '/statistiques', label: 'Statistiques', icon: 'bar_chart', isActive: (p) => p.startsWith('/statistiques') },
  { to: '/profil', label: 'Profil', icon: 'person', isActive: (p) => p.startsWith('/profil') },
];

// Navigation latérale (desktop)
export const SIDE_ITEMS = [
  { to: '/', label: 'Accueil', icon: 'electric_car', isActive: (p) => p === '/' },
  { to: '/carte', label: 'Carte', icon: 'map', isActive: (p) => p.startsWith('/carte') },
  { to: '/bornes', label: 'Liste des bornes', icon: 'ev_station', isActive: (p) => p.startsWith('/bornes') },
  { to: '/statistiques', label: 'Statistiques', icon: 'bar_chart', isActive: (p) => p.startsWith('/statistiques') },
  { to: '/profil', label: 'Profil', icon: 'person', isActive: (p) => p.startsWith('/profil') },
];
