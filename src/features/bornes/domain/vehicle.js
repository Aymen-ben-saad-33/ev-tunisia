export const VEHICLE_STORAGE_KEY = 'ev-tunisia-vehicle-v1';
export const VEHICLE_SCHEMA_VERSION = 1;
export const LEGACY_AMBIGUOUS_GBT = 'GB/T';

export const VEHICLE_CONNECTOR_GROUPS = [
  {
    id: 'AC',
    title: 'Recharge AC',
    subtitle: 'Courant alternatif — recharge normale et accélérée',
    badge: 'AC',
    icon: 'power',
    connectors: [
      {
        id: 'Type 2',
        label: 'Type 2',
        shortLabel: 'Type 2',
        category: 'AC',
        description: 'Standard européen AC (jusqu’à 22 kW)',
      },
      {
        id: 'Type 1',
        label: 'Type 1',
        shortLabel: 'Type 1',
        category: 'AC',
        description: 'Standard AC monophasé (véhicules importés)',
      },
      {
        id: 'GB/T AC',
        label: 'GB/T AC',
        shortLabel: 'GB/T AC',
        category: 'AC',
        description: 'Standard chinois AC (courant alternatif)',
      },
    ],
  },
  {
    id: 'DC',
    title: 'Recharge DC',
    subtitle: 'Courant continu — recharge rapide sur borne dédiée',
    badge: 'DC',
    icon: 'bolt',
    connectors: [
      {
        id: 'CCS2',
        label: 'CCS Combo 2 (CCS2)',
        shortLabel: 'CCS2',
        category: 'DC',
        description: 'Standard européen de recharge rapide DC',
      },
      {
        id: 'CHAdeMO',
        label: 'CHAdeMO',
        shortLabel: 'CHAdeMO',
        category: 'DC',
        description: 'Recharge rapide DC (Nissan, Mitsubishi…)',
      },
      {
        id: 'GB/T DC',
        label: 'GB/T DC',
        shortLabel: 'GB/T DC',
        category: 'DC',
        description: 'Standard chinois DC (recharge rapide)',
      },
    ],
  },
];

export const VEHICLE_CONNECTORS = VEHICLE_CONNECTOR_GROUPS.flatMap((group) => group.connectors);

const VALID_CONNECTOR_IDS = new Set(VEHICLE_CONNECTORS.map((item) => item.id));

export const COMPATIBILITY_STATUS = {
  COMPATIBLE: 'compatible',
  INCOMPATIBLE: 'incompatible',
  UNKNOWN: 'unknown',
};

const CONNECTOR_ALIASES = {
  'type 2': 'Type 2',
  type2: 'Type 2',
  'type 1': 'Type 1',
  type1: 'Type 1',
  'gb/t ac': 'GB/T AC',
  'gbt ac': 'GB/T AC',
  'gb/t-ac': 'GB/T AC',
  'gbt-ac': 'GB/T AC',
  ccs2: 'CCS2',
  'ccs combo 2': 'CCS2',
  'ccs combo 2 (ccs2)': 'CCS2',
  ccs: 'CCS2',
  chademo: 'CHAdeMO',
  'gb/t dc': 'GB/T DC',
  'gbt dc': 'GB/T DC',
  'gb/t-dc': 'GB/T DC',
  'gbt-dc': 'GB/T DC',
  'gb/t': LEGACY_AMBIGUOUS_GBT,
  gbt: LEGACY_AMBIGUOUS_GBT,
};

/** Normalizes a connector string to its canonical ID without inventing unknown types. */
export function normalizeConnectorId(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().replace(/\s+/g, ' ');
  if (!cleaned) return null;
  if (VALID_CONNECTOR_IDS.has(cleaned)) return cleaned;
  return CONNECTOR_ALIASES[cleaned.toLowerCase()] ?? cleaned;
}

function parseOptionalPositiveNumber(raw) {
  if (raw === '' || raw == null) return { valid: true, value: null };
  const normalized = typeof raw === 'string' ? raw.replace(',', '.').trim() : raw;
  if (normalized === '') return { valid: true, value: null };
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return { valid: false, value: null };
  return { valid: true, value: Math.round(num * 10) / 10 };
}

function parseOptionalYear(raw) {
  if (raw === '' || raw == null) return { valid: true, value: null };
  const trimmed = String(raw).trim();
  if (!trimmed) return { valid: true, value: null };
  if (!/^\d{4}$/.test(trimmed)) return { valid: false, value: null };
  const year = Number(trimmed);
  const maxYear = new Date().getFullYear() + 2;
  if (year < 2008 || year > maxYear) return { valid: false, value: null };
  return { valid: true, value: year };
}

/** Validates and normalizes user vehicle form input. */
export function validateVehicleInput({
  brand = '',
  model = '',
  year = '',
  connectors = [],
  maxAcKw = '',
  maxDcKw = '',
} = {}) {
  const errors = {};
  const cleanBrand = typeof brand === 'string' ? brand.trim() : '';
  const cleanModel = typeof model === 'string' ? model.trim() : '';

  if (!cleanBrand) errors.brand = 'Indiquez la marque du véhicule.';
  if (!cleanModel) errors.model = 'Indiquez le modèle du véhicule.';

  const normalizedConnectors = Array.isArray(connectors)
    ? [...new Set(connectors.map(normalizeConnectorId).filter((id) => VALID_CONNECTOR_IDS.has(id)))]
    : [];

  if (normalizedConnectors.length === 0) {
    errors.connectors = 'Sélectionnez au moins un type de connecteur.';
  }

  const parsedYear = parseOptionalYear(year);
  if (!parsedYear.valid) {
    errors.year = 'Indiquez une année valide (ex. 2024).';
  }

  const parsedAc = parseOptionalPositiveNumber(maxAcKw);
  if (!parsedAc.valid || (parsedAc.value != null && parsedAc.value > 50)) {
    errors.maxAcKw = 'Puissance AC invalide (entre 1 et 50 kW).';
  }

  const parsedDc = parseOptionalPositiveNumber(maxDcKw);
  if (!parsedDc.valid || (parsedDc.value != null && parsedDc.value > 500)) {
    errors.maxDcKw = 'Puissance DC invalide (entre 1 et 500 kW).';
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    errors,
    vehicle: valid
      ? {
          version: VEHICLE_SCHEMA_VERSION,
          brand: cleanBrand,
          model: cleanModel,
          year: parsedYear.value,
          connectors: normalizedConnectors,
          maxAcKw: parsedAc.value,
          maxDcKw: parsedDc.value,
        }
      : null,
  };
}

function getDefaultStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Safely loads and validates the saved vehicle profile from versioned localStorage. */
export function loadVehicleProfile(storage = getDefaultStorage()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(VEHICLE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== VEHICLE_SCHEMA_VERSION) {
      return null;
    }

    const rawConnectors = Array.isArray(parsed.connectors)
      ? parsed.connectors.map(normalizeConnectorId).filter(Boolean)
      : [];
    const hasLegacyAmbiguousGbt = rawConnectors.includes(LEGACY_AMBIGUOUS_GBT);

    if (hasLegacyAmbiguousGbt) {
      // Preserve profile safely without silently expanding ambiguous "GB/T" into AC or DC.
      const confirmedConnectors = [...new Set(rawConnectors.filter((id) => VALID_CONNECTOR_IDS.has(id)))];
      const probe = validateVehicleInput({
        ...parsed,
        connectors: confirmedConnectors.length > 0 ? confirmedConnectors : ['Type 2'],
      });
      if (!probe.valid) return null;
      return {
        ...probe.vehicle,
        connectors: confirmedConnectors,
        legacyAmbiguousGbt: true,
      };
    }

    const { valid, vehicle } = validateVehicleInput(parsed);
    return valid ? vehicle : null;
  } catch {
    return null;
  }
}

/** Saves a validated vehicle profile to versioned localStorage. */
export function saveVehicleProfile(input, storage = getDefaultStorage()) {
  const result = validateVehicleInput(input);
  if (!result.valid) return result;
  if (storage) {
    try {
      storage.setItem(VEHICLE_STORAGE_KEY, JSON.stringify(result.vehicle));
    } catch {
      // Storage quota/privacy mode failure: still return validated vehicle for session state
    }
  }
  return result;
}

/** Removes the saved vehicle profile from localStorage. */
export function clearVehicleProfile(storage = getDefaultStorage()) {
  if (!storage) return;
  try {
    storage.removeItem(VEHICLE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Pure connector-compatibility matcher.
 * - Returns null when no vehicle profile is registered.
 * - Never classifies a station with missing connector info as compatible.
 * - Never treats legacy ambiguous "GB/T" as compatible with GB/T AC or GB/T DC.
 */
export function getStationCompatibility(station, vehicle) {
  if (!vehicle) return null;

  const vehicleConnectors = Array.isArray(vehicle.connectors)
    ? vehicle.connectors.map(normalizeConnectorId).filter((id) => VALID_CONNECTOR_IDS.has(id))
    : [];

  if (vehicleConnectors.length === 0) {
    if (vehicle.legacyAmbiguousGbt) {
      return {
        status: COMPATIBILITY_STATUS.UNKNOWN,
        label: 'Compatibilité inconnue',
        matchedConnectors: [],
      };
    }
    return null;
  }

  const stationConnectors = Array.isArray(station?.connectors)
    ? station.connectors.map(normalizeConnectorId).filter(Boolean)
    : [];

  if (stationConnectors.length === 0) {
    return {
      status: COMPATIBILITY_STATUS.UNKNOWN,
      label: 'Compatibilité inconnue',
      matchedConnectors: [],
    };
  }

  const vehicleSet = new Set(vehicleConnectors);
  const matchedConnectors = [...new Set(stationConnectors.filter((c) => vehicleSet.has(c)))];

  if (matchedConnectors.length > 0) {
    return {
      status: COMPATIBILITY_STATUS.COMPATIBLE,
      label: 'Compatible',
      matchedConnectors,
    };
  }

  return {
    status: COMPATIBILITY_STATUS.INCOMPATIBLE,
    label: 'Non compatible',
    matchedConnectors: [],
  };
}

/**
 * Partitions a station list into the three explicit compatibility buckets for a vehicle.
 * Reuses precomputed `station.compatibility` when present to avoid duplicate matching work.
 */
export function partitionStationsByCompatibility(stations, vehicle) {
  const compatible = [];
  const unknown = [];
  const incompatible = [];

  if (!vehicle || !Array.isArray(stations) || stations.length === 0) {
    return { compatible, unknown, incompatible };
  }

  for (let i = 0; i < stations.length; i += 1) {
    const station = stations[i];
    const result = station?.compatibility ?? getStationCompatibility(station, vehicle);
    if (result?.status === COMPATIBILITY_STATUS.COMPATIBLE) {
      compatible.push(station);
    } else if (result?.status === COMPATIBILITY_STATUS.INCOMPATIBLE) {
      incompatible.push(station);
    } else {
      unknown.push(station);
    }
  }

  return { compatible, unknown, incompatible };
}
