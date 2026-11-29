export function normalizeStations(rawStations) {
  return rawStations.map((station) => {
    const lat = station.latitude;
    const lng = station.longitude;
    const powerKw = Array.isArray(station.power_kw) ? station.power_kw : [];

    return {
      id: station.station_id,
      name: station.station_name,
      operator: station.operator,
      locality: station.locality,
      governorate: station.governorate === 'Unknown' ? 'Non précisé' : station.governorate,
      lat,
      lng,
      hasLocation: lat != null && lng != null,
      chargerType: station.charger_type,
      powerKw,
      maxPowerKw: powerKw.length ? Math.max(...powerKw) : null,
      connectors: Array.isArray(station.connector_types) ? station.connector_types : [],
      chargingPoints: station.charging_point_count ?? null,
      confidence: station.confidence,
      notes: station.notes,
      source: { name: station.source_name, url: station.source_url },
      lastChecked: station.last_checked,
      directionsUrl: station.google_directions_url,
      mapsUrl: station.google_maps_url,
    };
  });
}
