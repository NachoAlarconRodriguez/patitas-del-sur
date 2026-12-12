-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: FIT SNACK COSTILLITAS DE CORDERO (400 GR)
-- Actualiza la variante existente: PROD-39 (400 gr)
-- Fuente: Ficha oficial Fit Fórmula Snack Costillitas de Cordero (Drag Pharma Chile · 40% Proteína)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Fit',
  name = 'Fit Snack Costillitas de Cordero',
  tagline = 'Snack natural de costillitas masticables envueltas en carne de cordero 100% natural para perros sobre 3 meses. Sabroso y nutritivo (40% proteína mín., máx. 7% grasa), ideal como premio diario que entretiene y apoya el cuidado dental en bolsa rendidora de 400 g.',
  category = 'Snacks Naturales',
  badge = 'Cordero 100% Natural · 40% Prot.',
  image = '/images/products/fit-snack-costillitas-cordero/01-estudio-principal.webp',
  images = '[
    "/images/products/fit-snack-costillitas-cordero/01-estudio-principal.webp",
    "/images/products/fit-snack-costillitas-cordero/02-lifestyle-costillitas-cordero.webp",
    "/images/products/fit-snack-costillitas-cordero/03-beneficios-clave.webp",
    "/images/products/fit-snack-costillitas-cordero/04-ingredientes-nutricion.webp",
    "/images/products/fit-snack-costillitas-cordero/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 40,
  protein_percent = '40%',
  main_protein = 'Cordero',
  protein_subtitle = 'Cordero 100% Natural y Cuero Bovino (40% Proteína mín.)',
  gama = 'low',
  gama_detail = 'Snack Natural Masticable · Cordero 100% Natural · Formato Zip 400 g',
  animal_percent = NULL,
  animal_percent_detail = 'Carne de cordero 100% natural y cuero bovino como primeros ingredientes',
  life_stage = 'todas_etapas',
  target_stage_label = 'Perros sobre 3 Meses (Todas las Razas)',
  benefits = '[
    "Cordero 100% natural sabroso y nutritivo: elaborado con carne de cordero como primer ingrediente, aportando mínimo 40% de proteína cruda y máximo 7% de grasa.",
    "Ayuda al cuidado dental: su centro de cuero bovino con forma de costillita estimula la masticación, ayudando a limpiar los dientes, reducir el sarro y fortalecer encías.",
    "Entretenimiento saludable y alta palatabilidad: mantiene entretenido a tu perro con un premio irresistible ideal para recompensar o regalonearlo todos los días.",
    "Apto para perros sobre 3 meses de todos los tamaños: receta equilibrada y controlada en calorías para complementar su dieta diaria.",
    "Formato familiar rendidor de 400 g con cierre zip: conserva las costillitas aromáticas y frescas por más tiempo."
  ]'::jsonb,
  ingredients = '[
    "Carne de cordero",
    "Cuero bovino",
    "Arroz",
    "Almidón de maíz",
    "Sorbitol",
    "Glicerina",
    "Sal"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '40,0% mín.',
    'Grasa Cruda', '7,0% máx.',
    'Fibra Cruda', '2,0% máx.',
    'Humedad', '18,0% máx.',
    'Cenizas', '5,0% máx.',
    'Edad Mínima', 'Perros sobre 3 meses',
    'Formato', 'Bolsa 400 g con cierre zip',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto de Fit Fórmula Snack Costillitas de Cordero: carne de cordero 100% natural #1, cuero bovino dental y arroz digestible.",
      "stickers": [
        "Cordero 100% Natural",
        "40% Proteína Mín.",
        "Máx. 7% Grasa",
        "Cuidado Dental"
      ],
      "wedges": [
        {
          "name": "Carne de Cordero",
          "pill": "40% Proteína #1",
          "desc": "Carne de cordero 100% natural como ingrediente principal que envuelve cada costillita con sabor intenso y nutritivo.",
          "img": "/images/bowl/ing-cordero.webp"
        },
        {
          "name": "Cuero Bovino",
          "pill": "Cuidado Dental",
          "desc": "Centro masticable firme que prolonga el entretenimiento y favorece la limpieza mecánica de dientes y encías.",
          "img": "/images/bowl/ing-vacuno.webp"
        },
        {
          "name": "Arroz",
          "pill": "Suave Digestión",
          "desc": "Cereal noble de alta tolerancia digestiva que complementa la estructura del snack.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Almidón de Maíz",
          "pill": "Textura Firme",
          "desc": "Aporta cohesión natural entre la carne de cordero y la costillita masticable.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Sorbitol",
          "pill": "Palatabilidad",
          "desc": "Humectante que mantiene la cobertura de cordero tierna, sabrosa y agradable al morder.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Glicerina",
          "pill": "Frescura Activa",
          "desc": "Ayuda a conservar la humedad equilibrada (máx. 18%) para mantener el snack fresco en su bolsa zip de 400 g.",
          "img": "/images/bowl/ing-grasa-pollo.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Ración diaria máxima recomendada (Premio complementario · Perros +3 meses)",
      "stageLabel": "Perros sobre 3 Meses (Todas las Razas)",
      "stageBadge": "🦴 Snack Natural · 400 g (40% Prot.)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 10, 18, 30],
      "note": "Instrucciones oficiales Fit Fórmula Snack Costillitas de Cordero (Drag Pharma). Premio complementario: no reemplaza el alimento completo diario. Supervisa siempre su consumo, mantén agua fresca disponible y desecha el sobre absorbente de humedad del envase.",
      "rows": [
        {
          "id": "fit-scc-1",
          "min": 0,
          "max": 4.5,
          "label": "De 2,5 a 4,5 kg",
          "maint": "1 Snack / día"
        },
        {
          "id": "fit-scc-2",
          "min": 4.51,
          "max": 11.5,
          "label": "De 4,5 a 11,5 kg",
          "maint": "2 Snacks / día"
        },
        {
          "id": "fit-scc-3",
          "min": 11.51,
          "max": 22.5,
          "label": "De 11,5 a 22,5 kg",
          "maint": "3 Snacks / día"
        },
        {
          "id": "fit-scc-4",
          "min": 22.51,
          "max": 999,
          "label": "De 22,5 kg o más",
          "maint": "4 Snacks / día"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-39';
