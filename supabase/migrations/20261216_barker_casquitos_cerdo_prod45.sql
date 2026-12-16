-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: BARKER LONG LASTING CASQUITOS DE CERDO (30 UN)
-- Actualiza la variante existente: PROD-45 (30 un · ~165 g)
-- Fuente: Ficha oficial Barker Long Lasting Snacks 100% Casquitos de Cerdo (Grupo Albar · 73,5% Proteína · 1% Grasa · 360 kcal/100 g)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Barker',
  name = 'Barker Long Lasting Casquitos de Cerdo',
  tagline = 'Premio masticable 100% natural de larga duración y alta dureza elaborado con un solo ingrediente: casquitos de cerdo deshidratados sin químicos ni preservantes. Altísimo en proteínas (73,5% mín.) y ultra bajo en grasa (1% mín.), ideal para higiene dental, calma y soporte articular en envase rendidor de 30 unidades.',
  category = 'Snacks Naturales',
  badge = '100% Casquitos Cerdo · 30 un',
  image = '/images/products/barker-casquitos-cerdo/01-estudio-principal.webp',
  images = '[
    "/images/products/barker-casquitos-cerdo/01-estudio-principal.webp",
    "/images/products/barker-casquitos-cerdo/02-lifestyle-casquitos-cerdo.webp",
    "/images/products/barker-casquitos-cerdo/03-beneficios-clave.webp",
    "/images/products/barker-casquitos-cerdo/04-ingredientes-nutricion.webp",
    "/images/products/barker-casquitos-cerdo/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 74,
  protein_percent = '73,5%',
  main_protein = 'Cerdo',
  protein_subtitle = '100% Casquitos de Cerdo Deshidratados · Bajo en Grasa (73,5% Proteína mín.)',
  gama = 'free',
  gama_detail = '100% Natural · Un Solo Ingrediente · Bajo en Grasa (1%) · Alta Dureza · 30 Unidades (~165 g)',
  animal_percent = 100,
  animal_percent_detail = '100% casquitos de cerdo deshidratados (monoproteico puro sin aditivos ni preservantes)',
  life_stage = 'todas_etapas',
  target_stage_label = 'Razas Mini/Peq. +12 meses · Medianas/Grandes +6 meses',
  benefits = '[
    "100% naturales de un solo ingrediente: elaborados exclusivamente con casquitos de cerdo deshidratados, sin químicos, colorantes ni conservantes artificiales.",
    "Altísimo en proteínas (73,5% mín.) y ultra bajo en grasa (1% mín.): premio magro y nutritivo (360 kcal/100 g) apto incluso para perros que controlan su ingesta calórica.",
    "Alta dureza para entretenimiento prolongado: mantiene a tu perro ocupado, estimulado mentalmente y libre de estrés o conductas destructivas por más tiempo.",
    "Higiene dental y mandíbula fuerte: la masticación prolongada actúa como limpieza mecánica natural que ayuda a reducir el sarro y fortalecer encías y mandíbula.",
    "Fuente natural de glucosamina y condroitina: contribuye al cuidado articular y bienestar general en un envase zip muy rendidor de 30 unidades (8% humedad máx.).",
    "Apto para distintas razas: recomendado para razas mini y pequeñas (hasta 5 kg) desde los 12 meses y para razas medianas y grandes desde los 6 meses."
  ]'::jsonb,
  ingredients = '[
    "100% Casquitos de cerdo deshidratados"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Total', '73,5% mín.',
    'Grasa Cruda', '1,0% mín.',
    'Fibra Cruda', '2,0% máx.',
    'Humedad', '8,0% máx.',
    'Carbohidratos', '16,4% máx.',
    'Energía', '360 kcal / 100 g mín.',
    'Nivel de Dureza', 'Alta (Extra larga duración)',
    'Formato', 'Bolsa zip 30 unidades (~165 g)',
    'Edad Recomendada', 'Mini/Peq. (≤5 kg): +12 meses · Med./Grandes: +6 meses',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Pureza total en Barker Long Lasting: 100% casquitos de cerdo deshidratados de un solo ingrediente, altísimos en proteína (73,5%), ultra bajos en grasa (1%) y de alta dureza dental.",
      "stickers": [
        "100% Casquitos Cerdo",
        "73,5% Proteína Mín.",
        "Solo 1% Grasa",
        "Alta Dureza Dental"
      ],
      "wedges": [
        {
          "name": "Casquitos de Cerdo (100%)",
          "pill": "Ingrediente Único",
          "desc": "Casquitos de cerdo enteros deshidratados de forma 100% natural, sin químicos, colorantes ni conservantes.",
          "img": "/images/bowl/ing-casquitos-cerdo.webp"
        },
        {
          "name": "Proteína Pura (73,5%)",
          "pill": "Alto Valor Proteico",
          "desc": "Excepcional concentración natural de proteína animal (73,5% mín.) en un bocado limpio y magro.",
          "img": "/images/bowl/ing-cerdo.webp"
        },
        {
          "name": "Ultra Bajo en Grasa (1%)",
          "pill": "Liviano · 360 kcal",
          "desc": "Con solo 1% de grasa mínima, es ideal para premiar con frecuencia incluso en perros con control de peso.",
          "img": "/images/bowl/ing-minerales.webp"
        },
        {
          "name": "Glucosamina y Condroitina",
          "pill": "Soporte Articular",
          "desc": "Compuestos presentes naturalmente en el tejido del casquito que apoyan la salud articular diaria.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Textura de Alta Dureza",
          "pill": "Dental & Antiestrés",
          "desc": "Prolonga el tiempo de masticación para reducir el sarro, fortalecer la mandíbula y calmar la ansiedad.",
          "img": "/images/bowl/ing-casquitos-cerdo.webp"
        },
        {
          "name": "Deshidratación Natural",
          "pill": "8% Humedad · 30 un",
          "desc": "Secado controlado que preserva el crocante y la frescura de las 30 unidades en su envase zip resellable.",
          "img": "/images/bowl/ing-cerdo.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Consumo diario recomendado (Premio complementario · Máx. 10% ración diaria)",
      "stageLabel": "Razas Mini/Peq. +12m · Medianas/Grandes +6m",
      "stageBadge": "🐾 Snack 100% Natural · 30 un (360 kcal/100 g)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 12, 22, 35],
      "note": "No es un alimento completo, dar como premio bajo supervisión y mantener abundante agua fresca disponible. Se recomienda de 1 a 2 unidades diarias (base perro mediano) sin superar el 10% de la ración diaria. Mini/Pequeñas (≤5 kg) desde 12 meses; Medianas/Grandes desde 6 meses.",
      "rows": [
        {
          "id": "barker-cc-1",
          "min": 0,
          "max": 5,
          "label": "Hasta 5 kg (Mini / Pequeña · +12 meses)",
          "maint": "1 unidad / día (máx. 10% ración)"
        },
        {
          "id": "barker-cc-2",
          "min": 5.01,
          "max": 25,
          "label": "5 a 25 kg (Raza Mediana · +6 meses)",
          "maint": "1 a 2 unidades / día"
        },
        {
          "id": "barker-cc-3",
          "min": 25.01,
          "max": 999,
          "label": "Más de 25 kg (Raza Grande · +6 meses)",
          "maint": "2 unidades / día (máx. 10% ración)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-45';
