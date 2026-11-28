-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: STAY HAPPY ARENA AGLUTINANTE LAVANDA (10 KG)
-- Actualiza la variante existente: PROD-19 (10 kg)
-- Fuente: Ficha comercial y envase Stay Happy Arena Sanitaria Aglutinante Aroma Lavanda 10 kg
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'gatos',
  brand = 'Stay Happy',
  name = 'Stay Happy Arena Aglutinante Lavanda',
  tagline = 'Arena sanitaria aglutinante 100% bentonita granulada con aroma lavanda y carbón activo que encapsula olores y aglutina de manera instantánea. 99% libre de polvo, no tóxica, 100% natural y segura en formato de 10 kg.',
  category = 'Arena Sanitaria',
  badge = 'Aroma Lavanda · Carbón Activo',
  image = '/images/products/stay-happy-arena-lavanda/01-estudio-principal.webp',
  images = '[
    "/images/products/stay-happy-arena-lavanda/01-estudio-principal.webp",
    "/images/products/stay-happy-arena-lavanda/02-lifestyle-arena-lavanda.webp",
    "/images/products/stay-happy-arena-lavanda/03-beneficios-clave.webp",
    "/images/products/stay-happy-arena-lavanda/04-composicion-tecnologia.webp",
    "/images/products/stay-happy-arena-lavanda/05-guia-uso-rendimiento.webp"
  ]'::jsonb,
  protein_value = NULL,
  protein_percent = NULL,
  main_protein = NULL,
  protein_subtitle = NULL,
  gama = NULL,
  gama_detail = 'Arena Sanitaria Aglutinante · 100% Bentonita Natural · Formato 10 kg',
  animal_percent = NULL,
  animal_percent_detail = NULL,
  life_stage = 'todas_etapas',
  target_stage_label = 'Gatos de Todas las Edades · 10 kg',
  benefits = '[
    "Mayor control de olores: combina suave aroma lavanda y carbón activo para encapsular y eliminar malos olores manteniendo un ambiente limpio.",
    "Aglutinación instantánea: 100% bentonita granulada que forma terrones firmes y compactos fáciles de retirar sin desarmarse.",
    "99% libre de polvo: cuida las vías respiratorias de tu gato y reduce el polvo alrededor de la caja sanitaria.",
    "100% natural, no tóxica y segura: elaborada con bentonita natural apta para el uso diario en gatos de todas las edades.",
    "Formato rendidor de 10 kg con asa: fácil de transportar y almacenar, ideal para mantener la caja fresca por semanas."
  ]'::jsonb,
  ingredients = '[
    "100% Bentonita Natural Granulada",
    "Carbón Activo (Control de Olores)",
    "Aroma Lavanda",
    "99% Libre de Polvo",
    "Aglutinación Instantánea",
    "Fórmula No Tóxica y Segura"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Composición', '100% Bentonita granulada',
    'Aroma', 'Lavanda + Carbón Activo',
    'Control de Polvo', '99% Libre de polvo',
    'Aglutinación', 'Instantánea (terrones firmes)',
    'Seguridad', '100% Natural y no tóxica',
    'Formato', '10 kg (con asa)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost'
  )),
  updated_at = now()
WHERE id = 'PROD-19';
