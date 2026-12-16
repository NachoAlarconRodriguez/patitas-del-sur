-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: BARKER SNACK LONG LASTING PATAS DE POLLO (20 UN)
-- Actualiza la variante existente: PROD-43 (20 un · ~234 g)
-- Fuente: Ficha oficial Barker Long Lasting Snacks 100% Patas de Pollo (Grupo Albar · 49% Proteína · 394 kcal/100 g)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Barker',
  name = 'Barker Snack Long Lasting Patas de Pollo',
  tagline = 'Premio masticable 100% natural de larga duración elaborado con un solo ingrediente: patas de pollo deshidratadas sin aditivos ni conservantes. Alto en proteínas (49% mín.), fuente natural de calcio y minerales (19%), ideal para higiene bucal y entretenimiento prolongado en envase de 20 unidades.',
  category = 'Snacks Naturales',
  badge = '100% Patas de Pollo · 20 un',
  image = '/images/products/barker-patas-pollo/01-estudio-principal.webp',
  images = '[
    "/images/products/barker-patas-pollo/01-estudio-principal.webp",
    "/images/products/barker-patas-pollo/02-lifestyle-patas-pollo.webp",
    "/images/products/barker-patas-pollo/03-beneficios-clave.webp",
    "/images/products/barker-patas-pollo/04-ingredientes-nutricion.webp",
    "/images/products/barker-patas-pollo/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 49,
  protein_percent = '49%',
  main_protein = 'Pollo',
  protein_subtitle = '100% Patas de Pollo Deshidratadas · Un Solo Ingrediente (49% Proteína mín.)',
  gama = 'free',
  gama_detail = '100% Natural · Un Solo Ingrediente · Sin Aditivos ni Conservantes · 20 Unidades (~234 g)',
  animal_percent = 100,
  animal_percent_detail = '100% patas de pollo deshidratadas (monoproteico puro sin preservantes ni colorantes)',
  life_stage = 'todas_etapas',
  target_stage_label = 'Razas Mini/Peq. +12 meses · Medianas/Grandes +6 meses',
  benefits = '[
    "100% naturales de un solo ingrediente: elaboradas únicamente con patas de pollo deshidratadas, sin aditivos, colorantes ni conservantes artificiales.",
    "Entretenimiento prolongado e higiene bucal: su textura crocante de dureza media mantiene a tu perro ocupado mientras ayuda a limpiar los dientes y reducir la acumulación de sarro.",
    "Alto aporte proteico (49% mín.) y energético (394 kcal/100 g): apoya el desarrollo y mantenimiento muscular junto a un 18% de grasa natural.",
    "Fuente natural de calcio y minerales esenciales (19% cenizas): contribuye a fortalecer huesos, dientes y articulaciones de forma natural.",
    "Salud digestiva y larga conservación: incluye 4% de fibra natural y solo 5% de humedad máxima, manteniéndose frescas y fáciles de almacenar en su bolsa zip de 20 unidades.",
    "Apto para distintas razas: recomendado para razas mini y pequeñas (hasta 5 kg) desde los 12 meses y para razas medianas y grandes desde los 6 meses."
  ]'::jsonb,
  ingredients = '[
    "100% Patas de pollo deshidratadas"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Total', '49% mín.',
    'Grasa Cruda', '18,0% mín.',
    'Fibra Cruda', '4,0% máx.',
    'Humedad', '5,0% máx.',
    'Cenizas (Minerales)', '19% aprox.',
    'Carbohidratos', '5% máx.',
    'Energía', '394 kcal / 100 g mín.',
    'Nivel de Dureza', 'Media (Larga duración)',
    'Formato', 'Bolsa zip 20 unidades (~234 g)',
    'Edad Recomendada', 'Mini/Peq. (≤5 kg): +12 meses · Med./Grandes: +6 meses',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Pureza total en Barker Long Lasting: 100% patas de pollo deshidratadas de un solo ingrediente, sin químicos ni preservantes, concentrando proteína, calcio y colágeno natural.",
      "stickers": [
        "100% Patas de Pollo",
        "49% Proteína Mín.",
        "Calcio y Cuidado Dental",
        "Solo 5% Humedad"
      ],
      "wedges": [
        {
          "name": "Patas de Pollo (100%)",
          "pill": "Ingrediente Único",
          "desc": "Patas de pollo enteras cuidadosamente deshidratadas sin aditivos ni conservantes para un premio puro y seguro.",
          "img": "/images/bowl/ing-patas-pollo.webp"
        },
        {
          "name": "Proteína Natural (49%)",
          "pill": "Desarrollo Muscular",
          "desc": "Alta concentración natural de proteína animal (49% mín.) que apoya la masa muscular y la vitalidad diaria.",
          "img": "/images/bowl/ing-pollo.webp"
        },
        {
          "name": "Calcio y Minerales (19%)",
          "pill": "Huesos y Dientes",
          "desc": "Aporte natural de calcio y minerales esenciales provenientes de la propia estructura ósea deshidratada.",
          "img": "/images/bowl/ing-minerales.webp"
        },
        {
          "name": "Cartílago y Colágeno",
          "pill": "Masticación Dental",
          "desc": "Tejido conectivo natural que aporta textura de dureza media para limpiar dientes y apoyar el bienestar articular.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Energía Natural (18% Grasa)",
          "pill": "394 kcal / 100 g",
          "desc": "Aporte energético natural ideal para premiar a perros activos con una palatabilidad irresistible.",
          "img": "/images/bowl/ing-grasa-pollo.webp"
        },
        {
          "name": "Deshidratación Lenta",
          "pill": "5% Humedad Máx.",
          "desc": "Secado natural controlado que conserva el crocante y prolonga la frescura de las 20 unidades sin conservantes.",
          "img": "/images/bowl/ing-patas-pollo.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Consumo diario recomendado (Premio complementario · Máx. 10% ración diaria)",
      "stageLabel": "Razas Mini/Peq. +12m · Medianas/Grandes +6m",
      "stageBadge": "🐾 Snack 100% Natural · 20 un (394 kcal/100 g)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 12, 22, 35],
      "note": "No es un alimento completo, dar como premio bajo supervisión y mantener abundante agua fresca disponible. Se recomienda de 1 a 2 unidades diarias (base perro mediano) sin superar el 10% de la ración diaria. Mini/Pequeñas (≤5 kg) desde 12 meses; Medianas/Grandes desde 6 meses.",
      "rows": [
        {
          "id": "barker-pp-1",
          "min": 0,
          "max": 5,
          "label": "Hasta 5 kg (Mini / Pequeña · +12 meses)",
          "maint": "½ a 1 unidad / día"
        },
        {
          "id": "barker-pp-2",
          "min": 5.01,
          "max": 25,
          "label": "5 a 25 kg (Raza Mediana · +6 meses)",
          "maint": "1 a 2 unidades / día"
        },
        {
          "id": "barker-pp-3",
          "min": 25.01,
          "max": 999,
          "label": "Más de 25 kg (Raza Grande · +6 meses)",
          "maint": "2 unidades / día (máx. 10% ración)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-43';
