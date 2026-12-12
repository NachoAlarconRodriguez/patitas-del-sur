import React from 'react';
import {
  Truck,
  CheckCircle2,
  Eye,
  X,
  ShoppingCart,
} from 'lucide-react';
import { WhatsAppIcon, GoogleMapsIcon } from '../../../components/OfficialIcons';
import { getSingleOrderNavigationUrl } from '../../../services/googleMapsService.js';
import {
  getOrderPaymentStatus,
  isOrderOperational,
  resolveProductImage,
  getOrderCustomerPhoneDigits,
} from '../adminUtils.js';

/**
 * Tarjeta resumida de pedido para PWA móvil (Resumen y Reparto).
 * - Fondo verde si ya está pagado, amarillo si aún no ha pagado.
 * - Muestra: número de parada pequeño (si aplica), nombre del cliente,
 *   botón Detalle, listado de productos con imagen, y barra de acciones
 *   (Maps solo ícono, WhatsApp solo ícono, y botón de cambio de estado con texto).
 */
export function MobilePwaCompactOrderCard({
  order,
  stopNumber = null,
  inventory,
  activeRouteOrigin,
  isSelected = false,
  whatsappMessage,
  onUpdateOrderStatus,
  onSelectOrderModal,
  onSelectProductPreview,
}) {
  const itemsList = Array.isArray(order.items) ? order.items : [];
  const payStatus = getOrderPaymentStatus(order);
  const phoneDigits = getOrderCustomerPhoneDigits(order);
  const operational = isOrderOperational(order);

  const defaultWhatsAppText =
    whatsappMessage ||
    `¡Hola ${order.customer}! Te contactamos de Patitas del Sur respecto a tu pedido ${order.id}. 🐾`;

  const cardSurfaceClass = payStatus.isPaid
    ? 'ios-order-card-paid'
    : 'ios-order-card-unpaid';

  return (
    <div
      className={`${cardSurfaceClass} p-3.5 space-y-2.5 transition-all select-none ${
        isSelected ? 'ring-2 ring-[#D97706]/50' : ''
      }`}
    >
      {/* Cabecera compacta: Parada pequeña + Nombre del cliente + Botón Detalle */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          {stopNumber != null && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#1C1C1E]/85 text-white text-[10px] font-bold tracking-[0.01em] tabular-nums leading-tight mb-1">
              Parada #{stopNumber}
            </span>
          )}
          <div className="text-[16px] font-bold text-[#1C1C1E] tracking-[-0.02em] leading-snug break-words">
            {order.customer}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectOrderModal(order)}
          className="ios-pressable inline-flex items-center gap-1 min-h-[34px] text-[11.5px] font-bold text-[#1C1C1E] bg-white/90 active:bg-white border border-black/10 px-3 py-1.5 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.04)] shrink-0 cursor-pointer"
          aria-label={`Ver detalle completo del pedido de ${order.customer}`}
        >
          <Eye className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
          <span>Detalle</span>
        </button>
      </div>

      {/* Listado de productos con imagen */}
      {itemsList.length > 0 && (
        <div className="rounded-[14px] bg-white/85 border border-black/[0.06] divide-y divide-black/[0.06] overflow-hidden">
          {itemsList.map((item, idx) => {
            const imgSrc = resolveProductImage(item, inventory);
            return (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  onSelectProductPreview({
                    ...item,
                    image: imgSrc,
                    orderId: order.id,
                    customer: order.customer,
                    petName: order.petName,
                    petType: order.petType,
                    tracking: order.tracking,
                  })
                }
                className="w-full text-left ios-pressable flex items-center gap-2.5 px-2.5 py-2.5 hover:bg-white/95 transition-colors cursor-pointer"
                title="Toca para ver foto ampliada"
              >
                <div className="relative shrink-0 w-10 h-10 rounded-[10px] bg-white border border-black/[0.08] p-0.5 flex items-center justify-center">
                  <img
                    src={imgSrc}
                    alt={item.name}
                    className="w-full h-full object-contain rounded-[7px]"
                  />
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1C1C1E] text-white text-[10px] font-bold tabular-nums flex items-center justify-center border border-white leading-none">
                    x{item.quantity || 1}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold text-[#1C1C1E] tracking-[-0.01em] leading-tight truncate">
                    {item.name}
                  </div>
                  {(item.weight || item.format) && (
                    <div className="text-[11px] font-medium text-[#52525B] leading-tight mt-0.5 truncate">
                      {item.weight || item.format}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Barra de acciones compacta: Maps (ícono), WhatsApp (ícono) y Estado (texto completo) */}
      <div className="flex items-center gap-2 pt-0.5">
        <a
          href={getSingleOrderNavigationUrl(order, activeRouteOrigin)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 ios-pressable rounded-[13px] bg-white/95 active:bg-white border border-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center"
          title="Abrir navegación en Google Maps"
          aria-label={`Abrir ruta en Google Maps para ${order.customer}`}
        >
          <GoogleMapsIcon className="w-5 h-5" />
        </a>

        {phoneDigits ? (
          <a
            href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(defaultWhatsAppText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 ios-pressable rounded-[13px] bg-white/95 active:bg-white border border-emerald-600/20 text-[#25D366] shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex items-center justify-center"
            title="Enviar mensaje por WhatsApp"
            aria-label={`Enviar WhatsApp a ${order.customer}`}
          >
            <WhatsAppIcon className="w-5 h-5" />
          </a>
        ) : (
          <span
            className="w-11 h-11 min-w-[44px] min-h-[44px] shrink-0 rounded-[13px] bg-white/55 border border-black/[0.08] text-slate-400 opacity-45 flex items-center justify-center cursor-not-allowed"
            title="Cliente sin teléfono registrado"
            aria-label="Cliente sin teléfono registrado"
          >
            <WhatsAppIcon className="w-5 h-5" />
          </span>
        )}

        {operational && order.status === 'en_preparacion' ? (
          <button
            type="button"
            onClick={() => onUpdateOrderStatus(order.id, 'en_camino')}
            className="flex-1 min-h-[44px] px-3.5 ios-pressable rounded-[13px] bg-[#D97706] active:bg-[#B45309] text-white text-[13.5px] font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Truck className="w-4 h-4 stroke-[2.25] shrink-0" />
            <span>Despachar</span>
          </button>
        ) : operational && order.status === 'en_camino' ? (
          <button
            type="button"
            onClick={() => onUpdateOrderStatus(order.id, 'entregado')}
            className="flex-1 min-h-[44px] px-3.5 ios-pressable rounded-[13px] bg-[#15803D] active:bg-[#166534] text-white text-[13.5px] font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.25] shrink-0" />
            <span>Entregar</span>
          </button>
        ) : order.status === 'entregado' ? (
          <button
            type="button"
            onClick={() => onSelectOrderModal(order)}
            className="flex-1 min-h-[44px] px-3.5 ios-pressable rounded-[13px] bg-white/90 active:bg-white text-[#15803D] border border-emerald-600/25 text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.25] shrink-0" />
            <span>Entregado</span>
          </button>
        ) : order.status === 'cancelado' ? (
          <button
            type="button"
            onClick={() => onSelectOrderModal(order)}
            className="flex-1 min-h-[44px] px-3.5 ios-pressable rounded-[13px] bg-white/90 active:bg-white text-rose-700 border border-rose-300/70 text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.25] shrink-0" />
            <span>Cancelado</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectOrderModal(order)}
            className="flex-1 min-h-[44px] px-3.5 ios-pressable rounded-[13px] bg-white/90 active:bg-white text-slate-700 border border-slate-300/80 text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4 stroke-[2.25] shrink-0" />
            <span>{payStatus.isAbandoned ? 'Abandonado MP' : 'Ver estado'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
