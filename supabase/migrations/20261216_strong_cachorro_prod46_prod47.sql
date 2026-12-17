-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: STRONG CACHORRO (10 KG Y 25 KG)
-- Actualiza ambas variantes existentes: PROD-46 (25 kg) y PROD-47 (10 kg)
-- Fuente: Ficha oficial Strong Cachorro Equilibrio Natural (Alimentos Concentrados Cisternas · 28% Proteína · 12% Grasa)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost de cada formato)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Strong',
  name = 'Strong Cachorro',
  tagline = 'Alimento premium 100% natural formulado especialmente para cachorros y madres en lactancia. Con harina de carne como primer ingrediente (28% proteína mín.), 12% grasa, Omega 3 y 6 con DHA y EPA, espirulina, prebióticos, betaglucanos, zeolitas y extracto de yucca y quillay, libre de colorantes y preservantes artificiales.',
  category = 'Alimento Seco',
  badge = 'Equilibrio Natural · 28% Proteína',
  image = '/images/products/strong-cachorro/01-estudio-principal.webp',
  images = '[
    "/images/products/strong-cachorro/01-estudio-principal.webp",
    "/images/products/strong-cachorro/02-lifestyle-strong-cachorro.webp",
    "/images/products/strong-cachorro/03-beneficios-clave.webp",
    "/images/products/strong-cachorro/04-ingredientes-nutricion.webp",
    "/images/products/strong-cachorro/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 28,
  protein_percent = '28%',
  main_protein = 'Carne y Pescado',
  protein_subtitle = 'Harina de Carne #1 + Harina de Pescado (28% Proteína mín. · 12% Grasa)',
  gama = 'with',
  gama_detail = 'Premium Natural · Sin Colorantes ni Preservantes Artificiales · Formatos 10 kg y 25 kg',
  animal_percent = NULL,
  animal_percent_detail = 'Harina de carne como primer ingrediente + harina y aceite de pescado + aceite e hidrolizado de ave · Hecho en Chile',
  life_stage = 'cachorro',
  target_stage_label = 'Cachorros (Destete a 12 meses) y Madres en Lactancia',
  benefits = '[
    "Refuerza el sistema inmune: enriquecido con espirulina, betaglucanos, mananos (MOS), levadura de cerveza y minerales funcionales para defensas fuertes en crecimiento.",
    "Apoyo al desarrollo cerebral y nervioso: aceite y harina de pescado ricos en DHA y EPA que promueven el desarrollo cognitivo, visual y neuronal del cachorro.",
    "Piel sana y pelaje brillante: aporte balanceado de ácidos grasos esenciales Omega 3 y Omega 6 junto a zinc y selenio funcionales.",
    "Desarrollo muscular equilibrado: 28% de proteína cruda mínima y 12% de grasa con harina de carne como primer ingrediente, ideal para cachorros activos y madres en lactancia.",
    "Mejor digestión y heces con menos olor: triple acción digestiva con extracto de Yucca schidigera, Quillaja saponaria, prebióticos y zeolitas.",
    "Sin colorantes ni preservantes artificiales: fórmula premium 100% natural fabricada en Chile por Alimentos Concentrados Cisternas en formatos rendidores de 10 kg y 25 kg."
  ]'::jsonb,
  ingredients = '[
    "Harina de carne",
    "Maíz de grano molido",
    "Arroz de grano molido",
    "Subproductos del maíz",
    "Harina de pescado",
    "Salvado de arroz",
    "Aceite de ave",
    "Hidrolizado de ave",
    "Levadura de cerveza",
    "Zeolitas",
    "Fibra vegetal",
    "Aceite de pescado",
    "Sal",
    "Premix de vitaminas y minerales",
    "Betaglucanos y Mananos",
    "Extracto de Yucca schidigera y Quillaja saponaria",
    "Antioxidante"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '28% mín.',
    'Grasa Cruda', '12% mín.',
    'Fibra Cruda', '3,5% máx.',
    'Calcio', '1,0% mín.',
    'Fósforo', '0,8% mín.',
    'Humedad', '10% máx.',
    'Omega 3 y 6', 'Con DHA y EPA',
    'Defensas', 'Espirulina + Betaglucanos + MOS',
    'Control Olor', 'Zeolitas + Yucca + Quillay',
    'Aditivos Artificiales', '0% Colorantes ni Preservantes',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto de Strong Cachorro: harina de carne #1, maíz y arroz molido, harina de pescado con DHA/EPA y salvado de arroz.",
      "stickers": [
        "Harina de Carne #1",
        "28% Proteína · 12% Grasa",
        "DHA, EPA & Espirulina",
        "0% Colorantes Artif."
      ],
      "wedges": [
        {
          "name": "Harina de carne",
          "pill": "28% Proteína #1",
          "desc": "Primer ingrediente de la fórmula: entrega proteína animal y aminoácidos esenciales para un desarrollo muscular equilibrado.",
          "img": "/images/bowl/ing-vacuno.webp"
        },
        {
          "name": "Maíz de grano molido",
          "pill": "Energía Crecimiento",
          "desc": "Fuente energética de alta disponibilidad para acompañar el juego, aprendizaje y gasto calórico diario del cachorro.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Arroz de grano molido",
          "pill": "Alta Digestibilidad",
          "desc": "Carbohidrato suave y altamente tolerable que cuida el estómago sensible de cachorros desde el destete.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Subproductos del maíz",
          "pill": "Energía & Fibra",
          "desc": "Complementa el perfil calórico y de fibra dietaria para sostener el ritmo de crecimiento diario.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Harina de pescado",
          "pill": "DHA, EPA & Omega 3",
          "desc": "Proteína marina rica en DHA y EPA fundamentales para el desarrollo cerebral, sistema nervioso, piel y pelaje.",
          "img": "/images/bowl/ing-pescado-blanco.webp"
        },
        {
          "name": "Salvado de arroz",
          "pill": "Fibra & Digestión",
          "desc": "Aporta fibra vegetal y vitaminas del complejo B, trabajando con zeolitas, yucca y quillay para heces más firmes y con menos olor.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupGrams": 120,
      "cupLabel": "1 taza ≈ 120 g aprox. · Dividir en 3-4 comidas (≤4m) o 2-3 comidas (4-12m)",
      "stageLabel": "Cachorros (Destete a 12 meses) y Madres en Lactancia",
      "stageBadge": "🐶 Cachorro · 28% Prot. / 12% Grasa",
      "weightPrompt": "Ingresa el Peso Actual de tu Cachorro",
      "quickWeights": [2, 5, 10, 18],
      "note": "Guía orientadora Strong Cachorro (ver detalle por tramos de edad en la imagen 5 de la galería). Durante el destete puedes humedecer las croquetas con agua tibia; para madres en lactancia ofrecer a libre demanda en 3 a 4 tomas diarias. Mantén siempre agua fresca disponible.",
      "rows": [
        {
          "id": "strong-cac-1",
          "min": 0,
          "max": 3,
          "label": "1 a 3 kg (Cachorro Mini / Pequeño)",
          "maint": "50 a 140 g / día (½ a 1¼ tazas)"
        },
        {
          "id": "strong-cac-2",
          "min": 3.01,
          "max": 5,
          "label": "3 a 5 kg (Cachorro Pequeño)",
          "maint": "105 a 220 g / día (1 a 1¾ tazas)"
        },
        {
          "id": "strong-cac-3",
          "min": 5.01,
          "max": 10,
          "label": "5 a 10 kg (Cachorro Mediano)",
          "maint": "160 a 390 g / día (1⅓ a 3¼ tazas)"
        },
        {
          "id": "strong-cac-4",
          "min": 10.01,
          "max": 20,
          "label": "10 a 20 kg (Cachorro Mediano / Grande)",
          "maint": "265 a 680 g / día (2¼ a 5⅔ tazas)"
        },
        {
          "id": "strong-cac-5",
          "min": 20.01,
          "max": 999,
          "label": "20 a 30 kg+ (Cachorro Grande / Gigante)",
          "maint": "430 a 720 g / día (3½ a 6 tazas)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id IN ('PROD-46', 'PROD-47');
