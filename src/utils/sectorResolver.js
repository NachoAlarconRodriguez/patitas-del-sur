import { CENTRAL_HUB, TOWN_COORDINATES } from '../services/googleMapsService.js';

export const DEFAULT_COVERAGE_RADIUS_KM = 9;

// Catálogo unificado de sectores de Frutillar y comunas vecinas de la Cuenca del Lago Llanquihue
export const KNOWN_SECTORS = [
  // Núcleo Frutillar y Parcelaciones cercanas
  {
    id: 'frutillar-alto',
    name: 'Frutillar Alto',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.1232,
    lng: -73.0604,
    keywords: ['frutillar alto', 'carlos richter', 'arturo alessandri', 'carlos sprenger', 'cristino winkler', 'alessandri'],
  },
  {
    id: 'frutillar-bajo',
    name: 'Frutillar Bajo',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.1375,
    lng: -73.0272,
    keywords: ['frutillar bajo', 'philippi', 'costanera', 'teatro del lago', 'muelle'],
  },
  {
    id: 'espacio-frutillar',
    name: 'Loteo Espacio Frutillar / Pantanosa',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.08985,
    lng: -73.08013,
    keywords: ['espacio frutillar', 'loteo espacio', 'pantanosa'],
  },
  {
    id: 'reserva-frutillar',
    name: 'Reserva Frutillar / Los Colonos',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.115,
    lng: -73.075,
    keywords: ['reserva frutillar', 'los colonos', 'condominio reserva'],
  },
  {
    id: 'punta-larga',
    name: 'Punta Larga',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.168,
    lng: -73.012,
    keywords: ['punta larga', 'camino a punta larga'],
  },
  {
    id: 'lagunita-frutillar',
    name: 'Lagunita Frutillar',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.118,
    lng: -73.112,
    keywords: ['lagunita', 'la lagunita'],
  },
  {
    id: 'colonia-la-radio',
    name: 'Colonia La Radio',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.078,
    lng: -73.048,
    keywords: ['colonia la radio', 'la radio'],
  },
  {
    id: 'quilanto',
    name: 'Quilanto',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.095,
    lng: -73.01,
    keywords: ['quilanto'],
  },
  {
    id: 'los-bajos',
    name: 'Los Bajos',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.165,
    lng: -73.062,
    keywords: ['los bajos'],
  },
  {
    id: 'playa-maqui',
    name: 'Playa Maqui',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.084,
    lng: -73.005,
    keywords: ['playa maqui', 'maqui'],
  },
  {
    id: 'parcelas-frutillar',
    name: 'Parcelas Frutillar (Otras)',
    commune: 'Frutillar',
    group: 'frutillar',
    lat: -41.108,
    lng: -73.065,
    keywords: ['parcela', 'parcelas frutillar', 'loteo', 'fundo'],
  },

  // Comunas vecinas (para detectar demanda externa / expansión)
  {
    id: 'llanquihue',
    name: 'Llanquihue',
    commune: 'Llanquihue',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Llanquihue'].lat,
    lng: TOWN_COORDINATES['Llanquihue'].lng,
    keywords: ['llanquihue', 'los pellines', 'colegual', 'loncotoro'],
  },
  {
    id: 'totoral',
    name: 'Totoral',
    commune: 'Llanquihue',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Totoral'].lat,
    lng: TOWN_COORDINATES['Totoral'].lng,
    keywords: ['totoral'],
  },
  {
    id: 'puerto-varas',
    name: 'Puerto Varas',
    commune: 'Puerto Varas',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Puerto Varas'].lat,
    lng: TOWN_COORDINATES['Puerto Varas'].lng,
    keywords: ['puerto varas', 'nueva braunau', 'ensenada', 'gramado'],
  },
  {
    id: 'casma',
    name: 'Casma',
    commune: 'Frutillar',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Casma'].lat,
    lng: TOWN_COORDINATES['Casma'].lng,
    keywords: ['casma'],
  },
  {
    id: 'puerto-octay',
    name: 'Puerto Octay',
    commune: 'Puerto Octay',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Puerto Octay'].lat,
    lng: TOWN_COORDINATES['Puerto Octay'].lng,
    keywords: ['puerto octay', 'octay', 'centinela', 'las cascadas'],
  },
  {
    id: 'fresia',
    name: 'Fresia',
    commune: 'Fresia',
    group: 'vecinas',
    lat: TOWN_COORDINATES['Fresia'].lat,
    lng: TOWN_COORDINATES['Fresia'].lng,
    keywords: ['fresia', 'tegualda'],
  },
  {
    id: 'puerto-montt',
    name: 'Puerto Montt / Alerce',
    commune: 'Puerto Montt',
    group: 'vecinas',
    lat: -41.4693,
    lng: -72.9424,
    keywords: ['puerto montt', 'alerce', 'mirasol', 'cardonal'],
  },
  {
    id: 'osorno',
    name: 'Osorno / Purranque',
    commune: 'Osorno',
    group: 'vecinas',
    lat: -40.5739,
    lng: -73.1335,
    keywords: ['osorno', 'purranque', 'corte alto', 'rio negro'],
  },
];

// Coordenadas de referencia para ciudades principales de Chile (fallback si Vercel no entrega lat/lng)
export const CHILE_CITY_COORDS = {
  frutillar: { lat: -41.1278, lng: -73.0456 },
  'puerto varas': { lat: -41.3195, lng: -72.9854 },
  llanquihue: { lat: -41.2547, lng: -73.0075 },
  'puerto montt': { lat: -41.4693, lng: -72.9424 },
  osorno: { lat: -40.5739, lng: -73.1335 },
  'puerto octay': { lat: -40.9739, lng: -72.8856 },
  fresia: { lat: -41.15, lng: -73.4167 },
  casma: { lat: -41.05, lng: -73.1833 },
  valdivia: { lat: -39.8142, lng: -73.2459 },
  temuco: { lat: -38.7359, lng: -72.5904 },
  concepcion: { lat: -36.8201, lng: -73.0444 },
  santiago: { lat: -33.4489, lng: -70.6693 },
  'viña del mar': { lat: -33.0245, lng: -71.5518 },
  valparaiso: { lat: -33.0472, lng: -71.6127 },
  castro: { lat: -42.4721, lng: -73.7732 },
  ancud: { lat: -41.8682, lng: -73.8287 },
};

function normalizeStr(val) {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Evalúa si un punto GPS (lat, lng) está dentro del radio de cobertura desde CENTRAL_HUB
 * e identifica el sector conocido más cercano.
 */
export function evaluateSectorCoverage(lat, lng, maxRadiusKm = DEFAULT_COVERAGE_RADIUS_KM) {
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) {
    return null;
  }

  const distanceKm = haversineKm(CENTRAL_HUB.lat, CENTRAL_HUB.lng, numLat, numLng);
  const inCoverage = distanceKm <= Number(maxRadiusKm || DEFAULT_COVERAGE_RADIUS_KM);

  let nearest = null;
  let nearestDist = Infinity;
  KNOWN_SECTORS.forEach((sec) => {
    const d = haversineKm(numLat, numLng, sec.lat, sec.lng);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = sec;
    }
  });

  if (nearest && nearestDist <= 18) {
    return {
      sector: nearest.name,
      commune: nearest.commune,
      distanceKm,
      inCoverage,
      lat: numLat,
      lng: numLng,
    };
  }

  return {
    sector: distanceKm <= 35 ? 'Sector Rural Los Lagos' : 'Fuera de la Cuenca Llanquihue',
    commune: distanceKm <= 35 ? 'Región de Los Lagos' : 'Otra comuna',
    distanceKm,
    inCoverage,
    lat: numLat,
    lng: numLng,
  };
}

/**
 * Resuelve sector y coordenadas para un sector elegido manualmente.
 */
export function evaluateManualSector(sectorItem, maxRadiusKm = DEFAULT_COVERAGE_RADIUS_KM) {
  if (!sectorItem) return null;
  const distanceKm = haversineKm(CENTRAL_HUB.lat, CENTRAL_HUB.lng, sectorItem.lat, sectorItem.lng);
  // Todos los sectores marcados como 'frutillar' están garantizados en cobertura o dentro del radio
  const inCoverage =
    sectorItem.group === 'frutillar' || distanceKm <= Number(maxRadiusKm || DEFAULT_COVERAGE_RADIUS_KM);

  return {
    sector: sectorItem.name,
    commune: sectorItem.commune,
    distanceKm,
    inCoverage,
    lat: sectorItem.lat,
    lng: sectorItem.lng,
  };
}

/**
 * Resuelve el sector y coordenadas exactas (o de referencia) de un pedido real de Supabase.
 */
export function resolveOrderSector(order = {}, maxRadiusKm = DEFAULT_COVERAGE_RADIUS_KM) {
  const lat = Number(order.delivery_lat ?? order.deliveryLat);
  const lng = Number(order.delivery_lng ?? order.deliveryLng);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0;

  const haystack = normalizeStr(
    `${order.address || ''} ${order.delivery_zone || order.deliveryZone || ''} ${order.city || ''}`
  );

  // 1. Buscar coincidencia explícita por nombre de sector en dirección/zona
  let matchedByKeyword = null;
  for (const sec of KNOWN_SECTORS) {
    if (sec.keywords.some((kw) => haystack.includes(normalizeStr(kw)))) {
      matchedByKeyword = sec;
      break;
    }
  }

  if (hasCoords) {
    const evalRes = evaluateSectorCoverage(lat, lng, maxRadiusKm);
    return {
      sector: matchedByKeyword?.name || evalRes?.sector || order.city || 'Frutillar',
      commune: matchedByKeyword?.commune || evalRes?.commune || order.city || 'Frutillar',
      lat,
      lng,
      hasExactCoords: true,
      distanceKm: evalRes?.distanceKm ?? null,
      inCoverage: evalRes?.inCoverage ?? true,
    };
  }

  if (matchedByKeyword) {
    const distanceKm = haversineKm(
      CENTRAL_HUB.lat,
      CENTRAL_HUB.lng,
      matchedByKeyword.lat,
      matchedByKeyword.lng
    );
    return {
      sector: matchedByKeyword.name,
      commune: matchedByKeyword.commune,
      lat: matchedByKeyword.lat,
      lng: matchedByKeyword.lng,
      hasExactCoords: false,
      distanceKm,
      inCoverage: matchedByKeyword.group === 'frutillar' || distanceKm <= maxRadiusKm,
    };
  }

  const cleanCity = normalizeStr(order.city);
  const cityCoord = CHILE_CITY_COORDS[cleanCity] || null;
  if (cityCoord) {
    const distanceKm = haversineKm(CENTRAL_HUB.lat, CENTRAL_HUB.lng, cityCoord.lat, cityCoord.lng);
    return {
      sector: order.city || 'Frutillar',
      commune: order.city || 'Frutillar',
      lat: cityCoord.lat,
      lng: cityCoord.lng,
      hasExactCoords: false,
      distanceKm,
      inCoverage: distanceKm <= maxRadiusKm,
    };
  }

  return {
    sector: order.city || 'Frutillar',
    commune: order.city || 'Frutillar',
    lat: CENTRAL_HUB.lat,
    lng: CENTRAL_HUB.lng,
    hasExactCoords: false,
    distanceKm: 0,
    inCoverage: true,
  };
}

/**
 * Resuelve coordenadas de fallback para un punto IP si Vercel solo entregó el nombre de la ciudad.
 */
export function resolveCityFallbackCoords(cityName = '') {
  const norm = normalizeStr(cityName);
  if (!norm) return null;
  if (CHILE_CITY_COORDS[norm]) return CHILE_CITY_COORDS[norm];
  const matchedSector = KNOWN_SECTORS.find(
    (s) => normalizeStr(s.commune) === norm || normalizeStr(s.name) === norm
  );
  if (matchedSector) return { lat: matchedSector.lat, lng: matchedSector.lng };
  return null;
}
