import React from 'react';
import { MapPin } from 'lucide-react';
import { CHRISTMAS_ASSETS } from '../../config/seasonalTheme';

/**
 * Guirnalda superior navideña ultraligera en SVG repetible horizontalmente.
 * Altura fija y pointer-events-none para cero CLS y cero impacto en WebViews móviles.
 */
export function ChristmasTopGarland({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-5 sm:h-6 overflow-hidden pointer-events-none select-none relative ${className}`}
    >
      <svg
        className="w-full h-full block"
        preserveAspectRatio="xMidYMin slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="patitas-christmas-garland"
            x="0"
            y="0"
            width="160"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            {/* Arco suave de ramas de pino */}
            <path
              d="M0 3 Q40 16 80 4 Q120 16 160 3"
              fill="none"
              stroke="#14532D"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M0 2 Q40 13 80 2 Q120 13 160 2"
              fill="none"
              stroke="#166534"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Agujas de pino a lo largo de la guirnalda */}
            {[12, 24, 38, 52, 66, 94, 108, 122, 136, 148].map((x) => {
              const y = x < 80 ? 4 + Math.sin((x / 80) * Math.PI) * 9 : 4 + Math.sin(((x - 80) / 80) * Math.PI) * 9;
              return (
                <g key={x} stroke="#15803D" strokeWidth="1.15" strokeLinecap="round" opacity="0.85">
                  <line x1={x} y1={y} x2={x - 5} y2={y + 4.5} />
                  <line x1={x} y1={y} x2={x + 5} y2={y + 4.5} />
                  <line x1={x} y1={y} x2={x - 3} y2={y - 3} />
                  <line x1={x} y1={y} x2={x + 3} y2={y - 3} />
                </g>
              );
            })}

            {/* Racimos de bayas rojas (muérdago) */}
            <g fill="#B91C1C">
              <circle cx="38" cy="14" r="2.2" />
              <circle cx="42.5" cy="14.2" r="2" />
              <circle cx="40.2" cy="11.2" r="1.8" />
              <circle cx="118" cy="14" r="2.2" />
              <circle cx="122.5" cy="14.2" r="2" />
              <circle cx="120.2" cy="11.2" r="1.8" />
            </g>
            <g fill="#FCA5A5" opacity="0.7">
              <circle cx="37.4" cy="13.4" r="0.6" />
              <circle cx="117.4" cy="13.4" r="0.6" />
            </g>

            {/* Estrellas doradas en los encuentros */}
            <polygon
              points="80,2.5 81.6,6.8 86.2,6.8 82.5,9.5 83.9,13.8 80,11.2 76.1,13.8 77.5,9.5 73.8,6.8 78.4,6.8"
              fill="#F5BA13"
              stroke="#B45309"
              strokeWidth="0.4"
            />
            <circle cx="16" cy="9.5" r="1.35" fill="#F5BA13" />
            <circle cx="144" cy="9.5" r="1.35" fill="#F5BA13" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="24" fill="url(#patitas-christmas-garland)" />
      </svg>
    </div>
  );
}

/**
 * Pequeño gorro navideño vectorial posicionado sobre la esquina superior del logo.
 */
export function LogoSantaHatOverlay({ className = '' }) {
  return (
    <svg
      viewBox="0 0 36 28"
      aria-hidden="true"
      className={`pointer-events-none select-none drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.22)] ${className}`}
    >
      {/* Cuerpo rojo del gorro */}
      <path
        d="M5 19 C7 7, 18 2, 27 8 C30 10, 31 14, 31 17 C28 14, 24 14, 22 18 Z"
        fill="#B91C1C"
        stroke="#7F1D1D"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Brillo sutil */}
      <path
        d="M10 13 C12 8, 18 6, 23 8"
        fill="none"
        stroke="#EF4444"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Borde peludo blanco */}
      <rect
        x="3.5"
        y="16.5"
        width="20.5"
        height="5.2"
        rx="2.6"
        transform="rotate(-9 13.75 19.1)"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="0.8"
      />
      {/* Pompón blanco */}
      <circle cx="31.5" cy="17.5" r="3.4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
    </svg>
  );
}

/**
 * Banner navideño compacto y siempre visible en el Catálogo Digital,
 * con Kira y Jack usando gorros navideños sobre verde pino y detalles dorados.
 */
export function ChristmasCatalogBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#14532D] via-[#166534] to-[#14532D] border border-[#F5BA13]/55 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_8px_22px_-12px_rgba(20,83,45,0.65)]">
      {/* Copos dorados geométricos decorativos al fondo */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 72"
        className="pointer-events-none select-none absolute right-1 top-1/2 -translate-y-1/2 w-28 sm:w-36 h-16 sm:h-20 text-[#FDE68A] opacity-20"
      >
        {/* Copo grande */}
        <g transform="translate(88 38)" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <line x1="0" y1="-16" x2="0" y2="16" />
          <line x1="-14" y1="-8" x2="14" y2="8" />
          <line x1="-14" y1="8" x2="14" y2="-8" />
          <path d="M-3 -12 L0 -9 L3 -12 M-3 12 L0 9 L3 12" fill="none" />
          <path d="M-11 -3 L-8 -5 L-9 -8 M11 3 L8 5 L9 8" fill="none" />
          <path d="M-11 3 L-8 5 L-9 8 M11 -3 L8 -5 L9 -8" fill="none" />
        </g>
        {/* Copo mediano */}
        <g transform="translate(50 20)" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
          <line x1="0" y1="-9" x2="0" y2="9" />
          <line x1="-8" y1="-4.5" x2="8" y2="4.5" />
          <line x1="-8" y1="4.5" x2="8" y2="-4.5" />
        </g>
        {/* Estrellitas */}
        <circle cx="32" cy="52" r="1.5" fill="currentColor" />
        <circle cx="64" cy="56" r="1.2" fill="currentColor" />
        <circle cx="112" cy="14" r="1.4" fill="currentColor" />
      </svg>

      <div className="relative flex items-center gap-3 sm:gap-4">
        {/* Avatares circulares de Kira y Jack con gorros de Navidad */}
        <div className="flex items-center -space-x-2.5 sm:-space-x-2 shrink-0">
          <img
            src={CHRISTMAS_ASSETS.kiraAvatar}
            alt="Kira con gorro de Navidad"
            width="52"
            height="52"
            loading="eager"
            decoding="async"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-[#FDE68A] bg-[#FAF3E0] shadow-sm relative z-10"
          />
          <img
            src={CHRISTMAS_ASSETS.jackAvatar}
            alt="Jack con gorro de Navidad"
            width="52"
            height="52"
            loading="eager"
            decoding="async"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-[#FDE68A] bg-[#FAF3E0] shadow-sm"
          />
        </div>

        {/* Texto compacto y ultra legible */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[15px] sm:text-base font-black text-[#FDE68A] tracking-tight leading-tight">
              Especial Navidad
            </span>
            <span className="text-sm leading-none" aria-hidden="true">
              🎄
            </span>
          </div>
          <p className="text-[11.5px] sm:text-xs font-semibold text-white/90 flex items-center gap-1 mt-0.5 leading-snug">
            <MapPin className="w-3 h-3 text-[#FDE68A] shrink-0" />
            <span className="truncate">
              Stock en vivo en Frutillar
              <span className="hidden sm:inline"> · Despacho a tu puerta</span>
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Copitos dorados muy sutiles en la esquina superior derecha de las tarjetas de producto.
 */
export function CardSnowflakeAccent() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 36"
      className="pointer-events-none select-none absolute top-2 right-2 w-10 h-8 text-[#D97706] opacity-20"
    >
      <g transform="translate(34 12)" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
        <line x1="0" y1="-8" x2="0" y2="8" />
        <line x1="-7" y1="-4" x2="7" y2="4" />
        <line x1="-7" y1="4" x2="7" y2="-4" />
        <path d="M-2 -6 L0 -4.5 L2 -6 M-2 6 L0 4.5 L2 6" fill="none" />
      </g>
      <g transform="translate(18 10)" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        <line x1="0" y1="-4.5" x2="0" y2="4.5" />
        <line x1="-4" y1="-2.2" x2="4" y2="2.2" />
        <line x1="-4" y1="2.2" x2="4" y2="-2.2" />
      </g>
      <g transform="translate(39 27)" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <line x1="0" y1="-3.5" x2="0" y2="3.5" />
        <line x1="-3" y1="-1.8" x2="3" y2="1.8" />
        <line x1="-3" y1="1.8" x2="3" y2="-1.8" />
      </g>
    </svg>
  );
}
