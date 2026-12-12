-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: FIT SNACK ESPIRAL SALMÓN (400 GR)
-- Actualiza la variante existente: PROD-40 (400 gr)
-- Fuente: Ficha oficial Fit Fórmula Snack Espiral de Salmón (Drag Pharma Chile · 40% Proteína · Máx. 2% Grasa)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Fit',
  name = 'Fit Snack Espiral Salmón',
  tagline = 'Snack natural en espiral elaborado con carne de salmón 100% natural para perros sobre 3 meses. Fuente de Omega 3, alto en proteínas (40% mín.) y ultra bajo en grasa (2% máx.), ideal como premio o recompensa diaria en formato familiar de 400 g.',
  category = 'Snacks Naturales',
  badge = 'Salmón 100% Natural · Omega 3',
  image = '/images/products/fit-snack-espiral-salmon/01-estudio-principal.webp',
  images = '[
    "/images/products/fit-snack-espiral-salmon/01-estudio-principal.webp",
    "/images/products/fit-snack-espiral-salmon/02-lifestyle-espiral-salmon.webp",
    "/images/products/fit-snack-espiral-salmon/03-beneficios-clave.webp",
    "/images/products/fit-snack-espiral-salmon/04-ingredientes-nutricion.webp",
    "/images/products/fit-snack-espiral-salmon/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 40,
  protein_percent = '40%',
  main_protein = 'Salmón',
  protein_subtitle = 'Salmón 100% Natural Fuente de Omega 3 (40% Proteína mín.)',
  gama = 'free',
  gama_detail = 'Snack Natural en Espiral · Salmón 100% Natural · Ultra Bajo en Grasa (2% máx.) · 400 g',
  animal_percent = NULL,
  animal_percent_detail = 'Carne de salmón 100% natural como primer ingrediente',
  life_stage = 'todas_etapas',
  target_stage_label = 'Perros sobre 3 Meses (Todas las Razas)',
  benefits = '[
    "Salmón 100% natural alto en proteínas (40% mín.) y ultra bajo en grasa (2% máx.): premio liviano, sabroso y nutritivo que cuida el peso diario.",
    "Fuente natural de Omega 3: los aceites naturales del salmón ayudan a mantener una piel saludable y un pelaje más brillante.",
    "Ideal como premio, entrenamiento o cariño diario: su práctico tamaño en espiral permite premiar varias veces al día sin excederse.",
    "Alta palatabilidad irresistible para perros sobre 3 meses de todas las razas y tamaños.",
    "Formato familiar rendidor de 400 g con cierre zip: mantiene los espirales frescos, aromáticos y listos para disfrutar."
  ]'::jsonb,
  ingredients = '[
    "Carne de salmón",
    "Almidón",
    "Sorbitol",
    "Glicerol",
    "Sal"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '40,0% mín.',
    'Grasa Cruda', '2,0% máx.',
    'Fibra Cruda', '1,0% máx.',
    'Humedad', '18,0% máx.',
    'Cenizas', '5,0% máx.',
    'Aporte Destacado', 'Fuente de Omega 3',
    'Edad Mínima', 'Perros sobre 3 meses',
    'Formato', 'Bolsa 400 g con cierre zip',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Receta simple y limpia de Fit Fórmula Snack Espiral de Salmón: carne de salmón 100% natural #1 rica en Omega 3 con solo 2% de grasa máxima.",
      "stickers": [
        "Salmón 100% Natural",
        "40% Proteína Mín.",
        "Solo 2% Grasa Máx.",
        "Fuente de Omega 3"
      ],
      "wedges": [
        {
          "name": "Carne de Salmón",
          "pill": "40% Proteína #1",
          "desc": "Carne de salmón 100% natural como ingrediente principal, fuente de proteína magra y sabor marino irresistible.",
          "img": "/images/bowl/ing-salmon.webp"
        },
        {
          "name": "Almidón",
          "pill": "Forma en Espiral",
          "desc": "Da consistencia y forma estriada a cada espiral para una masticación entretenida y limpia.",
          "img": "/images/bowl/ing-papa.webp"
        },
        {
          "name": "Sorbitol",
          "pill": "Textura Suave",
          "desc": "Humectante que conserva los espirales tiernos y fáciles de masticar para perros de todos los tamaños.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Glicerol",
          "pill": "Frescura Activa",
          "desc": "Mantiene la humedad controlada (máx. 18%) para preservar la frescura en la bolsa zip de 400 g.",
          "img": "/images/bowl/ing-grasa-pollo.webp"
        },
        {
          "name": "Sal",
          "pill": "Balance & Sabor",
          "desc": "Realza el sabor natural del salmón y apoya la estabilidad del snack.",
          "img": "/images/bowl/ing-minerales.webp"
        },
        {
          "name": "Omega 3 del Salmón",
          "pill": "Piel & Pelaje",
          "desc": "Aporte natural marino de ácidos grasos esenciales que contribuye al brillo del pelaje y bienestar diario.",
          "img": "/images/bowl/ing-aceite-omega.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Ración diaria máxima recomendada (Premio complementario · Perros +3 meses)",
      "stageLabel": "Perros sobre 3 Meses (Todas las Razas)",
      "stageBadge": "🐟 Snack Natural · 400 g (40% Prot. · 2% Grasa)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 10, 18, 30],
      "note": "Instrucciones oficiales Fit Fórmula Snack Espiral de Salmón (Drag Pharma). Premio complementario: no reemplaza el alimento completo diario. Supervisa siempre su consumo, mantén agua fresca disponible y desecha el sobre absorbente de humedad del envase.",
      "rows": [
        {
          "id": "fit-ses-1",
          "min": 0,
          "max": 4.5,
          "label": "De 2,5 a 4,5 kg",
          "maint": "3 Snacks / día"
        },
        {
          "id": "fit-ses-2",
          "min": 4.51,
          "max": 11.5,
          "label": "De 4,5 a 11,5 kg",
          "maint": "6 Snacks / día"
        },
        {
          "id": "fit-ses-3",
          "min": 11.51,
          "max": 22.5,
          "label": "De 11,5 a 22,5 kg",
          "maint": "9 Snacks / día"
        },
        {
          "id": "fit-ses-4",
          "min": 22.51,
          "max": 999,
          "label": "De 22,5 kg o más",
          "maint": "12 Snacks / día"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-40';
