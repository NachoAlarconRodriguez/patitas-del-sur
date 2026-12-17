import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { SPECIES_LIST, getSpeciesBadgeLabel } from '../../config/speciesConfig';
import {
  Users,
  ShoppingCart,
  MessageCircle,
  Sparkles,
  RefreshCw,
  Smartphone,
  Monitor,
  Tablet,
  Search,
  Copy,
  Check,
  Link2,
  Eye,
  EyeOff,
  Flame,
  Filter,
  AlertCircle,
  CheckCircle2,
  Save,
  Trash2,
  Megaphone,
  Layers,
  Clock,
  ShieldCheck,
  ExternalLink,
  Compass,
  Share2,
  LayoutGrid,
} from 'lucide-react';
import AdminDatePicker from '../../components/AdminDatePicker';
import CustomDropdown from '../../components/CustomDropdown';
import TrafficGeoMapCard from './components/TrafficGeoMapCard';
import { DEFAULT_COVERAGE_RADIUS_KM } from '../../utils/sectorResolver';
import {
  getSiteAnalyticsSummary,
  getMarketingConfig,
  saveMarketingConfig,
  purgeOldAnalyticsEvents,
  isAnalyticsDeviceIgnored,
  setAnalyticsDeviceIgnored,
  DEFAULT_MARKETING_CONFIG,
} from '../../services/analyticsService';
import { formatCLP } from '../../utils/formatters';

const DAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DAYS_FULL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const SURFACE_OPTIONS = [
  { id: 'all', label: 'Todo' },
  { id: 'web', label: 'Sitio Web' },
  { id: 'catalogo', label: 'Catálogo Digital' },
  { id: 'landing_frutillar', label: 'Landing Frutillar' },
  { id: 'tarjeta_nfc', label: 'Tarjetas NFC' },
];

const SPECIES_OPTIONS = [
  { id: 'all', label: 'Todas' },
  ...SPECIES_LIST.map((sp) => ({ id: sp.id, label: `${sp.emoji} ${sp.shortLabel || sp.label}` })),
];

const CHANNEL_LABELS = {
  instagram: { label: 'Instagram', color: 'bg-pink-500', soft: 'bg-pink-50 text-pink-700 border-pink-200' },
  facebook: { label: 'Facebook', color: 'bg-blue-600', soft: 'bg-blue-50 text-blue-700 border-blue-200' },
  whatsapp: { label: 'WhatsApp', color: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  google: { label: 'Google', color: 'bg-amber-500', soft: 'bg-amber-50 text-amber-800 border-amber-200' },
  tiktok: { label: 'TikTok', color: 'bg-slate-900', soft: 'bg-slate-100 text-slate-800 border-slate-200' },
  tarjeta_nfc: { label: 'Tarjeta NFC / QR', color: 'bg-violet-500', soft: 'bg-violet-50 text-violet-700 border-violet-200' },
  directo: { label: 'Directo', color: 'bg-slate-500', soft: 'bg-slate-50 text-slate-700 border-slate-200' },
  referido: { label: 'Otros sitios', color: 'bg-cyan-600', soft: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
};

const IN_APP_LABELS = {
  instagram: 'Instagram In-App',
  facebook: 'Facebook In-App',
  whatsapp: 'WhatsApp In-App',
  tiktok: 'TikTok In-App',
  navegador_nativo: 'Navegador nativo (Safari / Chrome)',
};

const UTM_DESTINATIONS = [
  { value: '/catalogo', label: 'Catálogo Digital (Todas las Especies)', desc: '/catalogo · Selector inicial de especie' },
  ...SPECIES_LIST.map((sp) => ({
    value: `/catalogo?pet=${sp.id}`,
    label: `Catálogo Digital · Solo ${sp.label} ${sp.emoji}`,
    desc: `/catalogo?pet=${sp.id} · Filtro directo ${sp.label.toLowerCase()}`,
  })),
  { value: '/', label: 'Inicio Sitio Web', desc: '/ · Portada principal de Patitas del Sur' },
  ...SPECIES_LIST.map((sp) => ({
    value: sp.route,
    label: `Tienda ${sp.label} ${sp.emoji}`,
    desc: `${sp.route} · Categoría web ${sp.label.toLowerCase()}`,
  })),
  { value: '/despacho/frutillar', label: 'Landing Despacho Frutillar', desc: '/despacho/frutillar · Cobertura y ventanas' },
];

const UTM_SOURCES = [
  { value: 'instagram', label: 'Instagram', desc: 'utm_source=instagram' },
  { value: 'facebook', label: 'Facebook', desc: 'utm_source=facebook' },
  { value: 'whatsapp', label: 'WhatsApp', desc: 'utm_source=whatsapp' },
  { value: 'tiktok', label: 'TikTok', desc: 'utm_source=tiktok' },
  { value: 'google', label: 'Google', desc: 'utm_source=google' },
  { value: 'qr_volante', label: 'QR / Volante físico', desc: 'utm_source=qr_volante' },
];

const UTM_MEDIUMS = [
  { value: 'ad', label: 'Anuncio pagado', desc: 'Meta Ads / Google Ads (utm_medium=ad)' },
  { value: 'story', label: 'Historia / Story', desc: 'Link sticker en historias (utm_medium=story)' },
  { value: 'reel', label: 'Reel / Video corto', desc: 'Tráfico orgánico desde reels (utm_medium=reel)' },
  { value: 'bio', label: 'Link en Biografía', desc: 'Perfil principal (utm_medium=bio)' },
  { value: 'post', label: 'Publicación / Carrusel', desc: 'Feed orgánico (utm_medium=post)' },
  { value: 'estado', label: 'Estado / Difusión WhatsApp', desc: 'Listas o estados (utm_medium=estado)' },
  { value: 'qr', label: 'Código QR impreso', desc: 'Volantes, imanes o sacos (utm_medium=qr)' },
];

function getTodayChileISO() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santiago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function addDaysISO(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function getChileDateRangeBounds(period, customStart, customEnd) {
  const todayISO = getTodayChileISO();
  let startISO = todayISO;
  let endISO = todayISO;

  if (period === '7d') {
    startISO = addDaysISO(todayISO, -6);
  } else if (period === '30d') {
    startISO = addDaysISO(todayISO, -29);
  } else if (period === 'month') {
    startISO = `${todayISO.slice(0, 7)}-01`;
  } else if (period === 'custom') {
    startISO = customStart || addDaysISO(todayISO, -6);
    endISO = customEnd || todayISO;
    if (startISO > endISO) {
      const tmp = startISO;
      startISO = endISO;
      endISO = tmp;
    }
  }

  // Usar offset Chile (-03:00 en horario de verano / margen amplio de 1h seguro en ambos extremos)
  const start = new Date(`${startISO}T00:00:00-03:00`);
  const end = new Date(`${endISO}T23:59:59-03:00`);
  return { start, end, startISO, endISO };
}

function formatHourRange(hour) {
  if (hour === null || hour === undefined || Number.isNaN(Number(hour))) return '—';
  const h = Number(hour);
  const next = (h + 1) % 24;
  return `${String(h).padStart(2, '0')}:00–${String(next).padStart(2, '0')}:00`;
}

function slugifyUtm(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function formatPct(part, total) {
  if (!total || total <= 0) return '0%';
  const pct = (Number(part || 0) * 100) / Number(total);
  return `${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
}

export default function MarketingAnalyticsTab({
  inventory = [],
  orders = [],
  dispatchZones = [],
  onTodayVisitsChange,
}) {
  const todayISO = useMemo(() => getTodayChileISO(), []);

  // Filtros principales
  const [period, setPeriod] = useState('7d'); // 'today' | '7d' | '30d' | 'month' | 'custom'
  const [customStart, setCustomStart] = useState(() => addDaysISO(getTodayChileISO(), -6));
  const [customEnd, setCustomEnd] = useState(() => getTodayChileISO());
  const [surface, setSurface] = useState('all');
  const [petType, setPetType] = useState('all');

  // Estado de datos
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsMigration, setNeedsMigration] = useState(false);

  // Controles UI
  const [heatmapMode, setHeatmapMode] = useState('sessions'); // 'sessions' | 'intent'
  const [hoveredCell, setHoveredCell] = useState(null);
  const [audienceSubTab, setAudienceSubTab] = useState('channels'); // 'channels' | 'campaigns' | 'pages'
  const [deviceIgnored, setDeviceIgnored] = useState(() => isAnalyticsDeviceIgnored());

  // Generador de enlaces UTM
  const [utmDest, setUtmDest] = useState('/catalogo');
  const [utmSource, setUtmSource] = useState('instagram');
  const [utmMedium, setUtmMedium] = useState('ad');
  const [utmCampaign, setUtmCampaign] = useState('promo_frutillar');
  const [utmContent, setUtmContent] = useState('');
  const [utmCopied, setUtmCopied] = useState(false);

  // Configuración Meta Pixel (Capa 2) + retención
  const [marketingConfig, setMarketingConfig] = useState(DEFAULT_MARKETING_CONFIG);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configFeedback, setConfigFeedback] = useState(null);
  const [isPurging, setIsPurging] = useState(false);

  const envMetaPixelId = String(import.meta.env?.VITE_META_PIXEL_ID || '').trim();

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg('');
    setNeedsMigration(false);

    try {
      const { start, end } = getChileDateRangeBounds(period, customStart, customEnd);
      const data = await getSiteAnalyticsSummary({
        startDate: start,
        endDate: end,
        surface,
        petType,
      });
      setSummary(data || null);

      if (period === 'today' && surface === 'all' && petType === 'all' && onTodayVisitsChange) {
        onTodayVisitsChange(Number(data?.kpis?.total_sessions) || 0);
      }
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (
        msg.includes('get_site_analytics_summary') ||
        msg.includes('site_analytics_events') ||
        err?.code === 'PGRST202' ||
        err?.code === '42883' ||
        err?.code === '42P01'
      ) {
        setNeedsMigration(true);
      } else {
        setErrorMsg(msg || 'No se pudieron cargar las métricas de tráfico.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [period, customStart, customEnd, surface, petType, onTodayVisitsChange]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    let active = true;
    getMarketingConfig().then((cfg) => {
      if (active) setMarketingConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleIgnoreDevice = () => {
    const next = !deviceIgnored;
    setAnalyticsDeviceIgnored(next);
    setDeviceIgnored(next);
  };

  const handleSaveMarketingConfig = async (e) => {
    e?.preventDefault();
    setIsSavingConfig(true);
    setConfigFeedback(null);
    try {
      const saved = await saveMarketingConfig(marketingConfig);
      setMarketingConfig(saved);
      setConfigFeedback({
        type: 'success',
        text: saved.meta_pixel_enabled
          ? `Meta Pixel ${saved.meta_pixel_id} guardado y activo en la tienda pública.`
          : 'Configuración de marketing guardada.',
      });
    } catch (err) {
      setConfigFeedback({
        type: 'error',
        text: err?.message || 'Error guardando la configuración de Meta Pixel.',
      });
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handlePurgeOldEvents = async () => {
    setIsPurging(true);
    setConfigFeedback(null);
    try {
      const deleted = await purgeOldAnalyticsEvents(marketingConfig.retention_days || 180);
      setConfigFeedback({
        type: 'success',
        text:
          deleted > 0
            ? `Limpieza completada: se eliminaron ${deleted.toLocaleString('es-CL')} eventos antiguos.`
            : `No había eventos más antiguos de ${marketingConfig.retention_days || 180} días.`,
      });
    } catch (err) {
      setConfigFeedback({
        type: 'error',
        text: err?.message || 'No se pudo ejecutar la limpieza.',
      });
    } finally {
      setIsPurging(false);
    }
  };

  // URL generada por el creador de enlaces UTM
  const generatedUtmUrl = useMemo(() => {
    const baseOrigin = 'https://www.patitas-delsur.cl';
    const url = new URL(utmDest, baseOrigin);
    if (utmSource) url.searchParams.set('utm_source', slugifyUtm(utmSource));
    if (utmMedium) url.searchParams.set('utm_medium', slugifyUtm(utmMedium));
    if (utmCampaign.trim()) url.searchParams.set('utm_campaign', slugifyUtm(utmCampaign));
    if (utmContent.trim()) url.searchParams.set('utm_content', slugifyUtm(utmContent));
    return url.toString();
  }, [utmDest, utmSource, utmMedium, utmCampaign, utmContent]);

  const handleCopyUtmUrl = async () => {
    try {
      await navigator.clipboard.writeText(generatedUtmUrl);
      setUtmCopied(true);
      setTimeout(() => setUtmCopied(false), 2200);
    } catch {
      setUtmCopied(false);
    }
  };

  // Estructuras derivadas de summary
  const kpis = useMemo(() => summary?.kpis || {}, [summary]);
  const funnel = useMemo(() => summary?.funnel || {}, [summary]);
  const devices = useMemo(() => summary?.devices || {}, [summary]);
  const channels = useMemo(() => (Array.isArray(summary?.channels) ? summary.channels : []), [summary]);
  const campaigns = useMemo(() => (Array.isArray(summary?.campaigns) ? summary.campaigns : []), [summary]);
  const locations = useMemo(() => (Array.isArray(summary?.locations) ? summary.locations : []), [summary]);
  const topProducts = useMemo(() => (Array.isArray(summary?.top_products) ? summary.top_products : []), [summary]);
  const topSearches = useMemo(() => (Array.isArray(summary?.top_searches) ? summary.top_searches : []), [summary]);
  const topPages = useMemo(() => (Array.isArray(summary?.top_pages) ? summary.top_pages : []), [summary]);

  // Radio activo de cobertura desde Despachos (default 9 km)
  const coverageRadiusKm = useMemo(() => {
    const active = (dispatchZones || []).filter((z) => z && z.active !== false);
    const radii = active
      .map((z) => Number(z.radiusKm ?? z.radius_km ?? z.maxRadiusKm))
      .filter((r) => Number.isFinite(r) && r > 0);
    return radii.length > 0 ? Math.max(...radii) : DEFAULT_COVERAGE_RADIUS_KM;
  }, [dispatchZones]);

  // Datos de las 3 capas geográficas (con fallback a pedidos en memoria si aún falta correr migración 20261215)
  const geoIpPoints = useMemo(
    () => (Array.isArray(summary?.geo_ip_points) ? summary.geo_ip_points : []),
    [summary]
  );
  const geoSectorChecks = useMemo(
    () => (Array.isArray(summary?.geo_sector_checks) ? summary.geo_sector_checks : []),
    [summary]
  );
  const geoOrders = useMemo(() => {
    if (Array.isArray(summary?.geo_orders)) {
      return summary.geo_orders;
    }
    const { start, end } = getChileDateRangeBounds(period, customStart, customEnd);
    const startMs = start.getTime();
    const endMs = end.getTime();
    return (orders || [])
      .filter((o) => {
        if (!o || o.status === 'cancelado' || o.channel === 'pos') return false;
        const ts = new Date(o.createdAt || o.created_at || o.date || 0).getTime();
        if (!Number.isFinite(ts) || ts < startMs || ts > endMs) return false;
        return Boolean(
          (o.deliveryLat != null && o.deliveryLng != null) ||
            (o.delivery_lat != null && o.delivery_lng != null) ||
            o.address ||
            o.city
        );
      })
      .map((o) => ({
        id: o.id,
        city: o.city || '',
        address: o.address || '',
        delivery_zone: o.deliveryZone || o.delivery_zone || '',
        delivery_lat: o.deliveryLat ?? o.delivery_lat ?? null,
        delivery_lng: o.deliveryLng ?? o.delivery_lng ?? null,
        total: Number(o.total || 0),
        created_at: o.createdAt || o.created_at || o.date,
      }));
  }, [summary, orders, period, customStart, customEnd]);

  // Mapa rápido del inventario para enriquecer productos vistos con stock actual
  const inventoryById = useMemo(() => {
    const map = new Map();
    (inventory || []).forEach((item) => {
      if (item?.id) map.set(String(item.id), item);
      if (item?.sku) map.set(String(item.sku), item);
    });
    return map;
  }, [inventory]);

  // Comparativa Multi-Especie (Perros, Gatos, Conejos, Peces, Aves de Corral...)
  const speciesData = useMemo(() => {
    const list = Array.isArray(summary?.species_comparison) ? summary.species_comparison : [];
    const empty = (pt) => ({
      pet_type: pt,
      sessions: 0,
      web_sessions: 0,
      catalog_sessions: 0,
      species_selections: 0,
      product_views: 0,
      add_to_cart_sessions: 0,
      whatsapp_clicks: 0,
      purchase_sessions: 0,
      purchases: 0,
      revenue: 0,
      conversion_rate: 0,
      peak_hour: null,
      peak_day: null,
    });

    const mapped = SPECIES_LIST.map((sp) => {
      const found = list.find((s) => s.pet_type === sp.id) || empty(sp.id);
      return {
        species: sp,
        data: found,
        sessions: Number(found.sessions || 0),
      };
    }).filter((entry) => entry.sessions > 0 || entry.species.id === 'perros' || entry.species.id === 'gatos');

    const total = mapped.reduce((acc, entry) => acc + entry.sessions, 0);
    const rows = mapped.map((entry) => ({
      ...entry,
      pct: total > 0 ? Math.round((entry.sessions * 100) / total) : Math.round(100 / Math.max(mapped.length, 1)),
    }));

    const dogs = rows.find((r) => r.species.id === 'perros')?.data || empty('perros');
    const cats = rows.find((r) => r.species.id === 'gatos')?.data || empty('gatos');
    const dogsPct = rows.find((r) => r.species.id === 'perros')?.pct ?? 50;
    const catsPct = rows.find((r) => r.species.id === 'gatos')?.pct ?? 50;

    return {
      rows,
      dogs,
      cats,
      total,
      dogsPct,
      catsPct,
    };
  }, [summary]);

  // Matriz del Mapa de Calor 7 días x 24 horas
  const heatmapMatrix = useMemo(() => {
    const lookup = new Map();
    const raw = Array.isArray(summary?.heatmap) ? summary.heatmap : [];
    let maxVal = 0;

    raw.forEach((cell) => {
      const key = `${cell.day_of_week}-${cell.hour}`;
      lookup.set(key, cell);
      const metric = heatmapMode === 'intent' ? Number(cell.intent_events || 0) : Number(cell.sessions || 0);
      if (metric > maxVal) maxVal = metric;
    });

    return { lookup, maxVal };
  }, [summary, heatmapMode]);

  // Insights automáticos para pauta
  const marketingInsights = useMemo(() => {
    const totalSessions = Number(kpis.total_sessions || 0);
    if (totalSessions === 0) return [];

    const insights = [];
    const rawHeat = Array.isArray(summary?.heatmap) ? summary.heatmap : [];
    if (rawHeat.length > 0) {
      const topSlot = [...rawHeat].sort((a, b) => Number(b.sessions || 0) - Number(a.sessions || 0))[0];
      if (topSlot && Number(topSlot.sessions) > 0) {
        const prevHour = (Number(topSlot.hour) + 23) % 24;
        insights.push({
          title: 'Mejor ventana para pauta',
          detail: `Tu peak de tráfico ocurre el ${DAYS_FULL[topSlot.day_of_week]} entre ${formatHourRange(topSlot.hour)} (${topSlot.sessions} sesiones). Ideal activar anuncios o historias desde las ${String(prevHour).padStart(2, '0')}:30.`,
          tone: 'amber',
        });
      }
    }

    if (speciesData.total > 0 && speciesData.rows.length > 0) {
      const sorted = [...speciesData.rows].sort((a, b) => b.sessions - a.sessions);
      const leaderRow = sorted[0];
      const runnerUp = sorted[1];
      const leader = {
        name: leaderRow.species.label,
        pct: leaderRow.pct,
        conv: Number(leaderRow.data.conversion_rate || 0),
      };
      const other = runnerUp
        ? {
            name: runnerUp.species.label,
            pct: runnerUp.pct,
            conv: Number(runnerUp.data.conversion_rate || 0),
          }
        : null;

      const convHint =
        other && other.conv > leader.conv && other.conv > 0
          ? ` Sin embargo, ${other.name} convierte mejor (${other.conv}% vs ${leader.conv}%): buena oportunidad para escalar pauta de ${other.name.toLowerCase()}.`
          : ` Usa el enlace UTM específico de ${leader.name} para capitalizar esa demanda.`;

      insights.push({
        title: `Interés dominante: ${leader.name} (${leader.pct}%)`,
        detail: other
          ? `${leader.name} concentra el ${leader.pct}% de las sesiones con especie definida frente al ${other.pct}% de ${other.name}.${convHint}`
          : `${leader.name} concentra el ${leader.pct}% de las sesiones con especie definida.${convHint}`,
        tone: 'emerald',
      });
    }

    const topChannel = channels[0];
    const mobileRow = (devices.by_device_type || []).find((d) => d.name === 'mobile');
    const mobilePct = formatPct(mobileRow?.sessions || 0, totalSessions);
    if (topChannel) {
      const chInfo = CHANNEL_LABELS[topChannel.channel] || { label: topChannel.channel };
      insights.push({
        title: `Canal líder: ${chInfo.label}`,
        detail: `${chInfo.label} aporta ${formatPct(topChannel.sessions, totalSessions)} del tráfico (${topChannel.sessions} sesiones) y el ${mobilePct} navega desde celular. Prioriza creatividades verticales 9:16.`,
        tone: 'indigo',
      });
    }

    return insights;
  }, [kpis, summary, speciesData, channels, devices]);

  // Datos del embudo de conversión
  const funnelSteps = useMemo(() => {
    const total = Number(funnel.sessions_total || 0);
    return [
      { label: 'Sesiones totales', count: total, color: 'bg-slate-800' },
      { label: 'Catálogo o Especie (Perros/Gatos)', count: Number(funnel.sessions_catalog_or_species || 0), color: 'bg-amber-500' },
      { label: 'Vieron ficha de producto', count: Number(funnel.sessions_product_view || 0), color: 'bg-orange-500' },
      { label: 'Agregaron al carrito', count: Number(funnel.sessions_add_to_cart || 0), color: 'bg-[#D97706]' },
      { label: 'Checkout o WhatsApp', count: Number(funnel.sessions_whatsapp_or_checkout || 0), color: 'bg-emerald-500' },
      { label: 'Pedido concretado', count: Number(funnel.sessions_purchase || 0), color: 'bg-emerald-700' },
    ];
  }, [funnel]);

  const effectivePixelStatus = useMemo(() => {
    if (marketingConfig.meta_pixel_enabled && /^\d{8,20}$/.test(String(marketingConfig.meta_pixel_id || ''))) {
      return { active: true, source: 'Panel Admin', id: marketingConfig.meta_pixel_id };
    }
    if (/^\d{8,20}$/.test(envMetaPixelId)) {
      return { active: true, source: 'Variable Vercel', id: envMetaPixelId };
    }
    return { active: false, source: null, id: '' };
  }, [marketingConfig, envMetaPixelId]);

  const getHeatCellClass = (value, max) => {
    if (!value || value <= 0 || !max) return 'bg-[#F8FAFC] text-slate-300 border-[#EAECEF]';
    const ratio = value / max;
    if (ratio >= 0.8) return 'bg-[#B45309] text-white border-[#92400E] font-extrabold';
    if (ratio >= 0.55) return 'bg-[#D97706] text-white border-[#B45309] font-bold';
    if (ratio >= 0.3) return 'bg-[#F59E0B] text-[#111827] border-[#D97706] font-bold';
    if (ratio >= 0.12) return 'bg-[#FDE68A] text-[#92400E] border-[#FCD34D] font-semibold';
    return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ================================================================= */}
      {/* BARRA DE FILTROS SUPERIOR (Período, Superficie, Especie, Control) */}
      {/* ================================================================= */}
      <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Selector de período */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'today', label: 'Hoy' },
              { id: '7d', label: 'Últimos 7 días' },
              { id: '30d', label: 'Últimos 30 días' },
              { id: 'month', label: 'Este mes' },
              { id: 'custom', label: 'Personalizado' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  period === p.id
                    ? 'bg-[#D97706] text-white shadow-xs'
                    : 'bg-[#FAF8F4] text-slate-600 hover:bg-amber-50 hover:text-[#111827] border border-[#EAECEF]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Controles derechos: Ignorar mi equipo + Refrescar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleIgnoreDevice}
              title="Actívalo para que tus propias pruebas desde este navegador no cuenten como tráfico de clientes"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                deviceIgnored
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-[#F8FAFC] text-slate-600 border-[#EAECEF] hover:border-slate-300'
              }`}
            >
              {deviceIgnored ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{deviceIgnored ? 'Este equipo excluido' : 'Ignorar este equipo'}</span>
            </button>

            <button
              type="button"
              onClick={loadAnalytics}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111827] hover:bg-black text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        {/* Rango personalizado si aplica */}
        {period === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
            <AdminDatePicker
              label="Desde"
              value={customStart}
              onChange={(val) => setCustomStart(val || todayISO)}
              placeholder="DD/MM/AAAA"
              className="w-[155px] sm:w-[168px]"
              buttonClassName="bg-[#FAF8F4] border-[#EAECEF]"
            />
            <AdminDatePicker
              label="Hasta"
              value={customEnd}
              onChange={(val) => setCustomEnd(val || todayISO)}
              placeholder="DD/MM/AAAA"
              className="w-[155px] sm:w-[168px]"
              buttonClassName="bg-[#FAF8F4] border-[#EAECEF]"
            />
          </div>
        )}

        {/* Filtros secundarios: Superficie + Especie */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 mr-1">
              <Filter className="w-3 h-3" /> Superficie:
            </span>
            {SURFACE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSurface(opt.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  surface === opt.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-[#EAECEF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Especie:</span>
            {SPECIES_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPetType(opt.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  petType === opt.id
                    ? 'bg-[#F5BA13] text-[#111827] shadow-2xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-[#EAECEF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Aviso amistoso si aún falta ejecutar la migración SQL en Supabase */}
      {needsMigration && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3.5">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-xs text-amber-900">
            <p className="font-extrabold text-sm">Falta ejecutar la migración SQL de Analítica en Supabase</p>
            <p className="leading-relaxed">
              Ejecuta el archivo{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-[11px]">
                supabase/migrations/20261214_site_analytics_and_marketing.sql
              </code>{' '}
              en el SQL Editor de tu proyecto Supabase para activar la tabla{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100 font-mono text-[11px]">site_analytics_events</code> y
              el reporte agregado en hora de Chile.
            </p>
          </div>
        </div>
      )}

      {errorMsg && !needsMigration && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-xs text-rose-700 font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* FILA DE 5 KPI CARDS (FINSET BENTO)                                */}
      {/* ================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. Visitantes únicos */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">Visitantes únicos</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] text-slate-500 border border-[#EAECEF]">
              Audiencia
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums">
              {isLoading ? '—' : Number(kpis.unique_visitors || 0).toLocaleString('es-CL')}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <Users className="w-3 h-3" />
              {Number(kpis.returning_visitors || 0)} recurrentes
            </span>
            <span>{formatPct(kpis.returning_visitors, kpis.unique_visitors)}</span>
          </div>
        </div>

        {/* 2. Sesiones totales */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">Sesiones totales</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
              {Number(kpis.total_page_views || 0)} vistas
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums">
              {isLoading ? '—' : Number(kpis.total_sessions || 0).toLocaleString('es-CL')}
            </p>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Web: {Number(kpis.web_sessions || 0)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309]">
              Catálogo: {Number(kpis.catalog_sessions || 0)}
            </span>
          </div>
        </div>

        {/* 3. Agregados al carrito */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">Agregaron carrito</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700">
              Intención
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums">
              {isLoading ? '—' : Number(kpis.cart_sessions || 0).toLocaleString('es-CL')}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 text-[#D97706]">
              <ShoppingCart className="w-3 h-3" />
              {Number(kpis.add_to_cart_events || 0)} ítems
            </span>
            <span>{formatPct(kpis.cart_sessions, kpis.total_sessions)} sesiones</span>
          </div>
        </div>

        {/* 4. Clics a WhatsApp */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">Clics WhatsApp</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              Leads
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums">
              {isLoading ? '—' : Number(kpis.whatsapp_clicks || 0).toLocaleString('es-CL')}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <MessageCircle className="w-3 h-3" />
              Consultas directas
            </span>
            <span>{formatPct(kpis.whatsapp_clicks, kpis.total_sessions)}</span>
          </div>
        </div>

        {/* 5. Conversión atribuida */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-4 sm:p-5 shadow-2xs flex flex-col justify-between col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">Conversión Web</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706]">
              {Number(kpis.purchases || 0)} pedidos
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums">
              {isLoading ? '—' : `${Number(kpis.conversion_rate || 0).toFixed(1)}%`}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="text-emerald-700 font-bold">
              {formatCLP(kpis.attributed_revenue || 0)}
            </span>
            <span>atribuido</span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* INSIGHTS AUTOMÁTICOS PARA CAMPAÑAS DE REDES SOCIALES              */}
      {/* ================================================================= */}
      {marketingInsights.length > 0 && (
        <div className="bg-gradient-to-r from-[#FFFBEB] via-white to-[#FEF3C7]/40 rounded-3xl border border-amber-200/80 p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-[#D97706] text-white flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">
                Recomendaciones automáticas para tus campañas
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Calculadas en vivo con el tráfico real del período seleccionado (hora de Chile)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {marketingInsights.map((ins, idx) => (
              <div
                key={idx}
                className="bg-white/95 rounded-2xl border border-[#EAECEF] p-3.5 space-y-1 shadow-2xs"
              >
                <p className="text-xs font-extrabold text-[#111827]">{ins.title}</p>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MAPA DE CALOR DÍA × HORA (HORA OFICIAL DE CHILE)                  */}
      {/* ================================================================= */}
      <div className="bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#D97706]" />
              <h2 className="text-base font-extrabold text-[#111827]">
                Mapa de calor: Día de la semana × Hora de ingreso
              </h2>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Identifica en qué días y franjas horarias (Chile) entra tu audiencia para programar anuncios e historias
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-[#FAF8F4] p-1 rounded-full border border-[#EAECEF]">
            <button
              type="button"
              onClick={() => setHeatmapMode('sessions')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                heatmapMode === 'sessions'
                  ? 'bg-[#D97706] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              Sesiones
            </button>
            <button
              type="button"
              onClick={() => setHeatmapMode('intent')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                heatmapMode === 'intent'
                  ? 'bg-[#D97706] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              Intención (Carrito/WA/Compra)
            </button>
          </div>
        </div>

        {/* Grilla 7x24 */}
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[680px] space-y-1.5">
            {/* Cabecera de horas */}
            <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 items-center">
              <span className="text-[10px] font-bold text-slate-400">Día</span>
              {Array.from({ length: 24 }, (_, hour) => (
                <span
                  key={hour}
                  className="text-center text-[10px] font-bold text-slate-400 tabular-nums"
                >
                  {String(hour).padStart(2, '0')}
                </span>
              ))}
            </div>

            {/* Filas de Lunes a Domingo */}
            {DAYS_SHORT.map((dayLabel, dow) => (
              <div
                key={dayLabel}
                className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 items-center"
              >
                <span className="text-[11px] font-bold text-slate-600">{dayLabel}</span>
                {Array.from({ length: 24 }, (_, hour) => {
                  const cell = heatmapMatrix.lookup.get(`${dow}-${hour}`);
                  const sessions = Number(cell?.sessions || 0);
                  const intent = Number(cell?.intent_events || 0);
                  const purchases = Number(cell?.purchases || 0);
                  const val = heatmapMode === 'intent' ? intent : sessions;

                  return (
                    <button
                      key={hour}
                      type="button"
                      onMouseEnter={() =>
                        setHoveredCell({
                          dayName: DAYS_FULL[dow],
                          hour,
                          sessions,
                          intent,
                          purchases,
                        })
                      }
                      onFocus={() =>
                        setHoveredCell({
                          dayName: DAYS_FULL[dow],
                          hour,
                          sessions,
                          intent,
                          purchases,
                        })
                      }
                      onMouseLeave={() => setHoveredCell(null)}
                      title={`${DAYS_FULL[dow]} ${formatHourRange(hour)} · ${sessions} sesiones · ${intent} intención · ${purchases} compras`}
                      className={`h-7 rounded-lg border text-[10px] tabular-nums transition-transform hover:scale-110 focus:scale-110 cursor-pointer flex items-center justify-center ${getHeatCellClass(
                        val,
                        heatmapMatrix.maxVal
                      )}`}
                    >
                      {val > 0 ? val : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Barra inferior de leyenda y detalle de celda seleccionada */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-[11px]">
          <div className="text-slate-600 font-semibold min-h-[18px]">
            {hoveredCell ? (
              <span>
                <strong className="text-[#111827]">
                  {hoveredCell.dayName} · {formatHourRange(hoveredCell.hour)}:
                </strong>{' '}
                {hoveredCell.sessions} sesiones · {hoveredCell.intent} acciones de intención ·{' '}
                {hoveredCell.purchases} compras
              </span>
            ) : (
              <span className="text-slate-400">
                Pasa el cursor sobre cualquier bloque horario para ver el detalle exacto.
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
            <span>Menor</span>
            <span className="w-3.5 h-3.5 rounded bg-[#F8FAFC] border border-[#EAECEF]" />
            <span className="w-3.5 h-3.5 rounded bg-[#FEF3C7]" />
            <span className="w-3.5 h-3.5 rounded bg-[#FDE68A]" />
            <span className="w-3.5 h-3.5 rounded bg-[#F59E0B]" />
            <span className="w-3.5 h-3.5 rounded bg-[#D97706]" />
            <span className="w-3.5 h-3.5 rounded bg-[#B45309]" />
            <span>Mayor</span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* COMPARATIVA PERROS VS GATOS + EMBUDO DE CONVERSIÓN                */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Bloque Comparativo por Especie (7 columnas) */}
        <div className="xl:col-span-7 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Interés por Especie
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Compara cuánto tráfico e intención comercial genera cada catálogo (Web + Catálogo Digital)
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#EAECEF] text-slate-600">
              {speciesData.total} sesiones con especie
            </span>
          </div>

          {/* Barra proporcional visual multi-especie */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
              {speciesData.rows.map((row) => (
                <span key={row.species.id} style={{ color: row.species.color }}>
                  {row.species.emoji} {row.species.label} · {row.pct}%
                </span>
              ))}
            </div>
            <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
              {speciesData.rows.map((row) => (
                <div
                  key={row.species.id}
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${row.pct}%`,
                    backgroundColor: row.species.color,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Tarjetas dinámicas por especie */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {speciesData.rows.map(({ species, data }) => (
              <div
                key={species.id}
                className="rounded-2xl border border-[#EAECEF] bg-[#FAF8F4]/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#111827]">
                    {species.emoji} Catálogo {species.label}
                  </span>
                  <span
                    className="text-[10px] font-extrabold px-2 py-0.5 rounded-full text-white shrink-0"
                    style={{ backgroundColor: species.color }}
                  >
                    Conv. {Number(data.conversion_rate || 0).toFixed(1)}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white/90 rounded-xl p-2.5 border border-white">
                    <p className="text-[10px] font-bold text-slate-400">Sesiones totales</p>
                    <p className="text-lg font-extrabold text-[#111827] tabular-nums">
                      {Number(data.sessions || 0)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Web {Number(data.web_sessions || 0)} · Cat. {Number(data.catalog_sessions || 0)}
                    </p>
                  </div>
                  <div className="bg-white/90 rounded-xl p-2.5 border border-white">
                    <p className="text-[10px] font-bold text-slate-400">Productos vistos</p>
                    <p className="text-lg font-extrabold text-[#111827] tabular-nums">
                      {Number(data.product_views || 0)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {Number(data.species_selections || 0)} clics filtro
                    </p>
                  </div>
                  <div className="bg-white/90 rounded-xl p-2.5 border border-white">
                    <p className="text-[10px] font-bold text-slate-400">Carrito / WhatsApp</p>
                    <p className="text-sm font-extrabold text-[#111827] tabular-nums mt-0.5">
                      {Number(data.add_to_cart_sessions || 0)} carrito · {Number(data.whatsapp_clicks || 0)} WA
                    </p>
                  </div>
                  <div className="bg-white/90 rounded-xl p-2.5 border border-white">
                    <p className="text-[10px] font-bold text-slate-400">Compras atribuidas</p>
                    <p className="text-sm font-extrabold text-emerald-700 tabular-nums mt-0.5">
                      {Number(data.purchases || 0)} ({formatCLP(data.revenue || 0)})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 pt-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Peak:{' '}
                    <strong className="text-[#111827]">
                      {data.peak_day !== null && data.peak_day !== undefined
                        ? `${DAYS_FULL[data.peak_day]} ${formatHourRange(data.peak_hour)}`
                        : 'Sin datos aún'}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bloque Embudo de Conversión (5 columnas) */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-[#111827]">Embudo de conversión</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Detecta en qué paso se fugan tus visitantes antes de comprar
            </p>
          </div>

          <div className="space-y-3 pt-1">
            {funnelSteps.map((step, idx) => {
              const base = funnelSteps[0].count || 1;
              const widthPct = base > 0 ? Math.max(step.count > 0 ? 6 : 0, Math.round((step.count * 100) / base)) : 0;
              const prevCount = idx > 0 ? funnelSteps[idx - 1].count : step.count;
              const stepRate = idx > 0 && prevCount > 0 ? `${Math.round((step.count * 100) / prevCount)}% del paso anterior` : 'Base 100%';

              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 truncate pr-2">{step.label}</span>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline">
                        {stepRate}
                      </span>
                      <span className="font-extrabold text-[#111827]">
                        {step.count.toLocaleString('es-CL')}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 min-w-[38px] text-center">
                        {formatPct(step.count, funnelSteps[0].count)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* DISPOSITIVOS & ENTORNO + CANALES / CAMPAÑAS UTM / PÁGINAS         */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Dispositivos, SO y WebViews In-App (5 columnas) */}
        <div className="xl:col-span-5 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-5">
          <div>
            <h2 className="text-base font-extrabold text-[#111827]">Dispositivos y entorno</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Cómo abren tu tienda: celular vs escritorio, iOS vs Android y navegador interno de apps
            </p>
          </div>

          {/* Tipo de dispositivo */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'mobile', label: 'Celular', icon: Smartphone },
              { id: 'desktop', label: 'Escritorio', icon: Monitor },
              { id: 'tablet', label: 'Tablet', icon: Tablet },
            ].map(({ id, label, icon: Icon }) => {
              const row = (devices.by_device_type || []).find((d) => d.name === id);
              const count = Number(row?.sessions || 0);
              return (
                <div
                  key={id}
                  className="rounded-2xl bg-[#FAF8F4] border border-[#EAECEF] p-3 text-center space-y-1"
                >
                  <Icon className="w-4 h-4 text-[#D97706] mx-auto" />
                  <p className="text-[11px] font-bold text-slate-500">{label}</p>
                  <p className="text-lg font-extrabold text-[#111827] tabular-nums">
                    {formatPct(count, kpis.total_sessions)}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400">{count} sesiones</p>
                </div>
              );
            })}
          </div>

          {/* Sistema Operativo */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
              Sistema Operativo (iOS vs Android)
            </h3>
            {(devices.by_os || []).length === 0 ? (
              <p className="text-xs text-slate-400">Sin datos de sistema operativo aún.</p>
            ) : (
              <div className="space-y-2">
                {(devices.by_os || []).slice(0, 5).map((os) => (
                  <div key={os.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{os.name}</span>
                      <span className="text-slate-500 tabular-nums">
                        {os.sessions} ({formatPct(os.sessions, kpis.total_sessions)})
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#111827] rounded-full"
                        style={{
                          width: `${kpis.total_sessions ? Math.round((os.sessions * 100) / kpis.total_sessions) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Entorno In-App (WebView) */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
              Apertura In-App (WebView vs Navegador)
            </h3>
            {(devices.by_in_app || []).length === 0 ? (
              <p className="text-xs text-slate-400">Sin datos de entorno aún.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(devices.by_in_app || []).map((env) => (
                  <span
                    key={env.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#EAECEF] text-[11px] font-bold text-slate-700"
                  >
                    <span>{IN_APP_LABELS[env.name] || env.name}</span>
                    <span className="text-[#D97706] tabular-nums">
                      {env.sessions} ({formatPct(env.sessions, kpis.total_sessions)})
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Canales, Campañas UTM y Páginas más vistas (7 columnas) */}
        <div className="xl:col-span-7 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Origen del tráfico y rendimiento
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Qué redes sociales y campañas UTM traen visitas que realmente compran
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#FAF8F4] p-1 rounded-full border border-[#EAECEF]">
              {[
                { id: 'channels', label: 'Canales' },
                { id: 'campaigns', label: `Campañas UTM (${campaigns.length})` },
                { id: 'pages', label: 'Páginas Top' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAudienceSubTab(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    audienceSubTab === tab.id
                      ? 'bg-[#D97706] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {audienceSubTab === 'channels' && (
            <div className="overflow-x-auto">
              {channels.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Aún no hay sesiones registradas en este período.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-bold">
                      <th className="py-2 pr-3">Canal</th>
                      <th className="py-2 px-2 text-right">Sesiones</th>
                      <th className="py-2 px-2 text-right">Carrito</th>
                      <th className="py-2 px-2 text-right">WhatsApp</th>
                      <th className="py-2 px-2 text-right">Compras</th>
                      <th className="py-2 pl-2 text-right">Conv.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {channels.map((ch) => {
                      const info = CHANNEL_LABELS[ch.channel] || {
                        label: ch.channel,
                        soft: 'bg-slate-50 text-slate-700 border-slate-200',
                      };
                      return (
                        <tr key={ch.channel} className="hover:bg-[#FAF8F4]/70">
                          <td className="py-2.5 pr-3">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${info.soft}`}
                            >
                              {info.label}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-extrabold text-[#111827] tabular-nums">
                            {ch.sessions}{' '}
                            <span className="text-[10px] text-slate-400 font-semibold">
                              ({formatPct(ch.sessions, kpis.total_sessions)})
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold text-slate-700 tabular-nums">
                            {ch.cart_sessions}
                          </td>
                          <td className="py-2.5 px-2 text-right font-semibold text-emerald-700 tabular-nums">
                            {ch.whatsapp_sessions}
                          </td>
                          <td className="py-2.5 px-2 text-right font-extrabold text-emerald-700 tabular-nums">
                            {ch.purchases}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-bold text-[#D97706] tabular-nums">
                            {Number(ch.conversion_rate || 0).toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {audienceSubTab === 'campaigns' && (
            <div className="overflow-x-auto">
              {campaigns.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-600">
                    Aún no hay tráfico con etiquetas UTM en este período
                  </p>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    Usa el <strong>Generador de Enlaces UTM</strong> más abajo para tus anuncios, historias y bio de Instagram para medir exactamente qué campaña vende más.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-bold">
                      <th className="py-2 pr-3">Campaña</th>
                      <th className="py-2 px-2">Fuente / Medio</th>
                      <th className="py-2 px-2 text-right">Sesiones</th>
                      <th className="py-2 px-2 text-right">Carrito</th>
                      <th className="py-2 px-2 text-right">Compras</th>
                      <th className="py-2 pl-2 text-right">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {campaigns.map((c, idx) => (
                      <tr key={`${c.utm_campaign}-${idx}`} className="hover:bg-[#FAF8F4]/70">
                        <td className="py-2.5 pr-3 font-extrabold text-[#111827]">
                          {c.utm_campaign}
                          {c.utm_content && c.utm_content !== '-' && (
                            <span className="block text-[10px] font-medium text-slate-400">
                              creativo: {c.utm_content}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-600">
                          {c.utm_source} / {c.utm_medium}
                        </td>
                        <td className="py-2.5 px-2 text-right font-extrabold text-[#111827] tabular-nums">
                          {c.sessions}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-slate-700 tabular-nums">
                          {c.cart_sessions}
                        </td>
                        <td className="py-2.5 px-2 text-right font-extrabold text-emerald-700 tabular-nums">
                          {c.purchases} ({Number(c.conversion_rate || 0).toFixed(1)}%)
                        </td>
                        <td className="py-2.5 pl-2 text-right font-bold text-[#111827] tabular-nums">
                          {formatCLP(c.revenue || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {audienceSubTab === 'pages' && (
            <div className="overflow-x-auto">
              {topPages.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Sin páginas registradas en este período.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] text-slate-400 font-bold">
                      <th className="py-2 pr-3">Ruta</th>
                      <th className="py-2 px-2">Superficie</th>
                      <th className="py-2 px-2 text-right">Sesiones</th>
                      <th className="py-2 pl-2 text-right">Vistas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topPages.map((pg) => (
                      <tr key={pg.path} className="hover:bg-[#FAF8F4]/70">
                        <td className="py-2.5 pr-3 font-mono text-[11px] font-bold text-[#111827]">
                          {pg.path}
                        </td>
                        <td className="py-2.5 px-2">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                            {pg.surface}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-slate-700 tabular-nums">
                          {pg.sessions}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-extrabold text-[#111827] tabular-nums">
                          {pg.views}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* INTERÉS COMERCIAL: TOP PRODUCTOS + BÚSQUEDAS                      */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top Productos Vistos vs Carrito */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">Productos más vistos</h2>
              <p className="text-[11px] text-slate-500">Interés real vs. agregados al carrito</p>
            </div>
            <Layers className="w-4 h-4 text-[#D97706]" />
          </div>

          {topProducts.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Aún no se registran vistas de productos en este período.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {topProducts.map((prod) => {
                const invItem = inventoryById.get(String(prod.product_id || ''));
                const isHighInterestLowCart = Number(prod.views) >= 5 && Number(prod.add_to_cart) === 0;
                return (
                  <div
                    key={prod.product_id || prod.product_name}
                    className="rounded-2xl border border-[#EAECEF] bg-[#FAF8F4]/60 p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#111827] truncate">
                          {prod.product_name || invItem?.name || prod.product_id}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500 truncate">
                          {prod.pet_type ? getSpeciesBadgeLabel(prod.pet_type, { plural: true }) : '🐾 Mascotas'}
                          {prod.product_brand ? ` · ${prod.product_brand}` : ''}
                          {invItem && typeof invItem.stock === 'number'
                            ? ` · Stock: ${invItem.stock}`
                            : ''}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-[#D97706] tabular-nums shrink-0">
                        {prod.views} vistas
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] font-semibold">
                      <span className="text-slate-600">
                        {prod.unique_viewers} personas ·{' '}
                        <strong className="text-emerald-700">{prod.add_to_cart} al carrito</strong>
                      </span>
                      {isHighInterestLowCart && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9.5px] font-extrabold">
                          Revisar precio/stock
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Búsquedas en el Catálogo */}
        <div className="bg-white rounded-3xl border border-[#EAECEF] p-5 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">Qué buscan tus clientes</h2>
              <p className="text-[11px] text-slate-500">
                Detecta marcas o formatos pedidos con 0 resultados
              </p>
            </div>
            <Search className="w-4 h-4 text-[#D97706]" />
          </div>

          {topSearches.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Sin búsquedas registradas en este período.
            </p>
          ) : (
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {topSearches.map((sq) => {
                const hasZero = Number(sq.zero_result_count || 0) > 0;
                return (
                  <div
                    key={sq.query}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                      hasZero
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-[#FAF8F4]/60 border-[#EAECEF]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#111827] truncate">
                        “{sq.query}”
                      </p>
                      <p className="text-[10px] font-semibold text-slate-500">
                        {sq.pet_type ? getSpeciesBadgeLabel(sq.pet_type, { plural: true }) : 'General'}{' '}
                        · Prom. {sq.avg_results} resultados
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <span className="block text-xs font-extrabold text-[#111827] tabular-nums">
                        {sq.searches}×
                      </span>
                      {hasZero && (
                        <span className="inline-block px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-extrabold">
                          Sin resultados
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* MAPA GEOGRÁFICO DE 3 CAPAS (IP + PEDIDOS REALES + SECTOR GPS/MAN) */}
      {/* ================================================================= */}
      <TrafficGeoMapCard
        geoIpPoints={geoIpPoints}
        geoOrders={geoOrders}
        geoSectorChecks={geoSectorChecks}
        locations={locations}
        totalSessions={Number(kpis.total_sessions || 0)}
        coverageRadiusKm={coverageRadiusKm}
      />

      {/* ================================================================= */}
      {/* HERRAMIENTAS DE MARKETING: GENERADOR UTM + CONFIG META PIXEL      */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Generador de enlaces UTM (7 columnas) */}
        <div className="xl:col-span-7 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-2xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
              <Link2 className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#111827]">
                Generador de enlaces para campañas (UTM)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Crea links rastreables para tus historias, biografía, anuncios pagados o volantes QR
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomDropdown
              label="Destino en Patitas del Sur"
              icon={Compass}
              value={utmDest}
              options={UTM_DESTINATIONS}
              onChange={(val) => setUtmDest(val)}
              usePortal={true}
              labelClassName="flex items-center gap-1.5 text-[11px] font-bold text-slate-600"
              buttonClassName="px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAECEF] hover:border-slate-300 text-xs font-semibold text-[#111827]"
            />

            <CustomDropdown
              label="Red social / Fuente"
              icon={Share2}
              value={utmSource}
              options={UTM_SOURCES}
              onChange={(val) => setUtmSource(val)}
              usePortal={true}
              labelClassName="flex items-center gap-1.5 text-[11px] font-bold text-slate-600"
              buttonClassName="px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAECEF] hover:border-slate-300 text-xs font-semibold text-[#111827]"
            />

            <CustomDropdown
              label="Formato / Ubicación"
              icon={LayoutGrid}
              value={utmMedium}
              options={UTM_MEDIUMS}
              onChange={(val) => setUtmMedium(val)}
              usePortal={true}
              labelClassName="flex items-center gap-1.5 text-[11px] font-bold text-slate-600"
              buttonClassName="px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#EAECEF] hover:border-slate-300 text-xs font-semibold text-[#111827]"
            />

            <label className="space-y-1 block">
              <span className="text-[11px] font-bold text-slate-600 block">Nombre de campaña</span>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="ej. despacho_domingo_gatos"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECEF] bg-white text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#F5BA13] focus:ring-3 focus:ring-[#F5BA13]/20 transition-all"
              />
            </label>

            <label className="space-y-1 block sm:col-span-2">
              <span className="text-[11px] font-bold text-slate-600">
                Creativo o variante (opcional · útil para comparar 2 anuncios)
              </span>
              <input
                type="text"
                value={utmContent}
                onChange={(e) => setUtmContent(e.target.value)}
                placeholder="ej. video_kira_saco12kg"
                className="w-full px-3 py-2 rounded-xl border border-[#EAECEF] bg-white text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#D97706]"
              />
            </label>
          </div>

          {/* Enlace generado */}
          <div className="rounded-2xl bg-[#111827] text-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <code className="text-[11px] font-mono text-amber-300 break-all leading-relaxed">
              {generatedUtmUrl}
            </code>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyUtmUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5BA13] hover:bg-[#e5ab09] text-[#111827] text-xs font-extrabold transition-all cursor-pointer"
              >
                {utmCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{utmCopied ? '¡Copiado!' : 'Copiar enlace'}</span>
              </button>
              <a
                href={generatedUtmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Abrir enlace en pestaña nueva"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Configuración Meta Pixel (Capa 2) + Mantenimiento (5 columnas) */}
        <form
          onSubmit={handleSaveMarketingConfig}
          className="xl:col-span-5 bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#111827]">
                    Meta Pixel (Instagram & Facebook Ads)
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Optimización de anuncios y retargeting separado Perros / Gatos
                  </p>
                </div>
              </div>

              <span
                className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 border ${
                  effectivePixelStatus.active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                {effectivePixelStatus.active
                  ? `Activo (${effectivePixelStatus.source})`
                  : 'Pendiente de ID'}
              </span>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-600">
                  Meta Pixel ID (solo números, ej. 123456789012345)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={marketingConfig.meta_pixel_id || ''}
                  onChange={(e) =>
                    setMarketingConfig((prev) => ({
                      ...prev,
                      meta_pixel_id: e.target.value.replace(/\D/g, '').slice(0, 20),
                    }))
                  }
                  placeholder={envMetaPixelId ? `Usando env: ${envMetaPixelId}` : 'Pega aquí tu Pixel ID de Meta'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAECEF] bg-[#FAF8F4] text-xs font-mono font-bold text-[#111827] focus:outline-none focus:border-[#D97706]"
                />
              </label>

              <div
                role="switch"
                aria-checked={Boolean(marketingConfig.meta_pixel_enabled)}
                tabIndex={0}
                onClick={() =>
                  setMarketingConfig((prev) => ({
                    ...prev,
                    meta_pixel_enabled: !prev.meta_pixel_enabled,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setMarketingConfig((prev) => ({
                      ...prev,
                      meta_pixel_enabled: !prev.meta_pixel_enabled,
                    }));
                  }
                }}
                className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-[#F5BA13]/40 ${
                  marketingConfig.meta_pixel_enabled
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-[#FAF8F4] border-[#EAECEF] hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111827]">Activar disparo de Meta Pixel</p>
                  <p className="text-[10.5px] text-slate-500">
                    Envía automáticamente eventos con especie (<code className="font-mono">perros</code> /{' '}
                    <code className="font-mono">gatos</code>)
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
                    marketingConfig.meta_pixel_enabled ? 'bg-[#D97706]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full bg-white shadow-sm flex items-center justify-center transform transition-transform duration-200 ${
                      marketingConfig.meta_pixel_enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  >
                    {marketingConfig.meta_pixel_enabled && (
                      <Check className="w-3 h-3 text-[#D97706] stroke-[3]" />
                    )}
                  </span>
                </span>
              </div>

              {/* Eventos estándar conectados */}
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                  Eventos estándar ya cableados
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'PageView',
                    'ViewContent',
                    'Search',
                    'AddToCart',
                    'InitiateCheckout',
                    'Contact (WA)',
                    'Purchase',
                  ].map((ev) => (
                    <span
                      key={ev}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-bold"
                    >
                      <ShieldCheck className="w-2.5 h-2.5" />
                      {ev}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {configFeedback && (
              <div
                className={`rounded-xl px-3 py-2 text-[11px] font-bold flex items-center gap-2 ${
                  configFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {configFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{configFeedback.text}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handlePurgeOldEvents}
              disabled={isPurging}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Elimina eventos de analítica con más de 180 días para mantener liviana la base de datos"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isPurging ? 'Limpiando...' : `Limpiar >${marketingConfig.retention_days || 180}d`}</span>
            </button>

            <button
              type="submit"
              disabled={isSavingConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D97706] hover:bg-[#b45309] text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingConfig ? 'Guardando...' : 'Guardar configuración'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
