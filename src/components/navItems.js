// Destinations principales partagées par la barre mobile et la navigation latérale
export const NAV_ITEMS = [
  { to: '/', label: 'Accueil', icon: 'electric_car', isActive: (p) => p === '/' },
  { to: '/carte', label: 'Carte', icon: 'map', isActive: (p) => p.startsWith('/carte') },
  { to: '/bornes', label: 'Bornes', icon: 'ev_station', isActive: (p) => p.startsWith('/bornes') },
  { to: '/statistiques', label: 'Statistiques', icon: 'bar_chart', isActive: (p) => p.startsWith('/statistiques') },
  { to: '/parametres', label: 'Paramètres', icon: 'settings', isActive: (p) => p.startsWith('/parametres') || p.startsWith('/profil') },
];
