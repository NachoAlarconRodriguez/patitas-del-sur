-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: STAY HAPPY ARENA AGLUTINANTE CARBÓN (10 KG)
-- Actualiza la variante existente: PROD-38 (10 kg) y corrige category a 'Arena Sanitaria'
-- Fuente: Ficha comercial Stay Happy Arena Sanitaria Aglutinante Carbón Activado 10 kg
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'gatos',
  brand = 'Stay Happy',
  name = 'Stay Happy Arena Aglutinante Carbón',
  tagline = 'Arena sanitaria aglutinante para gatos formulada con tecnología de carbón activado para un control avanzado de olores, rápida absorción y formación de grumos firmes. Mayor higiene diaria y excelente rendimiento en saco de 10 kg, ideal para hogares con uno o más gatos y espacios interiores.',
  category = 'Arena Sanitaria',
  badge = 'Carbón Activado · Control Olor',
  image = '/images/products/stay-happy-arena-carbon/01-estudio-principal.webp',
  images = '[
    "/images/products/stay-happy-arena-carbon/01-estudio-principal.webp",
    "/images/products/stay-happy-arena-carbon/02-lifestyle-arena-carbon.webp",
    "/images/products/stay-happy-arena-carbon/03-beneficios-clave.webp",
    "/images/products/stay-happy-arena-carbon/04-composicion-tecnologia.webp",
    "/images/products/stay-happy-arena-carbon/05-guia-uso-rendimiento.webp"
  ]'::jsonb,
  protein_value = NULL,
  protein_percent = NULL,
  main_protein = NULL,
  protein_subtitle = NULL,
  gama = NULL,
  gama_detail = 'Arena Sanitaria Aglutinante · Tecnología Carbón Activado · Control Avanzado de Olores · 10 kg',
  animal_percent = NULL,
  animal_percent_detail = NULL,
  life_stage = 'todas_etapas',
  target_stage_label = 'Gatos de Todas las Edades · 10 kg',
  benefits = '[
    "Carbón activado para control avanzado de olores: neutraliza eficazmente los malos olores evitando que se dispersen en espacios interiores o zonas comunes.",
    "Alta absorción rápida: mantiene la bandeja sanitaria seca por más tiempo y ayuda a reducir humedad y proliferación de bacterias.",
    "Formación de grumos firmes: facilita la limpieza diaria retirando los desechos con rapidez y dejando el resto de la arena limpia por más tiempo.",
    "Textura amigable con las patitas: promueve una adaptación rápida incluso en gatos sensibles o exigentes con su arenero.",
    "Formato rendidor de 10 kg: excelente duración para uso prolongado en hogares con uno o varios gatos, reduciendo recambios constantes."
  ]'::jsonb,
  ingredients = '[
    "Bentonita Natural Aglutinante",
    "Tecnología de Carbón Activado",
    "Alta Absorción de Líquidos",
    "Grumos Firmes Fáciles de Retirar",
    "Control Avanzado de Olores e Higiene",
    "Textura Suave para Patas Sensibles"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Tecnología', 'Carbón activado',
    'Tipo', 'Arena sanitaria aglutinante',
    'Control de Olor', 'Avanzado (espacios interiores)',
    'Aglutinación', 'Grumos firmes de fácil retiro',
    'Capa Recomendada', '5 a 7 cm en bandeja',
    'Formato', 'Saco 10 kg (con asa)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost'
  )),
  updated_at = now()
WHERE id = 'PROD-38';
