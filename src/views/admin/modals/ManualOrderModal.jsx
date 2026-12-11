import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Search,
  Users,
  Phone,
  Mail,
  Heart,
  Truck,
  MapPin,
  AlertCircle,
  Plus,
  Minus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Calendar,
  Globe,
  CreditCard,
  Banknote,
  Landmark,
  Clock,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import AdminDatePicker from '../../../components/AdminDatePicker';

const normalizeText = (val) =>
  String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const extractChilePhone9 = (rawVal) => {
  const digits = String(rawVal || '').replace(/\D/g, '');
  if (digits.startsWith('56') && digits.length > 9) {
    return digits.slice(2, 11);
  }
  return digits.slice(0, 9);
};

const formatChilePhone9 = (rawVal) => {
  const d = extractChilePhone9(rawVal);
  if (d.length <= 1) return d;
  if (d.length <= 5) return `${d.slice(0, 1)} ${d.slice(1)}`;
  return `${d.slice(0, 1)} ${d.slice(1, 5)} ${d.slice(5, 9)}`;
};

const isValidAddr = (addr) => {
  if (!addr) return false;
  const low = String(addr).trim().toLowerCase();
  return (
    low.length > 2 &&
    low !== 'dirección no registrada' &&
    low !== 'direccion no registrada' &&
    low !== 'dirección por confirmar' &&
    low !== 'direccion por confirmar'
  );
};

/**
 * Formulario Senior-Friendly de Creación de Pedido Manual (PWA Móvil y Escritorio).
 * Diseñado para lectura sin esfuerzo, botones amplios (44-56px), búsqueda de clientes
 * por nombre o celular, selección de productos en 1 toque y opciones avanzadas colapsables.
 */
export default function ManualOrderModal({
  isOpen,
  onClose,
  step,
  setStep,
  customer,
  setCustomer,
  items = [],
  phoneTouched,
  setPhoneTouched,
  addressTouched,
  setAddressTouched,
  isSaving = false,
  onSave,
  inventory = [],
  fallbackProducts = [],
  customers = [],
  orders = [],
  orderPetTypeFilter,
  setOrderPetTypeFilter,
  orderProductSearch,
  setOrderProductSearch,
  orderBrandFilter,
  setOrderBrandFilter,
  mapsSearchQuery,
  setMapsSearchQuery,
  mapsSearchResults = [],
  setMapsSearchResults,
  showMapsDropdown,
  setShowMapsDropdown,
  isSearchingMaps,
  selectedFromMaps,
  setSelectedFromMaps,
  onMapsSearch,
  onSelectMapsAddress,
  onAddProduct,
  onUpdateItemQty,
  onRemoveItem,
  getProductStock,
  getProductImage,
  calculateRouteDeliveryInfo,
  detectCommuneFromAddress,
  getSingleOrderNavigationUrl,
  getChileDateString,
  getYearMonthFromDate,
  formatPeriodLabel,
  formatCLP,
  showToast,
  slotLabels,
}) {
  const [customerLookupQuery, setCustomerLookupQuery] = useState('');
  const [showOptionalCustomerFields, setShowOptionalCustomerFields] = useState(false);
  const [showOutOfStockProducts, setShowOutOfStockProducts] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showAdvancedDelivery, setShowAdvancedDelivery] = useState(false);
  const [selectedWeightsByProduct, setSelectedWeightsByProduct] = useState({});

  const bodyScrollRef = useRef(null);

  // Bloqueo de scroll del fondo + cierre con Escape
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isSaving, onClose]);

  // Reiniciar estados internos al abrir/cerrar
  useEffect(() => {
    if (!isOpen) {
      setCustomerLookupQuery('');
      setShowOptionalCustomerFields(false);
      setShowOutOfStockProducts(false);
      setIsEditingAddress(false);
      setShowAdvancedDelivery(false);
      setSelectedWeightsByProduct({});
    }
  }, [isOpen]);

  // Subir el scroll al cambiar de paso
  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  // Catálogo real conectado al inventario de Supabase
  const catalogProducts = useMemo(() => {
    const source = inventory && inventory.length > 0 ? inventory : fallbackProducts;
    return (source || [])
      .filter(Boolean)
      .map((p) => ({
        ...p,
        price: Number(p.price ?? p.salePrice ?? 0),
        weights:
          Array.isArray(p.weights) && p.weights.length > 0
            ? p.weights
            : [p.format || p.weights || 'Estándar'],
        image: p.image || (Array.isArray(p.images) && p.images[0]) || getProductImage(p.name),
      }));
  }, [inventory, fallbackProducts, getProductImage]);

  const matchesOrderPetType = (p, filter) => {
    if (!filter || filter === 'todos') return true;
    const raw = String(
      p.petType ||
        p.pet_type ||
        (p.category?.toLowerCase().includes('gato') ||
        p.name?.toLowerCase().includes('gato') ||
        p.name?.toLowerCase().includes('cat')
          ? 'gatos'
          : 'perros')
    )
      .toLowerCase()
      .trim();
    if (raw === 'ambos' || raw === 'todos') return true;
    if (filter === 'perros') return raw.includes('perro') || raw === 'dog' || raw === 'dogs';
    if (filter === 'gatos') return raw.includes('gato') || raw === 'cat' || raw === 'cats';
    return true;
  };

  // Directorio unificado de clientes: CRM + Historial de Pedidos
  const allKnownCustomers = useMemo(() => {
    const byPhoneOrName = new Map();

    (customers || []).forEach((c) => {
      const cPhone9 = extractChilePhone9(c.phone);
      const key = cPhone9 || (c.name || '').trim().toLowerCase();
      if (!key) return;
      const firstPet = c.pets?.[0] || c.pet || null;
      byPhoneOrName.set(key, {
        id: c.id || `crm-${key}`,
        name: c.name || 'Cliente Patitas',
        phone: cPhone9,
        email: c.email || '',
        address: isValidAddr(c.address) ? c.address : '',
        city: c.city || 'Frutillar',
        petName: firstPet?.name || '',
        petType: firstPet?.type || 'perro',
        pets: c.pets || (firstPet ? [firstPet] : []),
        ordersCount: Number(c.ordersCount) || 0,
        lastProduct: firstPet?.favoriteFood || '',
      });
    });

    (orders || []).forEach((o) => {
      if (o.status === 'cancelado') return;
      const oPhone9 = extractChilePhone9(o.customerPhone || o.phone);
      const oName = (o.customer || o.customerName || '').trim();
      const key = oPhone9 || oName.toLowerCase();
      if (!key) return;

      const existing = byPhoneOrName.get(key);
      const oEmail = o.customerEmail || o.email || '';
      const oAddr = isValidAddr(o.address) ? o.address : '';
      const oCity = o.city || 'Frutillar';
      const firstItem = o.items?.[0];
      const itemSummary = firstItem
        ? `${firstItem.name}${firstItem.weight ? ` (${firstItem.weight})` : ''}`
        : o.product || '';

      if (existing) {
        byPhoneOrName.set(key, {
          ...existing,
          name: existing.name || oName,
          phone: existing.phone || oPhone9,
          email: existing.email || oEmail,
          address: existing.address || oAddr,
          city: existing.city || oCity,
          petName: existing.petName || o.petName || '',
          petType: existing.petType || o.petType || 'perro',
          ordersCount: Math.max(existing.ordersCount, 1),
          lastProduct: existing.lastProduct || itemSummary,
        });
      } else {
        byPhoneOrName.set(key, {
          id: `ord-${o.id}-${key}`,
          name: oName || 'Cliente Patitas',
          phone: oPhone9,
          email: oEmail,
          address: oAddr,
          city: oCity,
          petName: o.petName || '',
          petType: o.petType || 'perro',
          pets: o.petName ? [{ name: o.petName, type: o.petType || 'perro' }] : [],
          ordersCount: 1,
          lastProduct: itemSummary,
        });
      }
    });

    return Array.from(byPhoneOrName.values());
  }, [customers, orders]);

  // Búsqueda unificada por NOMBRE o CELULAR (desde 2 caracteres)
  const matchingCustomers = useMemo(() => {
    const raw = customerLookupQuery.trim();
    if (raw.length < 2) return [];
    const normQuery = normalizeText(raw);
    const digitsQuery = raw.replace(/\D/g, '');

    return allKnownCustomers
      .filter((c) => {
        const matchName = normQuery.length >= 2 && normalizeText(c.name).includes(normQuery);
        const matchPhone =
          digitsQuery.length >= 2 && extractChilePhone9(c.phone).includes(digitsQuery);
        const matchAddr = normQuery.length >= 3 && normalizeText(c.address).includes(normQuery);
        return matchName || matchPhone || matchAddr;
      })
      .slice(0, 6);
  }, [customerLookupQuery, allKnownCustomers]);

  const phoneDigits = extractChilePhone9(customer.phone);
  const formattedPhoneInput = formatChilePhone9(phoneDigits);
  const isPhoneTooShort = phoneDigits.length < 9;
  const showPhoneAlert =
    (phoneDigits.length > 0 && isPhoneTooShort) || (phoneTouched && isPhoneTooShort);

  const subtotal = useMemo(
    () => items.reduce((acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 1), 0),
    [items]
  );

  const totalUnitsInOrder = useMemo(
    () => items.reduce((acc, it) => acc + Number(it.quantity || 1), 0),
    [items]
  );

  const currentOrderAddress = (customer.address || mapsSearchQuery || '').trim();
  const routeDeliveryInfo = calculateRouteDeliveryInfo(
    currentOrderAddress,
    customer.city || 'Frutillar'
  );
  const routeShippingAmount = currentOrderAddress ? routeDeliveryInfo.routeBaseCost : 0;
  const isFreeShippingManual = Boolean(customer.freeShippingOverride);
  const qualifiesForFreeShipping = subtotal >= 25000;
  const shipping = isFreeShippingManual || qualifiesForFreeShipping ? 0 : routeShippingAmount;
  const total = subtotal + shipping;

  // Alimento habitual del cliente (para botón 1-tap en Paso 2)
  const customerFrequentFood = useMemo(() => {
    if (!customer.name && !phoneDigits) return null;
    const targetPetType =
      orderPetTypeFilter ||
      (customer.petType?.toLowerCase().includes('gato') ? 'gatos' : 'perros');

    const pastOrders = (orders || []).filter((o) => {
      const oPhone = extractChilePhone9(o.phone || o.customerPhone);
      const matchPhone = phoneDigits && oPhone === phoneDigits;
      const matchName =
        customer.name && o.customer?.toLowerCase() === customer.name.trim().toLowerCase();
      return matchPhone || matchName;
    });

    for (const ord of pastOrders) {
      if (ord.items && ord.items.length > 0) {
        for (const it of ord.items) {
          const prod = catalogProducts.find((p) => {
            const pName = (p.name || '').toLowerCase();
            const itName = (it.name || '').toLowerCase();
            return p.id === it.productId || pName.includes(itName) || itName.includes(pName);
          });
          if (prod && (!targetPetType || targetPetType === 'todos' || matchesOrderPetType(prod, targetPetType))) {
            return {
              product: prod,
              weight: it.weight || prod.weights?.[0] || 'Estándar',
              petName: ord.petName || customer.petName || 'su mascota',
            };
          }
        }
      }
    }

    const crmCustomer = (customers || []).find((c) => {
      const cPhone = extractChilePhone9(c.phone);
      const matchPhone = phoneDigits && cPhone === phoneDigits;
      const matchName =
        customer.name && c.name?.toLowerCase() === customer.name.trim().toLowerCase();
      return matchPhone || matchName;
    });

    if (crmCustomer) {
      const pet =
        (targetPetType === 'gatos'
          ? crmCustomer.pets?.find((p) => p.type?.toLowerCase().includes('gato'))
          : crmCustomer.pets?.find((p) => p.type?.toLowerCase().includes('perro'))) ||
        crmCustomer.pets?.[0] ||
        crmCustomer.pet;
      const fav = pet?.favoriteFood;
      if (fav) {
        const favLower = fav.toLowerCase();
        const prod = catalogProducts.find((p) => {
          const pName = (p.name || '').toLowerCase();
          return pName.includes(favLower) || favLower.includes(pName);
        });
        if (prod) {
          const weightMatch = fav.match(/\d+\s*(kg|g)/i);
          return {
            product: prod,
            weight: weightMatch ? weightMatch[0] : prod.weights?.[0] || 'Estándar',
            petName: pet?.name || customer.petName || 'su mascota',
          };
        }
      }
    }

    return null;
  }, [customer.name, customer.petName, customer.petType, phoneDigits, orders, customers, catalogProducts, orderPetTypeFilter]);

  const effectivePetFilter = orderPetTypeFilter || 'todos';

  const availableBrands = useMemo(
    () => [
      'todas',
      ...Array.from(
        new Set(
          catalogProducts
            .filter((p) => matchesOrderPetType(p, effectivePetFilter))
            .map((p) => p.brand)
            .filter(Boolean)
        )
      ),
    ],
    [catalogProducts, effectivePetFilter]
  );

  const matchesSearchQuery = (p, rawQuery) => {
    const normalizedQuery = normalizeText(rawQuery);
    if (!normalizedQuery) return true;
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    const haystack = normalizeText(
      [
        p.name,
        p.brand,
        p.category,
        p.format,
        Array.isArray(p.weights) ? p.weights.join(' ') : p.weights,
        p.sku,
        p.petType || p.pet_type,
      ]
        .filter(Boolean)
        .join(' ')
    );
    return tokens.every((token) => haystack.includes(token));
  };

  const { inStockProducts, outOfStockProducts, isCrossSpeciesFallback } = useMemo(() => {
    const strict = catalogProducts.filter((p) => {
      if (!matchesOrderPetType(p, effectivePetFilter)) return false;
      if (
        orderBrandFilter !== 'todas' &&
        (p.brand || '').toLowerCase() !== orderBrandFilter.toLowerCase()
      ) {
        return false;
      }
      if (orderProductSearch.trim() && !matchesSearchQuery(p, orderProductSearch)) return false;
      return true;
    });

    const useFallback =
      Boolean(orderProductSearch.trim()) && strict.length === 0 && effectivePetFilter !== 'todos';

    const list = useFallback
      ? catalogProducts.filter((p) => matchesSearchQuery(p, orderProductSearch))
      : strict;

    return {
      inStockProducts: list.filter((p) => getProductStock(p) > 0),
      outOfStockProducts: list.filter((p) => getProductStock(p) <= 0),
      isCrossSpeciesFallback: useFallback && list.length > 0,
    };
  }, [catalogProducts, effectivePetFilter, orderBrandFilter, orderProductSearch, getProductStock]);

  if (!isOpen) return null;

  const applyKnownCustomer = (cust) => {
    if (!cust) return;
    const custPhoneDigits = extractChilePhone9(cust.phone);
    const firstPet = cust.pets?.[0] || cust.pet;
    const resolvedPetType = (firstPet?.type || cust.petType || '').toLowerCase().includes('gato')
      ? '🐱 Gato'
      : '🐶 Perro';
    const validCustAddress = cust.address || '';

    setCustomer((prev) => ({
      ...prev,
      name: cust.name || prev.name,
      phone: custPhoneDigits || prev.phone,
      email: cust.email || prev.email,
      address: validCustAddress || prev.address,
      city: cust.city || prev.city || 'Frutillar',
      petName: firstPet?.name || cust.petName || prev.petName,
      petType: resolvedPetType,
    }));
    setOrderPetTypeFilter(resolvedPetType.includes('Gato') ? 'gatos' : 'perros');
    if (validCustAddress) {
      setMapsSearchQuery(validCustAddress);
      setSelectedFromMaps(true);
      setAddressTouched(false);
      setIsEditingAddress(false);
    }
    setCustomerLookupQuery('');
    setPhoneTouched(false);
    showToast(`✓ Datos de ${cust.name} cargados`);
  };

  const steps = [
    { id: 1, short: 'Cliente', title: '¿Quién compra?' },
    { id: 2, short: 'Productos', title: '¿Qué productos lleva?' },
    { id: 3, short: 'Entrega', title: '¿Dónde se entrega y cómo paga?' },
  ];

  const handleGoToStep = (targetStep) => {
    if (targetStep >= 2) {
      if (!customer.name.trim()) {
        showToast('⚠️ Escribe el nombre del cliente para continuar');
        return;
      }
      if (phoneDigits.length !== 9) {
        setPhoneTouched(true);
        showToast('⚠️ El celular debe tener 9 números');
        return;
      }
      if (!orderPetTypeFilter) {
        const pType = (customer.petType || '').toLowerCase();
        setOrderPetTypeFilter(pType.includes('gato') ? 'gatos' : 'perros');
      }
    }
    if (targetStep === 3 && items.length === 0) {
      showToast('⚠️ Agrega al menos 1 producto antes de pasar a Entrega');
      return;
    }
    setStep(targetStep);
  };

  const handleNext = (e) => {
    if (e) e.preventDefault();
    if (step === 1) handleGoToStep(2);
    else if (step === 2) handleGoToStep(3);
  };

  const handlePrev = () => {
    if (step > 1) setStep(step - 1);
  };

  const findItemIndex = (productId, weight) =>
    items.findIndex((it) => it.productId === productId && it.weight === weight);

  const hasConfirmedAddress = Boolean(currentOrderAddress) && !isEditingAddress;

  return (
    <div
      data-fullscreen-modal="true"
      role="dialog"
      aria-modal="true"
      aria-label="Crear nuevo pedido"
      onClick={() => {
        if (!isSaving) onClose?.();
      }}
      className="fixed inset-0 z-[75] flex md:items-center md:justify-center p-0 md:p-4 bg-slate-950/55 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FAF8F4] md:border md:border-[#1D1D1F]/12 md:rounded-3xl w-full h-[100dvh] md:h-auto md:max-h-[92vh] md:max-w-2xl shadow-2xl flex flex-col text-[#111827] overflow-hidden font-sans"
      >
        {/* =============================================================== */}
        {/* CABECERA FIJA GRANDE Y CLARA                                    */}
        {/* =============================================================== */}
        <div className="bg-white border-b border-slate-200 shrink-0 px-4 sm:px-6 pt-3.5 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight leading-none">
                  Crear Pedido
                </h2>
                <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F5BA13]/50 text-xs font-black">
                  Paso {step} de 3
                </span>
              </div>
              <p className="text-sm font-bold text-slate-600 mt-1">
                {steps[step - 1]?.title}
              </p>
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-slate-100 hover:bg-slate-200 text-[#111827] border border-slate-200 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
              aria-label="Cerrar formulario de pedido"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>

          {/* Barra de 3 Pasos Grande y Táctil */}
          <div className="grid grid-cols-3 gap-1.5 bg-[#FAF8F4] p-1 rounded-2xl border border-slate-200">
            {steps.map((st) => {
              const isActive = step === st.id;
              const isPassed = step > st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleGoToStep(st.id)}
                  className={`min-h-[44px] px-2 rounded-xl text-sm font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1D1D1F] text-[#F5BA13] shadow-xs'
                      : isPassed
                        ? 'bg-[#FEF3C7] text-[#78350F]'
                        : 'text-slate-500 hover:text-[#111827]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                      isActive
                        ? 'bg-[#F5BA13] text-[#1D1D1F]'
                        : isPassed
                          ? 'bg-[#D97706] text-white'
                          : 'bg-white border border-slate-300 text-slate-500'
                    }`}
                  >
                    {isPassed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : st.id}
                  </span>
                  <span className="truncate">{st.short}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* =============================================================== */}
        {/* CUERPO SCROLLEABLE                                              */}
        {/* =============================================================== */}
        <div
          ref={bodyScrollRef}
          className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-5"
        >
          {/* ======================== PASO 1: CLIENTE ======================== */}
          {step === 1 && (
            <div className="space-y-5">
              {/* Buscador Unificado de Clientes Existentes (Nombre o Celular) */}
              <div className="bg-white rounded-3xl border-2 border-[#F5BA13]/60 p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                    <Search className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-black text-[#111827] leading-tight">
                      ¿Ya nos ha comprado antes?
                    </h3>
                    <p className="text-xs font-semibold text-slate-500">
                      Búscalo por nombre o celular para llenar todo en 1 toque
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <input
                    type="search"
                    inputMode="search"
                    placeholder="Ej: María o 95333..."
                    value={customerLookupQuery}
                    onChange={(e) => setCustomerLookupQuery(e.target.value)}
                    className="w-full h-14 pl-4 pr-11 rounded-2xl bg-[#FAF8F4] border-2 border-slate-200 focus:border-[#D97706] focus:bg-white text-lg font-bold text-[#111827] placeholder:text-slate-400 outline-none transition-all"
                    aria-label="Buscar cliente registrado por nombre o celular"
                  />
                  {customerLookupQuery && (
                    <button
                      type="button"
                      onClick={() => setCustomerLookupQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer"
                      aria-label="Limpiar búsqueda de cliente"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {customerLookupQuery.trim().length >= 2 && (
                  <div className="space-y-2 pt-1">
                    {matchingCustomers.length === 0 ? (
                      <p className="text-sm font-semibold text-slate-500 bg-[#FAF8F4] rounded-2xl px-4 py-3 border border-slate-200">
                        No encontramos un cliente con “{customerLookupQuery.trim()}”. Completa los datos abajo para registrarlo.
                      </p>
                    ) : (
                      matchingCustomers.map((cust) => {
                        const cDigits = extractChilePhone9(cust.phone);
                        const cPhoneFormatted =
                          cDigits.length === 9
                            ? `+56 ${formatChilePhone9(cDigits)}`
                            : cDigits
                              ? `+56 ${cDigits}`
                              : 'Sin teléfono';
                        return (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => applyKnownCustomer(cust)}
                            className="w-full text-left p-3.5 rounded-2xl bg-[#FAF8F4] hover:bg-[#FEF3C7]/60 border-2 border-slate-200 hover:border-[#F5BA13] flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99]"
                          >
                            <div className="min-w-0">
                              <div className="text-base font-black text-[#111827] truncate">
                                {cust.name}
                              </div>
                              <div className="text-sm font-bold text-[#B45309] font-mono mt-0.5">
                                {cPhoneFormatted}
                              </div>
                              {cust.address && (
                                <div className="text-xs font-semibold text-slate-500 truncate mt-0.5">
                                  📍 {cust.address}
                                </div>
                              )}
                            </div>
                            <span className="px-4 py-2 rounded-xl bg-[#1D1D1F] text-[#F5BA13] text-sm font-black shrink-0">
                              Elegir
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Campos Esenciales Grandes (Etiqueta arriba + Campo abajo) */}
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black uppercase tracking-wider text-slate-500">
                    Datos del cliente
                  </span>
                  <span className="text-xs font-bold text-[#B45309]">* Obligatorio</span>
                </div>

                {/* 1. Nombre */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="manual-order-name"
                    className="flex items-center gap-2 text-[15px] font-extrabold text-[#111827]"
                  >
                    <Users className="w-4 h-4 text-[#D97706]" />
                    <span>
                      Nombre del cliente <span className="text-[#D97706]">*</span>
                    </span>
                  </label>
                  <input
                    id="manual-order-name"
                    type="text"
                    required
                    placeholder="Ej: Camila Silva"
                    value={customer.name}
                    onChange={(e) => setCustomer((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full h-14 px-4 rounded-2xl bg-[#FAF8F4] border-2 border-slate-200 focus:border-[#D97706] focus:bg-white text-lg font-bold text-[#111827] placeholder:text-slate-400 outline-none transition-all"
                  />
                </div>

                {/* 2. Celular (+56) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="manual-order-phone"
                      className="flex items-center gap-2 text-[15px] font-extrabold text-[#111827]"
                    >
                      <Phone className="w-4 h-4 text-[#D97706]" />
                      <span>
                        Celular <span className="text-[#D97706]">*</span>
                      </span>
                    </label>
                    {phoneDigits.length > 0 && (
                      <span
                        className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                          phoneDigits.length === 9
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {phoneDigits.length === 9 ? '✓ Listo (9 dígitos)' : `${phoneDigits.length} de 9 dígitos`}
                      </span>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-2 h-14 px-3 rounded-2xl border-2 transition-all ${
                      showPhoneAlert
                        ? 'bg-rose-50/40 border-rose-400'
                        : 'bg-[#FAF8F4] border-slate-200 focus-within:border-[#D97706] focus-within:bg-white'
                    }`}
                  >
                    <span className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-700 font-mono shrink-0 select-none">
                      🇨🇱 +56
                    </span>
                    <input
                      id="manual-order-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      required
                      placeholder="9 5333 2492"
                      value={formattedPhoneInput}
                      onChange={(e) => {
                        const onlyDigits = extractChilePhone9(e.target.value);
                        setCustomer((prev) => ({ ...prev, phone: onlyDigits }));
                        if (onlyDigits.length === 9 && !customer.name.trim()) {
                          const exactCust = allKnownCustomers.find(
                            (c) => extractChilePhone9(c.phone) === onlyDigits
                          );
                          if (exactCust) applyKnownCustomer(exactCust);
                        }
                      }}
                      onBlur={() => {
                        if (phoneDigits.length > 0) setPhoneTouched(true);
                      }}
                      className="w-full h-full bg-transparent text-lg font-mono font-bold tracking-wide text-[#111827] placeholder:text-slate-400 outline-none"
                    />
                  </div>

                  {showPhoneAlert && (
                    <p className="flex items-center gap-2 text-sm font-bold text-rose-600 pt-0.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {phoneDigits.length === 0
                          ? 'Ingresa los 9 números del celular'
                          : `Faltan ${9 - phoneDigits.length} números para completar el celular`}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Acordeón Opcional: Mascota y Correo */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setShowOptionalCustomerFields((prev) => !prev)}
                  aria-expanded={showOptionalCustomerFields}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FAF8F4] transition-colors"
                >
                  <div className="min-w-0">
                    <span className="text-[15px] font-extrabold text-[#111827] block">
                      Mascota y correo (opcional)
                    </span>
                    {(customer.petName || customer.email) && !showOptionalCustomerFields && (
                      <span className="text-xs font-semibold text-[#B45309] truncate block">
                        {[customer.petType, customer.petName, customer.email]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                      showOptionalCustomerFields ? 'rotate-180 text-[#D97706]' : ''
                    }`}
                  />
                </button>

                {showOptionalCustomerFields && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-4">
                    {/* Tipo de mascota */}
                    <div className="space-y-1.5">
                      <span className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
                        <Heart className="w-4 h-4 text-rose-500" />
                        <span>Tipo de mascota</span>
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { value: '🐶 Perro', label: '🐶 Perro', filter: 'perros' },
                          { value: '🐱 Gato', label: '🐱 Gato', filter: 'gatos' },
                        ].map((opt) => {
                          const isSel = (customer.petType || '🐶 Perro')
                            .toLowerCase()
                            .includes(opt.filter.slice(0, 4));
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setCustomer((prev) => ({ ...prev, petType: opt.value }));
                                setOrderPetTypeFilter(opt.filter);
                              }}
                              className={`min-h-[48px] rounded-2xl border-2 text-base font-black transition-all cursor-pointer ${
                                isSel
                                  ? 'bg-[#1D1D1F] text-[#F5BA13] border-[#1D1D1F]'
                                  : 'bg-[#FAF8F4] text-slate-700 border-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Nombre mascota */}
                    <div className="space-y-1.5">
                      <label className="text-sm font-extrabold text-[#111827] block">
                        Nombre de la mascota
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Luna"
                        value={customer.petName}
                        onChange={(e) => setCustomer((prev) => ({ ...prev, petName: e.target.value }))}
                        className="w-full h-13 px-4 rounded-2xl bg-[#FAF8F4] border-2 border-slate-200 focus:border-[#D97706] focus:bg-white text-base font-bold text-[#111827] placeholder:text-slate-400 outline-none"
                      />
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
                        <Mail className="w-4 h-4 text-[#D97706]" />
                        <span>Correo electrónico</span>
                      </label>
                      <input
                        type="email"
                        placeholder="cliente@gmail.com"
                        value={customer.email}
                        onChange={(e) => setCustomer((prev) => ({ ...prev, email: e.target.value }))}
                        className="w-full h-13 px-4 rounded-2xl bg-[#FAF8F4] border-2 border-slate-200 focus:border-[#D97706] focus:bg-white text-base font-bold text-[#111827] placeholder:text-slate-400 outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ======================== PASO 2: PRODUCTOS ======================== */}
          {step === 2 && (
            <div className="space-y-4">
              {/* Switch Especie Grande */}
              <div className="grid grid-cols-3 gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs">
                {[
                  { id: 'perros', label: '🐶 Perros' },
                  { id: 'gatos', label: '🐱 Gatos' },
                  { id: 'todos', label: '🐾 Todos' },
                ].map((opt) => {
                  const isActive = effectivePetFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setOrderPetTypeFilter(opt.id);
                        setOrderBrandFilter('todas');
                      }}
                      className={`min-h-[46px] rounded-xl text-[15px] font-black transition-all cursor-pointer active:scale-95 ${
                        isActive
                          ? 'bg-[#1D1D1F] text-[#F5BA13] shadow-xs'
                          : 'text-slate-600 hover:bg-[#FAF8F4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Buscador Grande */}
              <div className="relative">
                <Search className="w-5 h-5 text-[#D97706] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  inputMode="search"
                  placeholder="Buscar alimento, marca o kilos..."
                  value={orderProductSearch}
                  onChange={(e) => setOrderProductSearch(e.target.value)}
                  className="w-full h-14 pl-12 pr-12 rounded-2xl bg-white border-2 border-slate-200 focus:border-[#D97706] text-lg font-bold text-[#111827] placeholder:text-slate-400 outline-none shadow-2xs"
                  aria-label="Buscar producto"
                />
                {orderProductSearch && (
                  <button
                    type="button"
                    onClick={() => setOrderProductSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Chips de Marcas */}
              {availableBrands.length > 2 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
                  {availableBrands.map((brandName) => {
                    const isSel = orderBrandFilter === brandName;
                    return (
                      <button
                        key={brandName}
                        type="button"
                        onClick={() => setOrderBrandFilter(brandName)}
                        className={`min-h-[40px] px-4 rounded-full text-sm font-extrabold whitespace-nowrap border shrink-0 transition-all cursor-pointer active:scale-95 ${
                          isSel
                            ? 'bg-[#F5BA13] text-[#1D1D1F] border-[#F5BA13] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#F5BA13]'
                        }`}
                      >
                        {brandName === 'todas' ? 'Todas las marcas' : brandName}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tarjeta Destacada: Lo que compra siempre */}
              {customerFrequentFood && (() => {
                const freqProd = customerFrequentFood.product;
                const freqWeight = customerFrequentFood.weight;
                const freqStock = getProductStock(freqProd);
                const itemIdx = findItemIndex(freqProd.id, freqWeight);
                const qtyInOrder = itemIdx >= 0 ? items[itemIdx].quantity : 0;
                const canAddMore = freqStock > qtyInOrder;

                return (
                  <div className="rounded-3xl bg-[#FEF3C7]/85 border-2 border-[#F5BA13] p-4 space-y-3 shadow-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">⭐</span>
                      <span className="text-[15px] font-black text-[#78350F]">
                        Lo que compra siempre ({customerFrequentFood.petName})
                      </span>
                    </div>

                    <div className="bg-white rounded-2xl p-3.5 border border-[#F5BA13]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-16 rounded-2xl bg-[#FAF8F4] border border-slate-200 p-1 flex items-center justify-center shrink-0">
                          {freqProd.image ? (
                            <img
                              src={freqProd.image}
                              alt={freqProd.name}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-2xl">🥣</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-base font-black text-[#111827] leading-snug line-clamp-2">
                            {freqProd.name}
                          </div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-lg font-black text-[#D97706] font-mono">
                              {formatCLP(freqProd.price)}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-slate-200 text-xs font-extrabold text-slate-700">
                              {freqWeight}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end shrink-0">
                        {freqStock <= 0 ? (
                          <span className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-500 text-sm font-black">
                            Sin stock
                          </span>
                        ) : qtyInOrder > 0 ? (
                          <div className="inline-flex items-center bg-[#FEF3C7] border-2 border-[#F5BA13] rounded-2xl p-1 gap-1">
                            <button
                              type="button"
                              onClick={() => onUpdateItemQty(itemIdx, -1)}
                              className="w-11 h-11 rounded-xl bg-white text-[#111827] flex items-center justify-center cursor-pointer active:scale-90"
                              aria-label="Quitar una unidad"
                            >
                              {qtyInOrder <= 1 ? (
                                <Trash2 className="w-5 h-5 text-rose-600" />
                              ) : (
                                <Minus className="w-5 h-5 stroke-[3]" />
                              )}
                            </button>
                            <span className="min-w-[34px] text-center text-lg font-black font-mono text-[#111827]">
                              {qtyInOrder}
                            </span>
                            <button
                              type="button"
                              disabled={!canAddMore}
                              onClick={() => onUpdateItemQty(itemIdx, 1)}
                              className="w-11 h-11 rounded-xl bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center cursor-pointer active:scale-90 disabled:opacity-35"
                              aria-label="Sumar una unidad"
                            >
                              <Plus className="w-5 h-5 stroke-[3]" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAddProduct(freqProd, freqWeight, 1)}
                            className="min-h-[48px] px-5 rounded-2xl bg-[#1D1D1F] hover:bg-black text-[#F5BA13] text-[15px] font-black inline-flex items-center gap-2 cursor-pointer active:scale-95"
                          >
                            <Plus className="w-5 h-5 stroke-[3]" />
                            <span>Agregar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Aviso si buscó en todas las especies automáticamente */}
              {isCrossSpeciesFallback && (
                <div className="px-4 py-3 rounded-2xl bg-[#FEF3C7] border border-[#F5BA13] text-sm font-bold text-[#78350F]">
                  Mostrando resultados en <strong>Perros y Gatos</strong> para “{orderProductSearch.trim()}”.
                </div>
              )}

              {/* Lista de Productos Disponibles (1-Tap + Agregar / - N +) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-sm font-black text-[#111827]">
                    Productos disponibles ({inStockProducts.length})
                  </span>
                  {items.length > 0 && (
                    <span className="text-sm font-extrabold text-[#B45309]">
                      Llevas {totalUnitsInOrder} {totalUnitsInOrder === 1 ? 'un.' : 'uns.'}
                    </span>
                  )}
                </div>

                {inStockProducts.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                    <Search className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-base font-black text-slate-700">
                      No encontramos productos con stock
                    </p>
                    <p className="text-sm font-medium text-slate-500">
                      Prueba borrando la búsqueda o cambiando a “Todos”.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {inStockProducts.map((p) => {
                      const stock = getProductStock(p);
                      const activeWeight =
                        selectedWeightsByProduct[p.id] || p.weights?.[0] || 'Estándar';
                      const itemIdx = findItemIndex(p.id, activeWeight);
                      const qtyInOrder = itemIdx >= 0 ? items[itemIdx].quantity : 0;
                      const totalProdInOrder = items
                        .filter((it) => it.productId === p.id)
                        .reduce((sum, it) => sum + Number(it.quantity || 0), 0);
                      const canAddMore = totalProdInOrder < stock;

                      return (
                        <div
                          key={p.id}
                          className={`bg-white rounded-3xl border-2 p-3.5 sm:p-4 space-y-3 transition-all shadow-2xs ${
                            qtyInOrder > 0
                              ? 'border-[#F5BA13] bg-[#FFFBEB]/40'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="w-16 h-16 rounded-2xl bg-[#FAF8F4] border border-slate-200 p-1 flex items-center justify-center shrink-0">
                              {p.image ? (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <span className="text-2xl">📦</span>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {p.brand && (
                                  <span className="text-xs font-black uppercase tracking-wide text-[#D97706]">
                                    {p.brand}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
                                  Stock: {stock}
                                </span>
                              </div>

                              <h4 className="text-base font-black text-[#111827] leading-snug line-clamp-2 mt-0.5">
                                {p.name}
                              </h4>

                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="text-xl font-black text-[#111827] font-mono">
                                  {formatCLP(p.price)}
                                </span>
                                {p.weights && p.weights.length === 1 && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-slate-200 text-xs font-extrabold text-slate-700">
                                    {p.weights[0]}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Selector de peso en chips grandes (solo si tiene más de 1 formato) */}
                          {p.weights && p.weights.length > 1 && (
                            <div className="flex flex-wrap gap-2">
                              {p.weights.map((w) => {
                                const isSel = activeWeight === w;
                                return (
                                  <button
                                    key={w}
                                    type="button"
                                    onClick={() =>
                                      setSelectedWeightsByProduct((prev) => ({
                                        ...prev,
                                        [p.id]: w,
                                      }))
                                    }
                                    className={`min-h-[38px] px-3.5 rounded-xl text-sm font-extrabold border-2 transition-all cursor-pointer ${
                                      isSel
                                        ? 'bg-[#1D1D1F] text-[#F5BA13] border-[#1D1D1F]'
                                        : 'bg-[#FAF8F4] text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    {w}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Control Único de Acción (+ Agregar o - N + de 44×44px) */}
                          <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                            {qtyInOrder > 0 ? (
                              <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3">
                                <span className="text-sm font-extrabold text-[#78350F]">
                                  En pedido: <strong className="font-mono">{formatCLP(p.price * qtyInOrder)}</strong>
                                </span>
                                <div className="inline-flex items-center bg-[#FEF3C7] border-2 border-[#F5BA13] rounded-2xl p-1 gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateItemQty(itemIdx, -1)}
                                    className="w-11 h-11 rounded-xl bg-white text-[#111827] flex items-center justify-center cursor-pointer active:scale-90"
                                    aria-label={qtyInOrder <= 1 ? 'Quitar del pedido' : 'Disminuir cantidad'}
                                  >
                                    {qtyInOrder <= 1 ? (
                                      <Trash2 className="w-5 h-5 text-rose-600" />
                                    ) : (
                                      <Minus className="w-5 h-5 stroke-[3]" />
                                    )}
                                  </button>
                                  <span className="min-w-[36px] text-center text-lg font-black font-mono text-[#111827]">
                                    {qtyInOrder}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!canAddMore}
                                    onClick={() => onUpdateItemQty(itemIdx, 1)}
                                    className="w-11 h-11 rounded-xl bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center cursor-pointer active:scale-90 disabled:opacity-35 disabled:cursor-not-allowed"
                                    aria-label="Aumentar cantidad"
                                  >
                                    <Plus className="w-5 h-5 stroke-[3]" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={!canAddMore}
                                onClick={() => onAddProduct(p, activeWeight, 1)}
                                className="w-full sm:w-auto min-h-[48px] px-5 rounded-2xl bg-[#1D1D1F] hover:bg-black text-[#F5BA13] text-base font-black inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-40"
                              >
                                <Plus className="w-5 h-5 stroke-[3]" />
                                <span>Agregar al pedido</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Productos Agotados Colapsados por Defecto */}
                {outOfStockProducts.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden mt-3">
                    <button
                      type="button"
                      onClick={() => setShowOutOfStockProducts((prev) => !prev)}
                      className="w-full min-h-[48px] px-4 py-2.5 flex items-center justify-between text-sm font-extrabold text-slate-500 hover:bg-slate-50 cursor-pointer"
                    >
                      <span>Ver productos agotados ({outOfStockProducts.length})</span>
                      <ChevronDown
                        className={`w-5 h-5 transition-transform ${
                          showOutOfStockProducts ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showOutOfStockProducts && (
                      <div className="px-4 pb-3 pt-1 space-y-2 border-t border-slate-100">
                        {outOfStockProducts.map((p) => (
                          <div
                            key={p.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 opacity-65"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-600 truncate">{p.name}</p>
                              <p className="text-xs font-semibold text-slate-400">
                                {formatCLP(p.price)}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black shrink-0">
                              Agotado
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Resumen de Productos Agregados + Envío Gratis */}
              {items.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="bg-white rounded-3xl border-2 border-[#F5BA13]/70 p-4 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black uppercase tracking-wider text-[#78350F]">
                        Resumen de este pedido ({items.length})
                      </span>
                      <span className="text-lg font-black text-[#111827] font-mono">
                        {formatCLP(subtotal)}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {items.map((item, idx) => {
                        const prodInCat = catalogProducts.find((cp) => cp.id === item.productId);
                        const maxStock = prodInCat
                          ? getProductStock(prodInCat)
                          : Number(item.stock) || 99;
                        const totalOfProd = items
                          .filter((it) => it.productId === item.productId)
                          .reduce((sum, it) => sum + Number(it.quantity || 0), 0);
                        const isAtMax = totalOfProd >= maxStock;

                        return (
                          <div
                            key={`${item.productId}-${item.weight}-${idx}`}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <div className="text-[15px] font-black text-[#111827] leading-snug">
                                {item.name}
                              </div>
                              <div className="text-sm font-bold text-slate-500">
                                {item.weight} · {formatCLP(item.price)} c/u
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="inline-flex items-center bg-[#FEF3C7] border border-[#F5BA13] rounded-xl p-0.5 gap-1">
                                <button
                                  type="button"
                                  onClick={() => onUpdateItemQty(idx, -1)}
                                  className="w-10 h-10 rounded-lg bg-white text-[#111827] flex items-center justify-center cursor-pointer"
                                  aria-label="Disminuir cantidad"
                                >
                                  {item.quantity <= 1 ? (
                                    <Trash2 className="w-4 h-4 text-rose-600" />
                                  ) : (
                                    <Minus className="w-4 h-4 stroke-[3]" />
                                  )}
                                </button>
                                <span className="min-w-[30px] text-center text-base font-black font-mono">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={isAtMax}
                                  onClick={() => onUpdateItemQty(idx, 1)}
                                  className="w-10 h-10 rounded-lg bg-[#1D1D1F] text-[#F5BA13] flex items-center justify-center cursor-pointer disabled:opacity-35"
                                  aria-label="Aumentar cantidad"
                                >
                                  <Plus className="w-4 h-4 stroke-[3]" />
                                </button>
                              </div>

                              <span className="text-base font-black text-[#111827] font-mono min-w-[82px] text-right">
                                {formatCLP(item.price * item.quantity)}
                              </span>

                              <button
                                type="button"
                                onClick={() => onRemoveItem(idx)}
                                className="w-10 h-10 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                                aria-label="Eliminar producto"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Banner Envío Gratis */}
                  <div
                    className={`p-4 rounded-2xl border-2 flex items-center gap-3 ${
                      qualifiesForFreeShipping
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-[#FEF3C7]/80 border-[#F5BA13] text-[#78350F]'
                    }`}
                  >
                    <span className="text-2xl shrink-0">
                      {qualifiesForFreeShipping ? '🎉' : '🚚'}
                    </span>
                    <div className="text-sm font-extrabold leading-snug">
                      {qualifiesForFreeShipping
                        ? '¡Califica para Despacho Gratis! (sobre $25.000)'
                        : `Faltan ${formatCLP(25000 - subtotal)} para Despacho Gratis`}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================== PASO 3: ENTREGA Y PAGO ======================== */}
          {step === 3 && (
            <div className="space-y-5">
              {/* 1. Dirección de Entrega */}
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[15px] font-black text-[#111827]">
                    <MapPin className="w-5 h-5 text-[#D97706]" />
                    <span>
                      1. Dirección de entrega <span className="text-[#D97706]">*</span>
                    </span>
                  </span>
                </div>

                {hasConfirmedAddress ? (
                  <div className="rounded-2xl bg-emerald-50/80 border-2 border-emerald-300 p-4 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-base font-black text-[#111827] leading-snug">
                          {currentOrderAddress}
                        </p>
                        <p className="text-sm font-bold text-emerald-800 mt-0.5">
                          {customer.city || detectCommuneFromAddress(currentOrderAddress) || 'Frutillar'} · Ruta {routeDeliveryInfo.zoneName}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingAddress(true)}
                        className="min-h-[44px] px-4 rounded-xl bg-white border-2 border-slate-300 text-[#111827] text-sm font-black cursor-pointer hover:bg-slate-50 active:scale-95"
                      >
                        Cambiar dirección
                      </button>
                      {selectedFromMaps && (
                        <a
                          href={getSingleOrderNavigationUrl(customer)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-4 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-sm font-extrabold inline-flex items-center gap-1.5"
                        >
                          <span>Ver en Maps</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative space-y-2">
                    <div
                      className={`flex items-center gap-2.5 h-14 px-3.5 rounded-2xl border-2 transition-all ${
                        addressTouched && !currentOrderAddress
                          ? 'border-rose-400 bg-rose-50/30'
                          : 'border-[#F5BA13] bg-[#FAF8F4] focus-within:bg-white'
                      }`}
                    >
                      <Search className="w-5 h-5 text-[#D97706] shrink-0" />
                      <input
                        type="text"
                        required
                        placeholder="Escribe calle y número (ej: San Pedro 11)..."
                        value={mapsSearchQuery}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedFromMaps(false);
                          onMapsSearch(val);
                          const autoCity = detectCommuneFromAddress(val);
                          setCustomer((prev) => ({
                            ...prev,
                            address: val,
                            lat: null,
                            lng: null,
                            ...(autoCity ? { city: autoCity } : {}),
                          }));
                          if (val.trim()) setAddressTouched(false);
                        }}
                        onFocus={() => {
                          if (mapsSearchQuery.length >= 2) setShowMapsDropdown(true);
                        }}
                        onBlur={() => {
                          setTimeout(() => setShowMapsDropdown(false), 260);
                          if (!currentOrderAddress) setAddressTouched(true);
                        }}
                        className="w-full h-full bg-transparent text-lg font-bold text-[#111827] placeholder:text-slate-400 outline-none"
                      />
                      {isSearchingMaps && (
                        <Loader2 className="w-5 h-5 text-[#D97706] animate-spin shrink-0" />
                      )}
                      {mapsSearchQuery && !isSearchingMaps && (
                        <button
                          type="button"
                          onClick={() => {
                            setMapsSearchQuery('');
                            setMapsSearchResults([]);
                            setShowMapsDropdown(false);
                            setSelectedFromMaps(false);
                            setCustomer((prev) => ({
                              ...prev,
                              address: '',
                              city: '',
                              lat: null,
                              lng: null,
                            }));
                            setAddressTouched(true);
                          }}
                          className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                          aria-label="Limpiar dirección"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {addressTouched && !currentOrderAddress && (
                      <p className="flex items-center gap-2 text-sm font-bold text-rose-600">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Escribe la dirección donde se entregará el pedido</span>
                      </p>
                    )}

                    {/* Sugerencias grandes de Google Maps */}
                    {showMapsDropdown && mapsSearchResults.length > 0 && (
                      <div className="rounded-2xl border-2 border-[#F5BA13] bg-white shadow-xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
                        {mapsSearchResults.map((res, idx) => (
                          <button
                            key={res.placeId || idx}
                            type="button"
                            onClick={() => {
                              onSelectMapsAddress(res);
                              setIsEditingAddress(false);
                            }}
                            className="w-full min-h-[58px] text-left px-4 py-3 hover:bg-[#FEF3C7]/50 flex items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-[15px] font-black text-[#111827] leading-snug">
                                {res.address}
                              </p>
                              <p className="text-xs font-semibold text-slate-500">
                                {res.secondaryText || `${res.city || 'Frutillar'}, Los Lagos`}
                              </p>
                            </div>
                            <span className="px-3 py-1.5 rounded-xl bg-[#1D1D1F] text-[#F5BA13] text-xs font-black shrink-0">
                              Elegir
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {currentOrderAddress && isEditingAddress && (
                      <button
                        type="button"
                        onClick={() => setIsEditingAddress(false)}
                        className="min-h-[44px] px-4 rounded-xl bg-[#1D1D1F] text-[#F5BA13] text-sm font-black cursor-pointer"
                      >
                        ✓ Usar esta dirección
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 2. Horario de Entrega */}
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
                <span className="flex items-center gap-2 text-[15px] font-black text-[#111827]">
                  <Truck className="w-5 h-5 text-[#D97706]" />
                  <span>2. Horario de entrega</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'manana', label: '☀️ Mañana', sub: '10:00 – 13:00', slot: slotLabels.morning, urgent: false },
                    { id: 'tarde', label: '🌇 Tarde', sub: '15:30 – 19:30', slot: slotLabels.afternoon, urgent: false },
                    { id: 'urgente', label: '⚡ Urgente', sub: 'Prioridad #1', slot: slotLabels.urgent, urgent: true },
                  ].map((opt) => {
                    const isSelected = opt.urgent
                      ? Boolean(customer.isUrgent)
                      : !customer.isUrgent && (customer.deliverySlot || slotLabels.afternoon) === opt.slot;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setCustomer((prev) => ({
                            ...prev,
                            deliverySlot: opt.slot,
                            isUrgent: opt.urgent,
                          }))
                        }
                        className={`min-h-[64px] px-2 py-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer active:scale-95 ${
                          isSelected
                            ? opt.urgent
                              ? 'bg-[#78350F] border-[#78350F] text-[#FDE68A] shadow-xs'
                              : 'bg-[#1D1D1F] border-[#1D1D1F] text-[#F5BA13] shadow-xs'
                            : 'bg-[#FAF8F4] border-slate-200 text-[#111827] hover:border-[#F5BA13]'
                        }`}
                      >
                        <div className="text-[14px] sm:text-[15px] font-black leading-tight">
                          {opt.label}
                        </div>
                        <div
                          className={`text-xs font-bold mt-1 ${
                            isSelected ? 'opacity-90' : 'text-slate-500'
                          }`}
                        >
                          {opt.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Forma y Estado de Pago (lenguaje simple) */}
              <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-xs">
                <div className="space-y-2.5">
                  <span className="text-[15px] font-black text-[#111827] block">
                    3. ¿Cómo paga el cliente?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'Efectivo', label: 'Efectivo', icon: Banknote },
                      { id: 'Transferencia', label: 'Transferencia', icon: Landmark },
                      { id: 'Tarjeta', label: 'Tarjeta', icon: CreditCard },
                      { id: 'Web', label: 'Web', icon: Globe },
                    ].map((pm) => {
                      const isSel = (customer.paymentMethod || 'Transferencia') === pm.id;
                      const Icon = pm.icon;
                      return (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() =>
                            setCustomer((prev) => ({ ...prev, paymentMethod: pm.id }))
                          }
                          className={`min-h-[52px] px-3 rounded-2xl border-2 text-[15px] font-black flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 ${
                            isSel
                              ? 'bg-[#F5BA13] border-[#D97706] text-[#1D1D1F] shadow-xs'
                              : 'bg-[#FAF8F4] border-slate-200 text-slate-700 hover:border-[#F5BA13]'
                          }`}
                        >
                          <Icon className="w-5 h-5 shrink-0" />
                          <span>{pm.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <span className="text-[15px] font-black text-[#111827] block">
                    ¿Ya pagó o paga al recibir?
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomer((prev) => ({ ...prev, paymentStatus: 'pendiente' }))
                      }
                      className={`min-h-[56px] px-3 rounded-2xl border-2 text-[15px] font-black flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 ${
                        (customer.paymentStatus || 'pendiente') !== 'pagado'
                          ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                          : 'bg-[#FAF8F4] border-slate-200 text-slate-700'
                      }`}
                    >
                      <Clock className="w-5 h-5 shrink-0" />
                      <span>Paga al recibir</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCustomer((prev) => ({ ...prev, paymentStatus: 'pagado' }))
                      }
                      className={`min-h-[56px] px-3 rounded-2xl border-2 text-[15px] font-black flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 ${
                        customer.paymentStatus === 'pagado'
                          ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                          : 'bg-[#FAF8F4] border-slate-200 text-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>Ya pagó</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Resumen Grande del Total a Cobrar */}
              <div className="bg-[#1D1D1F] text-white rounded-3xl p-5 space-y-2.5 shadow-md">
                <div className="flex items-center justify-between text-sm font-bold text-white/75">
                  <span>
                    Subtotal ({totalUnitsInOrder} {totalUnitsInOrder === 1 ? 'unidad' : 'unidades'})
                  </span>
                  <span className="font-mono text-white">{formatCLP(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold text-white/75">
                  <span>Despacho ({routeDeliveryInfo.zoneName})</span>
                  <span
                    className={`font-mono font-black ${
                      shipping === 0 ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {shipping === 0 ? 'GRATIS' : formatCLP(shipping)}
                  </span>
                </div>
                <div className="pt-3 border-t border-white/15 flex items-center justify-between">
                  <span className="text-base font-black text-white">Total a cobrar</span>
                  <span className="text-2xl sm:text-3xl font-black text-[#F5BA13] font-mono">
                    {formatCLP(total)}
                  </span>
                </div>
              </div>

              {/* 5. Acordeón Colapsable: Más opciones (Notas, Envío gratis vecino, Estado y Fecha) */}
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
                <button
                  type="button"
                  onClick={() => setShowAdvancedDelivery((prev) => !prev)}
                  aria-expanded={showAdvancedDelivery}
                  className="w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#FAF8F4] transition-colors"
                >
                  <span className="flex items-center gap-2 text-[15px] font-extrabold text-[#111827]">
                    <SlidersHorizontal className="w-4 h-4 text-[#D97706]" />
                    <span>Más opciones (notas, envío gratis, fecha)</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                      showAdvancedDelivery ? 'rotate-180 text-[#D97706]' : ''
                    }`}
                  />
                </button>

                {showAdvancedDelivery && (
                  <div className="px-4 pb-5 pt-3 border-t border-slate-100 space-y-5">
                    {/* Notas */}
                    <div className="space-y-1.5">
                      <label className="text-sm font-extrabold text-[#111827] block">
                        Notas de entrega (opcional)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Ej: Casa reja negra, llamar al llegar..."
                        value={customer.notes}
                        onChange={(e) =>
                          setCustomer((prev) => ({ ...prev, notes: e.target.value }))
                        }
                        className="w-full px-4 py-3 rounded-2xl bg-[#FAF8F4] border-2 border-slate-200 focus:border-[#D97706] focus:bg-white text-base font-semibold text-[#111827] placeholder:text-slate-400 outline-none resize-none"
                      />
                    </div>

                    {/* Interruptor único de Despacho Gratis (Vecino) */}
                    <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF8F4] border border-slate-200">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#111827]">
                          Despacho gratis (vecino / sin ruta)
                        </p>
                        <p className="text-xs font-semibold text-slate-500">
                          {isFreeShippingManual
                            ? 'Despacho dejado en $0 manualmente'
                            : qualifiesForFreeShipping
                              ? 'Ya es gratis al cliente por superar $25.000'
                              : `Tarifa normal: ${formatCLP(routeShippingAmount)}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomer((prev) => ({
                            ...prev,
                            freeShippingOverride: !prev.freeShippingOverride,
                          }))
                        }
                        className={`min-h-[44px] px-4 rounded-xl border-2 text-sm font-black shrink-0 cursor-pointer transition-all ${
                          isFreeShippingManual
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-white border-slate-300 text-[#111827]'
                        }`}
                      >
                        {isFreeShippingManual ? '✓ Gratis' : 'Dejar gratis'}
                      </button>
                    </div>

                    {/* Estado Inicial */}
                    <div className="space-y-2">
                      <span className="text-sm font-extrabold text-[#111827] block">
                        Estado inicial del pedido
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'en_preparacion', label: 'En Prep. ⏳' },
                          { id: 'en_camino', label: 'En Camino 🚚' },
                          { id: 'entregado', label: 'Entregado ✓' },
                        ].map((st) => {
                          const isSel = (customer.status || 'en_preparacion') === st.id;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                setCustomer((prev) => ({ ...prev, status: st.id }))
                              }
                              className={`min-h-[46px] px-2 rounded-xl border-2 text-xs sm:text-sm font-black cursor-pointer transition-all ${
                                isSel
                                  ? 'bg-[#1D1D1F] border-[#1D1D1F] text-[#F5BA13]'
                                  : 'bg-[#FAF8F4] border-slate-200 text-slate-700'
                              }`}
                            >
                              {st.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Fecha de venta + Período */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <AdminDatePicker
                        label="Fecha de la venta"
                        value={customer.date || getChileDateString()}
                        onChange={(newDate) =>
                          setCustomer((prev) => ({ ...prev, date: newDate }))
                        }
                      />
                      <div>
                        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Período asignado
                        </span>
                        <div className="h-[42px] px-3.5 rounded-xl bg-[#FAF8F4] border border-slate-200 flex items-center gap-2 text-sm font-bold text-[#111827]">
                          <Calendar className="w-4 h-4 text-[#D97706]" />
                          <span>{formatPeriodLabel(getYearMonthFromDate(customer.date))}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* =============================================================== */}
        {/* PIE FIJO DE NAVEGACIÓN (BOTONES GRANDES 52-54px + SAFE AREA)    */}
        {/* =============================================================== */}
        <div
          className="px-4 sm:px-6 pt-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0"
          style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
        >
          {step === 1 ? (
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[52px] px-5 rounded-2xl border-2 border-slate-200 bg-[#FAF8F4] hover:bg-slate-100 text-slate-700 text-[15px] font-extrabold cursor-pointer active:scale-95 disabled:opacity-50"
            >
              Cancelar
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={handlePrev}
              className="min-h-[52px] px-4 sm:px-5 rounded-2xl border-2 border-slate-200 bg-[#FAF8F4] hover:bg-slate-100 text-[#111827] text-[15px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
              <span>Atrás</span>
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 sm:flex-none min-h-[52px] px-5 sm:px-6 rounded-2xl bg-[#1D1D1F] hover:bg-black text-[#F5BA13] text-[15px] sm:text-base font-black inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] transition-all"
            >
              <span>
                {step === 1
                  ? 'Siguiente: Productos'
                  : items.length > 0
                    ? `Entrega · ${formatCLP(subtotal)}`
                    : 'Siguiente: Entrega'}
              </span>
              <ChevronRight className="w-5 h-5 stroke-[3]" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSave}
              className="flex-1 sm:flex-none min-h-[54px] px-5 sm:px-7 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-base font-black inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Check className="w-5 h-5 stroke-[3]" />
                  <span>Guardar Pedido · {formatCLP(total)}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
