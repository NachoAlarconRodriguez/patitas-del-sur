import React from 'react';

/**
 * Franja superior navideña con huellitas de mascota en verde pino, rojo navideño
 * y dorado cálido, intercaladas con destellos dorados sutiles.
 * Altura fija y pointer-events-none para cero CLS y máxima nitidez en móvil y escritorio.
 */
export function ChristmasTopGarland({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full h-6 sm:h-7 overflow-hidden pointer-events-none select-none relative border-b border-[#14532D]/10 ${className}`}
    >
      <svg
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Símbolo de huella limpia de Patitas del Sur */}
          <g id="patitas-xmas-paw">
            <path d="M0 0.4 C1.8 0.4 3.6 1.8 3.4 3.3 C3.2 4.5 1.5 4.4 0 3.8 C-1.5 4.4 -3.2 4.5 -3.4 3.3 C-3.6 1.8 -1.8 0.4 0 0.4 Z" />
            <ellipse cx="-4.2" cy="-0.4" rx="1.25" ry="1.7" transform="rotate(-22 -4.2 -0.4)" />
            <ellipse cx="-1.55" cy="-2.4" rx="1.25" ry="1.85" transform="rotate(-8 -1.55 -2.4)" />
            <ellipse cx="1.55" cy="-2.4" rx="1.25" ry="1.85" transform="rotate(8 1.55 -2.4)" />
            <ellipse cx="4.2" cy="-0.4" rx="1.25" ry="1.7" transform="rotate(22 4.2 -0.4)" />
          </g>

          {/* Destello navideño minimalista de 4 puntas */}
          <path
            id="patitas-xmas-sparkle"
            d="M0 -4.2 Q0.6 -0.6 4.2 0 Q0.6 0.6 0 4.2 Q-0.6 0.6 -4.2 0 Q-0.6 -0.6 0 -4.2 Z"
          />

          <pattern
            id="patitas-christmas-paws"
            x="0"
            y="0"
            width="180"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            {/* Huella 1: Verde pino */}
            <use
              href="#patitas-xmas-paw"
              transform="translate(24 11) rotate(-14) scale(1.25)"
              fill="#14532D"
              opacity="0.9"
            />

            {/* Destello dorado 1 */}
            <use
              href="#patitas-xmas-sparkle"
              transform="translate(55 13) scale(0.9)"
              fill="#F5BA13"
              opacity="0.95"
            />

            {/* Huella 2: Rojo navideño */}
            <use
              href="#patitas-xmas-paw"
              transform="translate(86 14) rotate(13) scale(1.25)"
              fill="#B91C1C"
              opacity="0.9"
            />

            {/* Destello dorado 2 */}
            <use
              href="#patitas-xmas-sparkle"
              transform="translate(117 10) scale(0.85)"
              fill="#D97706"
              opacity="0.85"
            />

            {/* Huella 3: Dorado cálido */}
            <use
              href="#patitas-xmas-paw"
              transform="translate(148 11) rotate(-11) scale(1.25)"
              fill="#D97706"
              opacity="0.9"
            />

            {/* Pequeño acento verde pino entre ciclos */}
            <circle cx="174" cy="14" r="1.4" fill="#14532D" opacity="0.4" />
            <circle cx="6" cy="15" r="1.2" fill="#B91C1C" opacity="0.35" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" fill="url(#patitas-christmas-paws)" />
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
