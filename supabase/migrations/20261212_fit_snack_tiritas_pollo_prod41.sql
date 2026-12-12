-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: FIT SNACK TIRITAS DE POLLO (400 GR)
-- Actualiza la variante existente: PROD-41 (400 gr)
-- Fuente: Ficha oficial Fit Fórmula Snack Tiritas de Pollo Deshidratado (Drag Pharma Chile · 50% Proteína)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Fit',
  name = 'Fit Snack Tiritas de Pollo',
  tagline = 'Snack natural de tiritas de pollo 100% deshidratado para perros sobre 3 meses. Alto en proteínas (50% mín.) y bajo en grasa (5% máx.), ideal como premio de entrenamiento, entretenimiento diario y apoyo al cuidado dental en bolsa rendidora de 400 g.',
  category = 'Snacks Naturales',
  badge = 'Pollo 100% Natural · 50% Prot.',
  image = '/images/products/fit-snack-tiritas-pollo/01-estudio-principal.webp',
  images = '[
    "/images/products/fit-snack-tiritas-pollo/01-estudio-principal.webp",
    "/images/products/fit-snack-tiritas-pollo/02-lifestyle-tiritas-pollo.webp",
    "/images/products/fit-snack-tiritas-pollo/03-beneficios-clave.webp",
    "/images/products/fit-snack-tiritas-pollo/04-ingredientes-nutricion.webp",
    "/images/products/fit-snack-tiritas-pollo/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 50,
  protein_percent = '50%',
  main_protein = 'Pollo',
  protein_subtitle = 'Pollo 100% Natural Deshidratado (50% Proteína mín.)',
  gama = 'free',
  gama_detail = 'Snack Natural Deshidratado · Pollo 100% Natural · Formato Zip 400 g',
  animal_percent = NULL,
  animal_percent_detail = 'Carne de pollo 100% natural deshidratado como primer ingrediente',
  life_stage = 'todas_etapas',
  target_stage_label = 'Perros sobre 3 Meses (Todas las Razas)',
  benefits = '[
    "Pollo 100% natural alto en proteínas (50% mín.) y bajo en grasa (5% máx.): premio magro y nutritivo elaborado con carne de pollo deshidratado como primer ingrediente.",
    "Cuidado dental natural: su textura firme y masticable entretiene a tu perro mientras ayuda a reducir la acumulación de sarro y fortalecer sus encías.",
    "Ideal como premio y entrenamiento positivo: alta palatabilidad irresistible para recompensar buenos comportamientos o regalonearlo todos los días.",
    "Apto para perros sobre 3 meses de todas las razas: fácil de trozar en porciones más pequeñas para perros mini o cachorros.",
    "Formato familiar rendidor de 400 g con cierre zip: conserva las tiritas frescas, aromáticas y tiernas por mucho más tiempo."
  ]'::jsonb,
  ingredients = '[
    "Carne de pollo",
    "Almidón de maíz",
    "Sorbitol",
    "Glicerina",
    "Sal"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '50,0% mín.',
    'Grasa Cruda', '5,0% máx.',
    'Fibra Cruda', '3,0% máx.',
    'Humedad', '18,0% máx.',
    'Cenizas', '5,0% máx.',
    'Edad Mínima', 'Perros sobre 3 meses',
    'Formato', 'Bolsa 400 g con cierre zip',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Receta simple y honesta de Fit Fórmula Snack Tiritas de Pollo: carne de pollo 100% natural deshidratado (50% proteína) con textura firme para el cuidado dental.",
      "stickers": [
        "Pollo 100% Natural",
        "50% Proteína Mín.",
        "Máx. 5% Grasa",
        "Cuidado Dental"
      ],
      "wedges": [
        {
          "name": "Carne de Pollo",
          "pill": "50% Proteína #1",
          "desc": "Carne de pollo 100% natural como ingrediente principal, aportando proteína magra de alta palatabilidad.",
          "img": "/images/bowl/ing-pollo.webp"
        },
        {
          "name": "Almidón de Maíz",
          "pill": "Textura Dental",
          "desc": "Brinda estructura y firmeza a cada tirita para prolongar la masticación y apoyar la limpieza dental.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Sorbitol",
          "pill": "Suavidad Natural",
          "desc": "Humectante que preserva la textura flexible y apetecible del snack sin endurecerse en exceso.",
          "img": "/images/bowl/ing-caldo-gelatina.webp"
        },
        {
          "name": "Glicerina",
          "pill": "Frescura Activa",
          "desc": "Mantiene la humedad equilibrada (máx. 18%) para conservar las tiritas tiernas y fáciles de trozar.",
          "img": "/images/bowl/ing-grasa-pollo.webp"
        },
        {
          "name": "Sal",
          "pill": "Balance & Conservación",
          "desc": "Realza el sabor natural del pollo y contribuye a la estabilidad del producto en su envase zip de 400 g.",
          "img": "/images/bowl/ing-minerales.webp"
        },
        {
          "name": "Deshidratado Suave",
          "pill": "Máx. 5% Grasa",
          "desc": "Proceso de deshidratación controlada que concentra el sabor real del pollo manteniendo un premio liviano.",
          "img": "/images/bowl/ing-pollo.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Ración diaria máxima recomendada (Premio complementario · Perros +3 meses)",
      "stageLabel": "Perros sobre 3 Meses (Todas las Razas)",
      "stageBadge": "🦴 Snack Natural · 400 g (50% Prot.)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [4, 10, 18, 30],
      "note": "Instrucciones oficiales Fit Fórmula Snack Tiritas de Pollo (Drag Pharma). Premio complementario: no reemplaza el alimento completo diario. Supervisa siempre su consumo, mantén agua fresca disponible y desecha el sobre absorbente de humedad del envase.",
      "rows": [
        {
          "id": "fit-stp-1",
          "min": 0,
          "max": 4.5,
          "label": "De 2,5 a 4,5 kg",
          "maint": "1 Snack / día"
        },
        {
          "id": "fit-stp-2",
          "min": 4.51,
          "max": 11.5,
          "label": "De 4,5 a 11,5 kg",
          "maint": "2 Snacks / día"
        },
        {
          "id": "fit-stp-3",
          "min": 11.51,
          "max": 22.5,
          "label": "De 11,5 a 22,5 kg",
          "maint": "3 Snacks / día"
        },
        {
          "id": "fit-stp-4",
          "min": 22.51,
          "max": 999,
          "label": "De 22,5 kg o más",
          "maint": "4 Snacks / día"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-41';
