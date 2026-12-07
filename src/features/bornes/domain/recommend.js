import { distanceKm } from './distance.js';

export const RECOMMEND_MODES = {
  RECOMMENDED: 'recommended',
  FAST: 'fast',
};

export const MAX_CANDIDATES = 6;
export const FAST_MIN_POWER_KW = 50;
export const NEAR_ETA_WINDOW_MIN = 5;
export const FALLBACK_ROAD_FACTOR = 1.3;

const PUBLIC_ACCESS = new Set(['public', 'public_operator_listed']);

// Internal tie-break only — never display raw confidence strings in the UI
const CONFIDENCE_RANK = {
  high_for_pin_medium_for_technical_specs: 4,
  medium_for_pin_medium_for_specs: 3,
  medium_for_pin_medium_low_for_specs: 2,
  medium_low: 1,
};

const ACCESS_LABELS = {
  public_operator_listed: 'Public',
  public: 'Public',
  customers_only: 'Clients',
  membership_required: 'Adhésion',
  private_notice_required: 'Autorisation',
  unknown: 'À confirmer',
};

function isConnectorFilterActive(connector) {
  return Boolean(connector && connector !== 'all' && connector !== 'Tous');
}

function formatPowerText(powerKw) {
  if (!Array.isArray(powerKw) || powerKw.length === 0) return 'Puissance non précisée';
  if (powerKw.length === 1) return `${powerKw[0]} kW`;
  return `${powerKw.join(' / ')} kW`;
}

function getMatrixEntry(roadMatrix, stationId) {
  if (!roadMatrix) return null;
  if (roadMatrix instanceof Map) return roadMatrix.get(stationId) ?? null;
  return roadMatrix[stationId] ?? null;
}

/**
 * Prefilters eligible stations and returns the up-to-6 nearest by straight-line distance.
 * Pure function — no React, no network.
 */
export function selectRecommendationCandidates({
  origin,
  stations = [],
  mode = RECOMMEND_MODES.RECOMMENDED,
  includeRestricted = false,
  connector = 'all',
} = {}) {
  if (!origin || !Number.isFinite(origin.lat) || !Number.isFinite(origin.lng)) {
    return { candidates: [], reason: 'no_origin' };
  }

  const filterByConnector = isConnectorFilterActive(connector);

  const eligible = stations.filter((station) => {
    if (!station?.mapReady || !Number.isFinite(station.lat) || !Number.isFinite(station.lng)) {
      return false;
    }
    if (!includeRestricted && !PUBLIC_ACCESS.has(station.access)) {
      return false;
    }
    if (filterByConnector) {
      const hasKnownConnectors = Array.isArray(station.connectors) && station.connectors.length > 0;
      if (hasKnownConnectors && !station.connectors.includes(connector)) {
        return false;
      }
    }
    if (mode === RECOMMEND_MODES.FAST) {
      if (station.maxPowerKw == null || station.maxPowerKw < FAST_MIN_POWER_KW) {
        return false;
      }
    }
    return true;
  });

  if (eligible.length === 0) {
    return {
      candidates: [],
      reason: mode === RECOMMEND_MODES.FAST ? 'no_fast_station' : 'no_candidates',
    };
  }

  const candidates = eligible
    .map((station) => ({
      station,
      straightKm: distanceKm(origin, station),
    }))
    .sort((a, b) => (a.straightKm - b.straightKm) || a.station.id.localeCompare(b.station.id))
    .slice(0, MAX_CANDIDATES)
    .map(({ station }) => station);

  return { candidates, reason: null };
}

/**
 * Ranks up to 6 candidate charging stations from real fields only (ETA, power, access,
 * connectors, internal confidence tie-break). Pure function — no React, no network.
 */
export function recommendStations({
  origin,
  stations = [],
  mode = RECOMMEND_MODES.RECOMMENDED,
  includeRestricted = false,
  connector = 'all',
  roadMatrix = null,
} = {}) {
  const { candidates, reason } = selectRecommendationCandidates({
    origin,
    stations,
    mode,
    includeRestricted,
    connector,
  });

  if (candidates.length === 0) {
    return { items: [], reason };
  }

  const filterByConnector = isConnectorFilterActive(connector);

  const enriched = candidates.map((station) => {
    const entry = getMatrixEntry(roadMatrix, station.id);
    const hasRoadData = Boolean(
      entry
      && Number.isFinite(entry.durationMin)
      && Number.isFinite(entry.distanceKm)
    );

    let roadDistanceKm;
    let rawDurationMin;
    let durationMin;
    let isEstimate;

    if (hasRoadData) {
      roadDistanceKm = entry.distanceKm;
      rawDurationMin = entry.durationMin;
      durationMin = Math.round(entry.durationMin);
      isEstimate = false;
    } else {
      roadDistanceKm = distanceKm(origin, station) * FALLBACK_ROAD_FACTOR;
      rawDurationMin = roadDistanceKm; // 60 km/h => 1 min/km
      durationMin = Math.round(roadDistanceKm);
      isEstimate = true;
    }

    const hasUnknownConnectors = !Array.isArray(station.connectors) || station.connectors.length === 0;
    const connectorUnknown = filterByConnector && hasUnknownConnectors;
    const powerText = formatPowerText(station.powerKw);
    const accessLabel = ACCESS_LABELS[station.access] ?? ACCESS_LABELS.unknown;

    const reasons = [
      isEstimate ? `≈ ${durationMin} min (à vol d’oiseau)` : `${durationMin} min`,
    ];
    if (station.maxPowerKw != null) {
      reasons.push(powerText);
    }
    reasons.push(accessLabel);
    if (connectorUnknown) {
      reasons.push('Connecteur à vérifier');
    }

    return {
      station,
      durationMin,
      distanceKm: roadDistanceKm,
      powerText,
      access: station.access,
      reasons,
      connectorUnknown,
      isEstimate,
      _rawDurationMin: rawDurationMin,
      _maxPowerKw: station.maxPowerKw ?? -1,
      _confidenceRank: CONFIDENCE_RANK[station.confidence] ?? 0,
    };
  });

  const bestEta = Math.min(...enriched.map((item) => item._rawDurationMin));

  enriched.sort((a, b) => {
    if (mode === RECOMMEND_MODES.FAST) {
      return (
        (a._rawDurationMin - b._rawDurationMin)
        || (b._maxPowerKw - a._maxPowerKw)
        || (b._confidenceRank - a._confidenceRank)
        || a.station.id.localeCompare(b.station.id)
      );
    }

    // Mode "Recommandée": within +5 min of best ETA, prefer higher max power,
    // then internal confidence rank, then lower ETA.
    const aNear = a._rawDurationMin <= bestEta + NEAR_ETA_WINDOW_MIN;
    const bNear = b._rawDurationMin <= bestEta + NEAR_ETA_WINDOW_MIN;
    if (aNear !== bNear) return aNear ? -1 : 1;

    if (aNear && bNear) {
      return (
        (b._maxPowerKw - a._maxPowerKw)
        || (b._confidenceRank - a._confidenceRank)
        || (a._rawDurationMin - b._rawDurationMin)
        || a.station.id.localeCompare(b.station.id)
      );
    }

    return (
      (a._rawDurationMin - b._rawDurationMin)
      || (b._maxPowerKw - a._maxPowerKw)
      || (b._confidenceRank - a._confidenceRank)
      || a.station.id.localeCompare(b.station.id)
    );
  });

  const items = enriched.map((item, index) => ({
    rank: index + 1,
    station: item.station,
    id: item.station.id,
    durationMin: item.durationMin,
    distanceKm: item.distanceKm,
    powerText: item.powerText,
    access: item.access,
    reasons: item.reasons,
    connectorUnknown: item.connectorUnknown,
    isEstimate: item.isEstimate,
  }));

  return { items, reason: null };
}
