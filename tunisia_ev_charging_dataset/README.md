# Inventaire initial des bornes de recharge VE en Tunisie

Date d'extraction : 2026-11-12

## Fichiers
- `tunisia_ev_charging_inventory.json` : JSON avec métadonnées, fiches, sources et liens Google Maps.
- `tunisia_ev_charging_inventory.csv` : export tabulaire UTF-8 avec BOM (Excel-friendly).

## Contenu et couverture
- 40 enregistrements de source.
- 10 fiches ont des coordonnées GPS décodées depuis des liens Google Maps de la page opérateur TotalEnergies.
- 30 fiches n'ont pas de coordonnées exploitables dans les sources consultées et doivent rester masquées de la carte jusqu'au géocodage.
- Le lot couvre la liste des sites BYD/Helios publiée par l'opérateur, le tableau TotalEnergies, plus un point TotalEnergies Gabès recensé par charge.tn.

## Important avant production
Cet inventaire n'est **pas exhaustif**. L'ANME a présenté une plateforme nationale E-Mobility le 20 octobre 2026, mais aucun export public national CSV/GeoJSON/API n'a été trouvé dans les sources consultées. L'ANME a relayé environ 200 points publics au niveau national à la mi-octobre 2026 ; le total de charge.tn (90 points référencés au 11 novembre 2026) ne doit donc pas être interprété comme le total national exhaustif.

Ne jamais remplacer les valeurs nulles de latitude/longitude par le centre-ville. Les champs de connecteurs laissés vides pour Helios/BYD sont inconnus, pas absents.

Il existe des divergences de puissance/connecteur, notamment à TotalEnergies Jardins du Lac et pour plusieurs DC TotalEnergies. Vérifier auprès des opérateurs avant publication.

## Sources principales
- BYD / Helios : https://byd.tn/byd-borne-recharge
- TotalEnergies : https://services.totalenergies.tn/reseau-de-bornes-de-recharges-electriques
- Inventaire communautaire : https://charge.tn/
- Réseaux communautaires : https://charge.tn/reseaux
- ANME : https://anme.anme.com.tn/fr/actualites/mise-en-place-de-deux-bornes-de-recharge-pour-vehicules-electriques-sfax
- API Open Charge Map : https://www.openchargemap.org/develop/api

## Convention GPS / Google Maps
- `latitude`, `longitude` : WGS84 en degrés décimaux.
- Si les deux champs sont présents, `google_directions_url` peut être ouvert depuis l'application.
- Si les coordonnées sont null, utiliser temporairement `google_directions_search_url` ou ne pas montrer la station dans la carte jusqu'à sa vérification.

## Champs utiles côté application
`station_id`, `station_name`, `operator`, `locality`, `governorate`, `latitude`, `longitude`, `charger_type`, `power_kw`, `connector_types`, `charging_point_count`, `data_status`, `source_url`, `last_checked`.
