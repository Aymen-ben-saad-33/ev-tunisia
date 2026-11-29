/** Minuscules + suppression des accents : « Gabès » -> « gabes ». */
export const normalize = (text = '') =>
  String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function filterStations(stations, {
  query = '',
  type = 'all',
  minPower = 0,
  operator = 'all',
  governorate = 'all',
  locatedOnly = false,
} = {}) {
  const q = normalize(query);
  return stations
    // .filter() n°1 : recherche dans le nom, l'opérateur, la localité et le gouvernorat
    .filter((station) => !q || [station.name, station.operator, station.locality, station.governorate]
      .some((value) => normalize(value).includes(q)))
    // .filter() n°2 : type de borne
    .filter((station) => type === 'all' || station.chargerType === type)
    // .filter() n°3 : puissance maximale minimale, inconnue exclue des seuils
    .filter((station) => minPower === 0 || (station.maxPowerKw != null && station.maxPowerKw >= minPower))
    // .filter() n°4 : opérateur
    .filter((station) => operator === 'all' || station.operator === operator)
    // .filter() n°5 : gouvernorat
    .filter((station) => governorate === 'all' || station.governorate === governorate)
    // .filter() n°6 : fiches avec coordonnées GPS vérifiées uniquement
    .filter((station) => !locatedOnly || station.hasLocation);
}

/** Liste des opérateurs sans doublon : .map() puis Set. */
export const getOperators = (stations) =>
  [...new Set(stations.map((station) => station.operator))].sort((a, b) => a.localeCompare(b, 'fr'));

/** Liste des gouvernorats sans doublon : .map() puis Set. */
export const getGovernorates = (stations) =>
  [...new Set(stations.map((station) => station.governorate))].sort((a, b) => a.localeCompare(b, 'fr'));

/** Nombre de filtres actifs (hors recherche texte). */
export const countActiveFilters = ({ type, minPower, operator, governorate, locatedOnly }) =>
  [type !== 'all', minPower > 0, operator !== 'all', governorate !== 'all', locatedOnly].filter(Boolean).length;
