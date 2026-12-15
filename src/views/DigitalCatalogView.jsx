import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  ShoppingBag,
  ArrowRight,
  Truck,
  Share2,
  Check,
  Clock,
  Sparkles,
  ExternalLink,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { getCollectionPageSchema, getBreadcrumbSchema } from '../utils/schemaGenerators';
import DigitalCatalogItemCard from '../components/catalog/DigitalCatalogItemCard';
import CustomDropdown from '../components/CustomDropdown';
import { WhatsAppIcon } from '../components/OfficialIcons';
import { PRODUCTS as FALLBACK_PRODUCTS } from '../data/mockData';
import { fetchProductsFromSupabase, getCachedProducts } from '../services/productsService';
import { supabase } from '../lib/supabase';
import { getHiddenProductIdentifiers, isProductHidden } from '../utils/productVisibility';
import { groupProductsForStore } from '../utils/productVariants';
import {
  getDispatchZonesFromSupabase,
  getLiveDispatchStatusFromSupabase,
  getUpcomingDeliveryDates,
  evaluateSmartDeliverySchedule,
} from '../services/dispatchService';
import { formatCLP } from '../utils/formatters';
import { CHRISTMAS_ASSETS, isChristmasThemeActive } from '../config/seasonalTheme';
import {
  ChristmasTopGarland,
  LogoSantaHatOverlay,
} from '../components/catalog/CatalogChristmasDecor';
import {
  trackSelectSpecies,
  trackSearch,
  trackWhatsAppClick,
  getSavedVerifiedSector,
} from '../services/analyticsService';

const CoverageVerifierModal = lazy(() => import('../components/CoverageVerifierModal'));

const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const isGroupOutOfStock = (product) => {
  const variants = product?.variants || [];
  if (variants.length > 0) {
    return variants.every(
      (v) => (typeof v.stock === 'number' ? v.stock : 10) <= 0 || Boolean(v.isPaused)
    );
  }
  const stock = typeof product?.stock === 'number' ? product.stock : 10;
  return stock <= 0 || Boolean(product?.isOutOfStock || product?.isPaused);
};

/**
 * Catálogo Digital Express (/catalogo)
 * Diseñado específicamente para navegadores internos (WebViews) de Instagram y WhatsApp:
 * - Carga inmediata sin preloader ni navegación pesada
 * - Sincronización en vivo con stock de Supabase y Panel de Administración
 * - Selección 1-tap con contador en línea (- N +) y barra fija inferior de compra
 */
export default function DigitalCatalogView({
  cartItems = [],
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onOpenCart,
  onSelectProduct,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const cachedProducts = getCachedProducts();
  const [allProducts, setAllProducts] = useState(
    cachedProducts && cachedProducts.length > 0 ? cachedProducts : FALLBACK_PRODUCTS
  );
  const [isLoading, setIsLoading] = useState(!cachedProducts || cachedProducts.length === 0);
  const [hiddenProducts, setHiddenProducts] = useState(getHiddenProductIdentifiers);

  // Tema estacional (Navidad) controlado por flag central en src/config/seasonalTheme.js
  const isChristmas = isChristmasThemeActive('catalog', searchParams.toString());

  // Estado de despacho en vivo y umbral de envío gratis desde Supabase
  const [isFleetOnRoute, setIsFleetOnRoute] = useState(false);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(25000);
  const [shareToast, setShareToast] = useState('');
  const [isCoverageModalOpen, setIsCoverageModalOpen] = useState(false);
  const [verifiedSector, setVerifiedSector] = useState(() => getSavedVerifiedSector());

  // Referencias para salto suave al buscador/filtros (sin cambiar jamás la altura de la barra fija)
  const [isFiltersOutOfView, setIsFiltersOutOfView] = useState(false);
  const filtersSectionRef = useRef(null);
  const searchInputRef = useRef(null);

  // Filtros sincronizados con URL (?pet=perros|gatos, ?cat=..., ?marca=..., ?q=...)
  const [petFilter, setPetFilter] = useState(() => {
    const p = (searchParams.get('pet') || '').toLowerCase();
    return p === 'perros' || p === 'gatos' ? p : '';
  });
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get('cat') || 'Todas');
  const [brandFilter, setBrandFilter] = useState(() => searchParams.get('marca') || 'Todas');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');

  // Sincronizar si cambian los query params externamente
  useEffect(() => {
    const p = (searchParams.get('pet') || '').toLowerCase();
    setPetFilter(p === 'perros' || p === 'gatos' ? p : '');
    const cat = searchParams.get('cat');
    if (cat) setCategoryFilter(cat);
    const marca = searchParams.get('marca');
    if (marca) setBrandFilter(marca);
    const q = searchParams.get('q');
    if (q !== null) setSearchQuery(q);
  }, [searchParams]);

  // Cargar productos en vivo + suscripción Realtime de Supabase
  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        const data = await fetchProductsFromSupabase();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setAllProducts(data);
        }
      } catch (err) {
        console.warn('Error cargando catálogo digital desde Supabase:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadProducts();

    const handleStorage = () => {
      setHiddenProducts(getHiddenProductIdentifiers());
      loadProducts();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('patitas_products_updated', loadProducts);

    const realtimeChannel = supabase
      .channel('digital_catalog_products_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        loadProducts();
      })
      .subscribe();

    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('patitas_products_updated', loadProducts);
      supabase.removeChannel(realtimeChannel);
    };
  }, []);

  // Cargar estado de reparto en vivo y umbral de envío gratis
  useEffect(() => {
    let isMounted = true;

    const loadDispatchContext = async () => {
      try {
        const [liveStatus, zones] = await Promise.all([
          getLiveDispatchStatusFromSupabase(),
          getDispatchZonesFromSupabase(),
        ]);
        if (!isMounted) return;
        if (liveStatus && typeof liveStatus.isFleetOnRoute === 'boolean') {
          setIsFleetOnRoute(liveStatus.isFleetOnRoute);
        }
        if (Array.isArray(zones) && zones.length > 0) {
          const activeZones = zones.filter((z) => z.active !== false);
          const thresholds = activeZones
            .map((z) => Number(z.freeThreshold))
            .filter((t) => t > 0);
          if (thresholds.length > 0) {
            setFreeShippingThreshold(Math.min(...thresholds));
          }
        }
      } catch (err) {
        console.warn('Error cargando estado de despacho en Catálogo Digital:', err);
      }
    };

    loadDispatchContext();
    window.addEventListener('patitas_dispatch_live_status_updated', loadDispatchContext);
    window.addEventListener('patitas_dispatch_zones_updated', loadDispatchContext);
    return () => {
      isMounted = false;
      window.removeEventListener('patitas_dispatch_live_status_updated', loadDispatchContext);
      window.removeEventListener('patitas_dispatch_zones_updated', loadDispatchContext);
    };
  }, []);

  // Banner compacto del próximo despacho disponible
  const liveDispatchSummary = useMemo(() => {
    const upcoming = getUpcomingDeliveryDates([1, 2, 3, 4, 5, 6], 4, { isFleetOnRoute });
    const nextStdDate = upcoming.find((d) => d.dayOfWeek !== 0) || upcoming[0] || null;

    if (!nextStdDate) {
      return { label: 'Próximo despacho: Mañana 10:00 hrs' };
    }

    if (nextStdDate.isToday) {
      const evalRes = evaluateSmartDeliverySchedule({
        isFleetOnRoute,
        selectedDateIso: nextStdDate.isoDate || '',
      });
      const firstStd = (evalRes.slots || []).find((s) => !s.isUrgent);
      const isMorning = firstStd && /10:00|13:00|ma[ñn]ana/i.test(firstStd.value || '');
      return {
        label: isMorning
          ? 'Próximo despacho: Hoy · 10:00 a 13:00 hrs'
          : 'Próximo despacho: Hoy · 15:30 a 19:30 hrs',
      };
    }

    if (nextStdDate.isTomorrow) {
      return { label: 'Próximo despacho: Mañana · 10:00 a 13:00 hrs' };
    }

    return {
      label: `Próximo despacho: ${nextStdDate.cleanLabel} · 10:00 hrs`,
    };
  }, [isFleetOnRoute]);

  // Agrupar productos visibles para el catálogo (misma fuente de verdad que la tienda)
  const visibleGroupedProducts = useMemo(() => {
    const active = allProducts.filter(
      (p) =>
        !p.isPaused &&
        !p.is_paused &&
        p.isActive !== false &&
        p.is_active !== false &&
        !isProductHidden(p, hiddenProducts)
    );
    return groupProductsForStore(active);
  }, [allProducts, hiddenProducts]);

  const needsPetSelection = !petFilter && !searchQuery.trim();

  // Detectar si el bloque de filtros salió de vista (solo cambia el estilo visual del botón Buscar, sin alterar nunca la altura sticky)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return undefined;
    if (needsPetSelection || !filtersSectionRef.current) {
      setIsFiltersOutOfView(false);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFiltersOutOfView(!entry.isIntersecting);
      },
      { rootMargin: '-56px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(filtersSectionRef.current);
    return () => observer.disconnect();
  }, [needsPetSelection]);

  const handleJumpToFilters = () => {
    if (filtersSectionRef.current) {
      filtersSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 320);
  };

  // Productos filtrados por tipo de mascota (para derivar categorías y marcas reales)
  const petScopedProducts = useMemo(() => {
    if (!petFilter) {
      return searchQuery.trim() ? visibleGroupedProducts : [];
    }
    return visibleGroupedProducts.filter((p) => p.petType === petFilter);
  }, [visibleGroupedProducts, petFilter, searchQuery]);

  // Categorías dinámicas disponibles
  const availableCategories = useMemo(() => {
    const map = new Map();
    petScopedProducts.forEach((p) => {
      const rawCat = String(p.category || '').trim();
      if (!rawCat) return;
      const key = normalizeText(rawCat);
      if (!map.has(key)) {
        map.set(key, rawCat);
      }
    });
    return ['Todas', ...Array.from(map.values())];
  }, [petScopedProducts]);

  // Opciones dinámicas de marcas para el desplegable (orden alfabético con contador)
  const brandDropdownOptions = useMemo(() => {
    const byKey = new Map();
    petScopedProducts.forEach((p) => {
      const b = String(p.brand || '').trim();
      if (!b) return;
      const key = normalizeText(b);
      const existing = byKey.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        byKey.set(key, { name: b, count: 1 });
      }
    });

    const sorted = Array.from(byKey.values())
      .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
      .map(({ name, count }) => ({
        value: name,
        label: `${name} (${count})`,
      }));

    return [{ value: 'Todas', label: 'Todas las marcas' }, ...sorted];
  }, [petScopedProducts]);

  // Resolver valor seleccionado tolerando mayúsculas/minúsculas desde ?marca=
  const resolvedBrandValue = useMemo(() => {
    if (brandFilter === 'Todas') return 'Todas';
    const target = normalizeText(brandFilter);
    const match = brandDropdownOptions.find((opt) => normalizeText(opt.value) === target);
    return match ? match.value : brandFilter;
  }, [brandFilter, brandDropdownOptions]);

  // Filtrado maestro + separación de disponibles vs agotados al final
  const { inStockProducts, outOfStockProducts } = useMemo(() => {
    const qNorm = normalizeText(searchQuery);
    const catNorm = normalizeText(categoryFilter);
    const brandNorm = normalizeText(brandFilter);

    const filtered = petScopedProducts.filter((product) => {
      if (categoryFilter !== 'Todas') {
        const pCat = normalizeText(product.category);
        if (pCat !== catNorm && !pCat.includes(catNorm)) return false;
      }

      if (brandFilter !== 'Todas') {
        const pBrand = normalizeText(product.brand);
        if (pBrand !== brandNorm) return false;
      }

      if (qNorm) {
        const haystack = [
          product.name,
          product.brand,
          product.category,
          product.tagline,
          product.mainProtein,
          ...(Array.isArray(product.ingredients) ? product.ingredients : []),
          ...(Array.isArray(product.weights) ? product.weights : []),
        ]
          .map(normalizeText)
          .join(' ');
        if (!haystack.includes(qNorm)) return false;
      }

      return true;
    });

    const available = [];
    const soldOut = [];
    filtered.forEach((p) => {
      if (isGroupOutOfStock(p)) {
        soldOut.push(p);
      } else {
        available.push(p);
      }
    });

    return { inStockProducts: available, outOfStockProducts: soldOut };
  }, [petScopedProducts, categoryFilter, brandFilter, searchQuery]);

  const totalMatches = inStockProducts.length + outOfStockProducts.length;
  const hasActiveFilters =
    categoryFilter !== 'Todas' ||
    brandFilter !== 'Todas' ||
    searchQuery.trim().length > 0;

  // Actualizar query params al cambiar filtros para que el link siempre sea compartible
  const syncUrlParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, val]) => {
      if (!val || val === 'Todas') {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    setSearchParams(next, { replace: true });
  };

  const handlePetChange = (nextPet) => {
    setPetFilter(nextPet);
    setCategoryFilter('Todas');
    setBrandFilter('Todas');
    syncUrlParams({ pet: nextPet, cat: '', marca: '' });
    if (nextPet === 'perros' || nextPet === 'gatos') {
      trackSelectSpecies(nextPet, 'catalogo');
    }
  };

  // Registrar búsquedas en el Catálogo Digital con debounce
  const filteredCountRef = useRef(filteredProducts.length);
  filteredCountRef.current = filteredProducts.length;

  useEffect(() => {
    const cleanQ = searchQuery.trim();
    if (cleanQ.length < 2) return;
    const timer = setTimeout(() => {
      trackSearch(cleanQ, filteredCountRef.current, petFilter || null, 'catalogo');
    }, 900);
    return () => clearTimeout(timer);
  }, [searchQuery, petFilter]);

  const handleCategoryChange = (nextCat) => {
    setCategoryFilter(nextCat);
    syncUrlParams({ cat: nextCat });
  };

  const handleBrandChange = (nextBrand) => {
    setBrandFilter(nextBrand);
    syncUrlParams({ marca: nextBrand });
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    syncUrlParams({ q: val.trim() });
  };

  const handleResetFilters = () => {
    setCategoryFilter('Todas');
    setBrandFilter('Todas');
    setSearchQuery('');
    syncUrlParams({ cat: '', marca: '', q: '' });
  };

  // Compartir enlace del catálogo (con filtros activos si existen)
  const handleShareCatalog = async () => {
    const shareUrl = window.location.href;
    const shareTitle = 'Catálogo Digital · Patitas del Sur 🐾';
    const shareText =
      'Mira el catálogo con stock en vivo y despacho a domicilio de Patitas del Sur:';

    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      }
    } catch {
      // Usuario canceló compartir nativo o no soportado en WebView
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareToast('¡Enlace del catálogo copiado!');
      setTimeout(() => setShareToast(''), 2200);
    } catch {
      setShareToast('Copia el enlace desde la barra superior');
      setTimeout(() => setShareToast(''), 2500);
    }
  };

  // Totales del carrito para la barra fija inferior
  const totalCartCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0),
    [cartItems]
  );
  const cartSubtotal = useMemo(
    () => cartItems.reduce((acc, item) => acc + (Number(item.price) || 0) * (item.quantity || 1), 0),
    [cartItems]
  );
  const freeShippingRemaining = Math.max(0, freeShippingThreshold - cartSubtotal);
  const freeShippingProgress = Math.min(100, (cartSubtotal / freeShippingThreshold) * 100);
  const hasFreeShipping = cartSubtotal >= freeShippingThreshold && totalCartCount > 0;

  const whatsappHelpUrl = `https://wa.me/56953332492?text=${encodeURIComponent(
    '¡Hola Patitas del Sur! 🐾 Estoy viendo su catálogo digital y necesito orientación para elegir el mejor alimento para mi mascota.'
  )}`;

  return (
    <div className="min-h-[100dvh] bg-[#FAF8F4] text-[#1D1D1F] flex flex-col">
      <SEOHead
        title={
          petFilter === 'perros'
            ? 'Catálogo Perros en Frutillar | Pedido Rápido'
            : petFilter === 'gatos'
              ? 'Catálogo Gatos en Frutillar | Pedido Rápido'
              : 'Catálogo Digital en Frutillar | Pedido Rápido con Stock en Vivo'
        }
        description="Compra alimento super premium, snacks naturales, arenas y antiparasitarios para perros y gatos con stock en vivo y despacho a domicilio el mismo día en todo Frutillar (urbano y parcelaciones). Envío gratis desde $25.000 CLP y Pedido Urgente los domingos."
        canonical="/catalogo"
        ogImage={
          petFilter === 'perros'
            ? '/images/og-perros-kira.jpg'
            : petFilter === 'gatos'
              ? '/images/og-gatos-jack.jpg'
              : '/images/og-patitas-frutillar.jpg'
        }
        keywords="catálogo alimento mascotas frutillar, comprar comida perros frutillar, comprar comida gatos frutillar, despacho mascotas frutillar, pedido urgente domingo frutillar"
        jsonLd={[
          getCollectionPageSchema({
            name: 'Catálogo Digital de Alimento para Mascotas en Frutillar',
            description:
              'Catálogo completo con stock en tiempo real para perros y gatos con despacho a domicilio en Frutillar.',
            url: '/catalogo',
            itemCount: visibleGroupedProducts.length,
          }),
          getBreadcrumbSchema([
            { name: 'Inicio', url: '/' },
            { name: 'Catálogo Digital', url: '/catalogo' },
          ]),
        ]}
      />

      {/* ================================================================= */}
      {/* CABECERA SUPERIOR EN FLUJO NORMAL (SCROLLEA SUAVE SIN SALTOS)     */}
      {/* ================================================================= */}
      <header className="bg-[#FAF8F4]">
        {isChristmas && <ChristmasTopGarland />}

        <div
          className={`max-w-4xl mx-auto px-3.5 sm:px-5 ${
            isChristmas ? 'pt-2 pb-2.5 space-y-2.5' : 'pt-3 pb-2 space-y-2'
          }`}
        >
          {/* Fila 1: Marca + Acciones discretas (Asesoría WhatsApp + Compartir) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src="/favicon.svg"
                    alt="Patitas del Sur"
                    className="w-9 h-9 rounded-xl shrink-0 shadow-xs"
                  />
                  {isChristmas && (
                    <LogoSantaHatOverlay className="absolute -top-2.5 -left-1.5 w-7 h-5" />
                  )}
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <h1
                    className={`text-base sm:text-lg font-black tracking-tight truncate leading-none ${
                      isChristmas ? 'text-[#14532D]' : 'text-[#1D1D1F]'
                    }`}
                  >
                    Patitas del Sur
                    <span className="sr-only"> — Catálogo de Alimento para Perros y Gatos en Frutillar</span>
                  </h1>
                  {isChristmas && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#991B1B] border border-[#F5BA13]/65 text-[10.5px] font-black shrink-0 shadow-2xs">
                      <span>Navidad</span>
                      <span aria-hidden="true">🎄</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Botones discretos de WhatsApp y Compartir */}
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={whatsappHelpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('catalogo_header', petFilter || null)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-extrabold transition-colors active:scale-95 ${
                    isChristmas
                      ? 'bg-[#15803D] hover:bg-[#166534] text-white border border-[#14532D]/20 shadow-2xs'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/90'
                  }`}
                  title="Consultar dudas por WhatsApp"
                  aria-label="Asesoría por WhatsApp"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span className="hidden xs:inline sm:inline">Asesoría</span>
                </a>

                <button
                  type="button"
                  onClick={handleShareCatalog}
                  className={`w-8 h-8 rounded-full bg-white text-[#1D1D1F] border flex items-center justify-center transition-colors active:scale-95 cursor-pointer ${
                    isChristmas
                      ? 'border-[#14532D]/20 hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
                      : 'border-[#1D1D1F]/12 hover:bg-[#FEF3C7]'
                  }`}
                  title="Compartir enlace del catálogo"
                  aria-label="Compartir enlace del catálogo"
                >
                  {shareToast ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Próximo despacho disponible + verificador voluntario de cobertura/sector */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 text-[11.5px] font-bold leading-snug ${
                  isChristmas
                    ? 'text-[#14532D] bg-[#F5EFE4]/85 border border-[#D97706]/20 rounded-xl px-2.5 py-1.5'
                    : 'text-[#78350F]'
                }`}
              >
                <Clock
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isChristmas ? 'text-[#B91C1C]' : 'text-[#D97706]'
                  }`}
                />
                <span>{liveDispatchSummary.label}</span>
              </div>

              <button
                type="button"
                onClick={() => setIsCoverageModalOpen(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition-all active:scale-95 cursor-pointer shrink-0 ${
                  verifiedSector?.inCoverage
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : verifiedSector
                      ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                      : 'bg-white text-[#1D1D1F] border-[#1D1D1F]/12 hover:bg-[#FEF3C7] hover:border-[#D97706]/40'
                }`}
              >
                <MapPin className="w-3 h-3 text-[#D97706] shrink-0" />
                <span className="truncate max-w-[190px]">
                  {verifiedSector
                    ? `${verifiedSector.sector}${verifiedSector.inCoverage ? ' · Despacho hoy' : ''}`
                    : 'Ver cobertura en tu sector'}
                </span>
              </button>
            </div>
          </div>

          {/* Toast sutil de enlace copiado */}
          {shareToast && (
            <div
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 animate-in fade-in duration-150 ${
                isChristmas ? 'bg-[#14532D] text-[#FDE68A]' : 'bg-[#1D1D1F] text-[#F5BA13]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{shareToast}</span>
            </div>
          )}

          {/* Bienvenida: bloques cuadrados grandes solo antes de elegir mascota */}
          {needsPetSelection && (
            <div className="flex items-center justify-center gap-3 pt-1.5 pb-1" role="group" aria-label="Seleccionar mascota">
              {[
                {
                  id: 'perros',
                  label: 'Perros',
                  emoji: '🐶',
                  christmasAvatar: CHRISTMAS_ASSETS.kiraAvatar,
                  christmasAlt: 'Kira con gorro de Navidad',
                },
                {
                  id: 'gatos',
                  label: 'Gatos',
                  emoji: '🐱',
                  christmasAvatar: CHRISTMAS_ASSETS.jackAvatar,
                  christmasAlt: 'Jack con gorro de Navidad',
                },
              ].map((tab) => {
                const isActive = petFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handlePetChange(tab.id)}
                    className={`rounded-2xl border-2 shadow-sm flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 group ${
                      isChristmas
                        ? isActive
                          ? 'w-[108px] h-[108px] sm:w-[116px] sm:h-[114px] bg-[#14532D] text-[#FDE68A] border-[#14532D] shadow-md'
                          : 'w-[108px] h-[108px] sm:w-[116px] sm:h-[114px] bg-white text-[#14532D] border-[#14532D]/25 hover:bg-[#14532D] hover:text-[#FDE68A] hover:border-[#14532D]'
                        : 'w-[92px] h-[92px] sm:w-[96px] sm:h-[96px] bg-white text-[#1D1D1F] border-[#F5BA13]/75 hover:border-[#F5BA13] hover:bg-[#FEF3C7]/45'
                    }`}
                  >
                    {isChristmas ? (
                      <img
                        src={tab.christmasAvatar}
                        alt={tab.christmasAlt}
                        width="60"
                        height="60"
                        loading="eager"
                        decoding="async"
                        className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover bg-[#FAF3E0] transition-transform duration-200 group-hover:scale-105 ${
                          isActive
                            ? 'ring-2 ring-[#FDE68A] shadow-xs'
                            : 'ring-2 ring-[#FDE68A]/90 group-hover:ring-[#FDE68A]'
                        }`}
                      />
                    ) : (
                      <span className="text-[30px] sm:text-[32px] leading-none" aria-hidden="true">
                        {tab.emoji}
                      </span>
                    )}
                    <span className="text-[13px] font-black tracking-tight leading-none">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* BARRA STICKY DE ALTURA CONSTANTE (~54px · 0px LAYOUT SHIFT)       */}
      {/* ================================================================= */}
      {!needsPetSelection && (
        <nav
          aria-label="Navegación rápida del catálogo"
          className={`sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-md border-y shadow-[0_4px_16px_-10px_rgba(29,29,31,0.14)] ${
            isChristmas ? 'border-[#14532D]/15' : 'border-[#1D1D1F]/10'
          }`}
        >
          <div className="max-w-4xl mx-auto px-3.5 sm:px-5 py-2 flex items-center justify-between gap-2">
            <div
              className={`flex-1 sm:flex-none sm:w-64 grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-white border shadow-2xs ${
                isChristmas ? 'border-[#14532D]/20' : 'border-[#1D1D1F]/12'
              }`}
              role="group"
              aria-label="Seleccionar mascota"
            >
              {[
                {
                  id: 'perros',
                  label: 'Perros',
                  emoji: '🐶',
                  christmasAvatar: CHRISTMAS_ASSETS.kiraAvatar,
                  christmasAlt: 'Kira con gorro de Navidad',
                },
                {
                  id: 'gatos',
                  label: 'Gatos',
                  emoji: '🐱',
                  christmasAvatar: CHRISTMAS_ASSETS.jackAvatar,
                  christmasAlt: 'Jack con gorro de Navidad',
                },
              ].map((tab) => {
                const isActive = petFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handlePetChange(tab.id)}
                    className={`h-9 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[13px] font-black transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? isChristmas
                          ? 'bg-[#14532D] text-[#FDE68A] shadow-xs'
                          : 'bg-[#1D1D1F] text-[#F5BA13] shadow-xs'
                        : isChristmas
                          ? 'text-[#14532D]/80 hover:text-[#14532D] hover:bg-[#F0FDF4]'
                          : 'text-[#1D1D1F]/70 hover:text-[#1D1D1F] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    {isChristmas ? (
                      <img
                        src={tab.christmasAvatar}
                        alt={tab.christmasAlt}
                        width="24"
                        height="24"
                        loading="eager"
                        decoding="async"
                        className={`w-6 h-6 rounded-full object-cover bg-[#FAF3E0] shrink-0 ${
                          isActive
                            ? 'ring-[1.5px] ring-[#FDE68A]'
                            : 'ring-1 ring-[#14532D]/25'
                        }`}
                      />
                    ) : (
                      <span className="text-base leading-none" aria-hidden="true">
                        {tab.emoji}
                      </span>
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleJumpToFilters}
              className={`h-10 px-3 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 ${
                hasActiveFilters
                  ? isChristmas
                    ? 'bg-[#FEF2F2] border-[#B91C1C]/45 text-[#991B1B] shadow-2xs'
                    : 'bg-[#FEF3C7] border-[#F5BA13] text-[#78350F] shadow-2xs'
                  : isFiltersOutOfView
                    ? isChristmas
                      ? 'bg-[#14532D] border-[#14532D] text-[#FDE68A] shadow-xs'
                      : 'bg-[#1D1D1F] border-[#1D1D1F] text-[#F5BA13] shadow-xs'
                    : isChristmas
                      ? 'bg-white border-[#14532D]/20 text-[#14532D] hover:border-[#B91C1C]/50 shadow-2xs'
                      : 'bg-white border-[#1D1D1F]/12 text-[#1D1D1F] hover:border-[#F5BA13] shadow-2xs'
              }`}
              aria-label="Ir al buscador y filtros"
            >
              <Search
                className={`w-3.5 h-3.5 shrink-0 ${
                  isFiltersOutOfView && !hasActiveFilters
                    ? isChristmas
                      ? 'text-[#FDE68A]'
                      : 'text-[#F5BA13]'
                    : isChristmas
                      ? 'text-[#B91C1C]'
                      : 'text-[#D97706]'
                }`}
              />
              <span>{hasActiveFilters ? 'Filtros' : 'Buscar'}</span>
              {hasActiveFilters && (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isChristmas ? 'bg-[#B91C1C]' : 'bg-[#D97706]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </nav>
      )}

      {/* ================================================================= */}
      {/* FILTROS EN FLUJO NATURAL (SCROLLEAN 1:1 CON EL DEDO SIN QUIEBRES) */}
      {/* ================================================================= */}
      {!needsPetSelection && (
        <section
          ref={filtersSectionRef}
          aria-label="Buscador y filtros del catálogo"
          className={`scroll-mt-16 bg-[#FAF8F4] border-b ${
            isChristmas ? 'border-[#14532D]/10' : 'border-[#1D1D1F]/8'
          }`}
        >
          <div className="max-w-4xl mx-auto px-3.5 sm:px-5 py-2.5 space-y-2.5">
            {/* Buscador Instantáneo */}
            <div className="relative">
              <Search
                className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                  isChristmas ? 'text-[#14532D]/60' : 'text-slate-400'
                }`}
              />
              <input
                ref={searchInputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={
                  petFilter === 'perros'
                    ? 'Buscar marca, alimento o snack...'
                    : petFilter === 'gatos'
                      ? 'Buscar alimento, arena o snack...'
                      : 'Buscar marca, alimento o snack...'
                }
                className={`w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white border text-[16px] sm:text-sm font-medium text-[#1D1D1F] placeholder:text-slate-400 outline-none shadow-2xs transition-all ${
                  isChristmas
                    ? 'border-[#14532D]/18 focus:border-[#14532D] focus:ring-2 focus:ring-[#14532D]/18'
                    : 'border-[#1D1D1F]/12 focus:border-[#F5BA13] focus:ring-2 focus:ring-[#F5BA13]/25'
                }`}
                aria-label="Buscar productos en el catálogo digital"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Chips deslizables de Categorías */}
            {availableCategories.length > 2 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
                {availableCategories.map((cat) => {
                  const isActive = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleCategoryChange(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-extrabold border whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-95 ${
                        isActive
                          ? isChristmas
                            ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-2xs'
                            : 'bg-[#F5BA13] text-[#1D1D1F] border-[#F5BA13] shadow-2xs'
                          : isChristmas
                            ? 'bg-white text-slate-700 border-[#14532D]/15 hover:border-[#14532D]/45'
                            : 'bg-white text-slate-700 border-[#1D1D1F]/12 hover:border-[#F5BA13]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selector desplegable de Marca */}
            {brandDropdownOptions.length > 2 && (
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                  <SlidersHorizontal
                    className={`w-3.5 h-3.5 ${isChristmas ? 'text-[#B91C1C]' : 'text-[#D97706]'}`}
                  />
                  <span>Marca:</span>
                </span>

                <div className="flex-1 sm:flex-none sm:w-64 min-w-0">
                  <CustomDropdown
                    id="digital-catalog-brand-filter"
                    value={resolvedBrandValue}
                    options={brandDropdownOptions}
                    onChange={(val) => handleBrandChange(val)}
                    placeholder={brandFilter !== 'Todas' ? brandFilter : 'Todas las marcas'}
                    usePortal
                    buttonClassName={`w-full px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                      resolvedBrandValue !== 'Todas'
                        ? isChristmas
                          ? 'bg-[#F0FDF4] border-[#14532D]/45 text-[#14532D] shadow-2xs'
                          : 'bg-[#FEF3C7]/70 border-[#F5BA13] shadow-2xs'
                        : isChristmas
                          ? 'bg-white border-[#14532D]/18 hover:border-[#14532D]/45'
                          : 'bg-white border-[#1D1D1F]/12 hover:border-[#F5BA13]'
                    }`}
                    popoverClassName="max-h-72"
                  />
                </div>

                {resolvedBrandValue !== 'Todas' && (
                  <button
                    type="button"
                    onClick={() => handleBrandChange('Todas')}
                    className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-[#1D1D1F]/12 text-slate-500 hover:text-[#1D1D1F] flex items-center justify-center shrink-0 transition-colors cursor-pointer active:scale-95"
                    title="Quitar filtro de marca"
                    aria-label="Quitar filtro de marca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* CONTENIDO PRINCIPAL: LISTA COMPACTA DE PRODUCTOS                  */}
      {/* ================================================================= */}
      <main
        className={`flex-1 max-w-4xl w-full mx-auto px-3.5 sm:px-5 pt-3.5 space-y-3.5 ${
          totalCartCount > 0 ? 'pb-40' : 'pb-12'
        }`}
      >
        {needsPetSelection ? (
          /* Estado inicial: el cliente elige primero entre Perros o Gatos */
          <section
            className={`bg-white rounded-3xl border px-6 py-8 sm:py-10 text-center space-y-4 shadow-xs ${
              isChristmas ? 'border-[#14532D]/15' : 'border-[#1D1D1F]/10'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-2xl ${
                isChristmas ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#FEF3C7] text-[#D97706]'
              }`}
            >
              {isChristmas ? '🎄' : '🐾'}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-black text-[#1D1D1F] tracking-tight">
                ¿Para quién buscas hoy?
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                Selecciona <strong className="text-[#1D1D1F]">Perros</strong> o{' '}
                <strong className="text-[#1D1D1F]">Gatos</strong> arriba para ver el catálogo con
                stock en vivo y despacho a domicilio.
              </p>
            </div>
            <div
              className={`pt-1 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold ${
                isChristmas ? 'text-[#14532D]' : 'text-[#78350F]'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  isChristmas
                    ? 'bg-[#F0FDF4] border-[#14532D]/25'
                    : 'bg-[#FEF3C7]/70 border-[#F5BA13]/40'
                }`}
              >
                <Truck
                  className={`w-3.5 h-3.5 ${isChristmas ? 'text-[#B91C1C]' : 'text-[#D97706]'}`}
                />
                <span>Envío gratis desde {formatCLP(freeShippingThreshold)}</span>
              </span>
            </div>
          </section>
        ) : (
          <>

            {/* Resumen de resultados + link limpiar filtros */}
            <div className="flex items-center justify-between gap-2 text-[11.5px] px-0.5">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <Sparkles
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isChristmas ? 'text-[#B91C1C]' : 'text-[#D97706]'
                  }`}
                />
                <span>
                  <strong className="text-[#1D1D1F] font-extrabold">{inStockProducts.length}</strong>{' '}
                  {inStockProducts.length === 1 ? 'producto disponible' : 'productos disponibles'}
                  {outOfStockProducts.length > 0 && (
                    <span className="text-slate-400"> · {outOfStockProducts.length} agotados</span>
                  )}
                </span>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className={`text-[11px] font-extrabold underline cursor-pointer shrink-0 ${
                    isChristmas
                      ? 'text-[#B91C1C] hover:text-[#14532D]'
                      : 'text-[#B45309] hover:text-[#1D1D1F]'
                  }`}
                >
                  Limpiar filtros
                </button>
              )}
            </div>

            {/* Estado de carga skeleton liviano */}
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white border border-[#1D1D1F]/8 p-3.5 flex items-stretch gap-3.5 animate-pulse"
                  >
                    <div className="w-28 sm:w-32 shrink-0 flex flex-col gap-1.5">
                      <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-slate-200/70" />
                      <div className="h-6 w-full rounded-xl bg-slate-200/70" />
                    </div>
                    <div className="flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-2">
                        <div className="h-3 w-20 bg-slate-200/70 rounded" />
                        <div className="h-4 w-4/5 bg-slate-200/70 rounded" />
                        <div className="h-7 w-32 bg-slate-200/70 rounded-full" />
                      </div>
                      <div className="flex justify-between items-end pt-2 border-t border-slate-100">
                        <div className="h-6 w-20 bg-slate-200/70 rounded" />
                        <div className="h-10 w-24 bg-slate-200/70 rounded-xl" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : totalMatches === 0 ? (
              /* Estado vacío amigable */
              <div className="bg-white rounded-3xl border border-[#1D1D1F]/10 p-8 text-center space-y-3 shadow-xs">
                <div
                  className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                    isChristmas ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#FEF3C7] text-[#D97706]'
                  }`}
                >
                  <Search className="w-6 h-6" />
                </div>
                <h2 className="text-base font-black text-[#1D1D1F]">
                  No encontramos productos con esos filtros
                </h2>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Prueba buscando otro término o pregúntanos directo por WhatsApp si necesitas un alimento específico.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer active:scale-95 transition-transform ${
                      isChristmas
                        ? 'bg-[#14532D] text-[#FDE68A]'
                        : 'bg-[#1D1D1F] text-[#F5BA13]'
                    }`}
                  >
                    {petFilter === 'perros'
                      ? 'Ver todo para Perros'
                      : petFilter === 'gatos'
                        ? 'Ver todo para Gatos'
                        : 'Limpiar filtros'}
                  </button>
                  <a
                    href={whatsappHelpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackWhatsAppClick('catalogo_sin_resultados', petFilter || null)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-black active:scale-95 transition-transform"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>Consultar por WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Lista de Productos Disponibles (1 columna en móvil, 2 en desktop) */}
                {inStockProducts.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
                    {inStockProducts.map((product) => (
                      <DigitalCatalogItemCard
                        key={product.id}
                        product={product}
                        cartItems={cartItems}
                        onAddToCart={onAddToCart}
                        onUpdateQuantity={onUpdateQuantity}
                        onRemoveItem={onRemoveItem}
                        onSelectProduct={onSelectProduct}
                        isChristmas={isChristmas}
                      />
                    ))}
                  </div>
                )}

                {/* Productos Agotados al final con etiqueta clara */}
                {outOfStockProducts.length > 0 && (
                  <section className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-2">
                      <div className="h-px flex-1 bg-[#1D1D1F]/10" />
                      <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                        Temporalmente agotados ({outOfStockProducts.length})
                      </span>
                      <div className="h-px flex-1 bg-[#1D1D1F]/10" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
                      {outOfStockProducts.map((product) => (
                        <DigitalCatalogItemCard
                          key={product.id}
                          product={product}
                          cartItems={cartItems}
                          onAddToCart={onAddToCart}
                          onUpdateQuantity={onUpdateQuantity}
                          onRemoveItem={onRemoveItem}
                          onSelectProduct={onSelectProduct}
                          isChristmas={isChristmas}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        )}

        {/* Pie discreto con info de pago y acceso a la web completa */}
        <footer
          className={`pt-4 pb-2 text-center space-y-2 border-t ${
            isChristmas ? 'border-[#14532D]/12' : 'border-[#1D1D1F]/8'
          }`}
        >
          <p className="text-[11px] text-slate-500 font-medium">
            Envío gratis desde <strong className="text-[#1D1D1F]">{formatCLP(freeShippingThreshold)}</strong> · Paga con Mercado Pago o Contra Entrega
          </p>
          <Link
            to="/"
            className={`inline-flex items-center gap-1 text-[11px] font-extrabold transition-colors ${
              isChristmas
                ? 'text-[#14532D] hover:text-[#B91C1C]'
                : 'text-[#B45309] hover:text-[#1D1D1F]'
            }`}
          >
            <span>Visitar sitio web completo</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </footer>
      </main>

      {/* ================================================================= */}
      {/* BARRA INFERIOR FIJA DEL CARRITO (STICKY CART BAR + SAFE AREA)     */}
      {/* ================================================================= */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 px-3 pt-2 pb-safe bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/95 to-transparent pointer-events-none">
          <div
            className={`max-w-4xl mx-auto pointer-events-auto rounded-2xl text-white shadow-[0_14px_34px_-8px_rgba(29,29,31,0.45)] border overflow-hidden animate-in slide-in-from-bottom-4 duration-200 ${
              isChristmas
                ? 'bg-[#14532D] border-[#F5BA13]/45'
                : 'bg-[#1D1D1F] border-[#F5BA13]/30'
            }`}
          >
            {/* Micro-barra superior de Envío Gratis */}
            <div
              className={`px-3.5 py-1.5 text-[11px] font-bold flex items-center justify-between gap-2 ${
                hasFreeShipping
                  ? isChristmas
                    ? 'bg-[#15803D] text-white'
                    : 'bg-emerald-600 text-white'
                  : isChristmas
                    ? 'bg-[#0F3F22] text-[#FDE68A]'
                    : 'bg-[#2A2620] text-[#FDE68A]'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                {hasFreeShipping ? (
                  <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />
                ) : (
                  <Truck className="w-3.5 h-3.5 text-[#F5BA13] shrink-0" />
                )}
                <span className="truncate">
                  {hasFreeShipping
                    ? '¡Envío Gratis desbloqueado en ventanas estándar!'
                    : `Te faltan ${formatCLP(freeShippingRemaining)} para Envío Gratis`}
                </span>
              </span>
              {!hasFreeShipping && (
                <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden shrink-0">
                  <div
                    className="h-full bg-[#F5BA13] transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              )}
            </div>

            {/* Acción principal: Resumen + Botón Ver Pedido y Comprar */}
            <div className="p-2.5 sm:p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 pl-1">
                <div
                  className={`relative w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    isChristmas
                      ? 'bg-white/10 border-[#FDE68A]/35 text-[#FDE68A]'
                      : 'bg-[#F5BA13]/15 border-[#F5BA13]/40 text-[#F5BA13]'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span
                    className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-black flex items-center justify-center shadow-xs ${
                      isChristmas
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-[#F5BA13] text-[#1D1D1F]'
                    }`}
                  >
                    {totalCartCount}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[10px] uppercase tracking-wider text-white/75 font-bold leading-none">
                    Subtotal ({totalCartCount} {totalCartCount === 1 ? 'un.' : 'uns.'})
                  </span>
                  <span
                    className={`block text-base sm:text-lg font-black leading-tight tabular-nums mt-0.5 ${
                      isChristmas ? 'text-[#FDE68A]' : 'text-white'
                    }`}
                  >
                    {formatCLP(cartSubtotal)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenCart}
                className={`px-4 sm:px-5 py-3 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer shrink-0 ${
                  isChristmas
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-[#B91C1C]/35'
                    : 'bg-[#F5BA13] hover:bg-[#e5ab0d] text-[#1D1D1F] shadow-[#F5BA13]/25'
                }`}
              >
                <span>Ver pedido y comprar</span>
                <ArrowRight className="w-4 h-4 stroke-[2.6]" />
              </button>
            </div>
          </div>
        </div>
      )}

      {isCoverageModalOpen && (
        <Suspense fallback={null}>
          <CoverageVerifierModal
            isOpen={isCoverageModalOpen}
            onClose={() => setIsCoverageModalOpen(false)}
            petType={petFilter || null}
            onVerified={(res) => setVerifiedSector(res)}
          />
        </Suspense>
      )}
    </div>
  );
}
