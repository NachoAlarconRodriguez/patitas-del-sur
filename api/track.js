import { createClient } from '@supabase/supabase-js';
import { normalizeSpeciesId } from '../src/config/speciesConfig.js';

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  'https://onouflypoewijovavkec.supabase.co';

const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ub3VmbHlwb2V3aWpvdmF2a2VjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzOTA5MzksImV4cCI6MjEwNzk2NjkzOX0.CgguuTDxIPqNYHQePsivaDMowZo6nkdmD24J1LzZ8mQ';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const ALLOWED_EVENTS = new Set([
  'page_view',
  'select_species',
  'view_product',
  'search',
  'add_to_cart',
  'whatsapp_click',
  'begin_checkout',
  'purchase',
  'location_check',
]);

const ALLOWED_LOCATION_SOURCES = new Set(['ip', 'gps', 'manual_sector']);

const ALLOWED_SURFACES = new Set(['web', 'catalogo', 'landing_frutillar', 'tarjeta_nfc']);
const ALLOWED_CHANNELS = new Set([
  'instagram',
  'facebook',
  'whatsapp',
  'google',
  'tiktok',
  'tarjeta_nfc',
  'directo',
  'referido',
]);

const BOT_UA_REGEX =
  /(^whatsapp\/|bot|crawler|spider|slurp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|pinterest|googleother|google-inspectiontool|google-extended|oai-searchbot|chatgpt-user|gptbot|perplexitybot|claudebot|claude-user|anthropic-ai|applebot|amazonbot|bingpreview|duckduckbot|yandexbot|headlesschrome|lighthouse|pagespeed|pingdom|uptimerobot|curl\/|wget\/|python-requests|postmanruntime)/i;

const CHILE_REGION_MAP = {
  LL: 'Región de Los Lagos',
  LR: 'Región de Los Ríos',
  AR: 'La Araucanía',
  BI: 'Biobío',
  RM: 'Región Metropolitana',
  VS: 'Valparaíso',
  AI: 'Aysén',
  MA: 'Magallanes',
  ML: 'Maule',
  LI: "O'Higgins",
  NB: 'Ñuble',
  CO: 'Coquimbo',
  AT: 'Atacama',
  AN: 'Antofagasta',
  TA: 'Tarapacá',
  AP: 'Arica y Parinacota',
};

function cleanString(value, maxLen = 160) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s) return null;
  return s.slice(0, maxLen);
}

function parseCoordinate(value, min, max) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return Math.round(num * 100000) / 100000;
}

function safeDecodeHeader(value) {
  const raw = cleanString(value, 120);
  if (!raw) return null;
  try {
    return decodeURIComponent(raw).trim() || null;
  } catch {
    return raw;
  }
}

export function isBotUserAgent(ua = '') {
  const str = String(ua || '').trim();
  if (!str) return true;
  return BOT_UA_REGEX.test(str);
}

export function parseUserAgentDetails(ua = '', viewportWidth = null) {
  const str = String(ua || '');
  const lower = str.toLowerCase();

  // Detección de navegadores In-App (WebViews de redes sociales)
  let inAppBrowser = null;
  if (/instagram/i.test(str)) {
    inAppBrowser = 'instagram';
  } else if (/fban|fbav|fb_iab|fbios/i.test(str)) {
    inAppBrowser = 'facebook';
  } else if (/whatsapp/i.test(str)) {
    inAppBrowser = 'whatsapp';
  } else if (/tiktok|musical_ly|bytedancewebview/i.test(str)) {
    inAppBrowser = 'tiktok';
  }

  // Detección de Sistema Operativo
  let osName = 'Otro';
  if (/iphone|ipad|ipod/i.test(str) || (/macintosh/i.test(str) && /mobile/i.test(str))) {
    osName = 'iOS';
  } else if (/android/i.test(str)) {
    osName = 'Android';
  } else if (/mac os x|macintosh/i.test(str)) {
    osName = 'macOS';
  } else if (/windows/i.test(str)) {
    osName = 'Windows';
  } else if (/linux|x11|cros/i.test(str)) {
    osName = 'Linux';
  }

  // Detección de Tipo de Dispositivo
  let deviceType = 'desktop';
  const vw = Number(viewportWidth);
  if (/ipad|tablet|playbook|silk/i.test(str) || (/android/i.test(str) && !/mobile/i.test(str))) {
    deviceType = 'tablet';
  } else if (
    /iphone|ipod|android.*mobile|windows phone|blackberry|opera mini|iemobile/i.test(str) ||
    inAppBrowser !== null
  ) {
    deviceType = 'mobile';
  } else if (Number.isFinite(vw) && vw > 0) {
    if (vw < 768) deviceType = 'mobile';
    else if (vw < 1024) deviceType = 'tablet';
  }

  // Detección de Navegador
  let browserName = 'Otro';
  if (inAppBrowser === 'instagram') browserName = 'Instagram In-App';
  else if (inAppBrowser === 'facebook') browserName = 'Facebook In-App';
  else if (inAppBrowser === 'whatsapp') browserName = 'WhatsApp In-App';
  else if (inAppBrowser === 'tiktok') browserName = 'TikTok In-App';
  else if (/edg|edga|edgios/i.test(str)) browserName = 'Edge';
  else if (/opr\/|opera/i.test(str)) browserName = 'Opera';
  else if (/firefox|fxios/i.test(str)) browserName = 'Firefox';
  else if (/crios|chrome/i.test(str) && !/edg/i.test(str)) browserName = 'Chrome';
  else if (/safari/i.test(str) && !/chrome|crios|android/i.test(lower)) browserName = 'Safari';

  return {
    device_type: deviceType,
    os_name: osName,
    browser_name: browserName,
    in_app_browser: inAppBrowser,
  };
}

export function extractVercelGeo(headers = {}) {
  const countryCode = cleanString(headers['x-vercel-ip-country'], 8)?.toUpperCase() || null;
  const rawRegion = safeDecodeHeader(headers['x-vercel-ip-country-region']);
  const city = safeDecodeHeader(headers['x-vercel-ip-city']);
  const latitude = parseCoordinate(headers['x-vercel-ip-latitude'], -90, 90);
  const longitude = parseCoordinate(headers['x-vercel-ip-longitude'], -180, 180);

  let region = rawRegion;
  if (countryCode === 'CL' && rawRegion && CHILE_REGION_MAP[rawRegion.toUpperCase()]) {
    region = CHILE_REGION_MAP[rawRegion.toUpperCase()];
  }

  return {
    country_code: countryCode,
    region: region || null,
    city: city || null,
    latitude,
    longitude,
  };
}

export function sanitizeEventPayload(body = {}, headers = {}) {
  if (!body || typeof body !== 'object') return null;

  const eventName = cleanString(body.event_name, 40);
  if (!eventName || !ALLOWED_EVENTS.has(eventName)) return null;

  const path = cleanString(body.path, 240) || '/';
  if (path.startsWith('/admin') || path.startsWith('/login')) return null;

  const sessionId = cleanString(body.session_id, 128);
  const visitorId = cleanString(body.visitor_id, 128);
  if (!sessionId || sessionId.length < 6 || !visitorId || visitorId.length < 6) return null;

  const surfaceRaw = cleanString(body.surface, 32) || 'web';
  const surface = ALLOWED_SURFACES.has(surfaceRaw) ? surfaceRaw : 'web';

  const channelRaw = cleanString(body.channel, 32)?.toLowerCase() || 'directo';
  const channel = ALLOWED_CHANNELS.has(channelRaw) ? channelRaw : 'directo';

  const petTypeRaw = cleanString(body.pet_type, 32)?.toLowerCase() || null;
  const normalizedPet = normalizeSpeciesId(petTypeRaw);
  const petType = normalizedPet && normalizedPet !== 'ambos' ? normalizedPet : null;

  const viewportWidth = Number.isFinite(Number(body.viewport_width))
    ? Math.max(0, Math.min(10000, Math.round(Number(body.viewport_width))))
    : null;

  const ua = headers['user-agent'] || body.user_agent || '';
  const uaDetails = parseUserAgentDetails(ua, viewportWidth);
  const geo = extractVercelGeo(headers);

  // Si el navegador es In-App y el canal llegó como directo, enriquecer automáticamente el canal
  let resolvedChannel = channel;
  if (resolvedChannel === 'directo' && uaDetails.in_app_browser) {
    if (ALLOWED_CHANNELS.has(uaDetails.in_app_browser)) {
      resolvedChannel = uaDetails.in_app_browser;
    }
  }

  // Campos geográficos: para location_check aceptar GPS/sector manual validado; para el resto usar IP de Vercel
  const isLocationCheck = eventName === 'location_check';
  const rawLocSource = cleanString(body.location_source, 24)?.toLowerCase();
  const locationSource =
    isLocationCheck && rawLocSource && ALLOWED_LOCATION_SOURCES.has(rawLocSource)
      ? rawLocSource
      : 'ip';

  const clientLat = parseCoordinate(body.latitude, -90, 90);
  const clientLng = parseCoordinate(body.longitude, -180, 180);

  const latitude = isLocationCheck && clientLat !== null ? clientLat : geo.latitude;
  const longitude = isLocationCheck && clientLng !== null ? clientLng : geo.longitude;
  const sector = isLocationCheck ? cleanString(body.sector, 100) : null;
  const resolvedCity =
    isLocationCheck && cleanString(body.city, 100) ? cleanString(body.city, 100) : geo.city;
  const inCoverage =
    isLocationCheck && typeof body.in_coverage === 'boolean' ? body.in_coverage : null;

  const valueNum = Number(body.value_clp);
  const valueClp = Number.isFinite(valueNum) && valueNum >= 0 ? Math.round(valueNum * 100) / 100 : null;

  const resultsNum = Number(body.search_results_count);
  const searchResultsCount =
    body.search_results_count !== null &&
    body.search_results_count !== undefined &&
    Number.isFinite(resultsNum)
      ? Math.max(0, Math.min(10000, Math.round(resultsNum)))
      : null;

  const safeMetadata =
    body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)
      ? JSON.parse(JSON.stringify(body.metadata).slice(0, 2000))
      : {};

  return {
    session_id: sessionId,
    visitor_id: visitorId,
    is_returning: Boolean(body.is_returning),
    event_name: eventName,
    surface,
    path,
    page_title: cleanString(body.page_title, 180),
    channel: resolvedChannel,
    referrer_host: cleanString(body.referrer_host, 120),
    utm_source: cleanString(body.utm_source, 80)?.toLowerCase() || null,
    utm_medium: cleanString(body.utm_medium, 80)?.toLowerCase() || null,
    utm_campaign: cleanString(body.utm_campaign, 120)?.toLowerCase() || null,
    utm_content: cleanString(body.utm_content, 120)?.toLowerCase() || null,
    device_type: uaDetails.device_type,
    os_name: uaDetails.os_name,
    browser_name: uaDetails.browser_name,
    in_app_browser: uaDetails.in_app_browser,
    viewport_width: viewportWidth,
    country_code: geo.country_code,
    region: geo.region,
    city: resolvedCity,
    latitude,
    longitude,
    sector,
    location_source: locationSource,
    in_coverage: inCoverage,
    pet_type: petType,
    product_id: cleanString(body.product_id, 80),
    product_name: cleanString(body.product_name, 160),
    product_brand: cleanString(body.product_brand, 80),
    product_category: cleanString(body.product_category, 80),
    search_query: cleanString(body.search_query, 120),
    search_results_count: searchResultsCount,
    order_id: cleanString(body.order_id, 60),
    value_clp: valueClp,
    metadata: safeMetadata,
  };
}

export default async function handler(req, res) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const ua = req.headers?.['user-agent'] || '';
    if (isBotUserAgent(ua)) {
      return res.status(202).json({ ok: true, ignored: 'bot' });
    }

    let parsedBody = req.body;
    if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON payload' });
      }
    }

    const rawEvents = Array.isArray(parsedBody?.events)
      ? parsedBody.events.slice(0, 10)
      : [parsedBody];

    const sanitizedRows = rawEvents
      .map((item) => sanitizeEventPayload(item, req.headers || {}))
      .filter(Boolean);

    if (sanitizedRows.length === 0) {
      return res.status(202).json({ ok: true, ignored: 'invalid_or_excluded' });
    }

    let { error } = await supabase.from('site_analytics_events').insert(sanitizedRows);

    // Fallback defensivo si todavía no se ha ejecutado la migración 20261215 en Supabase
    if (error && (error.code === '42703' || error.code === 'PGRST204' || /column|schema cache/i.test(error.message || ''))) {
      const legacyRows = sanitizedRows
        .filter((row) => row.event_name !== 'location_check')
        .map(({ latitude: _lat, longitude: _lng, sector: _sec, location_source: _ls, in_coverage: _ic, ...rest }) => rest);
      if (legacyRows.length > 0) {
        const retry = await supabase.from('site_analytics_events').insert(legacyRows);
        error = retry.error;
      } else {
        error = null;
      }
    }

    if (error) {
      console.error('[api/track] Supabase insert error:', error.message);
      return res.status(202).json({ ok: false });
    }

    return res.status(202).json({ ok: true, count: sanitizedRows.length });
  } catch (err) {
    console.error('[api/track] Unexpected error:', err?.message || err);
    return res.status(202).json({ ok: false });
  }
}
