import { supabase } from '../lib/supabase.js';

const TRACK_ENDPOINT = '/api/track';
const VISITOR_ID_KEY = 'patitas_vid_v1';
const SESSION_ID_KEY = 'patitas_sid_v1';
const SESSION_TS_KEY = 'patitas_sts_v1';
const SESSION_RETURNING_KEY = 'patitas_sret_v1';
const ATTRIBUTION_KEY = 'patitas_attr_v1';
const IGNORE_DEVICE_KEY = 'patitas_analytics_ignore_device';
const TRACKED_ORDERS_KEY = 'patitas_tracked_orders_v1';
const MARKETING_CONFIG_CACHE_KEY = 'patitas_marketing_cfg_v1';
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutos
const CONFIG_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos

export const DEFAULT_MARKETING_CONFIG = {
  meta_pixel_id: '',
  meta_pixel_enabled: false,
  retention_days: 180,
};

let metaPixelInitializedId = null;
let metaPixelInitPromise = null;
let pendingMetaCalls = [];
let lastPageViewSignature = '';
let lastPageViewTs = 0;

function safeGetStorage(storage, key) {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSetStorage(storage, key, value) {
  try {
    storage?.setItem(key, value);
  } catch {
    // WebView privado o cuotas de almacenamiento
  }
}

function generateRandomId(prefix) {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
    }
  } catch {
    // fallback
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function isAnalyticsDeviceIgnored() {
  if (typeof window === 'undefined') return false;
  return safeGetStorage(window.localStorage, IGNORE_DEVICE_KEY) === 'true';
}

export function setAnalyticsDeviceIgnored(ignored) {
  if (typeof window === 'undefined') return;
  if (ignored) {
    safeSetStorage(window.localStorage, IGNORE_DEVICE_KEY, 'true');
  } else {
    try {
      window.localStorage.removeItem(IGNORE_DEVICE_KEY);
    } catch {
      // ignore
    }
  }
}

function isAdminSessionActive() {
  if (typeof window === 'undefined') return false;
  try {
    const raw =
      safeGetStorage(window.localStorage, 'patitas_user') ||
      safeGetStorage(window.localStorage, 'patitas_pwa_session');
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.role === 'admin';
  } catch {
    return false;
  }
}

function shouldSkipTracking(pathname = '') {
  if (typeof window === 'undefined') return true;
  const path = String(pathname || window.location?.pathname || '/');
  if (path.startsWith('/admin') || path.startsWith('/login')) return true;
  if (isAnalyticsDeviceIgnored()) return true;
  if (isAdminSessionActive()) return true;
  return false;
}

export function resolveSurfaceFromPath(pathname = '/') {
  const path = String(pathname || '/').toLowerCase();
  if (path === '/catalogo' || path.startsWith('/catalogo/')) return 'catalogo';
  if (path === '/despacho/frutillar' || path.startsWith('/despacho/frutillar/')) return 'landing_frutillar';
  if (path === '/tarjeta' || path.startsWith('/tarjeta/')) return 'tarjeta_nfc';
  return 'web';
}

export function resolvePetTypeFromLocation(pathname = '/', search = '') {
  const path = String(pathname || '/').toLowerCase();
  if (path === '/perros' || path.startsWith('/perros/')) return 'perros';
  if (path === '/gatos' || path.startsWith('/gatos/')) return 'gatos';

  try {
    const params = new URLSearchParams(search || '');
    const pet = (params.get('pet') || params.get('especie') || '').toLowerCase().trim();
    if (pet === 'perros' || pet === 'perro') return 'perros';
    if (pet === 'gatos' || pet === 'gato') return 'gatos';
  } catch {
    // ignore
  }
  return null;
}

export function normalizePetType(val) {
  const s = String(val || '').toLowerCase().trim();
  if (s === 'perros' || s === 'perro' || s === 'dog' || s === 'dogs') return 'perros';
  if (s === 'gatos' || s === 'gato' || s === 'cat' || s === 'cats') return 'gatos';
  return null;
}

export function resolveChannelAndUtms({ pathname = '/', search = '', referrer = '', userAgent = '' } = {}) {
  const params = new URLSearchParams(search || '');
  const utm_source = (params.get('utm_source') || params.get('src') || '').trim().toLowerCase() || null;
  const utm_medium = (params.get('utm_medium') || '').trim().toLowerCase() || null;
  const utm_campaign = (params.get('utm_campaign') || '').trim().toLowerCase() || null;
  const utm_content = (params.get('utm_content') || '').trim().toLowerCase() || null;

  let referrer_host = null;
  if (referrer) {
    try {
      const host = new URL(referrer).hostname.replace(/^www\./i, '').toLowerCase();
      if (host && !host.includes('patitas-delsur.cl') && !host.includes('localhost')) {
        referrer_host = host;
      }
    } catch {
      // ignore invalid referrer
    }
  }

  let channel = 'directo';

  if (String(pathname || '').toLowerCase().startsWith('/tarjeta')) {
    channel = 'tarjeta_nfc';
  } else if (
    (utm_source && (utm_source === 'ig' || utm_source.includes('instagram'))) ||
    (referrer_host && referrer_host.includes('instagram.com')) ||
    /instagram/i.test(userAgent)
  ) {
    channel = 'instagram';
  } else if (
    (utm_source && (utm_source === 'wa' || utm_source.includes('whatsapp'))) ||
    (referrer_host && (referrer_host.includes('whatsapp.com') || referrer_host.includes('wa.me'))) ||
    /whatsapp/i.test(userAgent)
  ) {
    channel = 'whatsapp';
  } else if (
    (utm_source && (utm_source === 'fb' || utm_source.includes('facebook') || utm_source.includes('meta'))) ||
    (referrer_host && (referrer_host.includes('facebook.com') || referrer_host.includes('fb.com'))) ||
    /fban|fbav|fb_iab/i.test(userAgent)
  ) {
    channel = 'facebook';
  } else if (
    (utm_source && utm_source.includes('tiktok')) ||
    (referrer_host && referrer_host.includes('tiktok.com')) ||
    /tiktok|bytedancewebview/i.test(userAgent)
  ) {
    channel = 'tiktok';
  } else if (
    (utm_source && utm_source.includes('google')) ||
    (referrer_host && referrer_host.includes('google.'))
  ) {
    channel = 'google';
  } else if (utm_source && (utm_source.includes('qr') || utm_source.includes('nfc') || utm_source.includes('volante'))) {
    channel = 'tarjeta_nfc';
  } else if (referrer_host || utm_source) {
    channel = 'referido';
  }

  return {
    channel,
    referrer_host,
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
  };
}

function getOrCreateIdentity() {
  if (typeof window === 'undefined') {
    return { visitorId: 'ssr_vid', sessionId: 'ssr_sid', isReturning: false };
  }

  let visitorId = safeGetStorage(window.localStorage, VISITOR_ID_KEY);
  const hadVisitorBefore = Boolean(visitorId);
  if (!visitorId) {
    visitorId = generateRandomId('v');
    safeSetStorage(window.localStorage, VISITOR_ID_KEY, visitorId);
  }

  const now = Date.now();
  let sessionId = safeGetStorage(window.sessionStorage, SESSION_ID_KEY);
  const lastTs = Number(safeGetStorage(window.sessionStorage, SESSION_TS_KEY) || 0);
  const sessionExpired = !sessionId || !lastTs || now - lastTs > SESSION_TTL_MS;

  let isReturning = safeGetStorage(window.sessionStorage, SESSION_RETURNING_KEY) === 'true';
  if (sessionExpired) {
    sessionId = generateRandomId('s');
    isReturning = hadVisitorBefore;
    safeSetStorage(window.sessionStorage, SESSION_ID_KEY, sessionId);
    safeSetStorage(window.sessionStorage, SESSION_RETURNING_KEY, String(isReturning));
  }
  safeSetStorage(window.sessionStorage, SESSION_TS_KEY, String(now));

  return { visitorId, sessionId, isReturning };
}

function getOrUpdateSessionAttribution(pathname, search) {
  if (typeof window === 'undefined') {
    return {
      channel: 'directo',
      referrer_host: null,
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_content: null,
    };
  }

  const detected = resolveChannelAndUtms({
    pathname,
    search,
    referrer: document.referrer || '',
    userAgent: navigator.userAgent || '',
  });

  let stored = null;
  try {
    const raw = safeGetStorage(window.sessionStorage, ATTRIBUTION_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = null;
  }

  // Si llegan UTMs explícitos o un canal no directo nuevo cuando el anterior era directo, actualizamos atribución
  const hasExplicitUtm = Boolean(detected.utm_source || detected.utm_campaign || detected.utm_medium);
  if (!stored || hasExplicitUtm || (stored.channel === 'directo' && detected.channel !== 'directo')) {
    const merged = {
      channel: detected.channel || stored?.channel || 'directo',
      referrer_host: detected.referrer_host || stored?.referrer_host || null,
      utm_source: detected.utm_source || stored?.utm_source || null,
      utm_medium: detected.utm_medium || stored?.utm_medium || null,
      utm_campaign: detected.utm_campaign || stored?.utm_campaign || null,
      utm_content: detected.utm_content || stored?.utm_content || null,
    };
    safeSetStorage(window.sessionStorage, ATTRIBUTION_KEY, JSON.stringify(merged));
    return merged;
  }

  return stored;
}

function sendEventToBackend(payload) {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const queued = navigator.sendBeacon(TRACK_ENDPOINT, blob);
      if (queued) return;
    }
    fetch(TRACK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Nunca interrumpir la experiencia del usuario
  }
}

// =========================================================================
// CAPA 2: META PIXEL (CARGA DIFERIDA + CONFIGURABLE DESDE /ADMIN O VERCEL)
// =========================================================================
function isValidPixelId(id) {
  return /^\d{8,20}$/.test(String(id || '').trim());
}

function injectMetaPixelScript(pixelId) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!isValidPixelId(pixelId)) return;
  if (metaPixelInitializedId === pixelId) return;

  if (!window.fbq) {
    const fbqFn = function (...args) {
      if (fbqFn.callMethod) {
        fbqFn.callMethod.apply(fbqFn, args);
      } else {
        fbqFn.queue.push(args);
      }
    };
    fbqFn.push = fbqFn;
    fbqFn.loaded = true;
    fbqFn.version = '2.0';
    fbqFn.queue = [];
    window.fbq = fbqFn;
    if (!window._fbq) window._fbq = fbqFn;

    const existingScript = document.getElementById('patitas-meta-pixel-sdk');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'patitas-meta-pixel-sdk';
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const firstScript = document.getElementsByTagName('script')[0];
      if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    }
  }

  window.fbq('init', pixelId);
  metaPixelInitializedId = pixelId;

  // Vaciar cola de eventos generados mientras cargaba la configuración
  if (pendingMetaCalls.length > 0) {
    const queued = [...pendingMetaCalls];
    pendingMetaCalls = [];
    queued.forEach(({ method, eventName, params, options }) => {
      try {
        if (options) {
          window.fbq(method, eventName, params || {}, options);
        } else if (params) {
          window.fbq(method, eventName, params);
        } else {
          window.fbq(method, eventName);
        }
      } catch {
        // ignore
      }
    });
  }
}

function dispatchMetaEvent(method, eventName, params = null, options = null) {
  if (typeof window === 'undefined') return;
  if (shouldSkipTracking()) return;

  if (metaPixelInitializedId && typeof window.fbq === 'function') {
    try {
      if (options) {
        window.fbq(method, eventName, params || {}, options);
      } else if (params) {
        window.fbq(method, eventName, params);
      } else {
        window.fbq(method, eventName);
      }
    } catch {
      // ignore
    }
    return;
  }

  // Guardar hasta 20 eventos si el init sigue en curso
  if (metaPixelInitPromise && pendingMetaCalls.length < 20) {
    pendingMetaCalls.push({ method, eventName, params, options });
  }
}

export async function initMetaPixel() {
  if (typeof window === 'undefined') return null;
  if (shouldSkipTracking()) return null;
  if (metaPixelInitializedId) return metaPixelInitializedId;
  if (metaPixelInitPromise) return metaPixelInitPromise;

  metaPixelInitPromise = (async () => {
    try {
      // 1. Revisar cache de sesión para evitar hits repetidos a Supabase
      const cachedRaw = safeGetStorage(window.sessionStorage, MARKETING_CONFIG_CACHE_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          if (cached && Date.now() - Number(cached.ts || 0) < CONFIG_CACHE_TTL_MS) {
            const envId = String(import.meta.env?.VITE_META_PIXEL_ID || '').trim();
            const chosenId =
              cached.meta_pixel_enabled && isValidPixelId(cached.meta_pixel_id)
                ? String(cached.meta_pixel_id).trim()
                : isValidPixelId(envId)
                  ? envId
                  : '';
            if (chosenId) {
              injectMetaPixelScript(chosenId);
              return chosenId;
            }
            pendingMetaCalls = [];
            return null;
          }
        } catch {
          // ignore cache error
        }
      }

      // 2. Consultar store_settings (marketing_config)
      let config = { ...DEFAULT_MARKETING_CONFIG };
      const { data, error } = await supabase
        .from('store_settings')
        .select('value')
        .eq('key', 'marketing_config')
        .maybeSingle();

      if (!error && data?.value && typeof data.value === 'object') {
        config = { ...DEFAULT_MARKETING_CONFIG, ...data.value };
      }

      safeSetStorage(
        window.sessionStorage,
        MARKETING_CONFIG_CACHE_KEY,
        JSON.stringify({ ...config, ts: Date.now() })
      );

      const envId = String(import.meta.env?.VITE_META_PIXEL_ID || '').trim();
      const pixelId =
        config.meta_pixel_enabled && isValidPixelId(config.meta_pixel_id)
          ? String(config.meta_pixel_id).trim()
          : isValidPixelId(envId)
            ? envId
            : '';

      if (pixelId) {
        injectMetaPixelScript(pixelId);
        return pixelId;
      }

      pendingMetaCalls = [];
      return null;
    } catch {
      pendingMetaCalls = [];
      return null;
    } finally {
      metaPixelInitPromise = null;
    }
  })();

  return metaPixelInitPromise;
}

// =========================================================================
// DISPARADOR BASE (CAPA 1 + ENRIQUECIMIENTO DE SESIÓN)
// =========================================================================
function emitAnalyticsEvent(eventName, fields = {}) {
  if (typeof window === 'undefined') return;
  const pathname = fields.path || window.location?.pathname || '/';
  const search = window.location?.search || '';

  if (shouldSkipTracking(pathname)) return;

  const { visitorId, sessionId, isReturning } = getOrCreateIdentity();
  const attribution = getOrUpdateSessionAttribution(pathname, search);
  const surface = fields.surface || resolveSurfaceFromPath(pathname);
  const inferredPet = normalizePetType(fields.pet_type) || resolvePetTypeFromLocation(pathname, search);

  const payload = {
    session_id: sessionId,
    visitor_id: visitorId,
    is_returning: isReturning,
    event_name: eventName,
    surface,
    path: pathname,
    page_title: typeof document !== 'undefined' ? document.title : null,
    channel: attribution.channel,
    referrer_host: attribution.referrer_host,
    utm_source: attribution.utm_source,
    utm_medium: attribution.utm_medium,
    utm_campaign: attribution.utm_campaign,
    utm_content: attribution.utm_content,
    viewport_width: typeof window !== 'undefined' ? window.innerWidth : null,
    pet_type: inferredPet,
    product_id: fields.product_id || null,
    product_name: fields.product_name || null,
    product_brand: fields.product_brand || null,
    product_category: fields.product_category || null,
    search_query: fields.search_query || null,
    search_results_count:
      fields.search_results_count !== undefined ? fields.search_results_count : null,
    order_id: fields.order_id || null,
    value_clp: fields.value_clp !== undefined ? fields.value_clp : null,
    ...(fields.latitude !== undefined ? { latitude: fields.latitude } : {}),
    ...(fields.longitude !== undefined ? { longitude: fields.longitude } : {}),
    ...(fields.sector !== undefined ? { sector: fields.sector } : {}),
    ...(fields.city !== undefined ? { city: fields.city } : {}),
    ...(fields.location_source !== undefined ? { location_source: fields.location_source } : {}),
    ...(fields.in_coverage !== undefined ? { in_coverage: fields.in_coverage } : {}),
    metadata: fields.metadata || {},
  };

  sendEventToBackend(payload);
}

const VERIFIED_SECTOR_KEY = 'patitas_verified_sector_v1';

export function getSavedVerifiedSector() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = safeGetStorage(window.localStorage, VERIFIED_SECTOR_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.sector) return parsed;
  } catch {
    // ignore
  }
  return null;
}

export function saveVerifiedSector(data) {
  if (typeof window === 'undefined' || !data?.sector) return;
  safeSetStorage(
    window.localStorage,
    VERIFIED_SECTOR_KEY,
    JSON.stringify({
      sector: data.sector,
      commune: data.commune || data.city || '',
      inCoverage: Boolean(data.inCoverage),
      distanceKm: data.distanceKm ?? null,
      locationSource: data.locationSource || 'manual_sector',
      updatedAt: Date.now(),
    })
  );
}

export function trackLocationCheck({
  sector,
  city = '',
  latitude = null,
  longitude = null,
  locationSource = 'manual_sector',
  inCoverage = true,
  distanceKm = null,
  petType = null,
} = {}) {
  if (!sector) return;
  const normalizedPet = normalizePetType(petType);

  saveVerifiedSector({
    sector,
    commune: city,
    inCoverage,
    distanceKm,
    locationSource,
  });

  emitAnalyticsEvent('location_check', {
    pet_type: normalizedPet,
    sector,
    city: city || sector,
    latitude,
    longitude,
    location_source: locationSource === 'gps' ? 'gps' : 'manual_sector',
    in_coverage: Boolean(inCoverage),
    metadata: {
      distance_km: distanceKm !== null && distanceKm !== undefined ? String(distanceKm) : null,
      source: locationSource,
    },
  });

  dispatchMetaEvent('trackCustom', 'CheckCoverage', {
    sector,
    city: city || sector,
    in_coverage: Boolean(inCoverage),
    content_category: normalizedPet || 'general',
  });
}

// =========================================================================
// API PÚBLICA DE TRACKING PARA LA TIENDA Y EL CATÁLOGO
// =========================================================================
export function trackPageView(pathname, search = '') {
  if (typeof window === 'undefined') return;
  const path = pathname || window.location?.pathname || '/';
  if (shouldSkipTracking(path)) return;

  const signature = `${path}${search || ''}`;
  const now = Date.now();
  if (signature === lastPageViewSignature && now - lastPageViewTs < 2000) {
    return;
  }
  lastPageViewSignature = signature;
  lastPageViewTs = now;

  const petType = resolvePetTypeFromLocation(path, search);
  emitAnalyticsEvent('page_view', {
    path,
    pet_type: petType,
    metadata: search ? { query: search.slice(0, 140) } : {},
  });

  dispatchMetaEvent('track', 'PageView');
}

export function trackSelectSpecies(petType, surface = 'catalogo') {
  const normalized = normalizePetType(petType);
  if (!normalized) return;

  emitAnalyticsEvent('select_species', {
    surface,
    pet_type: normalized,
    metadata: { selected_species: normalized },
  });

  dispatchMetaEvent('trackCustom', 'SelectSpecies', {
    content_category: normalized,
    surface,
  });
}

export function trackViewProduct(product, viewContext = 'product_page') {
  if (!product) return;
  const petType = normalizePetType(product.petType || product.pet_type);
  const productId = String(product.productId || product.id || product.sku || '').trim();
  const price = Number(product.price || product.variants?.[0]?.price || 0);

  emitAnalyticsEvent('view_product', {
    pet_type: petType,
    product_id: productId || null,
    product_name: product.name || null,
    product_brand: product.brand || null,
    product_category: product.category || null,
    value_clp: Number.isFinite(price) && price > 0 ? price : null,
    metadata: { view_context: viewContext },
  });

  dispatchMetaEvent('track', 'ViewContent', {
    content_ids: productId ? [productId] : [],
    content_name: product.name || 'Producto',
    content_category: petType || product.category || 'mascotas',
    content_type: 'product',
    value: Number.isFinite(price) ? price : 0,
    currency: 'CLP',
  });
}

export function trackSearch(query, resultsCount = 0, petType = null, surface = null) {
  const cleanQuery = String(query || '').trim();
  if (cleanQuery.length < 2) return;
  const normalizedPet = normalizePetType(petType);

  emitAnalyticsEvent('search', {
    surface: surface || undefined,
    pet_type: normalizedPet,
    search_query: cleanQuery,
    search_results_count: Number.isFinite(Number(resultsCount)) ? Number(resultsCount) : 0,
  });

  dispatchMetaEvent('track', 'Search', {
    search_string: cleanQuery,
    content_category: normalizedPet || 'todos',
  });
}

export function trackAddToCart(product, weight = '', quantity = 1, unitPrice = 0) {
  if (!product) return;
  const petType = normalizePetType(product.petType || product.pet_type);
  const productId = String(product.productId || product.id || product.sku || '').trim();
  const qty = Math.max(1, Number(quantity) || 1);
  const lineValue = Math.round((Number(unitPrice) || Number(product.price) || 0) * qty);

  emitAnalyticsEvent('add_to_cart', {
    pet_type: petType,
    product_id: productId || null,
    product_name: product.name || null,
    product_brand: product.brand || null,
    product_category: product.category || null,
    value_clp: lineValue > 0 ? lineValue : null,
    metadata: { weight: weight || null, quantity: qty },
  });

  dispatchMetaEvent('track', 'AddToCart', {
    content_ids: productId ? [productId] : [],
    content_name: product.name || 'Producto',
    content_category: petType || product.category || 'mascotas',
    content_type: 'product',
    value: lineValue,
    currency: 'CLP',
  });
}

export function trackWhatsAppClick(source = 'floating_button', petType = null) {
  const normalizedPet = normalizePetType(petType);

  emitAnalyticsEvent('whatsapp_click', {
    pet_type: normalizedPet,
    metadata: { source },
  });

  dispatchMetaEvent('track', 'Contact', {
    content_name: source,
    content_category: normalizedPet || 'general',
  });
}

function getDominantPetTypeFromItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;
  let dogs = 0;
  let cats = 0;
  items.forEach((item) => {
    const pt = normalizePetType(item?.petType || item?.pet_type);
    const qty = Number(item?.quantity) || 1;
    if (pt === 'perros') dogs += qty;
    else if (pt === 'gatos') cats += qty;
  });
  if (dogs === 0 && cats === 0) return null;
  return dogs >= cats ? 'perros' : 'gatos';
}

export function trackBeginCheckout(cartItems = [], totalValue = 0) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) return;
  const dominantPet = getDominantPetTypeFromItems(cartItems);
  const numItems = cartItems.reduce((acc, item) => acc + (Number(item?.quantity) || 1), 0);
  const contentIds = cartItems
    .map((item) => String(item?.productId || item?.id || '').trim())
    .filter(Boolean);
  const value = Math.round(Number(totalValue) || 0);

  emitAnalyticsEvent('begin_checkout', {
    pet_type: dominantPet,
    value_clp: value > 0 ? value : null,
    metadata: { num_items: numItems, items_count: cartItems.length },
  });

  dispatchMetaEvent('track', 'InitiateCheckout', {
    content_ids: contentIds,
    content_category: dominantPet || 'mascotas',
    content_type: 'product',
    num_items: numItems,
    value,
    currency: 'CLP',
  });
}

export function trackPurchase(orderSummary = {}) {
  const orderId = String(orderSummary?.id || orderSummary?.orderId || '').trim();
  if (!orderId || typeof window === 'undefined') return;

  // Deduplicación estricta por orderId para evitar doble conteo al recargar o volver desde Mercado Pago
  try {
    const rawTracked = safeGetStorage(window.sessionStorage, TRACKED_ORDERS_KEY);
    const trackedList = rawTracked ? JSON.parse(rawTracked) : [];
    if (Array.isArray(trackedList) && trackedList.includes(orderId)) {
      return;
    }
    const nextList = [...(Array.isArray(trackedList) ? trackedList.slice(-20) : []), orderId];
    safeSetStorage(window.sessionStorage, TRACKED_ORDERS_KEY, JSON.stringify(nextList));
  } catch {
    // continue safely
  }

  const items = Array.isArray(orderSummary.items) ? orderSummary.items : [];
  const dominantPet = getDominantPetTypeFromItems(items);
  const numItems = items.reduce((acc, item) => acc + (Number(item?.quantity) || 1), 0) || orderSummary.itemsCount || 1;
  const contentIds = items
    .map((item) => String(item?.productId || item?.id || '').trim())
    .filter(Boolean);
  const totalValue = Math.round(Number(orderSummary.total) || 0);

  emitAnalyticsEvent('purchase', {
    pet_type: dominantPet,
    order_id: orderId,
    value_clp: totalValue > 0 ? totalValue : null,
    metadata: {
      payment_method: orderSummary.paymentMethod || null,
      city: orderSummary.city || null,
      num_items: numItems,
    },
  });

  dispatchMetaEvent(
    'track',
    'Purchase',
    {
      content_ids: contentIds,
      content_category: dominantPet || 'mascotas',
      content_type: 'product',
      num_items: numItems,
      value: totalValue,
      currency: 'CLP',
    },
    { eventID: orderId }
  );
}

// =========================================================================
// FUNCIONES DE LECTURA Y CONFIGURACIÓN PARA EL PANEL /ADMIN
// =========================================================================
export async function getSiteAnalyticsSummary({
  startDate,
  endDate,
  surface = 'all',
  petType = 'all',
} = {}) {
  const pStart = startDate instanceof Date ? startDate.toISOString() : startDate;
  const pEnd = endDate instanceof Date ? endDate.toISOString() : endDate;

  const { data, error } = await supabase.rpc('get_site_analytics_summary', {
    p_start: pStart,
    p_end: pEnd,
    p_surface: surface || 'all',
    p_pet_type: petType || 'all',
  });

  if (error) {
    throw error;
  }
  return data;
}

export async function getTodaySiteVisitsCount() {
  try {
    const { data, error } = await supabase.rpc('get_today_site_visits_count');
    if (error) return 0;
    return Number(data) || 0;
  } catch {
    return 0;
  }
}

export async function getMarketingConfig() {
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', 'marketing_config')
      .maybeSingle();

    if (error || !data?.value) {
      return { ...DEFAULT_MARKETING_CONFIG };
    }
    return {
      ...DEFAULT_MARKETING_CONFIG,
      ...data.value,
    };
  } catch {
    return { ...DEFAULT_MARKETING_CONFIG };
  }
}

export async function saveMarketingConfig(config = {}) {
  const cleanPixelId = String(config.meta_pixel_id || '').replace(/\D/g, '').slice(0, 20);
  const payload = {
    meta_pixel_id: cleanPixelId,
    meta_pixel_enabled: Boolean(config.meta_pixel_enabled && isValidPixelId(cleanPixelId)),
    retention_days: Math.max(30, Math.min(730, Number(config.retention_days) || 180)),
  };

  const { error } = await supabase.from('store_settings').upsert(
    {
      key: 'marketing_config',
      value: payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );

  if (error) throw error;

  // Limpiar caché de sesión local para reflejar cambios de inmediato
  try {
    window.sessionStorage.removeItem(MARKETING_CONFIG_CACHE_KEY);
  } catch {
    // ignore
  }

  return payload;
}

export async function purgeOldAnalyticsEvents(days = 180) {
  const { data, error } = await supabase.rpc('purge_old_site_analytics', {
    p_days: Math.max(30, Number(days) || 180),
  });
  if (error) throw error;
  return Number(data) || 0;
}
