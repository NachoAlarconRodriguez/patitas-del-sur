-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: ARENA FIT CARBÓN (10 KG)
-- Actualiza la variante existente: PROD-01 (10 kg)
-- Fuente: Ficha comercial y envase Fit Fórmula Arena Sanitaria Aglomerante Carbón Activado 10 kg
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'gatos',
  brand = 'Fit',
  name = 'Arena Fit Carbón',
  tagline = 'Arena sanitaria aglomerante con carbón activado para máximo control de olor en formato rendidor de 10 kg. Atrapa y neutraliza los olores con mayor potencia sobre una base aglomerante que forma terrones firmes fáciles de retirar, ideal para hogares con varios gatos o cajas muy usadas.',
  category = 'Arena Sanitaria',
  badge = 'Carbón Activado · 10 kg',
  image = '/images/products/arena-fit-carbon/01-estudio-principal.webp',
  images = '[
    "/images/products/arena-fit-carbon/01-estudio-principal.webp",
    "/images/products/arena-fit-carbon/02-lifestyle-arena-carbon.webp",
    "/images/products/arena-fit-carbon/03-beneficios-clave.webp",
    "/images/products/arena-fit-carbon/04-composicion-tecnologia.webp",
    "/images/products/arena-fit-carbon/05-guia-uso-rendimiento.webp"
  ]'::jsonb,
  protein_value = NULL,
  protein_percent = NULL,
  main_protein = NULL,
  protein_subtitle = NULL,
  gama = NULL,
  gama_detail = 'Arena Sanitaria Aglomerante con Carbón Activado · Máximo Control de Olor · 10 kg',
  animal_percent = NULL,
  animal_percent_detail = NULL,
  life_stage = 'todas_etapas',
  target_stage_label = 'Hogares con Varios Gatos o Uso Intenso · 10 kg',
  benefits = '[
    "Carbón activado de alta potencia: atrapa y neutraliza los malos olores con mayor fuerza, llevando el control de olores un paso más allá.",
    "Base aglomerante firme: forma terrones compactos que se retiran enteros sin desarmarse, manteniendo el resto de la caja siempre limpia.",
    "Fácil de limpiar y menor desperdicio: solo retiras el terrón y rellenas con arena nueva, alargando la duración de cada saco.",
    "Formato grande de 10 kg: mayor rendimiento diario, especialmente pensado para hogares con varios gatos o cajas sanitarias muy usadas.",
    "100% natural con granulado higiénico Fit Fórmula: suave con las patitas y cómodo de transportar gracias a su asa integrada."
  ]'::jsonb,
  ingredients = '[
    "Carbón Activado (Máximo Control de Olor)",
    "Base Mineral Aglomerante 100% Natural",
    "Terrones Firmes Fáciles de Retirar",
    "Menor Desperdicio Diario",
    "Formato Rendidor 10 kg (Ideal Varios Gatos)"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Tecnología', 'Carbón Activado',
    'Tipo', 'Aglomerante (terrones firmes)',
    'Control de Olor', 'Máximo control de olor',
    'Limpieza', 'Retiro entero, menos desperdicio',
    'Ideal para', 'Varios gatos / Cajas muy usadas',
    'Formato', '10 kg (con asa)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost'
  )),
  updated_at = now()
WHERE id = 'PROD-01';
