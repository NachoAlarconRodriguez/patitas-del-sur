import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Landmark,
  Loader2,
  Truck,
  Wallet,
  X,
  AlertTriangle,
} from 'lucide-react';
import { formatCLP, getOrderPaymentStatus } from '../adminUtils.js';

function resolveDefaultPaymentMethod(order) {
  const raw = String(order?.paymentMethod || '').toLowerCase();
  if (raw.includes('efectivo')) return 'Efectivo';
  if (raw.includes('débito') || raw.includes('debito') || raw.includes('dinero')) {
    return 'Tarjeta Débito POS (Contra Entrega)';
  }
  if (raw.includes('crédito') || raw.includes('credito') || raw.includes('tarjeta') || raw.includes('pos')) {
    return 'Tarjeta Crédito POS (Contra Entrega)';
  }
  return 'Transferencia';
}

const PAYMENT_OPTIONS = [
  {
    value: 'Transferencia',
    label: 'Transferencia',
    sublabel: '0% comisión',
    icon: Landmark,
  },
  {
    value: 'Efectivo',
    label: 'Efectivo',
    sublabel: '0% comisión',
    icon: Banknote,
  },
  {
    value: 'Tarjeta Débito POS (Contra Entrega)',
    label: 'Débito POS',
    sublabel: '2,19% + IVA',
    icon: CreditCard,
  },
  {
    value: 'Tarjeta Crédito POS (Contra Entrega)',
    label: 'Crédito POS',
    sublabel: '2,69% + IVA',
    icon: CreditCard,
  },
];

/**
 * Bottom Sheet iOS unificado para cambiar el estado de un pedido con una mano
 * y registrar el medio de pago al entregar (o cobrar pedidos entregados pendientes).
 * El repartidor se asigna automáticamente con el usuario en sesión.
 */
export function MobileOrderStatusSheet({
  order,
  isSubmitting = false,
  onClose,
  onChangeStatus,
  onConfirmPaymentAndDelivery,
}) {
  const [step, setStep] = useState('status'); // 'status' | 'deliver' | 'cancel'
  const [paymentMethod, setPaymentMethod] = useState('Transferencia');
  const [paymentMode, setPaymentMode] = useState('pagado'); // 'pagado' | 'pendiente'
  const prevOrderIdRef = useRef(null);

  const orderId = order?.id || null;

  useEffect(() => {
    if (!orderId) {
      prevOrderIdRef.current = null;
      return;
    }
    if (prevOrderIdRef.current !== orderId) {
      prevOrderIdRef.current = orderId;
      setStep('status');
      setPaymentMethod(resolveDefaultPaymentMethod(order));
      setPaymentMode('pagado');
    }
  }, [orderId, order]);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, isSubmitting, onClose]);

  if (!order) return null;

  const payStatus = getOrderPaymentStatus(order);
  const isPaid = payStatus.isPaid;
  const isAlreadyDelivered = order.status === 'entregado';
  const isCancelled = order.status === 'cancelado';
  const totalFormatted = formatCLP(order.total || 0);

  const handleDirectStatus = (nextStatus) => {
    if (isSubmitting) return;
    onChangeStatus(order.id, nextStatus);
    onClose();
  };

  const handleOpenDeliverStep = () => {
    if (isSubmitting) return;
    setPaymentMethod(resolveDefaultPaymentMethod(order));
    setPaymentMode('pagado');
    setStep('deliver');
  };

  const handleConfirmDeliverySubmit = async () => {
    if (isSubmitting) return;
    if (isPaid) {
      onChangeStatus(order.id, 'entregado');
      onClose();
      return;
    }
    const ok = await onConfirmPaymentAndDelivery({
      order,
      paymentMethod: paymentMode === 'pendiente' ? 'Transferencia' : paymentMethod,
      paymentMode: isAlreadyDelivered ? 'pagado' : paymentMode,
    });
    if (ok) {
      onClose();
    }
  };

  const handleConfirmCancel = () => {
    if (isSubmitting) return;
    onChangeStatus(order.id, 'cancelado');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cambiar estado del pedido de ${order.customer}`}
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-[65] bg-slate-950/50 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full md:max-w-md overflow-hidden flex flex-col text-[#1C1C1E] font-sans shadow-2xl"
      >
        {/* Cabecera compacta */}
        <div className="px-5 pt-2.5 pb-3.5 border-b border-slate-100 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {step !== 'status' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep('status')}
                className="w-9 h-9 rounded-full bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#1C1C1E] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
                aria-label="Volver al selector de estado"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
            <div className="min-w-0">
              {step === 'deliver' && !isPaid ? (
                <>
                  <div className="text-[17px] font-black text-[#1C1C1E] tracking-[-0.02em] leading-tight tabular-nums">
                    Cobrar {totalFormatted}
                  </div>
                  <div className="text-[12px] font-medium text-[#6E6E73] truncate mt-0.5">
                    {order.customer} · ¿Cómo pagó el cliente?
                  </div>
                </>
              ) : step === 'deliver' && isPaid ? (
                <>
                  <div className="text-[16px] font-black text-[#1C1C1E] tracking-[-0.02em] leading-tight">
                    Confirmar entrega
                  </div>
                  <div className="text-[12px] font-medium text-[#6E6E73] truncate mt-0.5">
                    {order.customer}
                  </div>
                </>
              ) : step === 'cancel' ? (
                <>
                  <div className="text-[16px] font-black text-rose-700 tracking-[-0.02em] leading-tight">
                    Cancelar pedido
                  </div>
                  <div className="text-[12px] font-medium text-[#6E6E73] truncate mt-0.5">
                    {order.customer} · {order.id}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[16px] font-bold text-[#1C1C1E] tracking-[-0.02em] leading-tight truncate">
                    {order.customer}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[13px] font-bold text-[#1C1C1E] tabular-nums">
                      {totalFormatted}
                    </span>
                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                        isPaid
                          ? 'bg-[#E2F8EB] text-[#15803D]'
                          : 'bg-[#FEF5C3] text-[#A16207]'
                      }`}
                    >
                      {isPaid ? 'Pagado ✓' : 'Por cobrar'}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#6E6E73] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Cuerpo según paso */}
        <div
          className="p-4 sm:p-5 space-y-2.5 overflow-y-auto overscroll-contain"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        >
          {/* =============================================================== */}
          {/* PASO 1: SELECTOR RÁPIDO DE ESTADO                               */}
          {/* =============================================================== */}
          {step === 'status' && (
            <>
              {/* Caso especial: Entregado pero aún Por Cobrar -> acción principal Registrar Pago */}
              {isAlreadyDelivered && !isPaid && (
                <button
                  type="button"
                  onClick={handleOpenDeliverStep}
                  className="ios-pressable w-full min-h-[56px] px-4 py-3 rounded-2xl bg-[#15803D] active:bg-[#166534] text-white flex items-center justify-between gap-3 shadow-xs cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5 stroke-[2.25]" />
                    </span>
                    <div className="text-left min-w-0">
                      <div className="text-[14.5px] font-bold leading-tight">
                        Registrar pago recibido
                      </div>
                      <div className="text-[11.5px] text-white/80 font-medium">
                        Elegir medio de pago ({totalFormatted})
                      </div>
                    </div>
                  </div>
                  <Check className="w-4 h-4 shrink-0 opacity-90" />
                </button>
              )}

              {/* En preparación -> destacar En camino + atajo directo a Entregado */}
              {order.status === 'en_preparacion' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDirectStatus('en_camino')}
                    className="ios-pressable w-full min-h-[56px] px-4 py-3 rounded-2xl bg-[#1C1C1E] active:bg-black text-white flex items-center justify-between gap-3 shadow-xs cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white/12 text-[#F5BA13] flex items-center justify-center shrink-0">
                        <Truck className="w-5 h-5 stroke-[2.25]" />
                      </span>
                      <div className="text-left min-w-0">
                        <div className="text-[14.5px] font-bold leading-tight">
                          En camino
                        </div>
                        <div className="text-[11.5px] text-white/70 font-medium">
                          Salir a repartir este pedido
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenDeliverStep}
                    className="ios-pressable w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#E2F8EB] active:bg-[#d1f3df] border border-emerald-600/25 text-[#14532D] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 stroke-[2.25]" />
                      </span>
                      <div className="text-left min-w-0">
                        <div className="text-[14.5px] font-bold leading-tight">
                          Marcar Entregado
                        </div>
                        <div className="text-[11.5px] text-[#166534]/80 font-medium">
                          {isPaid ? 'Ya pagado · Confirmar entrega' : 'Registrar pago y entregar'}
                        </div>
                      </div>
                    </div>
                  </button>
                </>
              )}

              {/* En camino -> destacar Entregado + volver a En prep. */}
              {order.status === 'en_camino' && (
                <>
                  <button
                    type="button"
                    onClick={handleOpenDeliverStep}
                    className="ios-pressable w-full min-h-[56px] px-4 py-3 rounded-2xl bg-[#15803D] active:bg-[#166534] text-white flex items-center justify-between gap-3 shadow-xs cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 stroke-[2.25]" />
                      </span>
                      <div className="text-left min-w-0">
                        <div className="text-[14.5px] font-bold leading-tight">
                          Marcar Entregado
                        </div>
                        <div className="text-[11.5px] text-white/80 font-medium">
                          {isPaid ? 'Ya pagado · Confirmar entrega' : `Cobrar ${totalFormatted} o dejar pendiente`}
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDirectStatus('en_preparacion')}
                    className="ios-pressable w-full min-h-[50px] px-4 py-2.5 rounded-2xl bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#1C1C1E] flex items-center gap-3 cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-amber-100 text-[#D97706] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 stroke-[2.25]" />
                    </span>
                    <span className="text-[13.5px] font-semibold">
                      Volver a En preparación
                    </span>
                  </button>
                </>
              )}

              {/* Entregado o Cancelado -> opciones secundarias para corregir/reactivar */}
              {(isAlreadyDelivered || isCancelled) && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDirectStatus('en_preparacion')}
                    className="ios-pressable min-h-[48px] px-3 py-2.5 rounded-2xl bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#1C1C1E] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-4 h-4 text-[#D97706] shrink-0" />
                    <span>En prep.</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectStatus('en_camino')}
                    className="ios-pressable min-h-[48px] px-3 py-2.5 rounded-2xl bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#1C1C1E] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Truck className="w-4 h-4 text-[#1C1C1E] shrink-0" />
                    <span>En camino</span>
                  </button>
                </div>
              )}

              {/* Cancelar pedido (si aún no está cancelado) */}
              {!isCancelled && (
                <button
                  type="button"
                  onClick={() => setStep('cancel')}
                  className="ios-pressable w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-rose-50 active:bg-rose-100 border border-rose-200/80 text-rose-700 text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                  <span>Cancelar pedido</span>
                </button>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* PASO 2: ENTREGA / SELECCIÓN DE MEDIO DE PAGO                    */}
          {/* =============================================================== */}
          {step === 'deliver' && (
            <>
              {isPaid ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-[#E2F8EB] border border-emerald-600/25 flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 stroke-[2.25]" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold text-[#14532D] leading-tight">
                        Pedido ya pagado · No cobrar
                      </div>
                      <div className="text-[12px] font-medium text-[#166534]/85 mt-0.5 truncate">
                        {payStatus.norm} · {totalFormatted}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmDeliverySubmit}
                    className="ios-pressable w-full min-h-[52px] px-4 rounded-2xl bg-[#15803D] active:bg-[#166534] text-white text-[15px] font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    <Check className="w-5 h-5 stroke-[2.75]" />
                    <span>Confirmar entrega</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {/* Grilla 2x2 táctil de medios de pago */}
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected =
                        paymentMode === 'pagado' && paymentMethod === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => {
                            setPaymentMethod(opt.value);
                            setPaymentMode('pagado');
                          }}
                          className={`ios-pressable p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 min-h-[60px] ${
                            isSelected
                              ? 'bg-[#E2F8EB] border-[#15803D] ring-2 ring-[#15803D]/20'
                              : 'bg-white border-slate-200 active:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'bg-[#15803D] text-white'
                                : 'bg-[#F2F2F7] text-[#3C3C43]'
                            }`}
                          >
                            <Icon className="w-4 h-4 stroke-[2.25]" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-bold text-[#1C1C1E] leading-tight truncate">
                              {opt.label}
                            </div>
                            <div className="text-[10.5px] font-medium text-[#6E6E73] leading-tight mt-0.5 truncate">
                              {opt.sublabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Opción secundaria: Entregar con pago pendiente (solo si aún no está entregado) */}
                  {!isAlreadyDelivered && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setPaymentMode('pendiente');
                        setPaymentMethod('Transferencia');
                      }}
                      className={`ios-pressable w-full p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                        paymentMode === 'pendiente'
                          ? 'bg-[#FEF5C3] border-[#D97706] ring-2 ring-[#D97706]/20'
                          : 'bg-white border-slate-200 active:bg-amber-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            paymentMode === 'pendiente'
                              ? 'bg-[#D97706] text-white'
                              : 'bg-amber-50 text-[#D97706]'
                          }`}
                        >
                          <Clock className="w-4 h-4 stroke-[2.25]" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[#1C1C1E] leading-tight">
                            Entregar con pago pendiente
                          </div>
                          <div className="text-[11px] font-medium text-[#6E6E73] leading-tight">
                            Queda en Por cobrar hasta recibir transferencia
                          </div>
                        </div>
                      </div>
                      {paymentMode === 'pendiente' && (
                        <span className="w-5 h-5 rounded-full bg-[#D97706] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  )}

                  {/* Botón único de confirmación */}
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmDeliverySubmit}
                    className={`ios-pressable w-full min-h-[52px] px-4 rounded-2xl text-[15px] font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 mt-1 ${
                      !isAlreadyDelivered && paymentMode === 'pendiente'
                        ? 'bg-[#D97706] active:bg-[#B45309] text-white'
                        : 'bg-[#15803D] active:bg-[#166534] text-white'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : isAlreadyDelivered ? (
                      <>
                        <Check className="w-5 h-5 stroke-[2.75]" />
                        <span>Confirmar pago</span>
                      </>
                    ) : paymentMode === 'pendiente' ? (
                      <>
                        <Clock className="w-5 h-5 stroke-[2.25]" />
                        <span>Entregar por cobrar</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-5 h-5 stroke-[2.75]" />
                        <span>Confirmar pago y entrega</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          {/* =============================================================== */}
          {/* PASO 3: CONFIRMACIÓN RÁPIDA DE CANCELACIÓN                      */}
          {/* =============================================================== */}
          {step === 'cancel' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div className="text-[12.5px] text-rose-950 leading-snug">
                  <strong className="block font-bold">
                    ¿Cancelar el pedido de {order.customer}?
                  </strong>
                  <span className="text-rose-800">
                    El stock de los productos volverá automáticamente a bodega.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep('status')}
                  className="ios-pressable min-h-[48px] px-4 rounded-2xl bg-[#F2F2F7] active:bg-[#E5E5EA] text-[#1C1C1E] text-[13.5px] font-bold cursor-pointer"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="ios-pressable min-h-[48px] px-4 rounded-2xl bg-rose-600 active:bg-rose-700 text-white text-[13.5px] font-bold cursor-pointer shadow-xs"
                >
                  Sí, cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
