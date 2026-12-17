import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Check,
  ShoppingBag,
  Sparkles,
  ChevronDown,
  ExternalLink,
  Calculator,
  Leaf,
  FileText,
  CalendarClock,
  Minus,
  Plus,
} from 'lucide-react';
import {
  getDefaultAvailableVariantIndex,
  getFlavorSwatchStyle,
  resolveProductImage,
} from '../utils/productVariants';
import { getSpeciesConfig } from '../config/speciesConfig';
import {
  resolveDisplayProduct,
  extractGuaranteedAnalysis,
  extractIngredientList,
  buildNutritionHighlights,
  isDryFoodProduct,
  isNonFoodProduct,
  resolveFeedingRows,
  resolveActiveFeedingRow,
  estimateFormatDurationDays,
} from '../utils/productNutrition';
import { formatCLP } from '../utils/formatters';
import FeedingCalculatorTab from './product/FeedingCalculatorTab';

const TOP_INGREDIENTS_COUNT = 6;

const resolveInitialWeight = (product, initialVariant) => {
  const list = product?.variants || [];
  if (list.length > 0) {
    if (initialVariant?.variantId) {
      const byId = list.find((v) => String(v.id) === String(initialVariant.variantId));
      if (byId?.format || byId?.weight) return byId.format || byId.weight;
    }
    if (initialVariant?.format) {
      const byFmt = list.find(
        (v) => v.format === initialVariant.format || v.weight === initialVariant.format
      );
      if (byFmt?.format || byFmt?.weight) return byFmt.format || byFmt.weight;
    }
    const defaultVariant = list[getDefaultAvailableVariantIndex(list)];
    if (defaultVariant?.format || defaultVariant?.weight) {
      return defaultVariant.format || defaultVariant.weight;
    }
  }
  if (initialVariant?.format) return initialVariant.format;
  return Array.isArray(product?.weights) && product.weights[0] ? product.weights[0] : '';
};

/**
 * Ficha Rápida de Producto (Mobile-First Bottom Sheet + Desktop 2-Column Modal).
 * Permite inspeccionar resumen nutricional, ingredientes con divulgación progresiva
 * y calculadora de ración diaria (alimento seco) sin salir del catálogo.
 */
export default function ProductModal({
  product,
  initialVariant = null,
  cartItems = [],
  onClose,
  onAddToCart,
}) {
  const [selectedWeight, setSelectedWeight] = useState(() =>
    resolveInitialWeight(product, initialVariant)
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('summary');
  const [showAllIngredients, setShowAllIngredients] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Estado interno de la Calculadora de Ración (solo alimentos secos elegibles)
  const speciesCfg = getSpeciesConfig(product?.petType || product?.pet_type);
  const isDog = speciesCfg?.id === 'perros';
  const [wizardStep, setWizardStep] = useState(1);
  const [selectedLifeStage, setSelectedLifeStage] = useState(null);
  const [selectedBreedSize, setSelectedBreedSize] = useState(null);
  const [petWeight, setPetWeight] = useState(() => String(speciesCfg?.defaultWeightKg || 10));

  // Sincronizar estado si cambia el producto o la variante inicial
  useEffect(() => {
    const nextSpecies = getSpeciesConfig(product?.petType || product?.pet_type);
    setSelectedWeight(resolveInitialWeight(product, initialVariant));
    setQuantity(1);
    setActiveTab('summary');
    setShowAllIngredients(false);
    setActiveImageIdx(0);
    setWizardStep(1);
    setSelectedLifeStage(null);
    setSelectedBreedSize(null);
    setPetWeight(String(nextSpecies?.defaultWeightKg || 10));
  }, [product, initialVariant]);

  // Reiniciar galería y cantidad al cambiar de variante dentro de la ficha
  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
    setShowAllIngredients(false);
  }, [selectedWeight]);

  // Bloqueo de scroll del fondo + cierre con tecla Escape
  useEffect(() => {
    if (!product || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  const variants = useMemo(() => product?.variants || [], [product?.variants]);
  const activeVariant = useMemo(
    () =>
      variants.find((v) => v.format === selectedWeight || v.weight === selectedWeight) ||
      variants[0] ||
      null,
    [variants, selectedWeight]
  );

  const isFlavorFamily = Boolean(product?.hasFlavorVariants);
  const displayProduct = useMemo(
    () => resolveDisplayProduct(product, activeVariant),
    [product, activeVariant]
  );

  // Galería de imágenes limpia (respetando la variante activa)
  const modalImages = useMemo(() => {
    if (!product) return [];
    const list = [];
    const pushUnique = (img) => {
      if (
        img &&
        typeof img === 'string' &&
        !img.includes('photo-1568640347023-a616a30bc3bd') &&
        !list.includes(img.trim())
      ) {
        list.push(img.trim());
      }
    };

    if (isFlavorFamily && activeVariant) {
      pushUnique(activeVariant.image);
      if (Array.isArray(activeVariant.images)) activeVariant.images.forEach(pushUnique);
    } else {
      pushUnique(activeVariant?.image);
      pushUnique(product.image);
      if (Array.isArray(product.images)) product.images.forEach(pushUnique);
    }

    if (list.length === 0) {
      list.push(resolveProductImage(activeVariant || product));
    }
    return list;
  }, [product, activeVariant, isFlavorFamily]);

  const currentImage = modalImages[activeImageIdx] || modalImages[0] || resolveProductImage(product);

  // Derivaciones nutricionales reales (sin porcentajes inventados)
  const { primaryGuaranteed, secondaryGuaranteed } = useMemo(
    () => extractGuaranteedAnalysis(displayProduct, { includeFallbacks: false }),
    [displayProduct]
  );
  const ingredientList = useMemo(() => extractIngredientList(displayProduct), [displayProduct]);
  const highlights = useMemo(() => buildNutritionHighlights(displayProduct), [displayProduct]);
  const displayBenefits = useMemo(
    () => (Array.isArray(displayProduct?.benefits) ? displayProduct.benefits.filter(Boolean) : []),
    [displayProduct]
  );

  const isNonFood = useMemo(() => isNonFoodProduct(displayProduct), [displayProduct]);
  const hasNutritionTab =
    primaryGuaranteed.length > 0 || secondaryGuaranteed.length > 0 || ingredientList.length > 0;
  const hasFeedingTab = useMemo(() => isDryFoodProduct(displayProduct), [displayProduct]);

  const availableTabs = useMemo(() => {
    const tabs = [{ id: 'summary', label: 'Resumen', icon: FileText }];
    if (hasNutritionTab) {
      tabs.push({ id: 'nutrition', label: isNonFood ? 'Ficha' : 'Nutrición', icon: Leaf });
    }
    if (hasFeedingTab) tabs.push({ id: 'feeding', label: 'Ración', icon: Calculator });
    return tabs;
  }, [hasNutritionTab, hasFeedingTab, isNonFood]);

  // Si al cambiar de variante la pestaña activa ya no existe, volver a Resumen
  const safeActiveTab = availableTabs.some((t) => t.id === activeTab) ? activeTab : 'summary';

  // Guía de ración diaria (solo cuando aplica alimento seco)
  const customFeedingGuide =
    displayProduct?.feedingGuide &&
    Array.isArray(displayProduct.feedingGuide.rows) &&
    displayProduct.feedingGuide.rows.length > 0
      ? displayProduct.feedingGuide
      : null;

  const feedingGuide = useMemo(
    () =>
      hasFeedingTab
        ? resolveFeedingRows({
            isDog,
            selectedLifeStage,
            selectedBreedSize,
            customFeedingGuide,
          })
        : [],
    [hasFeedingTab, isDog, selectedLifeStage, selectedBreedSize, customFeedingGuide]
  );

  const activeFeedingRow = useMemo(
    () =>
      hasFeedingTab
        ? resolveActiveFeedingRow({ feedingGuide, petWeight, customFeedingGuide })
        : null,
    [hasFeedingTab, feedingGuide, petWeight, customFeedingGuide]
  );

  const estimatedDuration = useMemo(
    () => estimateFormatDurationDays(selectedWeight, activeFeedingRow?.maint),
    [selectedWeight, activeFeedingRow?.maint]
  );

  if (!product) return null;

  const resolvedFormat =
    selectedWeight ||
    activeVariant?.format ||
    activeVariant?.weight ||
    (Array.isArray(product.weights) && product.weights[0]) ||
    'Estándar';

  const unitPrice = Number(activeVariant?.price ?? product.price ?? 0);
  const originalPrice = activeVariant?.originalPrice || product.originalPrice || null;
  const activeStock =
    activeVariant && typeof activeVariant.stock === 'number'
      ? activeVariant.stock
      : typeof product.stock === 'number'
        ? product.stock
        : 10;
  const isOutOfStock =
    activeStock <= 0 || Boolean(activeVariant?.isPaused || product?.isPaused || product?.isOutOfStock);

  const resolvedVariantId = activeVariant?.id || product.productId || product.id;
  const inCartQty = (cartItems || [])
    .filter(
      (ci) =>
        (ci.id === resolvedVariantId || ci.productId === resolvedVariantId) &&
        (ci.weight === resolvedFormat || ci.selectedWeight === resolvedFormat || !resolvedFormat)
    )
    .reduce((sum, ci) => sum + (Number(ci.quantity) || 0), 0);

  const remainingStock = Math.max(0, activeStock - inCartQty);
  const isMaxStockInCart = !isOutOfStock && remainingStock <= 0;
  const effectiveQty =
    isOutOfStock || isMaxStockInCart ? 0 : Math.max(1, Math.min(quantity, remainingStock));

  const subtotal = unitPrice * Math.max(1, effectiveQty);
  const clubPoints = Math.floor(subtotal / 1000);
  const displayBadge = displayProduct?.badge || null;
  const displayTagline = displayProduct?.tagline || '';

  const topIngredients = ingredientList.slice(0, TOP_INGREDIENTS_COUNT);
  const remainingIngredients = ingredientList.slice(TOP_INGREDIENTS_COUNT);

  const handleAdd = () => {
    if (isOutOfStock || isMaxStockInCart || effectiveQty <= 0) return;

    const itemToAdd = activeVariant
      ? {
          ...product,
          id: activeVariant.id || product.id,
          productId: activeVariant.id || product.id,
          name: isFlavorFamily
            ? activeVariant.name ||
              (activeVariant.format ? `${product.name} - ${activeVariant.format}` : product.name)
            : product.name,
          image: activeVariant.image || product.image,
          sku: activeVariant.sku || product.sku,
          price: activeVariant.price,
          unitCostNeto: activeVariant.unitCostNeto,
          shippingUnitCost: activeVariant.shippingUnitCost || product.shippingUnitCost || 0,
          format: resolvedFormat,
          weight: resolvedFormat,
          selectedWeight: resolvedFormat,
          stock: activeStock,
        }
      : {
          ...product,
          image: currentImage,
          price: unitPrice,
          format: resolvedFormat,
          weight: resolvedFormat,
          selectedWeight: resolvedFormat,
          stock: activeStock,
        };

    onAddToCart(itemToAdd, resolvedFormat, effectiveQty);
    onClose?.();
  };

  const fullDetailLink = `/producto/${activeVariant?.id || product.id}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha rápida de ${product.name}`}
      onClick={onClose}
      className="variant-backdrop-enter fixed inset-0 z-[70] flex items-end md:items-center justify-center p-0 md:p-4 bg-[#1D1D1F]/65 backdrop-blur-xs"
    >
      {/* Contenedor: Bottom Sheet en móvil (92dvh), Modal 2 columnas en escritorio (88vh) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="variant-sheet-enter md:animate-none relative w-full md:max-w-3xl bg-white rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl border border-[#1D1D1F]/10 max-h-[92dvh] md:max-h-[88vh] flex flex-col md:flex-row"
      >
        {/* =================================================================== */}
        {/* COLUMNA IZQUIERDA (SOLO DESKTOP): Showcase + Galería + Link Ficha   */}
        {/* =================================================================== */}
        <div className="hidden md:flex md:w-[40%] bg-[#FAF8F4] p-6 flex-col items-center justify-between relative border-r border-[#1D1D1F]/8 shrink-0">
          {displayBadge && (
            <span className="self-start text-[10.5px] font-black px-2.5 py-1 rounded-full bg-[#1D1D1F] text-[#F5BA13] border border-[#F5BA13]/30 shadow-xs">
              {displayBadge}
            </span>
          )}

          <div className="flex-1 flex flex-col items-center justify-center w-full py-3">
            <img
              src={currentImage}
              alt={product.name}
              className={`w-56 h-56 object-contain drop-shadow-md transition-opacity ${
                isOutOfStock ? 'grayscale opacity-50' : ''
              }`}
            />

            {modalImages.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-4 flex-wrap">
                {modalImages.slice(0, 4).map((imgUrl, i) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`w-11 h-11 rounded-xl bg-white border p-1 cursor-pointer transition-all ${
                      activeImageIdx === i
                        ? 'border-[#F5BA13] ring-2 ring-[#F5BA13]/35'
                        : 'border-[#1D1D1F]/10 opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`Ver imagen ${i + 1}`}
                  >
                    <img src={imgUrl} alt="" className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link
            to={fullDetailLink}
            state={activeVariant?.id ? { variantId: activeVariant.id } : undefined}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#B45309] hover:text-[#1D1D1F] transition-colors"
          >
            <span>Ver página completa del producto</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* =================================================================== */}
        {/* COLUMNA PRINCIPAL (MÓVIL FULL / DESKTOP 60%): 3 ZONAS FIJAS         */}
        {/* =================================================================== */}
        <div className="flex-1 min-w-0 flex flex-col max-h-[92dvh] md:max-h-[88vh]">
          {/* ZONA 1: CABECERA FIJA + PESTAÑAS */}
          <div className="shrink-0 bg-white border-b border-[#1D1D1F]/8">
            {/* Indicador de arrastre móvil */}
            <div className="md:hidden w-full pt-2.5 pb-1 flex justify-center">
              <div className="w-11 h-1.5 bg-[#1D1D1F]/20 rounded-full" />
            </div>

            {/* Identidad compacta del producto + Botón Cerrar */}
            <div className="px-4 md:px-6 pt-2 md:pt-5 pb-3 flex items-start gap-3">
              {/* Miniatura en móvil */}
              <div className="md:hidden relative w-16 h-16 rounded-2xl bg-[#FAF8F4] border border-[#1D1D1F]/10 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src={currentImage}
                  alt={product.name}
                  className={`w-full h-full object-contain ${isOutOfStock ? 'grayscale opacity-50' : ''}`}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#D97706]">
                    {product.brand || product.category || 'Patitas del Sur'}
                  </span>
                  {!isOutOfStock && activeStock <= 3 && (
                    <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F5BA13]/40">
                      {activeStock === 1 ? '¡Última u.!' : `Quedan ${activeStock}`}
                    </span>
                  )}
                </div>

                <h2 className="font-heading font-extrabold text-[15.5px] md:text-xl text-[#1D1D1F] leading-snug line-clamp-2 mt-0.5">
                  {product.name}
                </h2>

                <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                  <span className="text-lg md:text-2xl font-black text-[#1D1D1F] leading-none tabular-nums">
                    {formatCLP(unitPrice)}
                  </span>
                  {originalPrice && Number(originalPrice) > unitPrice && (
                    <span className="text-xs text-slate-400 line-through font-semibold tabular-nums">
                      {formatCLP(originalPrice)}
                    </span>
                  )}
                  {!isOutOfStock && unitPrice >= 1000 && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#B45309]">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>+{Math.floor(unitPrice / 1000)} pts</span>
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 md:w-10 md:h-10 min-w-[40px] min-h-[40px] rounded-full bg-[#FAF8F4] hover:bg-[#FEF3C7] text-[#1D1D1F] border border-[#1D1D1F]/10 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
                aria-label="Cerrar ficha del producto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Barra de Pestañas (solo si hay más de 1 pestaña aplicable) */}
            {availableTabs.length > 1 && (
              <div className="px-4 md:px-6 pb-2.5">
                <div
                  role="tablist"
                  aria-label="Secciones de la ficha del producto"
                  className="grid gap-1 p-1 rounded-2xl bg-[#FAF8F4] border border-[#1D1D1F]/8"
                  style={{ gridTemplateColumns: `repeat(${availableTabs.length}, minmax(0, 1fr))` }}
                >
                  {availableTabs.map((tab) => {
                    const TabIcon = tab.icon;
                    const isActive = safeActiveTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#1D1D1F] text-[#F5BA13] shadow-xs'
                            : 'text-slate-600 hover:text-[#1D1D1F]'
                        }`}
                      >
                        <TabIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ZONA 2: CUERPO SCROLLEABLE */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 md:px-6 py-4 space-y-4">
            {/* ==================== TAB 1: RESUMEN ==================== */}
            {safeActiveTab === 'summary' && (
              <div className="space-y-4">
                {/* Píldoras nutricionales ejecutivas */}
                {highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {highlights.map((pill) => (
                      <span
                        key={pill.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7]/75 border border-[#F5BA13]/45 text-[11px] font-extrabold text-[#78350F]"
                      >
                        <span aria-hidden="true">{pill.emoji}</span>
                        <span>{pill.label}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Descripción corta */}
                {displayTagline && (
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-medium">
                    {displayTagline}
                  </p>
                )}

                {/* Selector de Sabores o Tamaños */}
                {variants.length > 1 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>
                        {isFlavorFamily ? 'Sabor:' : 'Formato:'}{' '}
                        <strong className="text-[#1D1D1F] font-extrabold">{resolvedFormat}</strong>
                      </span>
                      <span className="text-[10.5px] text-slate-400 font-semibold">
                        {variants.length} {isFlavorFamily ? 'variedades' : 'tamaños'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {variants.map((v, idx) => {
                        const fmt = v.format || v.weight;
                        const isSelected = resolvedFormat === fmt;
                        const vOut = (typeof v.stock === 'number' ? v.stock : 10) <= 0 || Boolean(v.isPaused);
                        const swatch = isFlavorFamily ? getFlavorSwatchStyle(fmt) : null;

                        return (
                          <button
                            key={v.id || idx}
                            type="button"
                            onClick={() => setSelectedWeight(fmt)}
                            aria-pressed={isSelected}
                            className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer active:scale-95 ${
                              isSelected
                                ? 'bg-[#1D1D1F] text-[#F5BA13] border-[#1D1D1F] shadow-xs ring-2 ring-[#F5BA13]/35'
                                : vOut
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-70'
                                  : 'bg-[#FAF8F4] text-[#1D1D1F] border-[#1D1D1F]/15 hover:border-[#F5BA13] hover:bg-[#FEF3C7]/60'
                            }`}
                          >
                            {swatch && (
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-white/80"
                                style={{ backgroundColor: swatch.primaryColor }}
                              />
                            )}
                            <span>{fmt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  resolvedFormat &&
                  resolvedFormat !== 'Estándar' && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500 font-bold">Formato:</span>
                      <span className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#1D1D1F]/12 font-extrabold text-[#1D1D1F]">
                        {resolvedFormat}
                      </span>
                    </div>
                  )
                )}

                {/* Beneficios destacados (visibles en móvil y PC) */}
                {displayBenefits.length > 0 && (
                  <div className="rounded-2xl bg-[#FAF8F4] border border-[#1D1D1F]/8 p-3.5 space-y-2">
                    <h3 className="text-[10.5px] font-black text-slate-500 uppercase tracking-wider">
                      Beneficios destacados
                    </h3>
                    <ul className="space-y-1.5">
                      {displayBenefits.slice(0, 4).map((b, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs font-semibold text-slate-700 leading-snug"
                        >
                          <Check className="w-3.5 h-3.5 text-[#D97706] stroke-[2.8] shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Enlace a ficha completa (visible en móvil; en desktop ya está en columna izq) */}
                <div className="md:hidden pt-1 flex justify-center">
                  <Link
                    to={fullDetailLink}
                    state={activeVariant?.id ? { variantId: activeVariant.id } : undefined}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B45309] hover:text-[#1D1D1F] py-1"
                  >
                    <span>Ver ficha completa del producto</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* ==================== TAB 2: NUTRICIÓN / FICHA TÉCNICA ==================== */}
            {safeActiveTab === 'nutrition' && (
              <div className="space-y-4">
                {/* Análisis Garantizado o Especificaciones Técnicas */}
                {(primaryGuaranteed.length > 0 || secondaryGuaranteed.length > 0) && (
                  <div className="space-y-2">
                    <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      {isNonFood ? 'Especificaciones clave' : 'Análisis garantizado'}
                    </h3>
                    {primaryGuaranteed.length > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        {primaryGuaranteed.map((metric) => (
                          <div
                            key={metric.label}
                            className="rounded-2xl bg-[#FAF8F4] border border-[#1D1D1F]/8 px-3.5 py-2.5 flex flex-col justify-between"
                          >
                            <span className="text-[10.5px] font-bold text-slate-500">
                              {metric.label}
                            </span>
                            <span className="text-lg font-black text-[#1D1D1F] tabular-nums mt-0.5 leading-tight">
                              {metric.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {secondaryGuaranteed.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {secondaryGuaranteed.map((metric) => (
                          <span
                            key={metric.label}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border border-[#1D1D1F]/10 text-[11px] font-bold text-slate-700"
                          >
                            <span className="text-slate-500">{metric.label}:</span>
                            <strong className="text-[#1D1D1F] tabular-nums">{metric.value}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Ingredientes / Composición con divulgación progresiva */}
                {ingredientList.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                          {isNonFood ? 'Composición y características' : 'Ingredientes principales'}
                        </h3>
                        <p className="text-[10.5px] text-slate-400 font-medium">
                          {isNonFood
                            ? 'Componentes y atributos principales del producto'
                            : 'Ordenados de mayor a menor proporción en la fórmula'}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F5BA13]/40 text-[10px] font-black shrink-0">
                        {ingredientList.length} total
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {topIngredients.map((ing, idx) => (
                        <span
                          key={`${ing}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#FAF8F4] border border-[#1D1D1F]/10 text-xs font-bold text-[#1D1D1F]"
                        >
                          <span className="w-4 h-4 rounded-full bg-[#FEF3C7] text-[#92400E] text-[9.5px] font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span>{ing}</span>
                        </span>
                      ))}
                    </div>

                    {remainingIngredients.length > 0 && (
                      <div className="rounded-2xl border border-[#1D1D1F]/10 bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowAllIngredients((prev) => !prev)}
                          aria-expanded={showAllIngredients}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-[#78350F] bg-[#FAF8F4]/70 hover:bg-[#FEF3C7]/45 transition-colors cursor-pointer"
                        >
                          <span>
                            {showAllIngredients
                              ? 'Ocultar lista completa'
                              : `Ver lista completa (+${remainingIngredients.length} ${isNonFood ? 'detalles' : 'ingredientes'})`}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#D97706] transition-transform duration-200 ${
                              showAllIngredients ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {showAllIngredients && (
                          <div className="px-3.5 py-3 text-[11.5px] leading-relaxed text-slate-600 font-medium border-t border-[#1D1D1F]/8">
                            {remainingIngredients.join(', ')}.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1 flex justify-center md:justify-start">
                  <Link
                    to={fullDetailLink}
                    state={activeVariant?.id ? { variantId: activeVariant.id } : undefined}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B45309] hover:text-[#1D1D1F]"
                  >
                    <span>
                      {isNonFood
                        ? 'Ver ficha completa del producto'
                        : 'Explorar ingredientes y bowl en ficha completa'}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* ==================== TAB 3: RACIÓN DIARIA (SOLO ALIMENTO SECO) ==================== */}
            {safeActiveTab === 'feeding' && hasFeedingTab && (
              <div className="space-y-3">
                {wizardStep === 'result' && estimatedDuration && (
                  <div className="rounded-2xl bg-[#FEF3C7]/85 border border-[#F5BA13] px-3.5 py-2.5 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-[#78350F] leading-snug">
                      Con el formato <strong className="text-[#1D1D1F]">{resolvedFormat}</strong> este
                      saco rinde aproximadamente{' '}
                      <strong className="text-[#1D1D1F]">{estimatedDuration}</strong>.
                    </p>
                  </div>
                )}

                <FeedingCalculatorTab
                  product={displayProduct}
                  isDog={isDog}
                  wizardStep={wizardStep}
                  setWizardStep={setWizardStep}
                  selectedLifeStage={selectedLifeStage}
                  setSelectedLifeStage={setSelectedLifeStage}
                  selectedBreedSize={selectedBreedSize}
                  setSelectedBreedSize={setSelectedBreedSize}
                  petWeight={petWeight}
                  setPetWeight={setPetWeight}
                  feedingGuide={feedingGuide}
                  activeFeedingRow={activeFeedingRow}
                  customFeedingGuide={customFeedingGuide}
                />
              </div>
            )}
          </div>

          {/* ZONA 3: PIE FIJO DE COMPRA (SIEMPRE AL ALCANCE DEL PULGAR) */}
          <div className="shrink-0 px-4 md:px-6 pt-3 pb-safe md:pb-5 border-t border-[#1D1D1F]/8 bg-white space-y-2">
            {inCartQty > 0 && !isOutOfStock && (
              <div className="flex items-center justify-between text-[11px] font-bold text-[#78350F] bg-[#FEF3C7]/65 border border-[#F5BA13]/40 rounded-xl px-3 py-1.5">
                <span>Ya tienes {inCartQty} {inCartQty === 1 ? 'unidad' : 'unidades'} de este formato en tu pedido</span>
                {isMaxStockInCart && <span className="text-rose-700 font-black">Tope stock</span>}
              </div>
            )}

            <div className="flex items-center gap-2.5">
              {/* Stepper de cantidad */}
              <div
                className={`inline-flex items-center border rounded-2xl p-0.5 shrink-0 ${
                  isOutOfStock || isMaxStockInCart
                    ? 'bg-slate-100 border-slate-200 opacity-60'
                    : 'border-[#1D1D1F]/15 bg-[#FAF8F4]'
                }`}
              >
                <button
                  type="button"
                  disabled={isOutOfStock || isMaxStockInCart || effectiveQty <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center text-[#1D1D1F] hover:bg-[#FEF3C7] rounded-xl active:scale-90 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Disminuir cantidad"
                >
                  <Minus className="w-3.5 h-3.5 stroke-[2.8]" />
                </button>
                <span className="w-7 text-center text-sm font-black text-[#1D1D1F] tabular-nums">
                  {effectiveQty}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || isMaxStockInCart || effectiveQty >= remainingStock}
                  onClick={() => setQuantity((q) => Math.min(remainingStock, q + 1))}
                  className="w-9 h-9 flex items-center justify-center text-[#1D1D1F] hover:bg-[#FEF3C7] rounded-xl active:scale-90 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Aumentar cantidad"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                </button>
              </div>

              {/* Botón principal Agregar */}
              <button
                type="button"
                disabled={isOutOfStock || isMaxStockInCart}
                onClick={handleAdd}
                className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                  isOutOfStock || isMaxStockInCart
                    ? 'bg-rose-50 text-rose-700 border border-rose-200 cursor-not-allowed'
                    : 'bg-[#1D1D1F] hover:bg-black text-[#F5BA13] shadow-md cursor-pointer'
                }`}
              >
                {isOutOfStock ? (
                  <>
                    <X className="w-4 h-4 text-rose-500" />
                    <span>Agotado</span>
                  </>
                ) : isMaxStockInCart ? (
                  <span>Máximo disponible en tu pedido</span>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>Agregar · {formatCLP(subtotal)}</span>
                  </>
                )}
              </button>
            </div>

            {!isOutOfStock && clubPoints > 0 && (
              <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500 px-0.5">
                <span className="inline-flex items-center gap-1 text-[#B45309] font-bold">
                  <Sparkles className="w-3 h-3" />
                  <span>Sumas +{clubPoints} pts Club Patitas</span>
                </span>
                <span>Despacho mismo día en Frutillar</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
