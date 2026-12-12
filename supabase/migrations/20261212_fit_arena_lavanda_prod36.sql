-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: FIT ARENA LAVANDA (10 KG)
-- Actualiza la variante existente: PROD-36 (10 kg)
-- Fuente: Ficha oficial Fit Fórmula Arena Sanitaria Aglomerante Aroma a Lavanda 10 kg (Drag Pharma / Quantum)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'gatos',
  brand = 'Fit',
  name = 'Fit Arena Lavanda',
  tagline = 'Arena sanitaria aglomerante 100% natural a base de bentonita sódica de granulación fina y 0% humedad con delicioso aroma a lavanda activado al contacto con líquidos. Aglomeración instantánea, control superior de olores, neutralización de toxinas y alto rendimiento en formato de 10 kg.',
  category = 'Arena Sanitaria',
  badge = 'Aroma Lavanda · 100% Natural',
  image = '/images/products/fit-arena-lavanda/01-estudio-principal.webp',
  images = '[
    "/images/products/fit-arena-lavanda/01-estudio-principal.webp",
    "/images/products/fit-arena-lavanda/02-lifestyle-arena-lavanda.webp",
    "/images/products/fit-arena-lavanda/03-beneficios-clave.webp",
    "/images/products/fit-arena-lavanda/04-composicion-tecnologia.webp",
    "/images/products/fit-arena-lavanda/05-guia-uso-rendimiento.webp"
  ]'::jsonb,
  protein_value = NULL,
  protein_percent = NULL,
  main_protein = NULL,
  protein_subtitle = NULL,
  gama = NULL,
  gama_detail = 'Arena Sanitaria Aglomerante · 100% Bentonita Sódica Fina · 0% Humedad · Aroma a Lavanda · 10 kg',
  animal_percent = NULL,
  animal_percent_detail = NULL,
  life_stage = 'todas_etapas',
  target_stage_label = 'Gatos de Todas las Edades · 10 kg',
  benefits = '[
    "Control superior de olores: absorbe líquidos y olores al instante, manteniendo el hogar siempre fresco y limpio.",
    "Aglomeración instantánea en bolitas firmes: absorbe tan rápido que evita humedecer los lados o el fondo de la caja, facilitando una limpieza simple sin desperdiciar arena sana.",
    "Aroma a lavanda activado al contacto: al entrar en contacto con el líquido, libera un intenso y agradable aroma a lavanda.",
    "100% bentonita sódica natural y segura: granulación fina con 0% humedad, sin agregados químicos dañinos y con capacidad de neutralizar toxinas presentes en las deposiciones.",
    "Mayor rendimiento y duración: la forma regular de sus granos absorbe más rápido usando menos cantidad de arena, haciendo el saco de 10 kg mucho más rendidor y económico."
  ]'::jsonb,
  ingredients = '[
    "100% Bentonita Sódica Natural",
    "Granulación Fina y Regular",
    "0% Humedad",
    "Aroma a Lavanda Activado al Contacto",
    "Sin Químicos Dañinos (Neutraliza Toxinas)",
    "Aglomeración Instantánea"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Composición', '100% Bentonita sódica',
    'Granulación', 'Fina y regular (0% humedad)',
    'Aroma', 'Lavanda (activado al contacto)',
    'Aglomeración', 'Instantánea (bolitas compactas)',
    'Seguridad', '100% Natural · Sin químicos',
    'Formato', '10 kg (con asa)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost'
  )),
  updated_at = now()
WHERE id = 'PROD-36';
