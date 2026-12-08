export function normalizeStations(
  rawStations,
  mapReadyIds = new Set(rawStations.filter((station) => station.map_ready).map((station) => station.station_id))
) {
  return rawStations.map((station) => {
    const lat = station.latitude;
    const lng = station.longitude;
    const powerKw = Array.isArray(station.power_kw) ? station.power_kw : [];
    const hasLocation = lat != null && lng != null;

    return {
      id: station.station_id,
      name: station.station_name,
      operator: station.operator,
      locality: station.locality,
      governorate: !station.governorate || station.governorate === 'Unknown' ? 'Non précisé' : station.governorate,
      lat,
      lng,
      hasLocation,
      mapReady: hasLocation && mapReadyIds.has(station.station_id),
      chargerType: station.charger_type,
      powerKw,
      maxPowerKw: powerKw.length ? Math.max(...powerKw) : null,
      connectors: Array.isArray(station.connector_types) ? station.connector_types : [],
      chargingPoints: station.charging_point_count ?? null,
      confidence: station.confidence,
      notes: station.notes,
      conflictsOrCaveats: Array.isArray(station.conflicts_or_caveats) ? station.conflicts_or_caveats : [],
      access: station.access,
      availability: station.availability ?? 'unknown',
      coordinatesSource: station.coordinates_source,
      possibleDuplicateOf: station.possible_duplicate_of,
      source: { name: station.source_name, url: station.source_url },
      lastChecked: station.last_checked,
      directionsUrl: station.google_directions_url,
      mapsUrl: station.google_maps_url,
    };
  });
}
