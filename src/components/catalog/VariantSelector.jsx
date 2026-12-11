import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, X, Plus, Minus, Trash2 } from 'lucide-react';
import { getFlavorSwatchStyle, resolveProductImage } from '../../utils/productVariants';
import { formatCLP } from '../../utils/formatters';

const FLAVOR_SELECTOR_THRESHOLD = 3;
const WEIGHT_SELECTOR_THRESHOLD = 5;

const isVariantOutOfStock = (variant) => {
  const stock = typeof variant?.stock === 'number' ? variant.stock : 10;
  return stock <= 0 || Boolean(variant?.isPaused);
};

const getVariantStock = (variant) => (typeof variant?.stock === 'number' ? variant.stock : 10);

const getCartQtyForVariant = (cartItems, variant, product) => {
  if (!Array.isArray(cartItems) || cartItems.length === 0 || !variant) return 0;
  const vId = variant.id || product?.productId || product?.id;
  const vFmt = variant.format || variant.weight || '';
  const match = cartItems.find(
    (item) =>
      (item.id === vId || item.productId === vId) &&
      (item.weight === vFmt || item.selectedWeight === vFmt || !vFmt)
  );
  return match?.quantity || 0;
};

/**
 * Selector adaptativo de variantes (sabores o pesos/tamaños) para tarjetas del catálogo.
 * - 1 variante: etiqueta estática de formato
 * - 2 sabores o 2–4 pesos: chips con flex-wrap (sin recorte horizontal)
 * - 3+ sabores o 5+ pesos: trigger compacto w-full con contador explícito +
 *   Popover flotante en escritorio y Bottom Sheet táctil en móvil.
 */
export default function VariantSelector({
  product,
  variants = [],
  selectedIdx = 0,
  isFlavorFamily = false,
  selectedFormat = '',
  cartItems = [],
  onSelectVariant,
  onQuickAddVariant,
  onUpdateVariantQty,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedPos, setHighlightedPos] = useState(-1);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  const [portalCoords, setPortalCoords] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const hasVariants = variants.length > 1;
  const useCompactSelector =
    hasVariants &&
    (isFlavorFamily
      ? variants.length >= FLAVOR_SELECTOR_THRESHOLD
      : variants.length >= WEIGHT_SELECTOR_THRESHOLD);

  const safeIdx = selectedIdx >= 0 && selectedIdx < variants.length ? selectedIdx : 0;
  const activeVariant = variants[safeIdx] || variants[0] || null;

  // Escuchar cambio de breakpoint móvil/escritorio
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 639px)');
    const handleChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Lista enriquecida (disponibles primero, agotados al final, preservando índice original)
  const enrichedOptions = useMemo(() => {
    const items = variants.map((variant, idx) => ({
      variant,
      idx,
      isOut: isVariantOutOfStock(variant),
      stock: getVariantStock(variant),
      inCartQty: getCartQtyForVariant(cartItems, variant, product),
      swatch: isFlavorFamily ? getFlavorSwatchStyle(variant.format) : null,
      image: isFlavorFamily ? resolveProductImage(variant) : null,
    }));

    return [...items].sort((a, b) => {
      if (a.isOut === b.isOut) return a.idx - b.idx;
      return a.isOut ? 1 : -1;
    });
  }, [variants, cartItems, product, isFlavorFamily]);

  const totalInSheetCart = useMemo(
    () => enrichedOptions.reduce((sum, item) => sum + item.inCartQty, 0),
    [enrichedOptions]
  );

  // Posicionamiento del popover flotante en escritorio
  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vpWidth = window.visualViewport?.width || window.innerWidth;
    const vpHeight = window.visualViewport?.height || window.innerHeight;
    const spaceBelow = vpHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;

    const menuWidth = Math.min(Math.max(rect.width, 280), vpWidth - 24);
    const clampedLeft = Math.min(Math.max(12, rect.left), Math.max(12, vpWidth - menuWidth - 12));

    setPortalCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: clampedLeft,
      openUp,
      width: menuWidth,
      maxWidth: vpWidth - 24,
    });
  }, []);

  useEffect(() => {
    if (!isOpen || isMobile) return undefined;

    updatePosition();
    const handleScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', handleScroll, true);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', updatePosition);
      vv.addEventListener('scroll', updatePosition);
    }
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', handleScroll, true);
      if (vv) {
        vv.removeEventListener('resize', updatePosition);
        vv.removeEventListener('scroll', updatePosition);
      }
    };
  }, [isOpen, isMobile, updatePosition]);

  // Cierre por clic / tap fuera en popover de escritorio (respetando scroll táctil)
  useEffect(() => {
    if (!isOpen || isMobile) return undefined;

    let touchStartPos = null;
    let touchMoved = false;

    const isInside = (target) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(target);
      const inMenu = menuRef.current && menuRef.current.contains(target);
      return inTrigger || inMenu;
    };

    const handleMouseDown = (event) => {
      if (!isInside(event.target)) setIsOpen(false);
    };

    const handleTouchStart = (event) => {
      const touch = event.touches?.[0];
      touchStartPos = touch ? { x: touch.clientX, y: touch.clientY } : null;
      touchMoved = false;
    };

    const handleTouchMove = (event) => {
      if (!touchStartPos) return;
      const touch = event.touches?.[0];
      if (!touch) return;
      if (Math.abs(touch.clientX - touchStartPos.x) > 8 || Math.abs(touch.clientY - touchStartPos.y) > 8) {
        touchMoved = true;
      }
    };

    const handleTouchEnd = (event) => {
      if (!touchMoved && !isInside(event.target)) setIsOpen(false);
      touchStartPos = null;
      touchMoved = false;
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isOpen, isMobile]);

  // Bloqueo de scroll de fondo cuando se abre el Bottom Sheet móvil
  useEffect(() => {
    if (!isOpen || !isMobile || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isMobile]);

  // Teclado: Escape, Flechas y Enter
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (isMobile || enrichedOptions.length === 0) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setHighlightedPos((prev) => (prev + 1) % enrichedOptions.length);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setHighlightedPos((prev) => (prev <= 0 ? enrichedOptions.length - 1 : prev - 1));
      } else if (event.key === 'Enter' && highlightedPos >= 0 && enrichedOptions[highlightedPos]) {
        event.preventDefault();
        onSelectVariant?.(enrichedOptions[highlightedPos].idx);
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMobile, enrichedOptions, highlightedPos, onSelectVariant]);

  const handleToggleOpen = (e) => {
    e.stopPropagation();
    if (!isOpen) {
      const currentPos = enrichedOptions.findIndex((opt) => opt.idx === safeIdx);
      setHighlightedPos(currentPos >= 0 ? currentPos : 0);
    }
    setIsOpen((prev) => !prev);
  };

  const handlePickOption = (idx) => {
    onSelectVariant?.(idx);
    setIsOpen(false);
  };

  // Caso 1: Producto sin múltiples variantes (etiqueta estática de formato único)
  if (!hasVariants) {
    if (!selectedFormat || selectedFormat === 'Estándar') return null;
    return (
      <div className="pt-0.5">
        <span className="inline-block px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#1D1D1F]/12 text-xs font-extrabold text-slate-700 leading-none">
          {selectedFormat}
        </span>
      </div>
    );
  }

  // Caso 2: Chips con flex-wrap (2 sabores o 2–4 pesos/tamaños)
  if (!useCompactSelector) {
    return (
      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
        {variants.map((v, idx) => {
          const isSel = safeIdx === idx;
          const vOut = isVariantOutOfStock(v);
          const vQty = getCartQtyForVariant(cartItems, v, product);
          const swatch = isFlavorFamily ? getFlavorSwatchStyle(v.format) : null;

          return (
            <button
              key={v.id || idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectVariant?.(idx);
              }}
              aria-pressed={isSel}
              className={`inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-full text-xs font-extrabold border transition-all cursor-pointer active:scale-95 ${
                isSel
                  ? 'bg-[#1D1D1F] text-[#F5BA13] border-[#1D1D1F] shadow-2xs'
                  : vOut
                    ? 'bg-slate-100 text-slate-400 border-slate-200 line-through opacity-70'
                    : isFlavorFamily
                      ? 'bg-[#FAF8F4] text-[#1D1D1F] border-[#1D1D1F]/15 hover:border-[#F5BA13]'
                      : 'bg-[#FAF8F4] text-[#78350F] border-[#F5BA13]/45 hover:bg-[#FEF3C7]'
              }`}
            >
              {swatch && (
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                  style={{ backgroundColor: swatch.primaryColor }}
                />
              )}
              <span>{v.format}</span>
              {vQty > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.25 rounded-full text-[10px] font-black leading-none ${
                    isSel ? 'bg-[#F5BA13] text-[#1D1D1F]' : 'bg-[#1D1D1F] text-[#F5BA13]'
                  }`}
                >
                  ×{vQty}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Caso 3: Selector Compacto (3+ sabores o 5+ tamaños) + Popover (PC) / Bottom Sheet (Móvil)
  const activeSwatch = isFlavorFamily ? getFlavorSwatchStyle(activeVariant?.format) : null;
  const activeIsOut = isVariantOutOfStock(activeVariant);
  const extraCount = variants.length - 1;
  const unitNoun = isFlavorFamily ? 'sabores' : 'tamaños';

  const desktopPopover =
    isOpen && !isMobile && portalCoords ? (
      <div
        ref={menuRef}
        role="listbox"
        aria-label={`Seleccionar ${isFlavorFamily ? 'sabor' : 'tamaño'} para ${product?.name || 'producto'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: portalCoords.openUp ? undefined : `${portalCoords.top}px`,
          bottom: portalCoords.openUp ? `${window.innerHeight - portalCoords.top}px` : undefined,
          left: `${portalCoords.left}px`,
          minWidth: `${portalCoords.width}px`,
          maxWidth: `${portalCoords.maxWidth}px`,
          zIndex: 80,
        }}
        className="variant-popover-enter bg-white rounded-2xl p-1.5 shadow-[0_18px_40px_-10px_rgba(29,29,31,0.28)] border border-[#1D1D1F]/12 max-h-72 overflow-y-auto space-y-1 select-none"
      >
        <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-0.5">
          <span>
            {isFlavorFamily
              ? `${variants.length} sabores disponibles`
              : `${variants.length} tamaños disponibles`}
          </span>
          {totalInSheetCart > 0 && (
            <span className="text-[#B45309] normal-case font-extrabold">
              {totalInSheetCart} en carro
            </span>
          )}
        </div>

        {enrichedOptions.map((opt, pos) => {
          const isSel = opt.idx === safeIdx;
          const isHi = pos === highlightedPos;

          return (
            <button
              key={opt.variant.id || opt.idx}
              type="button"
              role="option"
              aria-selected={isSel}
              onMouseEnter={() => setHighlightedPos(pos)}
              onClick={() => handlePickOption(opt.idx)}
              className={`w-full text-left flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl transition-colors cursor-pointer ${
                isSel
                  ? 'bg-[#FEF3C7]/85 border border-[#F5BA13]/70'
                  : isHi
                    ? 'bg-[#FAF8F4] border border-transparent'
                    : 'hover:bg-[#FAF8F4] border border-transparent'
              } ${opt.isOut ? 'opacity-60' : ''}`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {isFlavorFamily && opt.image ? (
                  <div className="relative w-8 h-8 rounded-lg bg-[#FAF8F4] border border-[#1D1D1F]/8 flex items-center justify-center p-0.5 shrink-0">
                    <img
                      src={opt.image}
                      alt=""
                      aria-hidden="true"
                      className={`w-full h-full object-contain ${opt.isOut ? 'grayscale' : ''}`}
                    />
                    {opt.swatch && (
                      <span
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white shadow-2xs"
                        style={{ backgroundColor: opt.swatch.primaryColor }}
                      />
                    )}
                  </div>
                ) : opt.swatch ? (
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-xs"
                    style={{ background: opt.swatch.gradient }}
                  />
                ) : null}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`text-xs font-extrabold leading-tight ${
                        opt.isOut ? 'text-slate-400 line-through' : 'text-[#1D1D1F]'
                      }`}
                    >
                      {opt.variant.format}
                    </span>
                    {opt.inCartQty > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#1D1D1F] text-[#F5BA13] text-[9.5px] font-black leading-none">
                        ×{opt.inCartQty}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px]">
                    <span className="font-bold text-slate-600 tabular-nums">
                      {formatCLP(opt.variant.price)}
                    </span>
                    {opt.isOut ? (
                      <span className="text-[9.5px] font-bold text-rose-600">· Agotado</span>
                    ) : opt.stock <= 3 ? (
                      <span className="text-[9.5px] font-extrabold text-[#B45309]">
                        · {opt.stock === 1 ? '¡Última u.!' : `Quedan ${opt.stock}`}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {isSel && (
                <span className="w-5 h-5 rounded-full bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    ) : null;

  const mobileBottomSheet =
    isOpen && isMobile ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Elegir ${isFlavorFamily ? 'sabor' : 'tamaño'} de ${product?.name || 'producto'}`}
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(false);
        }}
        className="variant-backdrop-enter fixed inset-0 z-[80] flex items-end justify-center bg-[#1D1D1F]/55 backdrop-blur-xs"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="variant-sheet-enter w-full max-w-lg bg-white rounded-t-3xl shadow-2xl border-t border-[#1D1D1F]/10 pb-safe flex flex-col max-h-[82dvh]"
        >
          {/* Indicador de arrastre */}
          <div className="w-full pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-11 h-1.5 rounded-full bg-[#1D1D1F]/20" />
          </div>

          {/* Cabecera del Sheet */}
          <div className="px-4 pt-1 pb-3 border-b border-[#1D1D1F]/8 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              {product?.brand && (
                <span className="block text-[10px] font-black uppercase tracking-wider text-[#D97706]">
                  {product.brand}
                </span>
              )}
              <h4 className="text-[15px] font-black text-[#1D1D1F] leading-snug truncate">
                {product?.name}
              </h4>
              <p className="text-[11.5px] font-semibold text-slate-500 mt-0.5">
                {isFlavorFamily
                  ? `Elige un sabor · ${variants.length} variedades`
                  : `Elige un tamaño · ${variants.length} formatos`}
                {totalInSheetCart > 0 && (
                  <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[10px] font-black">
                    {totalInSheetCart} en carro
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-full bg-[#FAF8F4] hover:bg-[#FEF3C7] border border-[#1D1D1F]/10 text-[#1D1D1F] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
              aria-label="Cerrar selector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Lista táctil de opciones */}
          <div className="px-4 py-3 overflow-y-auto space-y-2">
            {enrichedOptions.map((opt) => {
              const isSel = opt.idx === safeIdx;
              const canQuickCart = !opt.isOut && Boolean(onQuickAddVariant) && Boolean(onUpdateVariantQty);

              return (
                <div
                  key={opt.variant.id || opt.idx}
                  className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-all ${
                    isSel
                      ? 'bg-[#FEF3C7]/65 border-[#F5BA13] shadow-2xs'
                      : 'bg-[#FAF8F4]/70 border-[#1D1D1F]/10'
                  } ${opt.isOut ? 'opacity-60 bg-slate-50' : ''}`}
                >
                  {/* Zona izquierda clickeable: selecciona la variante y cierra el sheet */}
                  <button
                    type="button"
                    onClick={() => handlePickOption(opt.idx)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    {isFlavorFamily && opt.image ? (
                      <div className="relative w-11 h-11 rounded-xl bg-white border border-[#1D1D1F]/8 flex items-center justify-center p-1 shrink-0">
                        <img
                          src={opt.image}
                          alt=""
                          aria-hidden="true"
                          className={`w-full h-full object-contain ${opt.isOut ? 'grayscale' : ''}`}
                        />
                        {opt.swatch && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white shadow-2xs"
                            style={{ backgroundColor: opt.swatch.primaryColor }}
                          />
                        )}
                      </div>
                    ) : opt.swatch ? (
                      <span
                        className="w-5 h-5 rounded-full shrink-0 border-2 border-white shadow-xs"
                        style={{ background: opt.swatch.gradient }}
                      />
                    ) : null}

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[13px] font-extrabold leading-snug ${
                            opt.isOut ? 'text-slate-400 line-through' : 'text-[#1D1D1F]'
                          }`}
                        >
                          {opt.variant.format}
                        </span>
                        {isSel && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1D1D1F] text-[#F5BA13] text-[9.5px] font-black leading-none">
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                            <span>Activo</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-xs font-black text-[#1D1D1F] tabular-nums">
                          {formatCLP(opt.variant.price)}
                        </span>
                        {opt.isOut ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[9.5px] font-bold">
                            Agotado
                          </span>
                        ) : opt.stock <= 3 ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F5BA13]/40 text-[9.5px] font-black">
                            {opt.stock === 1 ? '¡Última u.!' : `Quedan ${opt.stock}`}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  {/* Controles rápidos de carrito por variante (sin cerrar el sheet) */}
                  {canQuickCart && (
                    <div className="shrink-0">
                      {opt.inCartQty > 0 ? (
                        <div className="inline-flex items-center bg-[#FEF3C7] border border-[#F5BA13] rounded-xl p-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectVariant?.(opt.idx);
                              onUpdateVariantQty(opt.variant, -1);
                            }}
                            className="w-8 h-8 rounded-lg bg-white text-[#1D1D1F] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                            aria-label={
                              opt.inCartQty <= 1
                                ? `Quitar ${opt.variant.format} del carrito`
                                : `Disminuir ${opt.variant.format}`
                            }
                          >
                            {opt.inCartQty <= 1 ? (
                              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                            ) : (
                              <Minus className="w-3.5 h-3.5 stroke-[2.8]" />
                            )}
                          </button>
                          <span className="min-w-[24px] text-center text-xs font-black text-[#1D1D1F] tabular-nums">
                            {opt.inCartQty}
                          </span>
                          <button
                            type="button"
                            disabled={opt.inCartQty >= opt.stock}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectVariant?.(opt.idx);
                              onUpdateVariantQty(opt.variant, 1);
                            }}
                            className="w-8 h-8 rounded-lg bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center active:scale-90 transition-transform cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            aria-label={`Aumentar ${opt.variant.format}`}
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVariant?.(opt.idx);
                            onQuickAddVariant(opt.variant);
                          }}
                          className="w-9 h-9 rounded-xl bg-[#1D1D1F] hover:bg-black text-[#F5BA13] flex items-center justify-center shadow-xs active:scale-90 transition-transform cursor-pointer"
                          aria-label={`Agregar ${opt.variant.format} al carrito`}
                          title={`Agregar ${opt.variant.format}`}
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Botón Listo al pie cuando hay items en carrito o para cerrar cómodamente */}
          <div className="px-4 pt-2 pb-1 border-t border-[#1D1D1F]/8 shrink-0">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full py-3 rounded-2xl bg-[#1D1D1F] hover:bg-black text-[#F5BA13] text-xs font-black tracking-wide cursor-pointer active:scale-[0.99] transition-transform"
            >
              {totalInSheetCart > 0
                ? `Listo (${totalInSheetCart} ${totalInSheetCart === 1 ? 'unidad' : 'unidades'} en tu pedido)`
                : 'Cerrar'}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <div className="pt-0.5">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleOpen}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Cambiar ${isFlavorFamily ? 'sabor' : 'tamaño'}: ${activeVariant?.format || ''}. Hay ${variants.length} opciones`}
        className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1.5 transition-all cursor-pointer active:scale-[0.99] ${
          isOpen
            ? 'bg-white border-[#F5BA13] ring-2 ring-[#F5BA13]/25 shadow-xs'
            : activeIsOut
              ? 'bg-rose-50/70 border-rose-200 hover:border-rose-300'
              : 'bg-[#FAF8F4] hover:bg-[#FEF3C7]/55 border-[#1D1D1F]/15 hover:border-[#F5BA13]'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {activeSwatch && (
            <span
              className="w-3 h-3 rounded-full shrink-0 border border-white shadow-2xs"
              style={{ background: activeSwatch.gradient }}
            />
          )}
          <span
            className={`text-[12.5px] sm:text-xs font-extrabold truncate ${
              activeIsOut ? 'text-rose-700 line-through' : 'text-[#1D1D1F]'
            }`}
          >
            {activeVariant?.format}
          </span>
        </span>

        <span className="flex items-center gap-1 shrink-0">
          <span className="px-1.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F5BA13]/45 text-[11px] font-black leading-none whitespace-nowrap">
            +{extraCount}
            <span className="hidden sm:inline"> {unitNoun}</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#D97706]' : 'text-slate-500'
            }`}
          />
        </span>
      </button>

      {typeof document !== 'undefined' && desktopPopover && createPortal(desktopPopover, document.body)}
      {typeof document !== 'undefined' && mobileBottomSheet && createPortal(mobileBottomSheet, document.body)}
    </div>
  );
}
