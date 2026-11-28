-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: FIT FÓRMULA ADULTO RAZA MEDIANA Y GRANDE (20 KG)
-- Actualiza la variante existente: PROD-04 (20 kg)
-- Fuente: Ficha oficial Fit Fórmula Perro Adulto (Drag Pharma Chile · 27% Proteína · 3.340 kcal/kg)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Fit',
  name = 'Fit Fórmula Adulto Raza Mediana y Grande',
  tagline = 'Alimento completo y balanceado High Premium para perros adultos de razas medianas y grandes con 27% de proteína cruda (proteína animal como primer ingrediente), DHA y Omega 3, prebióticos MOS e inulina, Yucca schidigera, hexametafosfato de sodio, cranberries y cardo mariano.',
  category = 'Alimento Seco',
  badge = 'Adulto 20 kg · 27% Prot.',
  image = '/images/products/fit-formula-adulto-raza-mediana-grande/01-estudio-principal.webp',
  images = '[
    "/images/products/fit-formula-adulto-raza-mediana-grande/01-estudio-principal.webp",
    "/images/products/fit-formula-adulto-raza-mediana-grande/02-lifestyle-adulto-20kg.webp",
    "/images/products/fit-formula-adulto-raza-mediana-grande/03-beneficios-clave.webp",
    "/images/products/fit-formula-adulto-raza-mediana-grande/04-ingredientes-nutricion.webp",
    "/images/products/fit-formula-adulto-raza-mediana-grande/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 27,
  protein_percent = '27%',
  main_protein = 'Vacuno',
  protein_subtitle = 'Proteína animal primer ingrediente (Vacuno y Ave · 27% mín.)',
  gama = 'with',
  gama_detail = 'High Premium · Con Cereales Seleccionados (Maíz, Trigo y Arroz) · Formato 20 kg',
  animal_percent = NULL,
  animal_percent_detail = 'Proteína animal como primer ingrediente (Harina de Carne Bovino y Ave)',
  life_stage = 'adulto',
  target_stage_label = 'Perros Adultos Razas Medianas y Grandes',
  benefits = '[
    "Alto en proteínas (27% mín.): elaborado con harina de carne bovino como primer ingrediente y proteínas animales hidrolizadas de alta digestibilidad para un óptimo desarrollo muscular.",
    "Piel sana y pelaje brillante: enriquecido con aceite de pescado fuente de ácidos grasos esenciales DHA y Omega 3 junto a biotina y zinc orgánico.",
    "Optimiza la absorción de nutrientes e inmunidad: combina prebióticos MOS (manano-oligosacáridos), inulina de achicoria (550 mg/kg), nucleótidos, minerales orgánicos e inorgánicos y vitamina C.",
    "Heces firmes y con menos olor: contiene extracto de Yucca schidigera (500 mg/kg) y zeolita que mejoran la consistencia de las deposiciones y reducen su olor de manera natural.",
    "Control de sarro dental: formulado con hexametafosfato sódico para ayudar a prevenir la acumulación de sarro diario.",
    "Protección hepática y urinaria en formato rendidor de 20 kg: incluye extracto de cardo mariano (silimarina 100 mg/kg) y cranberries (100 mg/kg) con 3.340 kcal/kg."
  ]'::jsonb,
  ingredients = '[
    "Harina de Carne (Carne y Hueso Bovino)",
    "Maíz",
    "Harina de Soya",
    "Salvado de Trigo",
    "Arroz",
    "Harina de Ave (Subproductos de Aves)",
    "Gluten de Maíz",
    "Aceite de Ave",
    "Proteínas animales hidrolizadas",
    "Harina de Trigo",
    "Aceite de Soya",
    "Vitaminas (A, D3, E, C, B1, B2, B3, B5, B6, B9 y B12)",
    "Nucleótidos y Biotina",
    "Cloruro de Sodio",
    "Pared celular de levadura",
    "Aceite de Pescado",
    "Minerales Orgánicos e Inorgánicos (Zinc, Hierro, Cobre, Manganeso, Yodo y Selenio)",
    "Preservante",
    "Antioxidantes",
    "Extracto de achicoria (Fuente de Inulina 550 mg/kg)",
    "Manano Oligosacáridos (MOS)",
    "Colina",
    "Extracto de Yucca schidigera (500 mg/kg)",
    "Hexametafosfato Sódico",
    "Colorante Café",
    "Esencia de Carne",
    "Zeolita",
    "Cranberries (100 mg/kg)",
    "Extracto de cardo mariano (Fuente de Silimarina 100 mg/kg)"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '27% mín.',
    'Grasa Cruda', '8% mín.',
    'Fibra Cruda', '3% máx.',
    'Humedad', '11% máx.',
    'Energía Metabolizable', '3.340 kcal/kg',
    'Inulina (Achicoria)', '550 mg/kg',
    'Extracto de Yucca Schidigera', '500 mg/kg',
    'Cranberries', '100 mg/kg',
    'Silimarina (Cardo Mariano)', '100 mg/kg',
    'Control Sarro', 'Hexametafosfato Sódico',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto de Fit Fórmula Adulto 20 kg: proteína animal bovina #1, cereales energéticos, soya, arroz y ave de alta digestibilidad.",
      "stickers": [
        "Proteína Animal #1",
        "27% Proteína Cruda",
        "DHA · Omega 3 · MOS",
        "Control Sarro & Olor"
      ],
      "wedges": [
        {
          "name": "Harina de Carne (Bovino)",
          "pill": "27% Proteína #1",
          "desc": "Harina de carne y hueso bovino como primer ingrediente para entregar proteína de alta calidad y desarrollo muscular fuerte.",
          "img": "/images/bowl/ing-vacuno.webp"
        },
        {
          "name": "Maíz",
          "pill": "Energía Diaria",
          "desc": "Cereal energético de alta disponibilidad calórica para mantener la vitalidad diaria de perros adultos en mantención.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Harina de Soya",
          "pill": "Perfil Aminoácidos",
          "desc": "Complementa el aporte proteico y de fibra vegetal para una fórmula balanceada de 3.340 kcal/kg.",
          "img": "/images/bowl/ing-soya.webp"
        },
        {
          "name": "Salvado de Trigo",
          "pill": "Fibra Digestiva",
          "desc": "Aporta fibra dietaria que, junto a MOS, inulina y zeolita, optimiza el tránsito intestinal y la firmeza de las heces.",
          "img": "/images/bowl/ing-trigo.webp"
        },
        {
          "name": "Arroz",
          "pill": "Alta Digestibilidad",
          "desc": "Carbohidrato noble de suave absorción que maximiza el aprovechamiento diario de nutrientes.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Harina de Ave",
          "pill": "Sabor & Nutrición",
          "desc": "Harina de subproductos de aves que refuerza la palatabilidad y el aporte proteico junto al aceite de pescado con DHA y Omega 3.",
          "img": "/images/bowl/ing-pollo.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Consumo diario en gramos · Dividir en 2 comidas al día",
      "stageLabel": "Perro Adulto (Razas Medianas y Grandes)",
      "stageBadge": "🐶 Adulto · 20 kg (3.340 kcal/kg)",
      "weightPrompt": "Ingresa el Peso de tu Perro Adulto",
      "quickWeights": [10, 20, 30, 40],
      "note": "Guía oficial Fit Fórmula Adulto (3.340 kcal/kg). *Para perros de 30 kg o más, suministrar 420 g o más al día ajustando según peso y actividad física. Mantén siempre agua fresca disponible.",
      "rows": [
        {
          "id": "fit-amg-1",
          "min": 0,
          "max": 5,
          "label": "Hasta 5 kg",
          "maint": "75 a 110 g / día"
        },
        {
          "id": "fit-amg-2",
          "min": 5.01,
          "max": 15,
          "label": "De 5 a 15 kg",
          "maint": "110 a 250 g / día"
        },
        {
          "id": "fit-amg-3",
          "min": 15.01,
          "max": 30,
          "label": "De 15 a 30 kg",
          "maint": "250 a 420 g / día"
        },
        {
          "id": "fit-amg-4",
          "min": 30.01,
          "max": 999,
          "label": "De 30 kg o más",
          "maint": "420 g o más* / día"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-04';
