/**
 * Fuente Única de Verdad (Single Source of Truth) para Especies en Patitas del Sur.
 * Módulo ESM puro (sin React ni DOM) compartido por:
 * - Frontend React (Tienda, Catálogo Digital, Admin, Analítica)
 * - Vercel Serverless APIs (/api/og, /api/sitemap, /api/llms, /api/track)
 * - Build-time SEO Prerender (scripts/prerender-seo.mjs)
 */

export const SPECIES_LIST = [
  {
    id: 'perros',
    slug: 'perros',
    route: '/perros',
    label: 'Perros',
    shortLabel: 'Perros',
    singular: 'perro',
    singularLabel: 'Perro',
    petLabel: 'perro',
    catalogTitle: 'Alimento para Perros',
    emoji: '🐶',
    color: '#D97706',
    accentColor: '#F5BA13',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    publicMode: 'always', // 'always' | 'when_in_stock' | 'hidden'
    adminEnabled: true,
    dietProfile: 'carnivore',
    hasFeedingCalculator: true,
    hasBowlView: true,
    defaultWeightKg: 10,
    fallbackImage: '/images/dog_food_salmon.png',
    ogImage: '/images/og-perros-kira.jpg',
    ogImageAlt: 'Patitas del Sur — Catálogo para Perros con Kira en Frutillar',
    christmasAvatar: '/images/christmas/kira-avatar-navidad.webp',
    christmasAlt: 'Kira con gorro de Navidad',
    aliases: ['perros', 'perro', 'dog', 'dogs', 'canino', 'caninos', '🐶 perro', '🐶 perros'],
    seo: {
      title: 'Alimento y Snacks Naturales para Perros en Frutillar',
      description:
        'Catálogo de alimento super premium, recetas Grain Free, snacks naturales y antiparasitarios para perros con stock en vivo y despacho a domicilio el mismo día en Frutillar (urbano y parcelaciones). Envío gratis desde $25.000 CLP.',
      keywords:
        'alimento perros frutillar, comida perros frutillar, bravery perros frutillar, acana frutillar, grain free perros frutillar, despacho mascotas frutillar',
      breadcrumbName: 'Perros',
      catalogTitle: 'Catálogo Perros en Frutillar | Patitas del Sur',
      catalogDescription:
        'Alimento super premium, recetas Grain Free, snacks naturales y antiparasitarios para perros con stock en vivo y despacho el mismo día en Frutillar y alrededores. Envío gratis desde $25.000 CLP.',
    },
    hero: {
      eyebrowPrefix: 'Nutrición para Perros',
      heading: 'Su plato favorito, siempre en stock.',
      subheading:
        'Marcas super premium y formatos de ahorro con despacho el mismo día en Frutillar (urbano y parcelaciones).',
      searchPlaceholder: 'Buscar por marca, salmón, cordero, formato...',
      searchAriaLabel: 'Buscar alimento para perros',
      mascotNote: '¡los favoritos de Kira!',
      mascotFigureClass: 'cat-hero__mascot',
      mascotImage: '/images/kira_hero_still_alpha.png',
      mascotAlt: 'Kira, mascota de Patitas del Sur',
      mascotWidth: '528',
      mascotHeight: '660',
    },
    faq: {
      title: 'Preguntas Frecuentes sobre Alimento y Salud Canina en Frutillar',
      subtitle:
        'Respuestas directas y verificadas sobre nutrición sin granos, snacks naturales, antiparasitarios y despacho a domicilio en Frutillar.',
    },
  },
  {
    id: 'gatos',
    slug: 'gatos',
    route: '/gatos',
    label: 'Gatos',
    shortLabel: 'Gatos',
    singular: 'gato',
    singularLabel: 'Gato',
    petLabel: 'michi',
    catalogTitle: 'Alimento para Gatos',
    emoji: '🐱',
    color: '#1D1D1F',
    accentColor: '#C86D39',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
    publicMode: 'always',
    adminEnabled: true,
    dietProfile: 'carnivore',
    hasFeedingCalculator: true,
    hasBowlView: true,
    defaultWeightKg: 4,
    fallbackImage: '/images/cat_salmon_bag.png',
    ogImage: '/images/og-gatos-jack.jpg',
    ogImageAlt: 'Patitas del Sur — Catálogo para Gatos con Jack en Frutillar',
    christmasAvatar: '/images/christmas/jack-avatar-navidad.webp',
    christmasAlt: 'Jack con gorro de Navidad',
    aliases: ['gatos', 'gato', 'cat', 'cats', 'felino', 'felinos', 'michi', '🐱 gato', '🐱 gatos'],
    seo: {
      title: 'Alimento, Arena y Snacks para Gatos en Frutillar',
      description:
        'Catálogo de alimento felino super premium Grain Free, alimento húmedo, arena sanitaria y antiparasitarios para gatos con despacho a domicilio el mismo día en Frutillar (urbano y parcelaciones). Envío gratis desde $25.000 CLP.',
      keywords:
        'alimento gatos frutillar, comida gatos frutillar, arena gatos frutillar, bravery gatos frutillar, grain free gatos frutillar, tienda mascotas frutillar',
      breadcrumbName: 'Gatos',
      catalogTitle: 'Catálogo Gatos en Frutillar | Patitas del Sur',
      catalogDescription:
        'Alimento holístico, fórmulas Grain Free, alimento húmedo y arena sanitaria para gatos con stock en vivo y despacho el mismo día en Frutillar y alrededores. Envío gratis desde $25.000 CLP.',
    },
    hero: {
      eyebrowPrefix: 'Nutrición para Gatos',
      heading: 'Recetas para michis exigentes.',
      subheading:
        'Fórmulas ricas en proteína animal y humedad con despacho el mismo día en Frutillar (urbano y parcelaciones).',
      searchPlaceholder: 'Buscar por marca, salmón, pollo, paté, formato...',
      searchAriaLabel: 'Buscar alimento para gatos',
      mascotNote: '¡aprobado por Jack!',
      mascotFigureClass: 'cat-hero__mascot cat-hero__mascot--cat',
      mascotImage: '/images/jack_peek_alpha.png?v=1',
      mascotAlt: 'Jack, mascota de Patitas del Sur',
      mascotWidth: '882',
      mascotHeight: '773',
    },
    faq: {
      title: 'Preguntas Frecuentes sobre Alimento y Salud Felina en Frutillar',
      subtitle:
        'Respuestas directas sobre nutrición carnívora estricta, prevención urinaria, arena sanitaria y despacho a domicilio en Frutillar.',
    },
  },
  {
    id: 'conejos',
    slug: 'conejos',
    route: '/conejos',
    label: 'Conejos',
    shortLabel: 'Conejos',
    singular: 'conejo',
    singularLabel: 'Conejo',
    petLabel: 'conejo',
    catalogTitle: 'Alimento para Conejos',
    emoji: '🐰',
    color: '#0E8388',
    accentColor: '#14B8A6',
    badgeBg: 'bg-teal-50 text-teal-800 border-teal-200',
    publicMode: 'when_in_stock',
    adminEnabled: true,
    dietProfile: 'herbivore',
    hasFeedingCalculator: false,
    hasBowlView: false,
    defaultWeightKg: 2,
    fallbackImage: '/images/product-placeholder.webp',
    ogImage: '/images/og-conejos.jpg',
    ogImageAlt: 'Patitas del Sur — Alimento Natural para Conejos en Frutillar',
    christmasAvatar: '/images/christmas/conejo-avatar-navidad.webp',
    christmasAlt: 'Conejo con gorro de Navidad',
    aliases: ['conejos', 'conejo', 'rabbit', 'rabbits', 'lagomorfo', '🐰 conejo', '🐰 conejos'],
    seo: {
      title: 'Alimento Natural y Nutrición para Conejos en Frutillar',
      description:
        'Alimento balanceado, pellets ricos en fibra, heno y nutrición seleccionada para conejos con stock en vivo y despacho a domicilio el mismo día en Frutillar (urbano y parcelaciones). Envío gratis desde $25.000 CLP.',
      keywords:
        'alimento conejos frutillar, comida conejos frutillar, pellet conejo frutillar, heno conejo frutillar, tienda mascotas frutillar, despacho conejos frutillar',
      breadcrumbName: 'Conejos',
      catalogTitle: 'Catálogo Conejos en Frutillar | Patitas del Sur',
      catalogDescription:
        'Alimento balanceado y nutrición seleccionada para conejos con stock en vivo y despacho el mismo día en Frutillar y alrededores. Envío gratis desde $25.000 CLP.',
    },
    hero: {
      eyebrowPrefix: 'Nutrición para Conejos',
      heading: 'Nutrición fresca para orejas felices.',
      subheading:
        'Alimento seleccionado rico en fibra para cuidar su digestión y dientes, con despacho el mismo día en Frutillar y parcelaciones.',
      searchPlaceholder: 'Buscar alimento, pellet, heno, marca, formato...',
      searchAriaLabel: 'Buscar alimento para conejos',
      mascotNote: '¡fresco y rico en fibra!',
      mascotFigureClass: 'cat-hero__mascot cat-hero__mascot--cat',
      mascotImage: '/images/conejo_peek_alpha.png?v=1',
      mascotAlt: 'Conejo de orejas caídas, mascota de Patitas del Sur',
      mascotWidth: '880',
      mascotHeight: '779',
    },
    faq: {
      title: 'Preguntas Frecuentes sobre Alimento para Conejos en Frutillar',
      subtitle:
        'Guía práctica sobre pellets balanceados, fibra diaria, snacks y despacho a domicilio en Frutillar y parcelaciones.',
    },
  },
  {
    id: 'peces',
    slug: 'peces',
    route: '/peces',
    label: 'Peces',
    shortLabel: 'Peces',
    singular: 'pez',
    singularLabel: 'Pez',
    petLabel: 'peces',
    catalogTitle: 'Alimento para Peces',
    emoji: '🐟',
    color: '#0284C7',
    accentColor: '#38BDF8',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200',
    publicMode: 'when_in_stock',
    adminEnabled: true,
    dietProfile: 'aquatic',
    hasFeedingCalculator: false,
    hasBowlView: false,
    defaultWeightKg: 1,
    fallbackImage: '/images/product-placeholder.webp',
    ogImage: '/images/og-patitas-frutillar.jpg',
    ogImageAlt: 'Patitas del Sur — Alimento para Peces en Frutillar',
    christmasAvatar: null,
    christmasAlt: 'Peces Patitas del Sur',
    aliases: ['peces', 'pez', 'fish', 'acuario', 'acuarios', '🐟 pez', '🐟 peces'],
    seo: {
      title: 'Alimento y Accesorios para Peces en Frutillar',
      description:
        'Alimento en escamas, gránulos y cuidados para peces de agua fría y tropicales con stock en vivo y despacho el mismo día en Frutillar (urbano y parcelaciones). Envío gratis desde $25.000 CLP.',
      keywords:
        'alimento peces frutillar, comida peces frutillar, escamas peces frutillar, acuario frutillar, tienda mascotas frutillar',
      breadcrumbName: 'Peces',
      catalogTitle: 'Catálogo Peces en Frutillar | Patitas del Sur',
      catalogDescription:
        'Alimento y cuidados para peces de agua fría y tropicales con stock en vivo y despacho el mismo día en Frutillar y alrededores.',
    },
    hero: {
      eyebrowPrefix: 'Nutrición para Peces',
      heading: 'Agua limpia y nutrición balanceada.',
      subheading:
        'Alimento en escamas y gránulos de alta digestibilidad con despacho el mismo día en Frutillar y alrededores.',
      searchPlaceholder: 'Buscar escamas, gránulos, agua fría, tropical...',
      searchAriaLabel: 'Buscar alimento para peces',
      mascotNote: null,
      mascotFigureClass: '',
      mascotImage: null,
      mascotAlt: '',
      mascotWidth: '0',
      mascotHeight: '0',
    },
    faq: {
      title: 'Preguntas Frecuentes sobre Alimento para Peces en Frutillar',
      subtitle:
        'Respuestas rápidas sobre alimentación de peces de agua fría y tropicales y despacho en Frutillar.',
    },
  },
  {
    id: 'aves-de-corral',
    slug: 'aves-de-corral',
    route: '/aves-de-corral',
    label: 'Aves de Corral',
    shortLabel: 'Aves',
    singular: 'ave',
    singularLabel: 'Ave de Corral',
    petLabel: 'aves de corral',
    catalogTitle: 'Alimento para Aves de Corral',
    emoji: '🐔',
    color: '#B45309',
    accentColor: '#EA580C',
    badgeBg: 'bg-orange-50 text-orange-800 border-orange-200',
    publicMode: 'when_in_stock',
    adminEnabled: true,
    dietProfile: 'poultry',
    hasFeedingCalculator: false,
    hasBowlView: false,
    defaultWeightKg: 2,
    fallbackImage: '/images/product-placeholder.webp',
    ogImage: '/images/og-patitas-frutillar.jpg',
    ogImageAlt: 'Patitas del Sur — Alimento para Aves de Corral en Frutillar',
    christmasAvatar: null,
    christmasAlt: 'Aves de Corral Patitas del Sur',
    aliases: [
      'aves-de-corral',
      'aves_de_corral',
      'aves_corral',
      'aves',
      'ave',
      'gallinas',
      'gallina',
      'ponedoras',
      'pollos',
      'corral',
      '🐔 ave',
      '🐔 aves',
      '🐔 aves de corral',
    ],
    seo: {
      title: 'Alimento para Aves de Corral y Gallinas Ponedoras en Frutillar',
      description:
        'Alimento balanceado para gallinas ponedoras, aves de corral, granos y suplementos con despacho a domicilio y parcelaciones en Frutillar y alrededores (~9 km). Envío gratis desde $25.000 CLP.',
      keywords:
        'alimento gallinas ponedoras frutillar, alimento aves de corral frutillar, comida gallinas frutillar, maiz partido frutillar, despacho parcelaciones frutillar',
      breadcrumbName: 'Aves de Corral',
      catalogTitle: 'Catálogo Aves de Corral en Frutillar | Patitas del Sur',
      catalogDescription:
        'Alimento para gallinas ponedoras y aves de corral con stock en bodega local y despacho directo a parcelaciones en Frutillar.',
    },
    hero: {
      eyebrowPrefix: 'Nutrición para Aves de Corral',
      heading: 'Sacos directo a tu parcela hoy.',
      subheading:
        'Alimento para gallinas ponedoras y aves de corral con stock local y despacho el mismo día en Frutillar y parcelaciones.',
      searchPlaceholder: 'Buscar ponedora, maíz, grano, saco, formato...',
      searchAriaLabel: 'Buscar alimento para aves de corral',
      mascotNote: null,
      mascotFigureClass: '',
      mascotImage: null,
      mascotAlt: '',
      mascotWidth: '0',
      mascotHeight: '0',
    },
    faq: {
      title: 'Preguntas Frecuentes sobre Alimento para Aves de Corral en Frutillar',
      subtitle:
        'Información sobre raciones para ponedoras, formatos en sacos y despacho directo a parcelaciones en Frutillar.',
    },
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES_LIST.map((s) => [s.id, s]));

export const VALID_SPECIES_IDS = SPECIES_LIST.map((s) => s.id);

/**
 * Normaliza cualquier representación de especie (singular, plural, inglés, con emoji)
 * hacia su ID canónico ('perros' | 'gatos' | 'conejos' | 'peces' | 'aves-de-corral'),
 * o 'ambos' si es transversal. Devuelve null si no coincide con ninguna especie conocida.
 */
export function normalizeSpeciesId(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (!cleaned) return null;
  if (cleaned === 'ambos' || cleaned === 'todos' || cleaned === 'varios') return 'ambos';
  if (SPECIES_BY_ID[cleaned]) return cleaned;

  for (const sp of SPECIES_LIST) {
    if (sp.aliases.some((alias) => alias.toLowerCase() === cleaned)) {
      return sp.id;
    }
  }

  // Coincidencia parcial segura para strings con emojis o nombres compuestos
  if (cleaned.includes('conej') || cleaned.includes('rabbit')) return 'conejos';
  if (cleaned.includes('peces') || cleaned.includes('pez') || cleaned.includes('acuario')) return 'peces';
  if (
    cleaned.includes('corral') ||
    cleaned.includes('gallin') ||
    cleaned.includes('ponedora') ||
    cleaned.includes('ave')
  ) {
    return 'aves-de-corral';
  }
  if (cleaned.includes('gato') || cleaned.includes('cat') || cleaned.includes('felin') || cleaned.includes('michi')) {
    return 'gatos';
  }
  if (cleaned.includes('perro') || cleaned.includes('dog') || cleaned.includes('canin')) {
    return 'perros';
  }

  return null;
}

/**
 * Devuelve la configuración completa de la especie (con fallback seguro a 'perros').
 */
export function getSpeciesConfig(raw, fallbackId = 'perros') {
  const id = normalizeSpeciesId(raw);
  if (id && SPECIES_BY_ID[id]) return SPECIES_BY_ID[id];
  return fallbackId ? SPECIES_BY_ID[fallbackId] || SPECIES_LIST[0] : null;
}

/**
 * Busca una especie a partir de una ruta pathname (ej. '/conejos' o '/aves-de-corral').
 */
export function getSpeciesByRoute(pathname) {
  const clean = String(pathname || '').toLowerCase().replace(/\/+$/, '') || '/';
  return SPECIES_LIST.find((s) => clean === s.route || clean.startsWith(`${s.route}/`)) || null;
}

/**
 * Determina si un producto pertenece a una especie específica.
 */
export function productMatchesSpecies(product, targetSpeciesId) {
  const target = normalizeSpeciesId(targetSpeciesId);
  if (!target || target === 'ambos') return true;
  const prodSpecies = normalizeSpeciesId(product?.petType || product?.pet_type);
  if (prodSpecies === 'ambos') {
    // Los productos 'ambos' tradicionalmente aplican a perros y gatos
    return target === 'perros' || target === 'gatos';
  }
  return prodSpecies === target;
}

/**
 * Verifica si un producto está activo y con stock positivo para habilitar especies 'when_in_stock'.
 */
export function isProductLiveInStock(product) {
  if (!product) return false;
  if (product.isPaused || product.is_paused) return false;
  if (product.isActive === false || product.is_active === false) return false;
  if (product.isOutOfStock) return false;

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.some(
      (v) => !v.isPaused && !v.is_paused && v.isActive !== false && Number(v.stock ?? 0) > 0
    );
  }

  const stockVal = product.totalStock ?? product.stock;
  if (stockVal === undefined || stockVal === null) return true;
  return Number(stockVal) > 0;
}

/**
 * Devuelve la lista de especies visibles públicamente según el inventario vivo:
 * - publicMode === 'always' -> siempre visible (Perros, Gatos)
 * - publicMode === 'when_in_stock' -> visible automáticamente apenas exista >= 1 producto activo con stock > 0
 * - publicMode === 'hidden' -> nunca visible públicamente
 */
export function getVisiblePublicSpecies(products = [], { includeAlways = true } = {}) {
  const activeStockSpecies = new Set();
  if (Array.isArray(products)) {
    for (const p of products) {
      if (!isProductLiveInStock(p)) continue;
      const spId = normalizeSpeciesId(p.petType || p.pet_type);
      if (spId && spId !== 'ambos') {
        activeStockSpecies.add(spId);
      }
    }
  }

  return SPECIES_LIST.filter((sp) => {
    if (sp.publicMode === 'hidden') return false;
    if (sp.publicMode === 'always') return includeAlways;
    if (sp.publicMode === 'when_in_stock') return activeStockSpecies.has(sp.id);
    return false;
  });
}

/**
 * Helper de etiqueta amigable con emoji para badges, tablas, CRM y facturas.
 */
export function getSpeciesBadgeLabel(raw, { plural = false } = {}) {
  const id = normalizeSpeciesId(raw);
  if (id === 'ambos') return '🐾 Varios / Ambos';
  const sp = id ? SPECIES_BY_ID[id] : null;
  if (!sp) return '🐾 Mascotas';
  return `${sp.emoji} ${plural ? sp.label : sp.singularLabel}`;
}

export function getSpeciesEmoji(raw) {
  const id = normalizeSpeciesId(raw);
  if (id === 'ambos') return '🐾';
  return id && SPECIES_BY_ID[id] ? SPECIES_BY_ID[id].emoji : '🐾';
}
