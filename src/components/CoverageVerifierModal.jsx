import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  MapPin,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  Truck,
  Sparkles,
} from 'lucide-react';
import { WhatsAppIcon } from './OfficialIcons';
import {
  KNOWN_SECTORS,
  DEFAULT_COVERAGE_RADIUS_KM,
  evaluateSectorCoverage,
  evaluateManualSector,
} from '../utils/sectorResolver';
import {
  trackLocationCheck,
  trackWhatsAppClick,
  getSavedVerifiedSector,
} from '../services/analyticsService';

/**
 * Modal voluntario de verificación de cobertura y sector (Capa 3).
 * - Nunca se abre automáticamente ni solicita GPS sin clic explícito del visitante.
 * - 100% controles personalizados (sin <select> ni inputs nativos del navegador).
 */
export default function CoverageVerifierModal({
  isOpen,
  onClose,
  maxRadiusKm = DEFAULT_COVERAGE_RADIUS_KM,
  petType = null,
  onVerified = () => {},
}) {
  const [searchSector, setSearchSector] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [result, setResult] = useState(() => getSavedVerifiedSector());

  useEffect(() => {
    if (!isOpen) return;
    setGeoError('');
    const saved = getSavedVerifiedSector();
    if (saved) setResult(saved);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredSectors = useMemo(() => {
    const q = searchSector
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    if (!q) return KNOWN_SECTORS;
    return KNOWN_SECTORS.filter((sec) => {
      const hay = `${sec.name} ${sec.commune} ${(sec.keywords || []).join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [searchSector]);

  const frutillarSectors = useMemo(
    () => filteredSectors.filter((s) => s.group === 'frutillar'),
    [filteredSectors]
  );
  const neighborSectors = useMemo(
    () => filteredSectors.filter((s) => s.group === 'vecinas'),
    [filteredSectors]
  );

  if (!isOpen) return null;

  const commitResult = (evaluated, locationSource) => {
    if (!evaluated) return;
    const summary = {
      sector: evaluated.sector,
      commune: evaluated.commune || evaluated.sector,
      inCoverage: Boolean(evaluated.inCoverage),
      distanceKm: evaluated.distanceKm ?? null,
      locationSource,
    };
    setResult(summary);
    trackLocationCheck({
      sector: evaluated.sector,
      city: evaluated.commune || evaluated.sector,
      latitude: evaluated.lat ?? null,
      longitude: evaluated.lng ?? null,
      locationSource,
      inCoverage: Boolean(evaluated.inCoverage),
      distanceKm: evaluated.distanceKm ?? null,
      petType,
    });
    if (onVerified) onVerified(summary);
  };

  const handleUseGps = () => {
    setGeoError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Tu navegador no permite geolocalización GPS. Selecciona tu sector abajo en 1 toque.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords || {};
        const evaluated = evaluateSectorCoverage(latitude, longitude, maxRadiusKm);
        if (evaluated) {
          commitResult(evaluated, 'gps');
        } else {
          setGeoError('No pudimos determinar tus coordenadas. Elige tu sector en la lista.');
        }
      },
      (err) => {
        setIsLocating(false);
        if (err?.code === 1) {
          setGeoError('Permiso de ubicación no otorgado. Puedes elegir tu sector directamente abajo.');
        } else {
          setGeoError('No pudimos obtener señal GPS en este momento. Selecciona tu sector abajo.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handlePickManualSector = (sectorItem) => {
    setGeoError('');
    const evaluated = evaluateManualSector(sectorItem, maxRadiusKm);
    commitResult(evaluated, 'manual_sector');
  };

  const handleSubmitCustomSector = (e) => {
    e.preventDefault();
    const customName = searchSector.trim();
    if (customName.length < 2) return;
    setGeoError('');
    commitResult(
      {
        sector: customName,
        commune: customName,
        distanceKm: null,
        inCoverage: false,
        lat: null,
        lng: null,
      },
      'manual_sector'
    );
  };

  const whatsappOutOfZoneUrl = `https://wa.me/56953332492?text=${encodeURIComponent(
    `¡Hola Patitas del Sur! 🐾 Consulté cobertura desde ${result?.sector || 'mi sector'} y quisiera saber si pueden coordinar un despacho para acá.`
  )}`;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="coverage-verifier-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#EAECEF] overflow-hidden max-h-[88dvh] flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
        {/* Cabecera */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3 bg-[#FAF8F4]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#F5BA13]/25 text-[#B45309] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="coverage-verifier-title"
                className="text-base font-extrabold text-[#111827] leading-tight"
              >
                Verifica despacho en tu sector
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Reparto propio el mismo día en Frutillar y alrededores (~{maxRadiusKm} km)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar verificador de cobertura"
            className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Contenido con scroll */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Resultado instantáneo si ya verificó */}
          {result && (
            <div
              className={`rounded-2xl border p-4 space-y-2.5 ${
                result.inCoverage
                  ? 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-amber-50/90 border-amber-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.inCoverage ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Truck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#111827]">
                    {result.inCoverage
                      ? `¡Sí llegamos a ${result.sector}!`
                      : `${result.sector} está fuera de nuestro radio automático`}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {result.inCoverage ? (
                      <>
                        {result.distanceKm !== null && result.distanceKm !== undefined
                          ? `Aprox. ${result.distanceKm} km desde bodega · `
                          : ''}
                        Despacho hoy en ventanas 10:00–13:00 y 15:30–19:30 (<strong>envío gratis desde $25.000</strong>).
                      </>
                    ) : (
                      <>
                        {result.distanceKm !== null && result.distanceKm !== undefined
                          ? `Estás a ~${result.distanceKm} km (radio automático: ${maxRadiusKm} km). `
                          : ''}
                        Escríbenos por WhatsApp y revisamos si podemos coordinar entrega especial en ruta.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {!result.inCoverage && (
                <a
                  href={whatsappOutOfZoneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('coverage_verifier_out_of_zone', petType)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Consultar despacho a {result.sector} por WhatsApp</span>
                </a>
              )}
            </div>
          )}

          {/* Opción 1: Botón GPS opcional */}
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isLocating}
            className="w-full py-3 px-4 rounded-2xl bg-[#111827] hover:bg-black text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-98 cursor-pointer disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#F5BA13]" />
            ) : (
              <Navigation className="w-4 h-4 text-[#F5BA13]" />
            )}
            <span>{isLocating ? 'Detectando tu sector...' : 'Usar mi ubicación actual (GPS)'}</span>
          </button>

          {geoError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-semibold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{geoError}</span>
            </div>
          )}

          {/* Separador */}
          <div className="flex items-center gap-3 text-[11px] font-bold text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            <span>O elige tu sector en 1 toque</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Buscador rápido de sector */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchSector}
              onChange={(e) => setSearchSector(e.target.value)}
              placeholder="Buscar sector o comuna (ej. Punta Larga, Llanquihue...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EAECEF] bg-[#FAF8F4] text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#F5BA13] focus:bg-white transition-all"
            />
          </div>

          {/* Sectores de Frutillar */}
          {frutillarSectors.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                Frutillar y Parcelaciones (Despacho hoy)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {frutillarSectors.map((sec) => {
                  const isActive = result?.sector === sec.name;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handlePickManualSector(sec)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                        isActive
                          ? 'bg-[#D97706] text-white border-[#D97706] shadow-xs'
                          : 'bg-white text-slate-700 border-[#EAECEF] hover:border-[#F5BA13] hover:bg-amber-50/50'
                      }`}
                    >
                      {sec.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Comunas vecinas */}
          {neighborSectors.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                Otras comunas cercanas
              </p>
              <div className="flex flex-wrap gap-1.5">
                {neighborSectors.map((sec) => {
                  const isActive = result?.sector === sec.name;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handlePickManualSector(sec)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                        isActive
                          ? 'bg-[#111827] text-white border-[#111827] shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {sec.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Si escribió un sector/comuna que no aparece en la lista */}
          {searchSector.trim().length >= 2 && filteredSectors.length === 0 && (
            <form onSubmit={handleSubmitCustomSector} className="pt-1">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-extrabold cursor-pointer transition-colors"
              >
                Consultar cobertura para “{searchSector.trim()}”
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
