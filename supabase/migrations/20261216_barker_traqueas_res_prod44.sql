-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: BARKER SNACK LONG LASTING TRÁQUEAS DE RES (4 UN)
-- Actualiza la variante existente: PROD-44 (4 un · ~150 g)
-- Fuente: Ficha oficial Barker Long Lasting Snacks 100% Tráqueas de Res (Grupo Albar · 53,3% Proteína · 460 kcal/100 g)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Barker',
  name = 'Barker Snack Long Lasting Tráqueas de Res',
  tagline = 'Premio masticable 100% natural de larga duración elaborado con un solo ingrediente: tráqueas de res deshidratadas sin aditivos ni conservantes. Ricas en colágeno natural para la salud articular, piel y pelaje, con 53,3% proteína y dureza media-alta para entretener y reducir el estrés en envase de 4 unidades.',
  category = 'Snacks Naturales',
  badge = '100% Tráqueas de Res · 4 un',
  image = '/images/products/barker-traqueas-res/01-estudio-principal.webp',
  images = '[
    "/images/products/barker-traqueas-res/01-estudio-principal.webp",
    "/images/products/barker-traqueas-res/02-lifestyle-traqueas-res.webp",
    "/images/products/barker-traqueas-res/03-beneficios-clave.webp",
    "/images/products/barker-traqueas-res/04-ingredientes-nutricion.webp",
    "/images/products/barker-traqueas-res/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 53,
  protein_percent = '53,3%',
  main_protein = 'Vacuno / Res',
  protein_subtitle = '100% Tráqueas de Res Deshidratadas · Ricas en Colágeno (53,3% Proteína mín.)',
  gama = 'free',
  gama_detail = '100% Natural · Un Solo Ingrediente · Rico en Colágeno · Sin Aditivos ni Conservantes · 4 Unidades (~150 g)',
  animal_percent = 100,
  animal_percent_detail = '100% tráqueas de res deshidratadas (monoproteico puro sin preservantes ni colorantes)',
  life_stage = 'todas_etapas',
  target_stage_label = 'Razas Mini/Peq. +12 meses · Medianas/Grandes +6 meses',
  benefits = '[
    "Salud articular mejorada (alto en colágeno natural): apoya la flexibilidad y movilidad de las articulaciones, siendo ideal para perros activos o mayores.",
    "Entretenimiento prolongado y salud dental: su dureza media a alta mantiene a tu perro ocupado, estimulado mentalmente y ayuda a limpiar sus dientes durante la masticación.",
    "Reducción del estrés y la ansiedad: masticar es una actividad naturalmente calmante que canaliza el exceso de energía y ayuda a prevenir conductas destructivas.",
    "Nutrición 100% natural de un solo ingrediente: elaboradas únicamente con tráqueas de res deshidratadas, sin aditivos ni conservantes, con 53,3% proteína y 460 kcal/100 g.",
    "Piel saludable, pelaje brillante y salud digestiva: el colágeno nutre piel y manto mientras su 2,8% de fibra acompaña una digestión regular.",
    "Apto para distintas razas: recomendado para razas mini y pequeñas (hasta 5 kg) desde los 12 meses y para razas medianas y grandes desde los 6 meses."
  ]'::jsonb,
  ingredients = '[
    "100% Tráqueas de res deshidratadas"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Total', '53,3% mín.',
    'Grasa Cruda', '25,0% mín.',
    'Fibra Cruda', '2,8% máx.',
    'Humedad', '10,0% máx.',
    'Carbohidratos', '5,0% máx.',
    'Energía', '460 kcal / 100 g mín.',
    'Nivel de Dureza', 'Media a Alta (Larga duración)',
    'Formato', 'Bolsa zip 4 unidades (~150 g)',
    'Edad Recomendada', 'Mini/Peq. (≤5 kg): +12 meses · Med./Grandes: +6 meses',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Pureza total en Barker Long Lasting: 100% tráqueas de res deshidratadas de un solo ingrediente, fuente natural de colágeno articular, proteína y entretenimiento calmante.",
      "stickers": [
        "100% Tráqueas de Res",
        "Colágeno Articular",
        "53,3% Proteína Mín.",
        "Dureza Media-Alta"
      ],
      "wedges": [
        {
          "name": "Tráqueas de Res (100%)",
          "pill": "Ingrediente Único",
          "desc": "Tráqueas bovinas enteras deshidratadas lentamente sin aditivos, colorantes ni conservantes artificiales.",
          "img": "/images/bowl/ing-traqueas-res.webp"
        },
        {
          "name": "Proteína Natural (53,3%)",
          "pill": "Fuerza Muscular",
          "desc": "Alto contenido natural de proteína bovina (53,3% mín.) para apoyar una dieta equilibrada y masa muscular firme.",
          "img": "/images/bowl/ing-vacuno.webp"
        },
        {
          "name": "Colágeno Natural",
          "pill": "Salud Articular",
          "desc": "Cartílago natural rico en colágeno que promueve articulaciones flexibles, piel sana y pelaje brillante.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Energía Natural (25% Grasa)",
          "pill": "460 kcal / 100 g",
          "desc": "Aporte energético natural ideal para mantener activo y satisfecho a tu perro con alta palatabilidad.",
          "img": "/images/bowl/ing-grasa-pollo.webp"
        },
        {
          "name": "Fibra Natural (2,8%)",
          "pill": "Salud Digestiva",
          "desc": "Favorece una digestión armónica y el bienestar gastrointestinal junto a una masticación pausada.",
          "img": "/images/bowl/ing-minerales.webp"
        },
        {
          "name": "Textura Anillada Firme",
          "pill": "Antiestrés & Dental",
          "desc": "Dureza media-alta que libera el estrés, estimula la mente y ayuda a mantener los dientes limpios.",
          "img": "/images/bowl/ing-traqueas-res.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Consumo semanal recomendado (Premio complementario · Máx. 10% ración diaria)",
      "stageLabel": "Razas Mini/Peq. +12m · Medianas/Grandes +6m",
      "stageBadge": "🦴 Snack 100% Natural · 4 un (460 kcal/100 g)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 12, 22, 35],
      "note": "No es un alimento completo, dar como premio bajo supervisión y mantener abundante agua fresca disponible. Se recomienda de 2 a 3 unidades semanales (base perro mediano) sin superar el 10% de la ración diaria. Mini/Pequeñas (≤5 kg) desde 12 meses; Medianas/Grandes desde 6 meses.",
      "rows": [
        {
          "id": "barker-tr-1",
          "min": 0,
          "max": 5,
          "label": "Hasta 5 kg (Mini / Pequeña · +12 meses)",
          "maint": "1 a 2 unidades / semana"
        },
        {
          "id": "barker-tr-2",
          "min": 5.01,
          "max": 25,
          "label": "5 a 25 kg (Raza Mediana · +6 meses)",
          "maint": "2 a 3 unidades / semana"
        },
        {
          "id": "barker-tr-3",
          "min": 25.01,
          "max": 999,
          "label": "Más de 25 kg (Raza Grande · +6 meses)",
          "maint": "3 unidades / semana (máx. 10% ración)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-44';
