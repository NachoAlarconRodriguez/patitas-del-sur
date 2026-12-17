import { cleanIngredientName } from '../services/productsService';
import { getSpeciesConfig } from '../config/speciesConfig';

/**
 * Fusiona los atributos nutricionales específicos de la variante activa (ej. sabor)
 * con fallback seguro al producto maestro.
 */
export function resolveDisplayProduct(product, activeVariant = null) {
  if (!product) return null;
  if (!activeVariant) return product;

  const hasVariantIngredients =
    Array.isArray(activeVariant.ingredients) && activeVariant.ingredients.length > 0;
  const hasVariantGa =
    activeVariant.guaranteedAnalysis &&
    typeof activeVariant.guaranteedAnalysis === 'object' &&
    Object.keys(activeVariant.guaranteedAnalysis).length > 0;
  const hasVariantBenefits =
    Array.isArray(activeVariant.benefits) && activeVariant.benefits.length > 0;

  return {
    ...product,
    id: activeVariant.id || product.id,
    sku: activeVariant.sku || product.sku,
    image: activeVariant.image || product.image,
    images:
      Array.isArray(activeVariant.images) && activeVariant.images.length > 0
        ? activeVariant.images
        : product.images,
    tagline: activeVariant.tagline || product.tagline,
    badge: activeVariant.badge || product.badge,
    targetStageLabel: activeVariant.targetStageLabel || product.targetStageLabel,
    ingredients: hasVariantIngredients ? activeVariant.ingredients : product.ingredients,
    guaranteedAnalysis: hasVariantGa
      ? activeVariant.guaranteedAnalysis
      : product.guaranteedAnalysis,
    benefits: hasVariantBenefits ? activeVariant.benefits : product.benefits,
    bowlConfig: activeVariant.bowlConfig || product.bowlConfig,
    feedingGuide: activeVariant.feedingGuide || product.feedingGuide,
    mainProtein: activeVariant.mainProtein || product.mainProtein,
    proteinValue: activeVariant.proteinValue ?? product.proteinValue,
    proteinPercent: activeVariant.proteinPercent ?? product.proteinPercent,
    proteinSubtitle: activeVariant.proteinSubtitle || product.proteinSubtitle,
    animalPercent: activeVariant.animalPercent ?? product.animalPercent,
    animalPercentDetail: activeVariant.animalPercentDetail || product.animalPercentDetail,
    lifeStage: activeVariant.lifeStage || product.lifeStage,
    grainLevel: activeVariant.grainLevel || product.grainLevel,
  };
}

/**
 * Extrae y clasifica el Análisis Garantizado en métricas principales (Proteína, Grasa, Fibra, Humedad)
 * y secundarias (Omega 3/6, Cenizas, Calcio, etc.).
 * Con `includeFallbacks: false` solo devuelve métricas con datos reales del producto.
 */
export function extractGuaranteedAnalysis(displayProduct, { includeFallbacks = false } = {}) {
  const analysis =
    displayProduct?.guaranteedAnalysis && typeof displayProduct.guaranteedAnalysis === 'object'
      ? displayProduct.guaranteedAnalysis
      : {};
  const entries = Object.entries(analysis).filter(
    ([k, v]) => String(k || '').trim() !== '' && v !== null && v !== undefined && String(v).trim() !== ''
  );

  const proteinFallback = displayProduct?.proteinValue
    ? `${displayProduct.proteinValue}%`
    : displayProduct?.proteinPercent
      ? `${displayProduct.proteinPercent}%`
      : null;

  const PRIMARY_SPECS = [
    {
      label: 'Proteína Cruda',
      shortLabel: 'Proteína',
      test: (k) => /prote[ií]na/i.test(k) || /protein/i.test(k),
      fallback: proteinFallback || (includeFallbacks ? '32%' : null),
    },
    {
      label: 'Grasa Cruda',
      shortLabel: 'Grasa',
      test: (k) => /grasa/i.test(k) || /fat/i.test(k) || /l[ií]pido/i.test(k),
      fallback: includeFallbacks ? '16%' : null,
    },
    {
      label: 'Fibra Cruda',
      shortLabel: 'Fibra',
      test: (k) => /fibra/i.test(k) || /fiber/i.test(k),
      fallback: includeFallbacks ? '4%' : null,
    },
    {
      label: 'Humedad',
      shortLabel: 'Humedad',
      test: (k) => /humedad/i.test(k) || /moisture/i.test(k),
      fallback: includeFallbacks ? '10%' : null,
    },
  ];

  const matchedKeys = new Set();
  const primaryList = [];

  PRIMARY_SPECS.forEach((spec) => {
    const foundEntry = entries.find(([k]) => spec.test(k));
    if (foundEntry) {
      matchedKeys.add(foundEntry[0]);
      primaryList.push({
        label: spec.label,
        shortLabel: spec.shortLabel,
        value: String(foundEntry[1]).trim(),
      });
    } else if (spec.fallback) {
      primaryList.push({
        label: spec.label,
        shortLabel: spec.shortLabel,
        value: spec.fallback,
      });
    }
  });

  const secondaryList = entries
    .filter(([k]) => !matchedKeys.has(k) && !PRIMARY_SPECS.some((s) => s.test(k)))
    .map(([k, v]) => ({ label: k, value: String(v).trim() }));

  return { primaryGuaranteed: primaryList, secondaryGuaranteed: secondaryList };
}

/**
 * Normaliza la lista de ingredientes limpios (mantiene el orden original por peso).
 */
export function extractIngredientList(displayProduct) {
  if (!displayProduct) return [];
  if (Array.isArray(displayProduct.ingredients)) {
    return displayProduct.ingredients
      .map((i) => cleanIngredientName(i) || (typeof i === 'string' ? i.trim() : ''))
      .filter(Boolean);
  }
  if (typeof displayProduct.ingredients === 'string' && displayProduct.ingredients.trim()) {
    return displayProduct.ingredients
      .split(',')
      .map((i) => cleanIngredientName(i) || i.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Determina si un producto corresponde a higiene/arena sanitaria o accesorio (no es alimento).
 */
export function isNonFoodProduct(displayProduct) {
  if (!displayProduct) return false;
  const cat = String(displayProduct.category || '').toLowerCase();
  if (/alimento|seco|h[uú]medo|lata|sobre|snack|premio|heno|forraje|pellet/i.test(cat)) return false;
  return /arena|sanitaria|higiene|accesorio|juguete|antiparasit|pipeta|collar|sustrato|viruta|lecho|jaula|bebedero|comedero|filtro|acuario|pecera|nido/i.test(cat);
}

/**
 * Genera hasta 4 píldoras ejecutivas clave para la pestaña Resumen.
 */
export function buildNutritionHighlights(displayProduct) {
  if (!displayProduct) return [];
  const pills = [];
  const species = getSpeciesConfig(displayProduct.petType || displayProduct.pet_type);
  const isCarnivore = species?.dietProfile === 'carnivore';

  if (isNonFoodProduct(displayProduct)) {
    if (displayProduct.badge) {
      pills.push({ id: 'badge', emoji: '✨', label: displayProduct.badge });
    }
    const stageLabel = displayProduct.targetStageLabel;
    if (stageLabel) {
      pills.push({ id: 'stage', emoji: '🐾', label: stageLabel });
    }
    const analysis =
      displayProduct.guaranteedAnalysis && typeof displayProduct.guaranteedAnalysis === 'object'
        ? Object.entries(displayProduct.guaranteedAnalysis).filter(
            ([k, v]) => !String(k).startsWith('_') && v !== null && v !== undefined && String(v).trim() !== ''
          )
        : [];
    for (const [k, v] of analysis) {
      if (pills.length >= 4) break;
      const val = String(v).trim();
      if (val.length <= 28) {
        pills.push({ id: `spec-${k}`, emoji: '✓', label: `${k}: ${val}` });
      }
    }
    return pills.slice(0, 4);
  }

  const isGrainFree =
    isCarnivore &&
    (/grain\s*free|sin\s*granos/i.test(
      [displayProduct.grainLevel, displayProduct.badge, displayProduct.tagline].filter(Boolean).join(' ')
    ) ||
      /^(bravery|acana|orijen|taste)/i.test(String(displayProduct.brand || '').trim()));

  const proteinNum = displayProduct.proteinValue ?? displayProduct.proteinPercent;
  if (proteinNum) {
    pills.push({ id: 'protein', emoji: isCarnivore ? '🥩' : '🌿', label: `${proteinNum}% Proteína` });
  }

  if (displayProduct.animalPercent && isCarnivore) {
    pills.push({ id: 'animal', emoji: '🍗', label: `${displayProduct.animalPercent}% origen animal` });
  } else if (displayProduct.mainProtein) {
    pills.push({ id: 'mainProtein', emoji: isCarnivore ? '🍖' : '🌿', label: displayProduct.mainProtein });
  }

  const stageLabel = displayProduct.targetStageLabel || displayProduct.lifeStage;
  if (stageLabel) {
    pills.push({ id: 'stage', emoji: species?.emoji || '🐾', label: stageLabel });
  }

  if (displayProduct.isVeterinary) {
    pills.push({ id: 'vet', emoji: '🩺', label: 'Receta Veterinaria' });
  } else if (isGrainFree) {
    pills.push({ id: 'grainFree', emoji: '🌾', label: 'Grain Free' });
  } else if (displayProduct.grainLevel && isCarnivore) {
    pills.push({ id: 'grainLevel', emoji: '✨', label: displayProduct.grainLevel });
  } else if (displayProduct.badge && pills.length < 4) {
    pills.push({ id: 'badge', emoji: '✨', label: displayProduct.badge });
  }

  return pills.slice(0, 4);
}

/**
 * Determina si un producto es Alimento Seco elegible para la calculadora de ración diaria.
 * Excluye explícitamente alimento húmedo (latas, sobres, pouches, patés), arenas, snacks,
 * antiparasitarios y accesorios. Para especies no carnívoras, requiere una guía explícita.
 */
export function isDryFoodProduct(displayProduct) {
  if (!displayProduct) return false;
  const species = getSpeciesConfig(displayProduct.petType || displayProduct.pet_type);
  const hasExplicitGuide =
    displayProduct.feedingGuide &&
    Array.isArray(displayProduct.feedingGuide.rows) &&
    displayProduct.feedingGuide.rows.length > 0;

  // Para conejos, peces y aves de corral no aplicar tablas genéricas de perro/gato
  if (species && !species.hasFeedingCalculator) {
    return Boolean(hasExplicitGuide);
  }

  const cat = String(displayProduct.category || '').toLowerCase();
  const name = String(displayProduct.name || '').toLowerCase();
  const combined = `${cat} ${name}`;

  if (displayProduct.hasFlavorVariants) return false;
  if (
    /h[uú]medo|lata\b|sobre\b|pouch|pat[eé]|snack|premio|hueso|arena|sanitaria|antiparasit|pipeta|collar|juguete|accesorio|suplemento|elixir|aceite|sustrato|viruta|lecho/i.test(
      combined
    )
  ) {
    return false;
  }

  if (/alimento\s*seco|seco|pellet|croqueta/i.test(cat)) {
    return true;
  }

  if (hasExplicitGuide) {
    return true;
  }

  return false;
}

/**
 * Construye las filas de ración diaria (idéntico a ProductDetailView).
 */
export function resolveFeedingRows({
  isDog,
  selectedLifeStage,
  selectedBreedSize,
  customFeedingGuide = null,
}) {
  if (customFeedingGuide) {
    if (customFeedingGuide.type === 'weight_only') {
      return customFeedingGuide.rows.map((row, idx) => ({
        ...row,
        id: row.id || `custom-feed-${idx + 1}`,
        maint: row.maint || row.grams || '—',
        hasDirectConditionValue: true,
      }));
    }

    if (customFeedingGuide.type === 'cat_all_stages') {
      const stageRows =
        selectedLifeStage === 'cachorro' && Array.isArray(customFeedingGuide.kittenRows)
          ? customFeedingGuide.kittenRows
          : Array.isArray(customFeedingGuide.adultRows)
            ? customFeedingGuide.adultRows
            : customFeedingGuide.rows;
      return stageRows.map((row, idx) => ({
        ...row,
        id: row.id || `custom-stage-${idx + 1}`,
        maint: row.maint || '—',
        hasDirectConditionValue: true,
      }));
    }

    const conditionKey =
      selectedLifeStage && ['intact', 'neutered', 'overweight'].includes(selectedLifeStage)
        ? selectedLifeStage
        : 'neutered';

    return customFeedingGuide.rows.map((row, idx) => {
      const directValue = row[conditionKey];
      const fallbackValue = row.neutered || row.intact || row.maint || '—';
      return {
        ...row,
        id: row.id || `custom-feed-${idx + 1}`,
        maint: directValue || fallbackValue,
        hasDirectConditionValue: Boolean(directValue),
      };
    });
  }

  if (!isDog) {
    if (selectedLifeStage === 'cachorro') {
      return [
        { id: 'cat-k1', min: 0, max: 1.5, label: '0.5 - 1.5 kg (Gatito 2-6 meses)', maint: '35 - 55 g / día' },
        { id: 'cat-k2', min: 1.51, max: 3, label: '1.5 - 3 kg (Gatito Joven 6-12 meses)', maint: '55 - 75 g / día' },
      ];
    }
    return [
      { id: 'cat-a1', min: 0, max: 3, label: '1 - 3 kg (Gato Pequeño)', maint: '30 - 50 g / día' },
      { id: 'cat-a2', min: 3.01, max: 5, label: '3 - 5 kg (Gato Promedio)', maint: '50 - 70 g / día' },
      { id: 'cat-a3', min: 5.01, max: 999, label: '5 kg+ (Gato Grande / Robusto)', maint: '70 - 95 g / día' },
    ];
  }

  if (selectedLifeStage === 'cachorro') {
    return [
      { id: 'pup-1', min: 0, max: 5, label: '1 - 5 kg (Cachorro Pequeño)', maint: '60 - 120 g / día' },
      { id: 'pup-2', min: 5.01, max: 15, label: '5 - 15 kg (Cachorro Mediano)', maint: '120 - 280 g / día' },
      { id: 'pup-3', min: 15.01, max: 30, label: '15 - 30 kg (Cachorro Grande)', maint: '280 - 450 g / día' },
      { id: 'pup-4', min: 30.01, max: 999, label: '30 kg+ (Cachorro Gigante)', maint: '450 - 650 g / día' },
    ];
  }

  if (selectedBreedSize === 'pequena') {
    return [
      { id: 'mini-1', min: 0, max: 3, label: '1 - 3 kg (Toy / Mini)', maint: '30 - 65 g / día' },
      { id: 'mini-2', min: 3.01, max: 6, label: '3 - 6 kg (Raza Pequeña)', maint: '65 - 110 g / día' },
      { id: 'mini-3', min: 6.01, max: 10, label: '6 - 10 kg (Pequeño - Mediano)', maint: '110 - 160 g / día' },
    ];
  }

  if (selectedBreedSize === 'grande') {
    return [
      { id: 'g-1', min: 15, max: 25, label: '15 - 25 kg (Raza Grande)', maint: '230 - 350 g / día' },
      { id: 'g-2', min: 25.01, max: 40, label: '25 - 40 kg (Raza Muy Grande)', maint: '350 - 500 g / día' },
      { id: 'g-3', min: 40.01, max: 999, label: '40 kg+ (Raza Gigante)', maint: '500 - 680 g / día' },
    ];
  }

  return [
    { id: 'm-1', min: 0, max: 5, label: '1 - 5 kg (Pequeño)', maint: '45 - 90 g / día' },
    { id: 'm-2', min: 5.01, max: 15, label: '5 - 15 kg (Mediano)', maint: '110 - 220 g / día' },
    { id: 'm-3', min: 15.01, max: 30, label: '15 - 30 kg (Grande)', maint: '220 - 380 g / día' },
    { id: 'm-4', min: 30.01, max: 999, label: '30 kg+ (Gigante)', maint: '380 - 520 g / día' },
  ];
}

/**
 * Resuelve la fila activa según el peso ingresado, aplicando `extraPerKgOver` si corresponde.
 */
export function resolveActiveFeedingRow({ feedingGuide = [], petWeight, customFeedingGuide = null }) {
  if (!Array.isArray(feedingGuide) || feedingGuide.length === 0) return null;
  const currentWeightNum = parseFloat(petWeight) || 0;
  const matchedFeedingRow =
    feedingGuide.find((row) => currentWeightNum >= row.min && currentWeightNum <= row.max) ||
    (currentWeightNum > (feedingGuide[feedingGuide.length - 1]?.max || 0)
      ? feedingGuide[feedingGuide.length - 1]
      : feedingGuide[0]);

  if (!matchedFeedingRow) return null;

  const extraRule = customFeedingGuide?.extraPerKgOver;
  if (extraRule && currentWeightNum > Number(extraRule.thresholdKg)) {
    const extraKg = currentWeightNum - Number(extraRule.thresholdKg);
    const totalGrams = Math.round(Number(extraRule.baseGrams) + extraKg * Number(extraRule.gramsPerKg));
    const cupsText = customFeedingGuide.cupGrams
      ? ` (~${(totalGrams / Number(customFeedingGuide.cupGrams)).toFixed(1).replace('.', ',')} tazas)`
      : '';
    return {
      ...matchedFeedingRow,
      maint: `${totalGrams} g / día${cupsText}`,
    };
  }

  return matchedFeedingRow;
}

/**
 * Estima cuántos días rinde un saco (ej. "11,35 kg") dada una ración diaria (ej. "180 - 220 g / día").
 */
export function estimateFormatDurationDays(formatStr, dailyMaintStr) {
  if (!formatStr || !dailyMaintStr) return null;

  const weightMatch = String(formatStr).match(/(\d+(?:[.,]\d+)?)\s*(kg|kilos|kilo|g|gr|gramos)\b/i);
  if (!weightMatch) return null;

  let bagGrams = parseFloat(weightMatch[1].replace(',', '.'));
  if (!Number.isFinite(bagGrams) || bagGrams <= 0) return null;
  if (/^k/i.test(weightMatch[2])) {
    bagGrams *= 1000;
  }

  // Extraer gramos diarios (rango "120 - 180 g" o valor único "150 g")
  const cleanMaint = String(dailyMaintStr).replace(/\([^)]*\)/g, '');
  const rangeMatch = cleanMaint.match(/(\d+(?:[.,]\d+)?)\s*[-–a]\s*(\d+(?:[.,]\d+)?)\s*g/i);
  if (rangeMatch) {
    const minG = parseFloat(rangeMatch[1].replace(',', '.'));
    const maxG = parseFloat(rangeMatch[2].replace(',', '.'));
    if (minG > 0 && maxG > 0) {
      const minDays = Math.max(1, Math.round(bagGrams / maxG));
      const maxDays = Math.max(minDays, Math.round(bagGrams / minG));
      return minDays === maxDays ? `~${minDays} días` : `~${minDays} a ${maxDays} días`;
    }
  }

  const singleMatch = cleanMaint.match(/(\d+(?:[.,]\d+)?)\s*g/i);
  if (singleMatch) {
    const gramsPerDay = parseFloat(singleMatch[1].replace(',', '.'));
    if (gramsPerDay > 0) {
      const days = Math.max(1, Math.round(bagGrams / gramsPerDay));
      return `~${days} días`;
    }
  }

  return null;
}
