-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: ACANA CLASSIC POULTRY (9,7 KG)
-- Actualiza la variante existente: PROD-42 (9,7 kg)
-- Fuente: Ficha oficial ACANA Classics Prairie Poultry Recipe (Canadá · 50% Animal / 50% Avena, Frutas y Verduras · 3.493 kcal/kg)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Acana',
  name = 'Acana Classic Poultry',
  tagline = 'Alimento Biológicamente Apropiado elaborado en Canadá con 50% ingredientes animales premium (pollo y pavo criados en libertad, menudillos WholePrey y huevos frescos de corral) y avena cortada de bajo índice glucémico. Ideal para perros de todas las razas y etapas de vida (3.493 kcal/kg).',
  category = 'Alimento Seco',
  badge = '50% Aves WholePrey · Canadá',
  image = '/images/products/acana-classics-prairie-poultry/01-estudio-principal.webp',
  images = '[
    "/images/products/acana-classics-prairie-poultry/01-estudio-principal.webp",
    "/images/products/acana-classics-prairie-poultry/02-lifestyle-prairie-poultry.webp",
    "/images/products/acana-classics-prairie-poultry/03-beneficios-clave.webp",
    "/images/products/acana-classics-prairie-poultry/04-ingredientes-nutricion.webp",
    "/images/products/acana-classics-prairie-poultry/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 29,
  protein_percent = '29%',
  main_protein = 'Pollo y Pavo',
  protein_subtitle = '50% Ingredientes Animales · Pollo, Pavo y Huevos de Corral (29% Proteína mín.)',
  gama = 'low',
  gama_detail = 'Low Grain Noble · Avena Cortada de Bajo Índice Glucémico · Sin Preservantes Artificiales · 9,7 kg',
  animal_percent = 50,
  animal_percent_detail = '50% Ingredientes Animales Premium (pollo deshidratado, pollo y pavo frescos, menudillos WholePrey y huevos de corral) + 50% avena, frutas y verduras frescas',
  life_stage = 'todas_etapas',
  target_stage_label = 'Perros de Todas las Razas y Etapas de Vida',
  benefits = '[
    "50% ingredientes animales premium (Biologically Appropriate): abundante proteína de alto valor biológico (29% mín.) procedente de pollo y pavo criados en libertad y huevos frescos de granja.",
    "Proporciones WholePrey (Presa Entera): incluye carne fresca, menudillos nutritivos (hígado, corazón y riñón) y huevos enteros para entregar nutrientes biodisponibles de forma natural.",
    "Carbohidratos limitados con avena de bajo índice glucémico: avena cortada (23%) como única fuente cereal para favorecer niveles estables de azúcar en sangre y reducir la acumulación de grasa.",
    "Piel sana, pelaje brillante y soporte articular: aceite de arenque (3%) rico en Omega-3 (0,5%), Omega-6 (2,6%), EPA y DHA, junto a glucosamina (1.200 mg/kg) y condroitina (900 mg/kg).",
    "Plus de vitaminas, minerales y antioxidantes naturales: verduras, frutas frescas (calabaza, zanahorias, espinacas, manzanas Red Delicious, peras Bartlett y arándanos) y botánicos seleccionados.",
    "Fresco, local y sin preservantes artificiales: elaborado en las galardonadas cocinas NorthStar de Champion Petfoods en Canadá, conservado naturalmente con Vitamina E."
  ]'::jsonb,
  ingredients = '[
    "Pollo deshidratado (25%)",
    "Avena cortada (23%)",
    "Pollo fresco (5%)",
    "Menudillos de pollo frescos (hígado, corazón, riñón) (5%)",
    "Lentejas rojas",
    "Guisantes verdes enteros",
    "Lentejas verdes",
    "Pavo fresco (4%)",
    "Huevo entero fresco (4%)",
    "Grasa de pollo (4%)",
    "Garbanzos enteros",
    "Guisantes amarillos enteros",
    "Avena entera",
    "Aceite de arenque (3%)",
    "Alfalfa curada al sol",
    "Fibra de lentejas",
    "Alga marrón",
    "Calabacín fresco",
    "Calabaza butternut squash",
    "Chirivías frescas",
    "Hojas de col rizada",
    "Espinacas frescas",
    "Zanahorias frescas",
    "Manzanas frescas Red Delicious",
    "Peras Bartlett frescas",
    "Hígado de pollo liofilizado (0,1%)",
    "Sal",
    "Arándanos",
    "Arándanos agrios",
    "Raíz de achicoria",
    "Cúrcuma",
    "Cardo mariano",
    "Raíz de bardana",
    "Lavanda",
    "Raíz de malvavisco",
    "Fruto de rosa",
    "Aditivos nutricionales: Vitaminas A, D3, E, B5, Colina y Zinc (conservado naturalmente con Vitamina E)"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '29% mín.',
    'Grasa Cruda', '17% mín.',
    'Fibra Cruda', '5% máx.',
    'Cenizas Crudas', '7,5% máx.',
    'Humedad', '12% máx.',
    'Calcio', '1,3% mín.',
    'Fósforo', '1,1% mín.',
    'Ácidos Grasos Omega-6', '2,6% mín.',
    'Ácidos Grasos Omega-3', '0,5% mín.',
    'DHA / EPA', '0,1% / 0,1% mín.',
    'Glucosamina', '1.200 mg/kg mín.',
    'Condroitina', '900 mg/kg mín.',
    'Energía Metabolizable', '3.493 kcal/kg (419 kcal/taza 120 g)',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto de ACANA Classics Prairie Poultry: pollo de corral y menudillos WholePrey combinados con avena de bajo índice glucémico y legumbres enteras.",
      "stickers": [
        "50% Aves & WholePrey",
        "Avena Cortada 23%",
        "29% Proteína · 17% Grasa",
        "Hecho en Canadá"
      ],
      "wedges": [
        {
          "name": "Pollo Deshidratado (25%)",
          "pill": "Proteína #1",
          "desc": "Fuente concentrada de proteína animal magra y aminoácidos esenciales para desarrollar y mantener una musculatura firme.",
          "img": "/images/bowl/ing-pollo.webp"
        },
        {
          "name": "Avena Cortada (23%)",
          "pill": "Bajo Índice Glucémico",
          "desc": "Único cereal de la receta: libera energía gradualmente para estabilizar la glucosa en sangre y favorecer una digestión sana.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Pollo Fresco (5%)",
          "pill": "Carne Fresca",
          "desc": "Pollo canadiense criado en libertad entregado fresco diariamente en las cocinas NorthStar para máxima palatabilidad y frescura.",
          "img": "/images/bowl/ing-pollo.webp"
        },
        {
          "name": "Menudillos Frescos (5%)",
          "pill": "Nutrición WholePrey",
          "desc": "Hígado, corazón y riñón de pollo frescos en proporciones de Presa Entera que aportan vitaminas, hierro y minerales biodisponibles.",
          "img": "/images/bowl/ing-menudillos.webp"
        },
        {
          "name": "Lentejas Rojas",
          "pill": "Fibra Prebiótica",
          "desc": "Legumbre entera de lenta absorción que aporta fibra soluble, minerales esenciales y soporte digestivo natural.",
          "img": "/images/bowl/ing-lentejas.webp"
        },
        {
          "name": "Guisantes Verdes Enteros",
          "pill": "Carbohidratos Nobles",
          "desc": "Fuente vegetal rica en fitonutrientes, vitaminas y fibra natural que complementa el perfil nutricional equilibrado 50/50.",
          "img": "/images/bowl/ing-arvejas.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupGrams": 120,
      "cupLabel": "1 taza medidora tradicional (250 ml) = 120 g (419 kcal)",
      "stageLabel": "Perros Adultos (Actividad Normal vs. Reducida)",
      "stageBadge": "🐶 ACANA Classics · 9,7 kg (3.493 kcal/kg)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [5, 10, 20, 30],
      "note": "Guía oficial de alimentación ACANA Classics Prairie Poultry para perros adultos (1 taza de 250 ml = 120 g · 419 kcal). Divide la ración diaria en 2 comidas, ajusta según edad y actividad, y mantén siempre agua fresca disponible.",
      "rows": [
        {
          "id": "acana-pp-1",
          "min": 0,
          "max": 3.5,
          "label": "2 kg",
          "maint": "40 g normal (⅓ taza) · 30 g reducida (¼ taza)"
        },
        {
          "id": "acana-pp-2",
          "min": 3.51,
          "max": 7.5,
          "label": "5 kg",
          "maint": "120 g normal (1 taza) · 60 g reducida (½ taza)"
        },
        {
          "id": "acana-pp-3",
          "min": 7.51,
          "max": 15,
          "label": "10 kg",
          "maint": "180 g normal (1½ tazas) · 120 g reducida (1 taza)"
        },
        {
          "id": "acana-pp-4",
          "min": 15.01,
          "max": 25,
          "label": "20 kg",
          "maint": "280 g normal (2⅓ tazas) · 180 g reducida (1½ tazas)"
        },
        {
          "id": "acana-pp-5",
          "min": 25.01,
          "max": 35,
          "label": "30 kg",
          "maint": "390 g normal (3¼ tazas) · 240 g reducida (2 tazas)"
        },
        {
          "id": "acana-pp-6",
          "min": 35.01,
          "max": 45,
          "label": "40 kg",
          "maint": "480 g normal (4 tazas) · 320 g reducida (2⅔ tazas)"
        },
        {
          "id": "acana-pp-7",
          "min": 45.01,
          "max": 999,
          "label": "50 kg",
          "maint": "560 g normal (4⅔ tazas) · 360 g reducida (3 tazas)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-42';
