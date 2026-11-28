-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: TOW PINE FOREST ADULTO VENADO (12,2 KG)
-- Actualiza la variante existente: PROD-31 (12,2 kg)
-- Fuente: Ficha oficial Taste of the Wild Pine Forest Canine Recipe (Venado & Legumbres · 3.600 kcal/kg)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'TOW',
  name = 'TOW Pine Forest Adulto Venado',
  tagline = 'Alimento completo Grain Free para perros de todas las razas, edades y tamaños con carne de venado como primer ingrediente y harina de cordero, legumbres nobles (garbanzos, guisantes y lentejas), DHA, Omega 3 y 6, antioxidantes de frutos rojos y probióticos vivos (3.600 kcal/kg).',
  category = 'Alimento Seco',
  badge = 'Grain Free · Venado & Cordero',
  image = '/images/products/tow-pine-forest/01-estudio-principal.webp',
  images = '[
    "/images/products/tow-pine-forest/01-estudio-principal.webp",
    "/images/products/tow-pine-forest/02-lifestyle-pine-forest.webp",
    "/images/products/tow-pine-forest/03-beneficios-clave.webp",
    "/images/products/tow-pine-forest/04-ingredientes-nutricion.webp",
    "/images/products/tow-pine-forest/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 28,
  protein_percent = '28%',
  main_protein = 'Venado',
  protein_subtitle = 'Carne de Venado #1 y Harina de Cordero (28% Proteína mín.)',
  gama = 'free',
  gama_detail = '100% Grain Free · Sin Cereales ni Gluten · Con Legumbres Nobles · 12,2 kg',
  animal_percent = NULL,
  animal_percent_detail = 'Carne de venado como primer ingrediente + harina de cordero, pescado de mar y huevo',
  life_stage = 'todas_etapas',
  target_stage_label = 'Perros de Todas las Razas, Edades y Tamaños',
  benefits = '[
    "Sin cereales ni gluten (100% Grain Free): altamente digestible e ideal para perros con intolerancias alimentarias o alergias a los cereales.",
    "Carne de venado y cordero de alta aceptación: carne magra de sabor intenso que aporta proteínas valiosas (28% mín.) y perfil óptimo de aminoácidos junto a garbanzos y lentejas.",
    "Digestión saludable y defensas fuertes: raíz de achicoria seca (inulina prebiótica), extracto de Yucca schidigera y 1.000.000 UFC/lb de probióticos vivos específicos para el equilibrio intestinal.",
    "Piel sana y pelaje brillante: mezcla equilibrada de ácidos grasos Omega-6 (2,8% mín.), Omega-3 (0,3% mín.) y aceite de salmón fuente natural de DHA (0,05% mín.).",
    "Alto poder antioxidante y salud ocular: arándanos, frambuesas, tomates (licopeno y betacaroteno) y huevo con luteína y zeaxantina para proteger las células y la visión.",
    "Receta limpia y segura: sin despojos, sin subproductos vegetales ni animales, sin potenciadores artificiales del sabor y elaborada con agua purificada por ósmosis inversa."
  ]'::jsonb,
  ingredients = '[
    "Carne de venado",
    "Harina de cordero",
    "Garbanzos",
    "Guisantes",
    "Lentejas",
    "Harina de guisantes",
    "Levadura seca",
    "Producto de huevo",
    "Aceite de canola (conservado con tocoferoles mixtos)",
    "Pulpa de tomate",
    "Aroma natural",
    "Harina de pescado de mar",
    "Aceite de salmón (fuente de DHA)",
    "Sal",
    "DL-metionina",
    "Cloruro de colina",
    "Taurina",
    "Raíz de achicoria seca",
    "Tomates",
    "Arándanos",
    "Frambuesas",
    "Extracto de yuca schidigera",
    "Producto de fermentación de Lactobacillus plantarum seco",
    "Producto de fermentación de Bacillus subtilis seco",
    "Producto de fermentación de Lactobacillus acidophilus seco",
    "Producto de fermentación de Enterococcus faecium seco",
    "Producto de fermentación de Bifidobacterium animalis seco",
    "Suplemento de vitamina E",
    "Proteinato de hierro",
    "Proteinato de zinc",
    "Proteinato de cobre",
    "Sulfato ferroso",
    "Sulfato de zinc",
    "Sulfato de manganeso",
    "Sulfato de cobre",
    "Yoduro de potasio",
    "Mononitrato de tiamina",
    "Proteinato de manganeso",
    "Ácido ascórbico",
    "Suplemento de vitamina A",
    "Biotina",
    "Niacina",
    "Pantotenato de calcio",
    "Selenito de sodio",
    "Clorhidrato de piridoxina",
    "Suplemento de vitamina B12",
    "Riboflavina",
    "Suplemento de vitamina D3",
    "Ácido fólico"
  ]'::jsonb,
  guaranteed_analysis = jsonb_strip_nulls(jsonb_build_object(
    'Proteína Cruda', '28,0% mín.',
    'Grasa Cruda', '15,0% mín.',
    'Fibra Cruda', '4,5% máx.',
    'Humedad', '10,0% máx.',
    'Energía Metabolizable', '3.600 kcal/kg',
    'DHA', '0,05% mín.',
    'Ácidos Grasos Omega-6', '2,8% mín.',
    'Ácidos Grasos Omega-3', '0,3% mín.',
    'Zinc', '150 mg/kg mín.',
    'Selenio', '0,3 mg/kg mín.',
    'Vitamina E', '150 UI/kg mín.',
    'Microorganismos Probióticos', '1.000.000 UFC/lb mín.',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto de Taste of the Wild Pine Forest: carne magra de venado #1, harina de cordero y legumbres nobles 100% libres de cereales.",
      "stickers": [
        "100% Grain Free",
        "Venado #1 + Cordero",
        "28% Proteína · 15% Grasa",
        "1M UFC/lb Probióticos"
      ],
      "wedges": [
        {
          "name": "Carne de Venado",
          "pill": "Proteína Magra #1",
          "desc": "Carne magra de venado como primer ingrediente con sabor intenso, alta aceptación y proteína novel ideal para sensibilidades alimentarias.",
          "img": "/images/bowl/ing-venado.webp"
        },
        {
          "name": "Harina de Cordero",
          "pill": "Aminoácidos Clave",
          "desc": "Fuente concentrada de proteína animal altamente digestible que complementa al venado para una musculatura fuerte.",
          "img": "/images/bowl/ing-cordero.webp"
        },
        {
          "name": "Garbanzos",
          "pill": "Energía Sin Grano",
          "desc": "Legumbre noble libre de gluten rica en aminoácidos, fibra y energía sostenida sin picos glucémicos.",
          "img": "/images/bowl/ing-garbanzos.webp"
        },
        {
          "name": "Guisantes",
          "pill": "Fibra & Vitaminas",
          "desc": "Aportan proteína vegetal complementaria, fibra digestiva y micronutrientes naturales en una dieta 100% libre de cereales.",
          "img": "/images/bowl/ing-arvejas.webp"
        },
        {
          "name": "Lentejas",
          "pill": "Bajo Índice Glucémico",
          "desc": "Carbohidrato complejo de lenta liberación que favorece la saciedad, el tránsito intestinal y el balance nutricional diario.",
          "img": "/images/bowl/ing-lentejas.webp"
        },
        {
          "name": "Harina de Guisantes",
          "pill": "Digestibilidad Óptima",
          "desc": "Refuerza la estructura de la croqueta sin cereales ni gluten, acompañando a los probióticos vivos y prebióticos de achicoria.",
          "img": "/images/bowl/ing-harina-guisantes.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupLabel": "Consumo diario en gramos · Perro Adulto (Ver tabla completa de cachorros en galería)",
      "stageLabel": "Todas las Etapas (Tabla Adulto + Cachorros en Galería)",
      "stageBadge": "🐶 Grain Free · 12,2 kg (3.600 kcal/kg)",
      "weightPrompt": "Ingresa el Peso de tu Perro",
      "quickWeights": [5, 15, 25, 40],
      "note": "Guía oficial Taste of the Wild Pine Forest (3.600 kcal/kg). Valores mostrados para perros adultos en mantención; para cachorros (6 sem. a 12 meses) consulta la tabla completa en la imagen 5 de la galería. Mantén siempre agua fresca disponible.",
      "rows": [
        {
          "id": "tow-pf-1",
          "min": 0,
          "max": 2.25,
          "label": "1 a 2,25 kg",
          "maint": "33 a 50 g / día"
        },
        {
          "id": "tow-pf-2",
          "min": 2.26,
          "max": 4.5,
          "label": "2,25 a 4,5 kg",
          "maint": "50 a 100 g / día"
        },
        {
          "id": "tow-pf-3",
          "min": 4.51,
          "max": 9,
          "label": "4,5 a 9 kg",
          "maint": "100 a 150 g / día"
        },
        {
          "id": "tow-pf-4",
          "min": 9.01,
          "max": 13.5,
          "label": "9 a 13,5 kg",
          "maint": "150 a 200 g / día"
        },
        {
          "id": "tow-pf-5",
          "min": 13.51,
          "max": 18,
          "label": "13,5 a 18 kg",
          "maint": "200 a 233 g / día"
        },
        {
          "id": "tow-pf-6",
          "min": 18.01,
          "max": 27,
          "label": "18 a 27 kg",
          "maint": "233 a 325 g / día"
        },
        {
          "id": "tow-pf-7",
          "min": 27.01,
          "max": 36,
          "label": "27 a 36 kg",
          "maint": "325 a 375 g / día"
        },
        {
          "id": "tow-pf-8",
          "min": 36.01,
          "max": 45,
          "label": "36 a 45 kg",
          "maint": "375 a 450 g / día"
        },
        {
          "id": "tow-pf-9",
          "min": 45.01,
          "max": 57,
          "label": "45 a 57 kg",
          "maint": "450 a 525 g / día"
        },
        {
          "id": "tow-pf-10",
          "min": 57.01,
          "max": 68,
          "label": "57 a 68 kg",
          "maint": "525 a 600 g / día"
        },
        {
          "id": "tow-pf-11",
          "min": 68.01,
          "max": 999,
          "label": "68 a 79 kg",
          "maint": "600 a 666 g / día"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-31';
