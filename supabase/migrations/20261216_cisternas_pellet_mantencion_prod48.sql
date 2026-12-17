-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: CISTERNAS PELLET MANTENCIÓN CONEJOS (1 KG)
-- Actualiza la variante existente: PROD-48 (1 kg · fraccionado desde saco original 25 kg)
-- Fuente: Ficha oficial Alimentos Concentrados Cisternas · División Conejos Mantención (cisternaspetfood.cl/conejos/)
-- Ejecutar en Supabase SQL Editor (mantiene pet_type, weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'conejos',
  brand = 'Cisternas',
  name = 'Cisternas Pellet Mantención',
  tagline = 'Alimento completo en pellets para conejos adultos en mantención (animales sin rendimiento productivo), formulado por Alimentos Concentrados Cisternas con un alto porcentaje de alfalfa para aportar fibra digestible (máx. 15%), 13% proteína mínima, vitaminas y sales minerales. Presentación de fábrica en sacos de 25 kg, disponible en formato fraccionado de 1 kg.',
  category = 'Alimento Seco',
  badge = 'Con Alfalfa · Mantención 1 kg',
  image = '/images/products/cisternas-pellet-mantencion/01-estudio-principal.webp',
  images = '[
    "/images/products/cisternas-pellet-mantencion/01-estudio-principal.webp",
    "/images/products/cisternas-pellet-mantencion/02-lifestyle-pellet-conejo.webp",
    "/images/products/cisternas-pellet-mantencion/03-beneficios-clave.webp",
    "/images/products/cisternas-pellet-mantencion/04-ingredientes-nutricion.webp",
    "/images/products/cisternas-pellet-mantencion/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 13,
  protein_percent = '13%',
  main_protein = 'Alfalfa y Vegetales',
  protein_subtitle = 'Pellet Mantención con Alfalfa (13% Proteína mín. · 15% Fibra máx.)',
  gama = 'with',
  gama_detail = 'Pellet Mantención · Base de Alfalfa · Origen Saco 25 kg Cisternas · Formato 1 kg',
  animal_percent = NULL,
  animal_percent_detail = 'Dieta 100% herbívora con porcentaje importante de alfalfa, cereales, vitaminas y minerales · Hecho en Chile',
  life_stage = 'adulto',
  target_stage_label = 'Conejos Adultos en Mantención',
  benefits = '[
    "Alto contenido de alfalfa y fibra digestible (hasta 15% fibra cruda): respeta las necesidades digestivas naturales del conejo y favorece un tránsito intestinal sano.",
    "Nutrición equilibrada para mantención (13% proteína mín. y 3% extracto etéreo): fórmula especialmente pensada para conejos adultos sin rendimiento productivo, ayudando a evitar el sobrepeso.",
    "Presentación en pellets uniformes: evita la alimentación selectiva, asegurando que tu conejo reciba todos los nutrientes esenciales en cada porción y apoyando el desgaste dental.",
    "Aporte de vitaminas y sales minerales esenciales: contribuye a mantener pelaje sano, vitalidad y defensas equilibradas en su rutina diaria.",
    "Calidad Alimentos Concentrados Cisternas (Chile): pellet proveniente de saco original de 25 kg, fraccionado fresco en cómodo formato de 1 kg para tu hogar."
  ]'::jsonb,
  ingredients = '[
    "Alfalfa seleccionada (fuente principal de fibra digestible)",
    "Cereales y subproductos de cereales",
    "Fuentes de proteína vegetal",
    "Vitaminas esenciales",
    "Sales minerales"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '13,0% mín.',
    'Extracto Etéreo (Grasa)', '3,0% mín.',
    'Fibra Cruda', '15,0% máx.',
    'Humedad', '14,0% máx.',
    'Base Forrajera', 'Alto porcentaje de Alfalfa',
    'Presentación Origen', 'Sacos de 25 kg en pellets (Cisternas)',
    'Formato de Venta', 'Bolsa fraccionada 1 kg',
    'Uso Recomendado', 'Conejos adultos en mantención (+ heno ilimitado)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Composición herbívora equilibrada de Cisternas Pellet Mantención para conejos adultos: alfalfa rica en fibra digestible, cereales, vitaminas y sales minerales en pellet compacto.",
      "stickers": [
        "Base de Alfalfa",
        "13% Proteína · 3% Grasa",
        "Hasta 15% Fibra Cruda",
        "Formato 1 kg Fresco"
      ],
      "wedges": [
        {
          "name": "Alfalfa Seleccionada",
          "pill": "Fibra Digestible",
          "desc": "Ingrediente protagonista que aporta fibra natural esencial para la motilidad intestinal y bienestar digestivo del conejo.",
          "img": "/images/bowl/ing-alfalfa-pellet.webp"
        },
        {
          "name": "Pellet Compacto",
          "pill": "Sin Selección",
          "desc": "Formato extruido en pellet uniforme que entrega una dieta homogénea en cada bocado y ayuda al desgaste dental.",
          "img": "/images/bowl/ing-alfalfa-pellet.webp"
        },
        {
          "name": "Cereales Balanceados",
          "pill": "Energía Mantención",
          "desc": "Aporte energético moderado (3% extracto etéreo) ideal para conejos adultos de compañía sin riesgo de exceso calórico.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Proteína Vegetal (13%)",
          "pill": "Mantención Adulta",
          "desc": "Nivel proteico preciso (13% mín.) para conservar masa muscular y salud general en conejos adultos.",
          "img": "/images/bowl/ing-espinaca.webp"
        },
        {
          "name": "Vitaminas Esenciales",
          "pill": "Vitalidad Diaria",
          "desc": "Complejo vitamínico que apoya el sistema inmune, la visión y el brillo natural del pelaje.",
          "img": "/images/bowl/ing-hierbas.webp"
        },
        {
          "name": "Sales Minerales",
          "pill": "Huesos y Dientes",
          "desc": "Balance mineral que acompaña la estructura ósea y dental junto al heno fresco diario.",
          "img": "/images/bowl/ing-minerales.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupGrams": 115,
      "cupLabel": "Referencia diaria: 25–30 g de pellet por kg de peso · Complementar con heno ilimitado",
      "stageLabel": "Conejos Adultos en Mantención",
      "stageBadge": "🐰 Conejos · Pellet con Alfalfa (13% Prot.)",
      "weightPrompt": "Ingresa el Peso de tu Conejo",
      "quickWeights": [1.5, 2.5, 3.5, 5],
      "note": "Guía orientadora para conejos adultos en mantención (25 a 30 g de pellet por kg de peso corporal al día, dividido en 2 tomas). El heno fresco de calidad debe representar el 70–80% de la dieta diaria a libre disposición, junto a agua fresca limpia permanente.",
      "rows": [
        {
          "id": "cisternas-con-1",
          "min": 0,
          "max": 1.5,
          "label": "1 a 1,5 kg (Conejo Mini / Enano)",
          "maint": "30 a 45 g / día (¼ a ⅓ taza)"
        },
        {
          "id": "cisternas-con-2",
          "min": 1.51,
          "max": 2.5,
          "label": "1,5 a 2,5 kg (Conejo Pequeño)",
          "maint": "45 a 75 g / día (⅓ a ⅔ taza)"
        },
        {
          "id": "cisternas-con-3",
          "min": 2.51,
          "max": 4,
          "label": "2,5 a 4 kg (Conejo Mediano)",
          "maint": "75 a 110 g / día (⅔ a 1 taza)"
        },
        {
          "id": "cisternas-con-4",
          "min": 4.01,
          "max": 999,
          "label": "4 a 5,5 kg+ (Conejo Grande)",
          "maint": "110 a 150 g / día (1 a 1¼ tazas)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-48';
