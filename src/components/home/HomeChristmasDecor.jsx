import React from 'react';
import { CHRISTMAS_ASSETS } from '../../config/seasonalTheme';

const SNOWFLAKES = [
  { left: '6%', size: 5, dur: '11s', delay: '-2s', opacity: 0.45, drift: '14px' },
  { left: '14%', size: 4, dur: '14s', delay: '-7s', opacity: 0.35, drift: '-12px' },
  { left: '22%', size: 6, dur: '12.5s', delay: '-4s', opacity: 0.4, drift: '10px' },
  { left: '31%', size: 3.5, dur: '15s', delay: '-10s', opacity: 0.3, drift: '-16px' },
  { left: '39%', size: 5.5, dur: '10.5s', delay: '-1.5s', opacity: 0.45, drift: '12px' },
  { left: '47%', size: 4, dur: '13.5s', delay: '-6s', opacity: 0.32, drift: '-10px' },
  { left: '55%', size: 5, dur: '11.8s', delay: '-8.5s', opacity: 0.42, drift: '15px' },
  { left: '63%', size: 3.5, dur: '14.5s', delay: '-3s', opacity: 0.3, drift: '-14px' },
  { left: '71%', size: 6, dur: '12s', delay: '-9.5s', opacity: 0.45, drift: '11px' },
  { left: '79%', size: 4.5, dur: '13s', delay: '-5s', opacity: 0.36, drift: '-13px' },
  { left: '86%', size: 5, dur: '10.8s', delay: '-2.5s', opacity: 0.4, drift: '12px' },
  { left: '93%', size: 4, dur: '14.2s', delay: '-11s', opacity: 0.34, drift: '-10px' },
];

/**
 * Ramitas sutiles de pino y muérdago en las esquinas de la tarjeta superior del hero.
 */
export function HeroCornerHolly() {
  return (
    <>
      {/* Esquina superior derecha */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 150"
        className="xmas-holly xmas-holly--tr"
      >
        {/* Ramas de pino */}
        <g stroke="#14532D" strokeLinecap="round" fill="none">
          <path d="M180 6 C145 14, 118 22, 86 38" strokeWidth="3.2" />
          <path d="M174 14 C162 46, 152 76, 138 112" strokeWidth="2.8" />
          <path d="M158 18 C134 42, 118 58, 96 74" strokeWidth="2.2" stroke="#166534" />
        </g>
        {/* Agujas de pino */}
        <g stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" opacity="0.88">
          <line x1="146" y1="16" x2="136" y2="4" />
          <line x1="132" y1="20" x2="120" y2="9" />
          <line x1="118" y1="25" x2="106" y2="16" />
          <line x1="104" y1="31" x2="92" y2="24" />
          <line x1="138" y1="19" x2="128" y2="33" />
          <line x1="122" y1="25" x2="113" y2="40" />
          <line x1="108" y1="30" x2="99" y2="45" />
          <line x1="164" y1="40" x2="176" y2="48" />
          <line x1="158" y1="58" x2="171" y2="66" />
          <line x1="152" y1="76" x2="165" y2="85" />
          <line x1="146" y1="92" x2="158" y2="102" />
          <line x1="162" y1="48" x2="147" y2="54" />
          <line x1="155" y1="68" x2="140" y2="75" />
          <line x1="148" y1="86" x2="134" y2="94" />
          <line x1="136" y1="42" x2="122" y2="46" />
          <line x1="120" y1="54" x2="106" y2="57" />
        </g>
        {/* Bayas de muérdago rojas */}
        <g fill="#B91C1C">
          <circle cx="156" cy="24" r="6" />
          <circle cx="145" cy="31" r="5.5" />
          <circle cx="158" cy="36" r="5.2" />
          <circle cx="118" cy="48" r="3.4" />
          <circle cx="112" cy="54" r="3" />
          <circle cx="144" cy="76" r="3.6" />
          <circle cx="150" cy="83" r="3.1" />
        </g>
        {/* Brillos sobre bayas */}
        <g fill="#FCA5A5" opacity="0.85">
          <circle cx="154" cy="22" r="1.6" />
          <circle cx="143" cy="29" r="1.4" />
          <circle cx="156" cy="34" r="1.3" />
        </g>
        {/* Destellos dorados */}
        <path
          d="M126 10 Q127 14 131 15 Q127 16 126 20 Q125 16 121 15 Q125 14 126 10 Z"
          fill="#F5BA13"
        />
        <circle cx="168" cy="96" r="2.2" fill="#F5BA13" opacity="0.85" />
      </svg>

      {/* Esquina inferior izquierda */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 150"
        className="xmas-holly xmas-holly--bl"
      >
        <g stroke="#14532D" strokeLinecap="round" fill="none">
          <path d="M0 144 C35 136, 62 128, 94 112" strokeWidth="3.2" />
          <path d="M6 136 C18 104, 28 74, 42 38" strokeWidth="2.8" />
          <path d="M22 132 C46 108, 62 92, 84 76" strokeWidth="2.2" stroke="#166534" />
        </g>
        <g stroke="#15803D" strokeWidth="1.6" strokeLinecap="round" opacity="0.88">
          <line x1="34" y1="134" x2="44" y2="146" />
          <line x1="48" y1="130" x2="60" y2="141" />
          <line x1="62" y1="125" x2="74" y2="134" />
          <line x1="76" y1="119" x2="88" y2="126" />
          <line x1="42" y1="131" x2="52" y2="117" />
          <line x1="58" y1="125" x2="67" y2="110" />
          <line x1="72" y1="120" x2="81" y2="105" />
          <line x1="16" y1="110" x2="4" y2="102" />
          <line x1="22" y1="92" x2="9" y2="84" />
          <line x1="28" y1="74" x2="15" y2="65" />
          <line x1="34" y1="58" x2="22" y2="48" />
          <line x1="18" y1="102" x2="33" y2="96" />
          <line x1="25" y1="82" x2="40" y2="75" />
          <line x1="32" y1="64" x2="46" y2="56" />
        </g>
        <g fill="#B91C1C">
          <circle cx="24" cy="126" r="6" />
          <circle cx="35" cy="119" r="5.5" />
          <circle cx="22" cy="114" r="5.2" />
          <circle cx="62" cy="102" r="3.4" />
          <circle cx="68" cy="96" r="3" />
          <circle cx="36" cy="74" r="3.6" />
          <circle cx="30" cy="67" r="3.1" />
        </g>
        <g fill="#FCA5A5" opacity="0.85">
          <circle cx="22" cy="124" r="1.6" />
          <circle cx="33" cy="117" r="1.4" />
          <circle cx="20" cy="112" r="1.3" />
        </g>
        <path
          d="M54 130 Q55 134 59 135 Q55 136 54 140 Q53 136 49 135 Q53 134 54 130 Z"
          fill="#F5BA13"
        />
        <circle cx="14" cy="52" r="2.2" fill="#F5BA13" opacity="0.85" />
      </svg>
    </>
  );
}

/**
 * Capa de nieve suave en CSS puro (GPU-only transform), pointer-events-none
 * y automáticamente oculta si el usuario prefiere movimiento reducido.
 */
export function HeroGentleSnow({ variant = 'light' }) {
  return (
    <div
      aria-hidden="true"
      className={`xmas-snow xmas-snow--${variant}`}
    >
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="xmas-snow__flake"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            '--snow-dur': flake.dur,
            '--snow-delay': flake.delay,
            '--snow-opacity': flake.opacity,
            '--snow-drift': flake.drift,
          }}
        />
      ))}
    </div>
  );
}

/**
 * Gorro de Navidad realista transparente sincronizado dentro del contenedor
 * animado de cada mascota (hereda tilt 3D, respiración, parallax y reveals).
 */
export function MascotSantaHat({ variant }) {
  return (
    <img
      src={CHRISTMAS_ASSETS.santaHatAlpha}
      alt=""
      aria-hidden="true"
      width="512"
      height="414"
      loading={variant === 'hero-kira' ? 'eager' : 'lazy'}
      decoding="async"
      className={`xmas-hat xmas-hat--${variant}`}
    />
  );
}
