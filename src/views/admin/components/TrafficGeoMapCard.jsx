import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  MapPin,
  Layers,
  RotateCcw,
  Globe,
  ShoppingBag,
  Navigation,
  AlertTriangle,
  Info,
  Crosshair,
} from 'lucide-react';
import { loadGoogleMapsScript, CENTRAL_HUB } from '../../../services/googleMapsService';
import {
  DEFAULT_COVERAGE_RADIUS_KM,
  resolveOrderSector,
  resolveCityFallbackCoords,
} from '../../../utils/sectorResolver';
import { formatCLP } from '../../../utils/formatters';

const SOUTHERN_LAKES_MAP_STYLE = [
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#bfe3f7' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3b82f6' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#f3f6f0' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#f8fafc' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#fed7aa' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#f97316' }, { weight: 0.8 }] },
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.local', elementType: 'geometry.fill', stylers: [{ color: '#ffffff' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e2f1dd' }] },
  { featureType: 'transit', elementType: 'all', stylers: [{ visibility: 'off' }] },
];

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSvgBubbleIcon(color, strokeColor, size, text = '') {
  const r = Math.round(size / 2) - 2;
  const cx = Math.round(size / 2);
  const labelSvg = text
    ? `<text x="${cx}" y="${cx + 3.5}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${
        size >= 34 ? 11 : 10
      }" font-weight="800" fill="#ffffff">${escapeHtml(text)}</text>`
    : '';
  return {
    url:
      'data:image/svg+xml;charset=UTF-8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${cx}" cy="${cx}" r="${r}" fill="${color}" fill-opacity="0.88" stroke="${strokeColor}" stroke-width="2.2" />
          ${labelSvg}
        </svg>`
      ),
    scaledSize: window.google?.maps ? new window.google.maps.Size(size, size) : undefined,
    anchor: window.google?.maps ? new window.google.maps.Point(cx, cx) : undefined,
  };
}

function buildHubIcon() {
  return {
    url:
      'data:image/svg+xml;charset=UTF-8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="38" height="44" viewBox="0 0 38 44">
          <path d="M19 2C10.7 2 4 8.7 4 17c0 10.7 13.5 23.4 14.1 24a1.3 1.3 0 0 0 1.8 0C20.5 40.4 34 27.7 34 17 34 8.7 27.3 2 19 2z" fill="#111827" stroke="#F5BA13" stroke-width="2.4"/>
          <circle cx="19" cy="16.5" r="5.5" fill="#F5BA13"/>
        </svg>`
      ),
    scaledSize: window.google?.maps ? new window.google.maps.Size(34, 40) : undefined,
    anchor: window.google?.maps ? new window.google.maps.Point(17, 39) : undefined,
  };
}

function formatPct(part, total) {
  if (!total || total <= 0) return '0%';
  const pct = (Number(part || 0) * 100) / Number(total);
  return `${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%`;
}

export default function TrafficGeoMapCard({
  geoIpPoints = [],
  geoOrders = [],
  geoSectorChecks = [],
  locations = [],
  totalSessions = 0,
  coverageRadiusKm = DEFAULT_COVERAGE_RADIUS_KM,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const infoWindowRef = useRef(null);
  const overlaysRef = useRef([]);
  const hubMarkerRef = useRef(null);
  const coverageCircleRef = useRef(null);

  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapLoadError, setMapLoadError] = useState(false);
  const [mapType, setMapType] = useState('roadmap'); // 'roadmap' | 'hybrid'

  // Toggles de las 3 capas
  const [showOrdersLayer, setShowOrdersLayer] = useState(true);
  const [showSectorChecksLayer, setShowSectorChecksLayer] = useState(true);
  const [showIpLayer, setShowIpLayer] = useState(true);

  // Sub-pestaña del panel lateral derecho
  const [rankingTab, setRankingTab] = useState('sectors'); // 'sectors' | 'communes' | 'out_of_coverage'

  // Normalizar Capa 1 (Visitas por IP con coordenadas de Vercel o fallback de ciudad chilena)
  const ipPointsNormalized = useMemo(() => {
    const sourceList =
      Array.isArray(geoIpPoints) && geoIpPoints.length > 0 ? geoIpPoints : locations || [];

    return sourceList
      .map((item) => {
        const latNum = Number(item.lat);
        const lngNum = Number(item.lng);
        const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum) && latNum !== 0 && lngNum !== 0;
        const fallback = hasCoords ? null : resolveCityFallbackCoords(item.city);
        return {
          city: item.city || 'Sin ciudad',
          region: item.region || '',
          country_code: item.country_code || 'CL',
          sessions: Number(item.sessions || 0),
          visitors: Number(item.visitors || item.sessions || 0),
          purchases: Number(item.purchases || 0),
          lat: hasCoords ? latNum : fallback?.lat ?? null,
          lng: hasCoords ? lngNum : fallback?.lng ?? null,
        };
      })
      .filter((p) => p.sessions > 0);
  }, [geoIpPoints, locations]);

  // Normalizar Capa 2 (Pedidos reales resueltos a sector exacto y coordenadas)
  const ordersNormalized = useMemo(() => {
    return (Array.isArray(geoOrders) ? geoOrders : []).map((o) => {
      const resolved = resolveOrderSector(o, coverageRadiusKm);
      return {
        id: o.id,
        total: Number(o.total || 0),
        city: o.city || resolved.commune,
        address: o.address || '',
        sector: resolved.sector,
        commune: resolved.commune,
        lat: resolved.lat,
        lng: resolved.lng,
        hasExactCoords: resolved.hasExactCoords,
        distanceKm: resolved.distanceKm,
        inCoverage: resolved.inCoverage,
      };
    });
  }, [geoOrders, coverageRadiusKm]);

  // Normalizar Capa 3 (Consultas voluntarias de sector / cobertura GPS o manual)
  const sectorChecksNormalized = useMemo(() => {
    return (Array.isArray(geoSectorChecks) ? geoSectorChecks : []).map((chk) => {
      const latNum = Number(chk.lat);
      const lngNum = Number(chk.lng);
      const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum) && latNum !== 0 && lngNum !== 0;
      const fallback = hasCoords ? null : resolveCityFallbackCoords(chk.city || chk.sector);
      return {
        sector: chk.sector || chk.city || 'Sector consultado',
        city: chk.city || '',
        location_source: chk.location_source || 'manual_sector',
        in_coverage: chk.in_coverage !== false,
        checks: Number(chk.checks || 0),
        unique_visitors: Number(chk.unique_visitors || chk.checks || 0),
        converted_sessions: Number(chk.converted_sessions || 0),
        avg_distance_km: chk.avg_distance_km !== null && chk.avg_distance_km !== undefined ? Number(chk.avg_distance_km) : null,
        lat: hasCoords ? latNum : fallback?.lat ?? null,
        lng: hasCoords ? lngNum : fallback?.lng ?? null,
      };
    });
  }, [geoSectorChecks]);

  // Ranking combinado de sectores exactos (Pedidos + Consultas de sector)
  const sectorRanking = useMemo(() => {
    const map = new Map();

    ordersNormalized.forEach((o) => {
      const key = o.sector;
      const prev = map.get(key) || {
        sector: key,
        commune: o.commune,
        orders: 0,
        revenue: 0,
        checks: 0,
        inCoverage: o.inCoverage,
        distanceKm: o.distanceKm,
        latSum: 0,
        lngSum: 0,
        coordCount: 0,
      };
      prev.orders += 1;
      prev.revenue += o.total;
      if (Number.isFinite(o.lat) && Number.isFinite(o.lng)) {
        prev.latSum += o.lat;
        prev.lngSum += o.lng;
        prev.coordCount += 1;
      }
      map.set(key, prev);
    });

    sectorChecksNormalized.forEach((c) => {
      const key = c.sector;
      const prev = map.get(key) || {
        sector: key,
        commune: c.city || c.sector,
        orders: 0,
        revenue: 0,
        checks: 0,
        inCoverage: c.in_coverage,
        distanceKm: c.avg_distance_km,
        latSum: 0,
        lngSum: 0,
        coordCount: 0,
      };
      prev.checks += c.checks;
      if (prev.orders === 0) prev.inCoverage = c.in_coverage;
      if (prev.distanceKm === null && c.avg_distance_km !== null) {
        prev.distanceKm = c.avg_distance_km;
      }
      if (Number.isFinite(c.lat) && Number.isFinite(c.lng)) {
        prev.latSum += c.lat;
        prev.lngSum += c.lng;
        prev.coordCount += 1;
      }
      map.set(key, prev);
    });

    return Array.from(map.values())
      .map((s) => ({
        ...s,
        lat: s.coordCount > 0 ? s.latSum / s.coordCount : CENTRAL_HUB.lat,
        lng: s.coordCount > 0 ? s.lngSum / s.coordCount : CENTRAL_HUB.lng,
        score: s.orders * 3 + s.checks,
      }))
      .sort((a, b) => b.score - a.score);
  }, [ordersNormalized, sectorChecksNormalized]);

  // Demanda fuera de cobertura (Capa 3 + pedidos fuera del radio)
  const outOfCoverageList = useMemo(() => {
    return sectorRanking
      .filter((s) => !s.inCoverage)
      .sort((a, b) => b.checks + b.orders - (a.checks + a.orders));
  }, [sectorRanking]);

  // Inicializar Google Maps una sola vez
  useEffect(() => {
    let isMounted = true;
    loadGoogleMapsScript()
      .then((maps) => {
        if (!isMounted || !mapContainerRef.current) return;
        if (!mapInstanceRef.current) {
          const map = new maps.Map(mapContainerRef.current, {
            center: { lat: CENTRAL_HUB.lat, lng: CENTRAL_HUB.lng },
            zoom: 12,
            mapTypeId: 'roadmap',
            disableDefaultUI: true,
            zoomControl: true,
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            gestureHandling: 'cooperative',
            styles: SOUTHERN_LAKES_MAP_STYLE,
            minZoom: 4,
            maxZoom: 17,
          });
          mapInstanceRef.current = map;
          infoWindowRef.current = new maps.InfoWindow();
          setIsMapLoaded(true);
        }
      })
      .catch(() => {
        if (isMounted) setMapLoadError(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Sincronizar tipo de mapa (roadmap / hybrid)
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setMapTypeId(mapType);
  }, [mapType]);

  // Renderizar Bodega Central, Círculo de Cobertura y las 3 Capas en Google Maps
  useEffect(() => {
    if (!isMapLoaded || !mapInstanceRef.current || !window.google?.maps) return;
    const maps = window.google.maps;
    const map = mapInstanceRef.current;
    const infoWindow = infoWindowRef.current;

    // Limpiar marcadores previos
    overlaysRef.current.forEach((ov) => ov.setMap(null));
    overlaysRef.current = [];

    if (hubMarkerRef.current) {
      hubMarkerRef.current.setMap(null);
      hubMarkerRef.current = null;
    }
    if (coverageCircleRef.current) {
      coverageCircleRef.current.setMap(null);
      coverageCircleRef.current = null;
    }

    // Círculo de cobertura real (~9 km desde CENTRAL_HUB)
    coverageCircleRef.current = new maps.Circle({
      map,
      center: { lat: CENTRAL_HUB.lat, lng: CENTRAL_HUB.lng },
      radius: Number(coverageRadiusKm || DEFAULT_COVERAGE_RADIUS_KM) * 1000,
      strokeColor: '#D97706',
      strokeOpacity: 0.7,
      strokeWeight: 1.8,
      fillColor: '#F5BA13',
      fillOpacity: 0.09,
      clickable: false,
    });

    // Pin Bodega Central
    const hubMarker = new maps.Marker({
      position: { lat: CENTRAL_HUB.lat, lng: CENTRAL_HUB.lng },
      map,
      title: `${CENTRAL_HUB.name} · Radio ${coverageRadiusKm} km`,
      icon: buildHubIcon(),
      zIndex: 50,
    });
    hubMarker.addListener('click', () => {
      infoWindow.setContent(
        `<div style="font-family:system-ui,sans-serif;padding:4px 2px;max-width:220px;">
          <div style="font-weight:800;font-size:12px;color:#111827;">🐾 ${escapeHtml(CENTRAL_HUB.name)}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(CENTRAL_HUB.address)}</div>
          <div style="font-size:10.5px;color:#B45309;font-weight:700;margin-top:4px;">Radio cobertura habitual: ~${coverageRadiusKm} km</div>
        </div>`
      );
      infoWindow.open(map, hubMarker);
    });
    hubMarkerRef.current = hubMarker;

    // CAPA 1: Visitas aproximadas por IP (burbujas violetas/índigo)
    if (showIpLayer) {
      ipPointsNormalized
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
        .forEach((pt) => {
          const size = Math.min(44, Math.max(24, 22 + Math.round(Math.sqrt(pt.sessions) * 4)));
          const marker = new maps.Marker({
            position: { lat: pt.lat, lng: pt.lng },
            map,
            title: `${pt.city} (${pt.sessions} sesiones aprox. por IP)`,
            icon: buildSvgBubbleIcon('#6366F1', '#312E81', size, String(pt.sessions)),
            zIndex: 20,
          });
          marker.addListener('click', () => {
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;padding:4px 2px;max-width:230px;">
                <div style="font-size:10px;font-weight:800;color:#4F46E5;text-transform:uppercase;">Capa 1 · Visitas IP (aprox.)</div>
                <div style="font-weight:800;font-size:13px;color:#111827;margin-top:2px;">${escapeHtml(pt.city)}${
                  pt.region ? ` · ${escapeHtml(pt.region)}` : ''
                }</div>
                <div style="font-size:11px;color:#334155;margin-top:4px;">
                  <strong>${pt.sessions}</strong> sesiones · <strong>${pt.purchases}</strong> compras
                </div>
                <div style="font-size:10px;color:#64748B;margin-top:4px;">Ubicación referencial según proveedor ISP/móvil.</div>
              </div>`
            );
            infoWindow.open(map, marker);
          });
          overlaysRef.current.push(marker);
        });
    }

    // CAPA 2: Pedidos reales (agrupados por sector + puntos exactos)
    if (showOrdersLayer) {
      const groupedBySector = new Map();
      ordersNormalized.forEach((o) => {
        if (!Number.isFinite(o.lat) || !Number.isFinite(o.lng)) return;
        const key = o.hasExactCoords ? `${o.lat.toFixed(3)}-${o.lng.toFixed(3)}` : `sec-${o.sector}`;
        const prev = groupedBySector.get(key) || {
          sector: o.sector,
          commune: o.commune,
          lat: o.lat,
          lng: o.lng,
          count: 0,
          revenue: 0,
          hasExactCoords: o.hasExactCoords,
        };
        prev.count += 1;
        prev.revenue += o.total;
        groupedBySector.set(key, prev);
      });

      Array.from(groupedBySector.values()).forEach((cluster) => {
        const size = Math.min(40, Math.max(24, 22 + cluster.count * 3));
        const marker = new maps.Marker({
          position: { lat: cluster.lat, lng: cluster.lng },
          map,
          title: `${cluster.sector}: ${cluster.count} pedidos (${formatCLP(cluster.revenue)})`,
          icon: buildSvgBubbleIcon('#D97706', '#78350F', size, String(cluster.count)),
          zIndex: 35,
        });
        marker.addListener('click', () => {
          infoWindow.setContent(
            `<div style="font-family:system-ui,sans-serif;padding:4px 2px;max-width:230px;">
              <div style="font-size:10px;font-weight:800;color:#B45309;text-transform:uppercase;">Capa 2 · Pedidos Reales (${
                cluster.hasExactCoords ? 'GPS exacto' : 'Sector dirección'
              })</div>
              <div style="font-weight:800;font-size:13px;color:#111827;margin-top:2px;">${escapeHtml(cluster.sector)}</div>
              <div style="font-size:11px;color:#334155;margin-top:4px;">
                <strong>${cluster.count}</strong> ${cluster.count === 1 ? 'pedido' : 'pedidos'} · <strong>${escapeHtml(
                  formatCLP(cluster.revenue)
                )}</strong>
              </div>
            </div>`
          );
          infoWindow.open(map, marker);
        });
        overlaysRef.current.push(marker);
      });
    }

    // CAPA 3: Verificaciones de sector / cobertura (verde dentro / coral fuera)
    if (showSectorChecksLayer) {
      sectorChecksNormalized
        .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng))
        .forEach((chk) => {
          const fillColor = chk.in_coverage ? '#059669' : '#E11D48';
          const strokeColor = chk.in_coverage ? '#064E3B' : '#881337';
          const size = Math.min(38, Math.max(24, 22 + chk.checks * 3));
          const marker = new maps.Marker({
            position: { lat: chk.lat, lng: chk.lng },
            map,
            title: `${chk.sector}: ${chk.checks} consultas (${chk.in_coverage ? 'En cobertura' : 'Fuera de cobertura'})`,
            icon: buildSvgBubbleIcon(fillColor, strokeColor, size, String(chk.checks)),
            zIndex: 42,
          });
          marker.addListener('click', () => {
            infoWindow.setContent(
              `<div style="font-family:system-ui,sans-serif;padding:4px 2px;max-width:240px;">
                <div style="font-size:10px;font-weight:800;color:${fillColor};text-transform:uppercase;">
                  Capa 3 · ${chk.in_coverage ? 'Consulta en cobertura' : 'Demanda fuera de cobertura'}
                </div>
                <div style="font-weight:800;font-size:13px;color:#111827;margin-top:2px;">${escapeHtml(chk.sector)}</div>
                <div style="font-size:11px;color:#334155;margin-top:4px;">
                  <strong>${chk.checks}</strong> ${chk.checks === 1 ? 'consulta' : 'consultas'} (${
                    chk.location_source === 'gps' ? 'GPS exacto' : 'Sector elegido'
                  })
                  ${chk.avg_distance_km !== null ? ` · ~${chk.avg_distance_km} km` : ''}
                </div>
                <div style="font-size:10.5px;color:#059669;font-weight:700;margin-top:3px;">
                  ${chk.converted_sessions} sesiones continuaron a carrito / WhatsApp / compra
                </div>
              </div>`
            );
            infoWindow.open(map, marker);
          });
          overlaysRef.current.push(marker);
        });
    }
  }, [
    isMapLoaded,
    coverageRadiusKm,
    showIpLayer,
    showOrdersLayer,
    showSectorChecksLayer,
    ipPointsNormalized,
    ordersNormalized,
    sectorChecksNormalized,
  ]);

  const handleFocusLocation = useCallback((lat, lng, zoom = 13) => {
    if (!mapInstanceRef.current || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;
    mapInstanceRef.current.panTo({ lat: Number(lat), lng: Number(lng) });
    mapInstanceRef.current.setZoom(zoom);
  }, []);

  const totalChecksCount = useMemo(
    () => sectorChecksNormalized.reduce((acc, c) => acc + c.checks, 0),
    [sectorChecksNormalized]
  );

  return (
    <div className="bg-white rounded-3xl border border-[#EAECEF] p-5 sm:p-6 shadow-2xs space-y-4">
      {/* Encabezado y Toggles de las 3 Capas */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#D97706]" />
            <h2 className="text-base font-extrabold text-[#111827]">
              Mapa Geográfico de Audiencia y Clientes (3 Capas)
            </h2>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Cruza visitas por comuna (IP), pedidos físicos reales y consultas voluntarias de sector sobre tu radio de ~{coverageRadiusKm} km
          </p>
        </div>

        {/* Píldoras toggle a medida para encender/apagar cada capa */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            role="switch"
            aria-checked={showOrdersLayer}
            onClick={() => setShowOrdersLayer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition-all cursor-pointer ${
              showOrdersLayer
                ? 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${showOrdersLayer ? 'bg-[#D97706]' : 'bg-slate-300'}`} />
            <ShoppingBag className="w-3 h-3" />
            <span>Pedidos reales ({ordersNormalized.length})</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={showSectorChecksLayer}
            onClick={() => setShowSectorChecksLayer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition-all cursor-pointer ${
              showSectorChecksLayer
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${showSectorChecksLayer ? 'bg-emerald-600' : 'bg-slate-300'}`} />
            <Navigation className="w-3 h-3" />
            <span>Consultas sector ({totalChecksCount})</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={showIpLayer}
            onClick={() => setShowIpLayer((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold border transition-all cursor-pointer ${
              showIpLayer
                ? 'bg-indigo-50 text-indigo-800 border-indigo-300 shadow-2xs'
                : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${showIpLayer ? 'bg-indigo-600' : 'bg-slate-300'}`} />
            <Globe className="w-3 h-3" />
            <span>Visitas IP ({ipPointsNormalized.length} ciudades)</span>
          </button>
        </div>
      </div>

      {/* Cuerpo principal: Mapa (7 col) + Panel Rankings (5 col) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Contenedor Google Maps */}
        <div className="xl:col-span-7 relative rounded-2xl overflow-hidden border border-[#EAECEF] bg-[#F3F6F0] min-h-[380px] sm:min-h-[430px]">
          {mapLoadError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-2">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              <p className="text-xs font-extrabold text-slate-700">
                No se pudo cargar Google Maps en este momento
              </p>
              <p className="text-[11px] text-slate-500 max-w-xs">
                Revisa los rankings exactos por sector y comuna en el panel de la derecha.
              </p>
            </div>
          ) : (
            <div ref={mapContainerRef} className="w-full h-full min-h-[380px] sm:min-h-[430px]" />
          )}

          {/* Controles flotantes del mapa */}
          {isMapLoaded && (
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => handleFocusLocation(CENTRAL_HUB.lat, CENTRAL_HUB.lng, 12)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#111827] border border-slate-200 shadow-sm text-[11px] font-bold cursor-pointer transition-all"
                >
                  <Crosshair className="w-3 h-3 text-[#D97706]" />
                  <span>Frutillar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleFocusLocation(-38.5, -72.0, 5)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#111827] border border-slate-200 shadow-sm text-[11px] font-bold cursor-pointer transition-all"
                >
                  <RotateCcw className="w-3 h-3 text-indigo-600" />
                  <span>Todo Chile</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMapType((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
                className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#111827] border border-slate-200 shadow-sm text-[11px] font-bold cursor-pointer transition-all"
              >
                <Layers className="w-3 h-3 text-slate-600" />
                <span>{mapType === 'roadmap' ? 'Satélite' : 'Mapa'}</span>
              </button>
            </div>
          )}

          {/* Leyenda inferior discreta */}
          <div className="absolute bottom-3 left-3 right-3 pointer-events-none">
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 rounded-2xl bg-white/95 backdrop-blur-xs border border-slate-200/90 shadow-sm text-[10px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Pedidos
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Consulta en zona
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Fuera de zona
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Visitas IP (aprox.)
              </span>
            </div>
          </div>
        </div>

        {/* Panel lateral de Rankings (3 sub-pestañas a medida) */}
        <div className="xl:col-span-5 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            {/* Sub-tabs */}
            <div className="flex items-center gap-1 bg-[#FAF8F4] p-1 rounded-full border border-[#EAECEF]">
              {[
                { id: 'sectors', label: `Sectores (${sectorRanking.length})` },
                { id: 'communes', label: `Comunas IP (${ipPointsNormalized.length})` },
                { id: 'out_of_coverage', label: `Fuera zona (${outOfCoverageList.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setRankingTab(t.id)}
                  className={`flex-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer truncate ${
                    rankingTab === t.id
                      ? 'bg-[#D97706] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Sub-tab 1: Sectores exactos (Pedidos + Consultas) */}
            {rankingTab === 'sectors' && (
              <div className="space-y-2 max-h-[345px] overflow-y-auto pr-1">
                {sectorRanking.length === 0 ? (
                  <div className="rounded-2xl bg-[#FAF8F4] border border-[#EAECEF] p-5 text-center space-y-1.5">
                    <p className="text-xs font-extrabold text-slate-700">
                      Aún no hay sectores registrados en este período
                    </p>
                    <p className="text-[11px] text-slate-500">
                      A medida que entren pedidos o visitantes verifiquen su sector en el catálogo, aparecerá aquí el ranking exacto de Frutillar y alrededores.
                    </p>
                  </div>
                ) : (
                  sectorRanking.map((sec) => (
                    <button
                      key={sec.sector}
                      type="button"
                      onClick={() => handleFocusLocation(sec.lat, sec.lng, 13)}
                      className="w-full text-left rounded-2xl border border-[#EAECEF] bg-[#FAF8F4]/70 hover:bg-amber-50/60 hover:border-amber-200 p-3 transition-all cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#111827] truncate">
                            {sec.sector}
                          </span>
                          <span
                            className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 border ${
                              sec.inCoverage
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {sec.inCoverage ? 'En cobertura' : 'Fuera radio'}
                          </span>
                        </div>
                        {sec.revenue > 0 && (
                          <span className="text-xs font-extrabold text-emerald-700 tabular-nums shrink-0">
                            {formatCLP(sec.revenue)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-500">
                        <span>
                          <strong className="text-[#B45309]">{sec.orders}</strong>{' '}
                          {sec.orders === 1 ? 'pedido' : 'pedidos'} ·{' '}
                          <strong className="text-emerald-700">{sec.checks}</strong>{' '}
                          {sec.checks === 1 ? 'consulta' : 'consultas'}
                        </span>
                        {sec.distanceKm !== null && sec.distanceKm !== undefined && (
                          <span className="tabular-nums">~{sec.distanceKm} km</span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Sub-tab 2: Comunas / Ciudades (IP Vercel) */}
            {rankingTab === 'communes' && (
              <div className="space-y-2.5 max-h-[345px] overflow-y-auto pr-1">
                {ipPointsNormalized.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Sin ubicaciones IP registradas en este período.
                  </p>
                ) : (
                  ipPointsNormalized.map((loc, idx) => {
                    const isLocalZone = /frutillar|puerto varas|puerto montt|llanquihue|los lagos|osorno|puerto octay|fresia/i.test(
                      `${loc.city} ${loc.region}`
                    );
                    return (
                      <button
                        key={`${loc.city}-${idx}`}
                        type="button"
                        onClick={() => {
                          if (loc.lat && loc.lng) handleFocusLocation(loc.lat, loc.lng, 11);
                        }}
                        className="w-full text-left space-y-1 p-2.5 rounded-2xl border border-transparent hover:border-[#EAECEF] hover:bg-[#FAF8F4] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <span className="font-bold text-[#111827]">{loc.city}</span>
                            {loc.region && (
                              <span className="text-[10.5px] text-slate-400 ml-1">· {loc.region}</span>
                            )}
                            {isLocalZone && (
                              <span className="ml-1.5 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Zona Sur
                              </span>
                            )}
                          </div>
                          <span className="font-extrabold text-[#111827] tabular-nums shrink-0">
                            {loc.sessions}{' '}
                            <span className="text-[10px] font-semibold text-slate-400">
                              ({formatPct(loc.sessions, totalSessions)})
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${isLocalZone ? 'bg-emerald-500' : 'bg-indigo-400'}`}
                            style={{
                              width: `${totalSessions ? Math.round((loc.sessions * 100) / totalSessions) : 0}%`,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Sub-tab 3: Demanda fuera de cobertura */}
            {rankingTab === 'out_of_coverage' && (
              <div className="space-y-2 max-h-[345px] overflow-y-auto pr-1">
                {outOfCoverageList.length === 0 ? (
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 text-center space-y-1">
                    <p className="text-xs font-extrabold text-emerald-800">
                      Sin consultas fuera de cobertura en este período
                    </p>
                    <p className="text-[11px] text-emerald-700/80">
                      Cuando visitantes de Llanquihue, Puerto Varas u otras comunas consulten despacho, aparecerán aquí para evaluar expansión.
                    </p>
                  </div>
                ) : (
                  outOfCoverageList.map((item) => (
                    <button
                      key={item.sector}
                      type="button"
                      onClick={() => handleFocusLocation(item.lat, item.lng, 11)}
                      className="w-full text-left rounded-2xl border border-rose-200 bg-rose-50/60 hover:bg-rose-50 p-3 transition-all cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-rose-950 truncate">
                          {item.sector}
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white shrink-0">
                          {item.checks + item.orders} solicitudes
                        </span>
                      </div>
                      <p className="text-[10.5px] font-semibold text-rose-800/80">
                        {item.checks} consultas de cobertura · {item.orders} pedidos
                        {item.distanceKm ? ` · ~${item.distanceKm} km desde bodega` : ''}
                      </p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Nota de transparencia sobre precisión IP vs GPS/Pedidos */}
          <div className="rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] px-3 py-2.5 flex items-start gap-2 text-[10.5px] text-slate-500">
            <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Precisión:</strong> <em>Pedidos</em> y <em>Consultas de sector</em> muestran ubicación física real en Frutillar; <em>Visitas IP</em> es referencial (en 4G/5G o Starlink puede marcar Puerto Montt o Santiago).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
