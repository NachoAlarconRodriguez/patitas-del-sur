/**
 * Configuración central de temas estacionales de Patitas del Sur.
 *
 * Para desactivar el estilo navideño y volver al 100% al diseño dorado original,
 * basta con cambiar ACTIVE_SEASONAL_THEME a SEASONAL_THEMES.NONE (o apagar el scope).
 */

export const SEASONAL_THEMES = {
  NONE: 'none',
  CHRISTMAS: 'christmas',
};

/**
 * Interruptor único en código:
 * - SEASONAL_THEMES.CHRISTMAS -> activa el estilo navideño en los scopes habilitados
 * - SEASONAL_THEMES.NONE      -> desactiva por completo el tema estacional
 */
export const ACTIVE_SEASONAL_THEME = SEASONAL_THEMES.CHRISTMAS;

/**
 * Control fino por sección (Fase 1: Catálogo Digital; Fase 2: Sitio Público)
 */
export const SEASONAL_THEME_SCOPES = {
  catalog: true,
  publicSite: true,
};

export const CHRISTMAS_ASSETS = {
  kiraAvatar: '/images/christmas/kira-avatar-navidad.webp',
  jackAvatar: '/images/christmas/jack-avatar-navidad.webp',
  conejoAvatar: '/images/christmas/conejo-avatar-navidad.webp',
  kiraHero: '/images/christmas/kira-hero-navidad-alpha.webp',
  kiraSweater: '/images/christmas/kira-sweater-navidad-alpha.webp',
  jackPerch: '/images/christmas/jack-perch-navidad-alpha.webp',
  kiraPerch: '/images/christmas/kira-perch-navidad-alpha.webp',
  jackPeek: '/images/christmas/jack-peek-navidad-alpha.webp',
};

/**
 * Resuelve el tema activo para un scope dado ('catalog' | 'publicSite').
 * Permite previsualizar fácilmente mediante query string:
 *   ?tema=navidad  -> fuerza vista navideña
 *   ?tema=normal   -> fuerza vista original dorada
 */
export function resolveSeasonalTheme(scope = 'catalog', search = '') {
  const queryStr =
    search ||
    (typeof window !== 'undefined' && window.location ? window.location.search : '');

  if (queryStr) {
    try {
      const params = new URLSearchParams(queryStr);
      const override = (params.get('tema') || '').trim().toLowerCase();
      if (override === 'navidad' || override === 'christmas') {
        return SEASONAL_THEMES.CHRISTMAS;
      }
      if (override === 'normal' || override === 'none' || override === 'default') {
        return SEASONAL_THEMES.NONE;
      }
    } catch {
      // Ignorar query string inválido
    }
  }

  if (ACTIVE_SEASONAL_THEME === SEASONAL_THEMES.NONE) {
    return SEASONAL_THEMES.NONE;
  }

  if (scope && Object.prototype.hasOwnProperty.call(SEASONAL_THEME_SCOPES, scope)) {
    return SEASONAL_THEME_SCOPES[scope] ? ACTIVE_SEASONAL_THEME : SEASONAL_THEMES.NONE;
  }

  return ACTIVE_SEASONAL_THEME;
}

export function isChristmasThemeActive(scope = 'catalog', search = '') {
  return resolveSeasonalTheme(scope, search) === SEASONAL_THEMES.CHRISTMAS;
}
