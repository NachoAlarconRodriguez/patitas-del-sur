-- =========================================================================
-- PATITAS DEL SUR 2.0 - MIGRACIÓN: MAPA GEOGRÁFICO DE 3 CAPAS Y SECTOR
-- Fecha: 15 Diciembre 2026
-- Descripción:
--   1. Columnas geográficas en public.site_analytics_events (latitude, longitude,
--      sector, location_source, in_coverage) + evento 'location_check'
--   2. Índice geográfico idx_site_analytics_geo
--   3. Actualización del RPC public.get_site_analytics_summary() con:
--      - geo_ip_points (Capa 1: visitas aprox. por IP de Vercel)
--      - geo_orders (Capa 2: pedidos reales con coordenadas/sector exacto)
--      - geo_sector_checks (Capa 3: verificaciones voluntarias GPS / manual)
-- =========================================================================

-- 1. EXTENDER COLUMNAS GEOGRÁFICAS EN public.site_analytics_events
ALTER TABLE public.site_analytics_events
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS sector TEXT,
  ADD COLUMN IF NOT EXISTS location_source TEXT NOT NULL DEFAULT 'ip',
  ADD COLUMN IF NOT EXISTS in_coverage BOOLEAN;

-- Asegurar columnas GPS en orders (idempotente)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS delivery_lng DOUBLE PRECISION;

-- 2. ACTUALIZAR CONSTRAINTS CHECK DE event_name Y location_source (IDEMPOTENTE)
DO $$
DECLARE
  v_constraint RECORD;
BEGIN
  FOR v_constraint IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.site_analytics_events'::regclass
      AND contype = 'c'
      AND (
        pg_get_constraintdef(oid) ILIKE '%event_name%'
        OR pg_get_constraintdef(oid) ILIKE '%location_source%'
      )
  LOOP
    EXECUTE format('ALTER TABLE public.site_analytics_events DROP CONSTRAINT IF EXISTS %I', v_constraint.conname);
  END LOOP;
END $$;

ALTER TABLE public.site_analytics_events
  ADD CONSTRAINT site_analytics_events_event_name_check CHECK (
    event_name IN (
      'page_view',
      'select_species',
      'view_product',
      'search',
      'add_to_cart',
      'whatsapp_click',
      'begin_checkout',
      'purchase',
      'location_check'
    )
  );

ALTER TABLE public.site_analytics_events
  ADD CONSTRAINT site_analytics_events_location_source_check CHECK (
    location_source IN ('ip', 'gps', 'manual_sector')
  );

-- 3. ÍNDICE PARA CONSULTAS GEOGRÁFICAS Y DE SECTOR
CREATE INDEX IF NOT EXISTS idx_site_analytics_geo
  ON public.site_analytics_events (location_source, sector, created_at DESC);

-- 4. ACTUALIZAR RPC public.get_site_analytics_summary CON LAS 3 CAPAS GEOGRÁFICAS
CREATE OR REPLACE FUNCTION public.get_site_analytics_summary(
  p_start TIMESTAMPTZ,
  p_end TIMESTAMPTZ,
  p_surface TEXT DEFAULT 'all',
  p_pet_type TEXT DEFAULT 'all'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'No autorizado: solo administradores pueden consultar analíticas';
  END IF;

  WITH surface_events AS (
    SELECT
      e.*,
      (e.created_at AT TIME ZONE 'America/Santiago') AS local_ts,
      (EXTRACT(ISODOW FROM (e.created_at AT TIME ZONE 'America/Santiago'))::int - 1) AS dow_idx,
      EXTRACT(HOUR FROM (e.created_at AT TIME ZONE 'America/Santiago'))::int AS hour_idx,
      to_char((e.created_at AT TIME ZONE 'America/Santiago'), 'YYYY-MM-DD') AS local_day
    FROM public.site_analytics_events e
    WHERE e.created_at >= p_start
      AND e.created_at <= p_end
      AND (p_surface = 'all' OR p_surface IS NULL OR e.surface = p_surface)
  ),
  pet_matching_sessions AS (
    SELECT DISTINCT session_id
    FROM surface_events
    WHERE p_pet_type IN ('perros', 'gatos')
      AND pet_type = p_pet_type
  ),
  filtered AS (
    SELECT se.*
    FROM surface_events se
    WHERE (
      p_pet_type = 'all'
      OR p_pet_type IS NULL
      OR se.pet_type = p_pet_type
      OR se.session_id IN (SELECT session_id FROM pet_matching_sessions)
    )
  ),
  session_summary AS (
    SELECT
      session_id,
      MIN(visitor_id) AS visitor_id,
      BOOL_OR(is_returning) AS is_returning,
      (ARRAY_AGG(channel ORDER BY created_at ASC))[1] AS first_channel,
      (ARRAY_AGG(surface ORDER BY created_at ASC))[1] AS first_surface,
      (ARRAY_AGG(device_type ORDER BY created_at ASC))[1] AS device_type,
      (ARRAY_AGG(os_name ORDER BY created_at ASC))[1] AS os_name,
      (ARRAY_AGG(browser_name ORDER BY created_at ASC))[1] AS browser_name,
      (ARRAY_AGG(in_app_browser ORDER BY created_at ASC) FILTER (WHERE in_app_browser IS NOT NULL))[1] AS in_app_browser,
      (ARRAY_AGG(city ORDER BY created_at ASC) FILTER (WHERE city IS NOT NULL AND city <> ''))[1] AS city,
      (ARRAY_AGG(region ORDER BY created_at ASC) FILTER (WHERE region IS NOT NULL AND region <> ''))[1] AS region,
      (ARRAY_AGG(country_code ORDER BY created_at ASC) FILTER (WHERE country_code IS NOT NULL AND country_code <> ''))[1] AS country_code,
      (ARRAY_AGG(latitude ORDER BY created_at ASC) FILTER (WHERE latitude IS NOT NULL AND location_source = 'ip'))[1] AS ip_lat,
      (ARRAY_AGG(longitude ORDER BY created_at ASC) FILTER (WHERE longitude IS NOT NULL AND location_source = 'ip'))[1] AS ip_lng,
      (ARRAY_AGG(utm_campaign ORDER BY created_at ASC) FILTER (WHERE utm_campaign IS NOT NULL AND utm_campaign <> ''))[1] AS utm_campaign,
      (ARRAY_AGG(utm_source ORDER BY created_at ASC) FILTER (WHERE utm_source IS NOT NULL AND utm_source <> ''))[1] AS utm_source,
      (ARRAY_AGG(utm_medium ORDER BY created_at ASC) FILTER (WHERE utm_medium IS NOT NULL AND utm_medium <> ''))[1] AS utm_medium,
      (ARRAY_AGG(utm_content ORDER BY created_at ASC) FILTER (WHERE utm_content IS NOT NULL AND utm_content <> ''))[1] AS utm_content,
      MIN(dow_idx) AS first_dow,
      MIN(hour_idx) AS first_hour,
      MIN(local_day) AS first_day,
      BOOL_OR(surface = 'catalogo' OR event_name = 'select_species' OR pet_type IS NOT NULL) AS has_catalog_or_species,
      BOOL_OR(event_name = 'view_product') AS has_product_view,
      BOOL_OR(event_name = 'add_to_cart') AS has_add_to_cart,
      BOOL_OR(event_name = 'whatsapp_click') AS has_whatsapp,
      BOOL_OR(event_name = 'begin_checkout') AS has_checkout,
      BOOL_OR(event_name = 'purchase') AS has_purchase,
      COALESCE(SUM(value_clp) FILTER (WHERE event_name = 'purchase'), 0) AS purchase_revenue,
      COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchase_count
    FROM filtered
    GROUP BY session_id
  ),
  kpis_cte AS (
    SELECT jsonb_build_object(
      'unique_visitors', COALESCE((SELECT COUNT(DISTINCT visitor_id) FROM session_summary), 0),
      'returning_visitors', COALESCE((SELECT COUNT(DISTINCT visitor_id) FROM session_summary WHERE is_returning), 0),
      'total_sessions', COALESCE((SELECT COUNT(*) FROM session_summary), 0),
      'total_page_views', COALESCE((SELECT COUNT(*) FROM filtered WHERE event_name = 'page_view'), 0),
      'web_sessions', COALESCE((SELECT COUNT(DISTINCT session_id) FROM filtered WHERE surface = 'web'), 0),
      'catalog_sessions', COALESCE((SELECT COUNT(DISTINCT session_id) FROM filtered WHERE surface = 'catalogo'), 0),
      'landing_sessions', COALESCE((SELECT COUNT(DISTINCT session_id) FROM filtered WHERE surface = 'landing_frutillar'), 0),
      'nfc_sessions', COALESCE((SELECT COUNT(DISTINCT session_id) FROM filtered WHERE surface = 'tarjeta_nfc'), 0),
      'whatsapp_clicks', COALESCE((SELECT COUNT(*) FROM filtered WHERE event_name = 'whatsapp_click'), 0),
      'add_to_cart_events', COALESCE((SELECT COUNT(*) FROM filtered WHERE event_name = 'add_to_cart'), 0),
      'cart_sessions', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_add_to_cart), 0),
      'checkout_sessions', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_checkout), 0),
      'purchases', COALESCE((SELECT COUNT(*) FROM filtered WHERE event_name = 'purchase'), 0),
      'purchase_sessions', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_purchase), 0),
      'attributed_revenue', COALESCE((SELECT SUM(purchase_revenue) FROM session_summary), 0),
      'conversion_rate', CASE
        WHEN (SELECT COUNT(*) FROM session_summary) > 0
        THEN ROUND(((SELECT COUNT(*) FROM session_summary WHERE has_purchase)::numeric * 100.0) / (SELECT COUNT(*) FROM session_summary)::numeric, 2)
        ELSE 0
      END
    ) AS data
  ),
  heatmap_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'day_of_week', dow_idx,
          'hour', hour_idx,
          'sessions', sessions,
          'intent_events', intent_events,
          'purchases', purchases
        )
        ORDER BY dow_idx, hour_idx
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        dow_idx,
        hour_idx,
        COUNT(DISTINCT session_id) AS sessions,
        COUNT(*) FILTER (WHERE event_name IN ('add_to_cart', 'whatsapp_click', 'begin_checkout', 'purchase')) AS intent_events,
        COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchases
      FROM filtered
      GROUP BY dow_idx, hour_idx
    ) h
  ),
  daily_series_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', local_day,
          'sessions', sessions,
          'visitors', visitors,
          'whatsapp_clicks', whatsapp_clicks,
          'add_to_cart', add_to_cart,
          'purchases', purchases
        )
        ORDER BY local_day
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        local_day,
        COUNT(DISTINCT session_id) AS sessions,
        COUNT(DISTINCT visitor_id) AS visitors,
        COUNT(*) FILTER (WHERE event_name = 'whatsapp_click') AS whatsapp_clicks,
        COUNT(*) FILTER (WHERE event_name = 'add_to_cart') AS add_to_cart,
        COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchases
      FROM filtered
      GROUP BY local_day
    ) d
  ),
  species_base AS (
    SELECT
      pet_type,
      COUNT(DISTINCT session_id) AS sessions,
      COUNT(DISTINCT session_id) FILTER (WHERE surface = 'web') AS web_sessions,
      COUNT(DISTINCT session_id) FILTER (WHERE surface = 'catalogo') AS catalog_sessions,
      COUNT(*) FILTER (WHERE event_name = 'select_species') AS species_selections,
      COUNT(*) FILTER (WHERE event_name = 'view_product') AS product_views,
      COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart') AS add_to_cart_sessions,
      COUNT(*) FILTER (WHERE event_name = 'whatsapp_click') AS whatsapp_clicks,
      COUNT(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS purchase_sessions,
      COUNT(*) FILTER (WHERE event_name = 'purchase') AS purchases,
      COALESCE(SUM(value_clp) FILTER (WHERE event_name = 'purchase'), 0) AS revenue
    FROM surface_events
    WHERE pet_type IN ('perros', 'gatos')
    GROUP BY pet_type
  ),
  species_peak_hour AS (
    SELECT DISTINCT ON (pet_type)
      pet_type,
      hour_idx AS peak_hour
    FROM (
      SELECT pet_type, hour_idx, COUNT(DISTINCT session_id) AS cnt
      FROM surface_events
      WHERE pet_type IN ('perros', 'gatos')
      GROUP BY pet_type, hour_idx
    ) sh
    ORDER BY pet_type, cnt DESC, hour_idx ASC
  ),
  species_peak_day AS (
    SELECT DISTINCT ON (pet_type)
      pet_type,
      dow_idx AS peak_day
    FROM (
      SELECT pet_type, dow_idx, COUNT(DISTINCT session_id) AS cnt
      FROM surface_events
      WHERE pet_type IN ('perros', 'gatos')
      GROUP BY pet_type, dow_idx
    ) sd
    ORDER BY pet_type, cnt DESC, dow_idx ASC
  ),
  species_comparison_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'pet_type', sb.pet_type,
          'sessions', sb.sessions,
          'web_sessions', sb.web_sessions,
          'catalog_sessions', sb.catalog_sessions,
          'species_selections', sb.species_selections,
          'product_views', sb.product_views,
          'add_to_cart_sessions', sb.add_to_cart_sessions,
          'whatsapp_clicks', sb.whatsapp_clicks,
          'purchase_sessions', sb.purchase_sessions,
          'purchases', sb.purchases,
          'revenue', sb.revenue,
          'conversion_rate', CASE
            WHEN sb.sessions > 0 THEN ROUND((sb.purchase_sessions::numeric * 100.0) / sb.sessions::numeric, 2)
            ELSE 0
          END,
          'peak_hour', sph.peak_hour,
          'peak_day', spd.peak_day
        )
        ORDER BY sb.pet_type
      ),
      '[]'::jsonb
    ) AS data
    FROM species_base sb
    LEFT JOIN species_peak_hour sph ON sph.pet_type = sb.pet_type
    LEFT JOIN species_peak_day spd ON spd.pet_type = sb.pet_type
  ),
  funnel_cte AS (
    SELECT jsonb_build_object(
      'sessions_total', COALESCE((SELECT COUNT(*) FROM session_summary), 0),
      'sessions_catalog_or_species', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_catalog_or_species), 0),
      'sessions_product_view', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_product_view), 0),
      'sessions_add_to_cart', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_add_to_cart), 0),
      'sessions_whatsapp_or_checkout', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_whatsapp OR has_checkout), 0),
      'sessions_purchase', COALESCE((SELECT COUNT(*) FROM session_summary WHERE has_purchase), 0)
    ) AS data
  ),
  devices_cte AS (
    SELECT jsonb_build_object(
      'by_device_type', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object('name', device_type, 'sessions', sessions, 'purchases', purchases)
          ORDER BY sessions DESC
        )
        FROM (
          SELECT device_type, COUNT(*) AS sessions, COUNT(*) FILTER (WHERE has_purchase) AS purchases
          FROM session_summary
          GROUP BY device_type
        ) x
      ), '[]'::jsonb),
      'by_os', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object('name', os_name, 'sessions', sessions)
          ORDER BY sessions DESC
        )
        FROM (
          SELECT os_name, COUNT(*) AS sessions
          FROM session_summary
          GROUP BY os_name
        ) x
      ), '[]'::jsonb),
      'by_browser', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object('name', browser_name, 'sessions', sessions)
          ORDER BY sessions DESC
        )
        FROM (
          SELECT browser_name, COUNT(*) AS sessions
          FROM session_summary
          GROUP BY browser_name
          LIMIT 8
        ) x
      ), '[]'::jsonb),
      'by_in_app', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object('name', env_name, 'sessions', sessions)
          ORDER BY sessions DESC
        )
        FROM (
          SELECT COALESCE(in_app_browser, 'navegador_nativo') AS env_name, COUNT(*) AS sessions
          FROM session_summary
          GROUP BY COALESCE(in_app_browser, 'navegador_nativo')
        ) x
      ), '[]'::jsonb)
    ) AS data
  ),
  channels_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'channel', first_channel,
          'sessions', sessions,
          'visitors', visitors,
          'cart_sessions', cart_sessions,
          'whatsapp_sessions', whatsapp_sessions,
          'purchases', purchase_sessions,
          'revenue', revenue,
          'conversion_rate', CASE
            WHEN sessions > 0 THEN ROUND((purchase_sessions::numeric * 100.0) / sessions::numeric, 2)
            ELSE 0
          END
        )
        ORDER BY sessions DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        first_channel,
        COUNT(*) AS sessions,
        COUNT(DISTINCT visitor_id) AS visitors,
        COUNT(*) FILTER (WHERE has_add_to_cart) AS cart_sessions,
        COUNT(*) FILTER (WHERE has_whatsapp) AS whatsapp_sessions,
        COUNT(*) FILTER (WHERE has_purchase) AS purchase_sessions,
        COALESCE(SUM(purchase_revenue), 0) AS revenue
      FROM session_summary
      GROUP BY first_channel
    ) c
  ),
  campaigns_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'utm_campaign', utm_campaign,
          'utm_source', utm_source,
          'utm_medium', utm_medium,
          'utm_content', utm_content,
          'sessions', sessions,
          'cart_sessions', cart_sessions,
          'whatsapp_sessions', whatsapp_sessions,
          'purchases', purchase_sessions,
          'revenue', revenue,
          'conversion_rate', CASE
            WHEN sessions > 0 THEN ROUND((purchase_sessions::numeric * 100.0) / sessions::numeric, 2)
            ELSE 0
          END
        )
        ORDER BY sessions DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        COALESCE(utm_campaign, '(sin campaña)') AS utm_campaign,
        COALESCE(utm_source, first_channel) AS utm_source,
        COALESCE(utm_medium, '-') AS utm_medium,
        COALESCE(utm_content, '-') AS utm_content,
        COUNT(*) AS sessions,
        COUNT(*) FILTER (WHERE has_add_to_cart) AS cart_sessions,
        COUNT(*) FILTER (WHERE has_whatsapp) AS whatsapp_sessions,
        COUNT(*) FILTER (WHERE has_purchase) AS purchase_sessions,
        COALESCE(SUM(purchase_revenue), 0) AS revenue
      FROM session_summary
      WHERE utm_campaign IS NOT NULL OR utm_source IS NOT NULL
      GROUP BY
        COALESCE(utm_campaign, '(sin campaña)'),
        COALESCE(utm_source, first_channel),
        COALESCE(utm_medium, '-'),
        COALESCE(utm_content, '-')
      LIMIT 25
    ) cmp
  ),
  locations_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'city', city_label,
          'region', region_label,
          'country_code', country_label,
          'sessions', sessions,
          'purchases', purchase_sessions
        )
        ORDER BY sessions DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        COALESCE(NULLIF(city, ''), 'Sin ciudad') AS city_label,
        COALESCE(NULLIF(region, ''), '') AS region_label,
        COALESCE(NULLIF(country_code, ''), 'CL') AS country_label,
        COUNT(*) AS sessions,
        COUNT(*) FILTER (WHERE has_purchase) AS purchase_sessions
      FROM session_summary
      GROUP BY
        COALESCE(NULLIF(city, ''), 'Sin ciudad'),
        COALESCE(NULLIF(region, ''), ''),
        COALESCE(NULLIF(country_code, ''), 'CL')
      LIMIT 20
    ) loc
  ),
  -- CAPA 1 GEO: Puntos aproximados por IP de Vercel agrupados por ciudad/comuna
  geo_ip_points_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'city', city_label,
          'region', region_label,
          'country_code', country_label,
          'lat', avg_lat,
          'lng', avg_lng,
          'sessions', sessions,
          'visitors', visitors,
          'purchases', purchase_sessions
        )
        ORDER BY sessions DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        COALESCE(NULLIF(city, ''), 'Sin ciudad') AS city_label,
        COALESCE(NULLIF(region, ''), '') AS region_label,
        COALESCE(NULLIF(country_code, ''), 'CL') AS country_label,
        AVG(ip_lat) FILTER (WHERE ip_lat IS NOT NULL) AS avg_lat,
        AVG(ip_lng) FILTER (WHERE ip_lng IS NOT NULL) AS avg_lng,
        COUNT(*) AS sessions,
        COUNT(DISTINCT visitor_id) AS visitors,
        COUNT(*) FILTER (WHERE has_purchase) AS purchase_sessions
      FROM session_summary
      GROUP BY
        COALESCE(NULLIF(city, ''), 'Sin ciudad'),
        COALESCE(NULLIF(region, ''), ''),
        COALESCE(NULLIF(country_code, ''), 'CL')
      ORDER BY sessions DESC
      LIMIT 35
    ) gip
  ),
  -- CAPA 2 GEO: Pedidos reales con ubicación física exacta (último período)
  geo_orders_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', o.id,
          'city', COALESCE(o.city, ''),
          'address', COALESCE(o.address, ''),
          'delivery_zone', COALESCE(o.delivery_zone, ''),
          'delivery_lat', o.delivery_lat,
          'delivery_lng', o.delivery_lng,
          'total', COALESCE(o.total, 0),
          'created_at', o.created_at
        )
        ORDER BY o.created_at DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        id,
        city,
        address,
        delivery_zone,
        delivery_lat,
        delivery_lng,
        total,
        created_at
      FROM public.orders
      WHERE created_at >= p_start
        AND created_at <= p_end
        AND COALESCE(status, '') <> 'cancelado'
        AND COALESCE(channel, '') <> 'pos'
        AND (
          (delivery_lat IS NOT NULL AND delivery_lng IS NOT NULL)
          OR COALESCE(NULLIF(TRIM(address), ''), NULLIF(TRIM(city), '')) IS NOT NULL
        )
      ORDER BY created_at DESC
      LIMIT 300
    ) o
  ),
  -- CAPA 3 GEO: Consultas voluntarias de sector/cobertura (GPS o selección manual)
  geo_sector_checks_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'sector', sector_label,
          'city', city_label,
          'location_source', loc_src,
          'in_coverage', in_cov,
          'lat', avg_lat,
          'lng', avg_lng,
          'checks', checks,
          'unique_visitors', unique_visitors,
          'converted_sessions', converted_sessions,
          'avg_distance_km', avg_dist
        )
        ORDER BY checks DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        COALESCE(NULLIF(TRIM(f.sector), ''), COALESCE(NULLIF(TRIM(f.city), ''), 'Sector consultado')) AS sector_label,
        COALESCE(NULLIF(TRIM(f.city), ''), '') AS city_label,
        COALESCE(f.location_source, 'manual_sector') AS loc_src,
        COALESCE(f.in_coverage, true) AS in_cov,
        AVG(f.latitude) FILTER (WHERE f.latitude IS NOT NULL) AS avg_lat,
        AVG(f.longitude) FILTER (WHERE f.longitude IS NOT NULL) AS avg_lng,
        COUNT(*) AS checks,
        COUNT(DISTINCT f.visitor_id) AS unique_visitors,
        COUNT(DISTINCT f.session_id) FILTER (
          WHERE ss.has_add_to_cart OR ss.has_purchase OR ss.has_whatsapp
        ) AS converted_sessions,
        ROUND(
          AVG(
            CASE
              WHEN (f.metadata ->> 'distance_km') ~ '^[0-9]+(\.[0-9]+)?$'
              THEN (f.metadata ->> 'distance_km')::numeric
              ELSE NULL
            END
          ),
          1
        ) AS avg_dist
      FROM filtered f
      LEFT JOIN session_summary ss ON ss.session_id = f.session_id
      WHERE f.event_name = 'location_check'
      GROUP BY
        COALESCE(NULLIF(TRIM(f.sector), ''), COALESCE(NULLIF(TRIM(f.city), ''), 'Sector consultado')),
        COALESCE(NULLIF(TRIM(f.city), ''), ''),
        COALESCE(f.location_source, 'manual_sector'),
        COALESCE(f.in_coverage, true)
      ORDER BY checks DESC
      LIMIT 40
    ) gsc
  ),
  top_products_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'product_id', product_id,
          'product_name', product_name,
          'product_brand', product_brand,
          'product_category', product_category,
          'pet_type', pet_type,
          'views', views,
          'unique_viewers', unique_viewers,
          'add_to_cart', add_to_cart
        )
        ORDER BY views DESC, add_to_cart DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        COALESCE(product_id, product_name) AS product_id,
        MAX(product_name) AS product_name,
        MAX(product_brand) AS product_brand,
        MAX(product_category) AS product_category,
        MAX(pet_type) AS pet_type,
        COUNT(*) FILTER (WHERE event_name = 'view_product') AS views,
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_name = 'view_product') AS unique_viewers,
        COUNT(*) FILTER (WHERE event_name = 'add_to_cart') AS add_to_cart
      FROM filtered
      WHERE event_name IN ('view_product', 'add_to_cart')
        AND (product_id IS NOT NULL OR product_name IS NOT NULL)
      GROUP BY COALESCE(product_id, product_name)
      ORDER BY views DESC, add_to_cart DESC
      LIMIT 15
    ) pr
  ),
  top_searches_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'query', q_norm,
          'searches', searches,
          'avg_results', avg_results,
          'zero_result_count', zero_result_count,
          'pet_type', dominant_pet_type
        )
        ORDER BY searches DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        LOWER(TRIM(search_query)) AS q_norm,
        COUNT(*) AS searches,
        ROUND(AVG(COALESCE(search_results_count, 0))::numeric, 1) AS avg_results,
        COUNT(*) FILTER (WHERE COALESCE(search_results_count, 0) = 0) AS zero_result_count,
        MAX(pet_type) AS dominant_pet_type
      FROM filtered
      WHERE event_name = 'search'
        AND search_query IS NOT NULL
        AND LENGTH(TRIM(search_query)) >= 2
      GROUP BY LOWER(TRIM(search_query))
      ORDER BY searches DESC
      LIMIT 15
    ) sq
  ),
  top_pages_cte AS (
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'path', path,
          'surface', surface,
          'views', views,
          'sessions', sessions
        )
        ORDER BY views DESC
      ),
      '[]'::jsonb
    ) AS data
    FROM (
      SELECT
        path,
        MAX(surface) AS surface,
        COUNT(*) AS views,
        COUNT(DISTINCT session_id) AS sessions
      FROM filtered
      WHERE event_name = 'page_view'
      GROUP BY path
      ORDER BY views DESC
      LIMIT 12
    ) pg
  )
  SELECT jsonb_build_object(
    'kpis', (SELECT data FROM kpis_cte),
    'heatmap', (SELECT data FROM heatmap_cte),
    'daily_series', (SELECT data FROM daily_series_cte),
    'species_comparison', (SELECT data FROM species_comparison_cte),
    'funnel', (SELECT data FROM funnel_cte),
    'devices', (SELECT data FROM devices_cte),
    'channels', (SELECT data FROM channels_cte),
    'campaigns', (SELECT data FROM campaigns_cte),
    'locations', (SELECT data FROM locations_cte),
    'geo_ip_points', (SELECT data FROM geo_ip_points_cte),
    'geo_orders', (SELECT data FROM geo_orders_cte),
    'geo_sector_checks', (SELECT data FROM geo_sector_checks_cte),
    'top_products', (SELECT data FROM top_products_cte),
    'top_searches', (SELECT data FROM top_searches_cte),
    'top_pages', (SELECT data FROM top_pages_cte)
  ) INTO v_result;

  RETURN v_result;
END;
$$;
