import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, Trash2, Sparkles, Stethoscope, Info } from 'lucide-react';
import {
  getDefaultAvailableVariantIndex,
  resolveProductImage,
} from '../../utils/productVariants';
import { formatCLP } from '../../utils/formatters';
import VariantSelector from './VariantSelector';
import { CardSnowflakeAccent } from './CatalogChristmasDecor';

/**
 * Tarjeta vertical compacta de producto para el Catálogo Digital Express (/catalogo).
 * Optimizada para selección con una mano en WebViews de Instagram y WhatsApp.
 */
export default function DigitalCatalogItemCard({
  product,
  cartItems = [],
  onAddToCart,
  onUpdateQuantity,
  onRemoveItem,
  onSelectProduct,
  isChristmas = false,
}) {
  const hasUserSelectedRef = useRef(false);
  const lastProductIdRef = useRef(product?.id);
  const variants = useMemo(() => product?.variants || [], [product?.variants]);
  const isFlavorFamily = Boolean(product?.hasFlavorVariants);
  const defaultAvailableIdx = getDefaultAvailableVariantIndex(variants);
  const variantAvailabilitySignature = variants
    .map((v) => `${v?.id ?? ''}:${v?.stock ?? ''}:${v?.isPaused ? 1 : 0}`)
    .join('|');

  // Seleccionar por defecto la primera variante con stock disponible (si existe)
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(() => defaultAvailableIdx);

  useEffect(() => {
    const productChanged = lastProductIdRef.current !== product?.id;
    if (productChanged) {
      lastProductIdRef.current = product?.id;
      hasUserSelectedRef.current = false;
    }
    if (productChanged || !hasUserSelectedRef.current) {
      setSelectedVariantIdx(defaultAvailableIdx);
    }
  }, [product?.id, variantAvailabilitySignature, defaultAvailableIdx]);

  const handleSelectVariant = (idx) => {
    hasUserSelectedRef.current = true;
    setSelectedVariantIdx(idx);
  };

  const safeIdx = selectedVariantIdx < variants.length ? selectedVariantIdx : defaultAvailableIdx;
  const activeVariant = variants[safeIdx] || variants[0] || null;

  const selectedFormat =
    activeVariant?.format ||
    activeVariant?.weight ||
    (Array.isArray(product?.weights) && product.weights[0]) ||
    product?.format ||
    'Estándar';

  const resolvedVariantId = activeVariant?.id || product?.productId || product?.id;
  const unitPrice = Number(activeVariant?.price ?? product?.price ?? 0);
  const originalPrice = activeVariant?.originalPrice || product?.originalPrice || null;

  const activeStock =
    activeVariant && typeof activeVariant.stock === 'number'
      ? activeVariant.stock
      : typeof product?.stock === 'number'
        ? product.stock
        : 10;

  const isOutOfStock =
    activeStock <= 0 ||
    Boolean(activeVariant?.isPaused || product?.isPaused || product?.isOutOfStock);

  const isAllVariantsOutOfStock = useMemo(() => {
    if (variants.length > 0) {
      return variants.every((v) => (typeof v.stock === 'number' ? v.stock : 10) <= 0 || Boolean(v.isPaused));
    }
    return isOutOfStock;
  }, [variants, isOutOfStock]);

  // Buscar si esta variante específica ya está en el carrito
  const cartMatchIndex = useMemo(() => {
    return cartItems.findIndex(
      (item) =>
        (item.id === resolvedVariantId || item.productId === resolvedVariantId) &&
        (item.weight === selectedFormat || item.selectedWeight === selectedFormat || !selectedFormat)
    );
  }, [cartItems, resolvedVariantId, selectedFormat]);

  const inCartItem = cartMatchIndex >= 0 ? cartItems[cartMatchIndex] : null;
  const inCartQty = inCartItem?.quantity || 0;

  // Total acumulado en carrito entre todas las variantes de este mismo producto (útil cuando hay varios pesos/sabores)
  const totalProductInCart = useMemo(() => {
    if (!variants.length) return inCartQty;
    const variantIds = new Set(variants.map((v) => v.id));
    return cartItems.reduce((sum, item) => {
      if (variantIds.has(item.id) || variantIds.has(item.productId)) {
        return sum + (item.quantity || 1);
      }
      return sum;
    }, 0);
  }, [cartItems, variants, inCartQty]);

  const resolvedImg = resolveProductImage(activeVariant || product);

  const buildVariantCartPayload = (targetVariant) => {
    const targetFormat =
      targetVariant?.format ||
      targetVariant?.weight ||
      selectedFormat ||
      'Estándar';
    const targetStock =
      targetVariant && typeof targetVariant.stock === 'number'
        ? targetVariant.stock
        : activeStock;

    if (targetVariant) {
      return {
        format: targetFormat,
        item: {
          ...product,
          id: targetVariant.id || product.id,
          productId: targetVariant.id || product.id,
          name: isFlavorFamily
            ? targetVariant.name ||
              (targetVariant.format ? `${product.name} - ${targetVariant.format}` : product.name)
            : product.name,
          image: targetVariant.image || product.image,
          sku: targetVariant.sku || product.sku,
          price: targetVariant.price,
          unitCostNeto: targetVariant.unitCostNeto,
          shippingUnitCost: targetVariant.shippingUnitCost || product.shippingUnitCost || 0,
          format: targetFormat,
          weight: targetFormat,
          selectedWeight: targetFormat,
          stock: targetStock,
        },
      };
    }

    return {
      format: selectedFormat,
      item: {
        ...product,
        price: unitPrice,
        format: selectedFormat,
        weight: selectedFormat,
        selectedWeight: selectedFormat,
        stock: activeStock,
      },
    };
  };

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    const { item, format } = buildVariantCartPayload(activeVariant);
    onAddToCart(item, format, 1, { openDrawer: false });
  };

  const handleQuickAddVariant = (targetVariant) => {
    const vStock = typeof targetVariant?.stock === 'number' ? targetVariant.stock : 10;
    if (vStock <= 0 || Boolean(targetVariant?.isPaused)) return;
    const { item, format } = buildVariantCartPayload(targetVariant);
    onAddToCart(item, format, 1, { openDrawer: false });
  };

  const handleUpdateVariantQty = (targetVariant, delta) => {
    if (!targetVariant) return;
    const vId = targetVariant.id || product?.productId || product?.id;
    const vFmt = targetVariant.format || targetVariant.weight || '';
    const vStock = typeof targetVariant.stock === 'number' ? targetVariant.stock : 10;
    const idx = cartItems.findIndex(
      (item) =>
        (item.id === vId || item.productId === vId) &&
        (item.weight === vFmt || item.selectedWeight === vFmt || !vFmt)
    );
    if (idx < 0) return;
    const currentQty = cartItems[idx]?.quantity || 0;
    const nextQty = currentQty + delta;
    if (nextQty <= 0) {
      onRemoveItem(idx);
    } else if (nextQty <= vStock) {
      onUpdateQuantity(idx, nextQty);
    }
  };

  const handleIncrement = (e) => {
    e.stopPropagation();
    if (cartMatchIndex < 0 || inCartQty >= activeStock) return;
    onUpdateQuantity(cartMatchIndex, inCartQty + 1);
  };

  const handleDecrement = (e) => {
    e.stopPropagation();
    if (cartMatchIndex < 0) return;
    if (inCartQty <= 1) {
      onRemoveItem(cartMatchIndex);
    } else {
      onUpdateQuantity(cartMatchIndex, inCartQty - 1);
    }
  };

  const handleOpenQuickView = () => {
    if (onSelectProduct) {
      onSelectProduct(product, {
        variantId: activeVariant?.id || null,
        format: selectedFormat || null,
      });
    }
  };

  return (
    <article
      className={`relative overflow-hidden rounded-2xl bg-white border transition-all p-3.5 flex items-stretch gap-3.5 shadow-[0_2px_10px_-4px_rgba(29,29,31,0.08)] ${
        isAllVariantsOutOfStock
          ? 'border-slate-200/90 opacity-70 bg-slate-50/70'
          : isChristmas
            ? inCartQty > 0
              ? 'border-[#14532D] ring-1 ring-[#14532D]/30'
              : 'border-[#D97706]/25 hover:border-[#14532D]/45'
            : inCartQty > 0
              ? 'border-[#F5BA13] ring-1 ring-[#F5BA13]/35'
              : 'border-[#1D1D1F]/10 hover:border-[#F5BA13]/60'
      }`}
    >
      {isChristmas && !isAllVariantsOutOfStock && <CardSnowflakeAccent />}

      {/* Columna izquierda: Foto protagonista limpia + botón Ver ficha debajo */}
      <div className="w-28 sm:w-32 shrink-0 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleOpenQuickView}
          className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-[#FAF8F4] border overflow-hidden flex items-center justify-center p-1 cursor-pointer group active:scale-95 transition-transform ${
            isChristmas ? 'border-[#14532D]/12' : 'border-[#1D1D1F]/8'
          }`}
          aria-label={`Ver ficha de ${product.name}`}
        >
          <img
            src={resolvedImg}
            alt={product.name}
            loading="lazy"
            decoding="async"
            width="128"
            height="128"
            className={`w-full h-full object-contain group-hover:scale-105 transition-transform duration-300 ${
              isOutOfStock ? 'grayscale opacity-45' : ''
            }`}
          />

          {/* Badge superior sobre foto */}
          {isAllVariantsOutOfStock ? (
            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wide shadow-xs">
              Agotado
            </span>
          ) : product.isVeterinary ? (
            <span
              className={`absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black shadow-xs ${
                isChristmas ? 'bg-[#14532D]/95 text-[#FDE68A]' : 'bg-[#1D1D1F]/90 text-[#F5BA13]'
              }`}
            >
              <Stethoscope className="w-3 h-3" />
              <span>Vet</span>
            </span>
          ) : totalProductInCart > 0 ? (
            <span
              className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-black shadow-xs ${
                isChristmas ? 'bg-[#14532D] text-[#FDE68A]' : 'bg-[#1D1D1F] text-[#F5BA13]'
              }`}
            >
              {totalProductInCart} en carro
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={handleOpenQuickView}
          className={`w-full py-1 px-2 rounded-xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-95 ${
            isChristmas
              ? 'bg-[#FAF8F4] hover:bg-[#14532D] border-[#14532D]/15 hover:border-[#14532D] text-[#14532D] hover:text-[#FDE68A]'
              : 'bg-[#FAF8F4] hover:bg-[#1D1D1F] border-[#1D1D1F]/10 hover:border-[#1D1D1F] text-[#78350F] hover:text-[#F5BA13]'
          }`}
          aria-label={`Abrir ficha nutricional de ${product.name}`}
        >
          <Info className="w-3 h-3 shrink-0" />
          <span>Ver ficha</span>
        </button>
      </div>

      {/* Información + Variantes + Precio y Acción */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5 relative z-10">
        <div className="space-y-1.5">
          {/* Eyebrow: Marca + Stock alerta */}
          <div className="flex items-center justify-between gap-1.5">
            <span
              className={`text-[11px] font-black uppercase tracking-wider truncate ${
                isChristmas ? 'text-[#14532D]' : 'text-[#D97706]'
              }`}
            >
              {product.brand || product.category || 'Patitas del Sur'}
            </span>

            {!isOutOfStock && activeStock <= 3 ? (
              <span
                className={`text-[10.5px] font-black px-2 py-0.5 rounded-md border shrink-0 ${
                  isChristmas
                    ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                    : 'bg-[#FEF3C7] text-[#92400E] border-[#F5BA13]/40'
                }`}
              >
                {activeStock === 1 ? '¡Última u.!' : `Quedan ${activeStock}`}
              </span>
            ) : isOutOfStock && !isAllVariantsOutOfStock ? (
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                Formato agotado
              </span>
            ) : null}
          </div>

          {/* Título clickeable con enlace rastreable a la ficha canónica */}
          <Link
            to={`/producto/${product.id}`}
            onClick={(e) => {
              if (onSelectProduct && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                handleOpenQuickView();
              }
            }}
            className="text-left block w-full cursor-pointer"
          >
            <h3
              className={`text-[15.5px] sm:text-[15px] font-extrabold text-[#1D1D1F] leading-snug line-clamp-2 transition-colors ${
                isChristmas ? 'hover:text-[#14532D]' : 'hover:text-[#B45309]'
              }`}
            >
              {product.name}
            </h3>
          </Link>

          {/* Selector adaptativo de variantes (pesos o sabores) */}
          <VariantSelector
            product={product}
            variants={variants}
            selectedIdx={safeIdx}
            isFlavorFamily={isFlavorFamily}
            selectedFormat={selectedFormat}
            cartItems={cartItems}
            onSelectVariant={handleSelectVariant}
            onQuickAddVariant={handleQuickAddVariant}
            onUpdateVariantQty={handleUpdateVariantQty}
          />
        </div>

        {/* Fila inferior: Precio + Acción (+ Agregar o Stepper - N +) */}
        <div className="flex items-end justify-between gap-2 pt-2 border-t border-[#1D1D1F]/6">
          <div className="min-w-0">
            {originalPrice && Number(originalPrice) > unitPrice && (
              <span className="block text-xs text-slate-400 line-through font-semibold leading-none mb-0.5">
                {formatCLP(originalPrice)}
              </span>
            )}
            <div className="text-[19px] sm:text-xl font-black text-[#1D1D1F] leading-none tracking-tight tabular-nums">
              {formatCLP(unitPrice)}
            </div>
            {!isOutOfStock && unitPrice >= 1000 && (
              <span
                className={`inline-flex items-center gap-0.5 text-[11px] font-bold mt-1 ${
                  isChristmas ? 'text-[#14532D]' : 'text-[#B45309]'
                }`}
              >
                <Sparkles className={`w-3 h-3 ${isChristmas ? 'text-[#B91C1C]' : ''}`} />
                <span>+{Math.floor(unitPrice / 1000)} pts</span>
              </span>
            )}
          </div>

          {/* Botón o Stepper en línea */}
          {isOutOfStock ? (
            <span className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 text-xs font-extrabold select-none">
              Agotado
            </span>
          ) : inCartQty > 0 ? (
            <div
              className={`inline-flex items-center border rounded-xl p-0.5 shadow-2xs shrink-0 ${
                isChristmas
                  ? 'bg-[#FEF2F2] border-[#B91C1C]/35'
                  : 'bg-[#FEF3C7] border-[#F5BA13]'
              }`}
            >
              <button
                type="button"
                onClick={handleDecrement}
                className="w-9 h-9 rounded-lg bg-white hover:bg-[#FAF8F4] text-[#1D1D1F] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                aria-label={inCartQty <= 1 ? 'Quitar del carrito' : 'Disminuir cantidad'}
              >
                {inCartQty <= 1 ? (
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                ) : (
                  <Minus className="w-3.5 h-3.5 stroke-[2.8]" />
                )}
              </button>
              <span className="min-w-[28px] text-center text-[13px] font-black text-[#1D1D1F] tabular-nums">
                {inCartQty}
              </span>
              <button
                type="button"
                disabled={inCartQty >= activeStock}
                onClick={handleIncrement}
                className={`w-9 h-9 rounded-lg flex items-center justify-center active:scale-90 transition-transform cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  isChristmas
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'bg-[#1D1D1F] text-[#F5BA13] hover:bg-black'
                }`}
                aria-label="Aumentar cantidad"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdd}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-[13px] font-black shadow-sm active:scale-95 transition-all cursor-pointer shrink-0 ${
                isChristmas
                  ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-[#B91C1C]/20'
                  : 'bg-[#1D1D1F] hover:bg-black text-white hover:text-[#F5BA13]'
              }`}
              aria-label={`Agregar ${product.name} al carrito`}
            >
              <Plus className={`w-4 h-4 stroke-[3] ${isChristmas ? 'text-[#FDE68A]' : 'text-[#F5BA13]'}`} />
              <span>Agregar</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
