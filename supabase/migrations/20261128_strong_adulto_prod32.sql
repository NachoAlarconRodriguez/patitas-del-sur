-- =========================================================================
-- ACTUALIZACIÓN DE FICHA TÉCNICA COMPLETA: STRONG ADULTO 25 KG (PROD-32)
-- Fuente: Etiqueta oficial Strong Adulto Equilibrio Natural (Alimentos Concentrados Cisternas · LENAA RM01-003N)
-- Ejecutar en Supabase SQL Editor (mantiene weights, precio, stock y _shipping_unit_cost)
-- =========================================================================

UPDATE public.products
SET
  pet_type = 'perros',
  brand = 'Strong',
  name = 'Strong Adulto',
  tagline = 'Alimento completo y equilibrado para perros adultos formulado excediendo los requerimientos AAFCO: 24% proteína mínima con harina de carne y pescado, Omega 3 y 6 con EPA y DHA, zinc y selenio orgánicos, levadura, betaglucanos, zeolita, yucca y quillay.',
  category = 'Alimento Seco',
  badge = 'Equilibrio Natural · 24% Proteína',
  image = '/images/products/strong-adulto/01-estudio-principal.webp',
  images = '[
    "/images/products/strong-adulto/01-estudio-principal.webp",
    "/images/products/strong-adulto/02-lifestyle-strong-adulto.webp",
    "/images/products/strong-adulto/03-beneficios-clave.webp",
    "/images/products/strong-adulto/04-ingredientes-nutricion.webp",
    "/images/products/strong-adulto/05-guia-racion-diaria.webp"
  ]'::jsonb,
  protein_value = 24,
  protein_percent = '24%',
  main_protein = 'Carne y Pescado',
  protein_subtitle = 'Harina de Carne (Aves, Bovinos y Porcinos) + Harina de Pescado',
  gama = 'with',
  gama_detail = 'Equilibrio Natural · Excede Requerimientos AAFCO · Formato Rendidor 25 kg',
  animal_percent = NULL,
  animal_percent_detail = 'Formulado con harina de carne (aves, bovinos y porcinos) y harina de pescado · Hecho en Chile',
  life_stage = 'adulto',
  target_stage_label = 'Perros Adultos (Todas las Razas)',
  benefits = '[
    "Formulado excediendo requerimientos AAFCO para perros adultos: 24% de proteína cruda mínima, 9% grasa cruda mínima, calcio (1%) y fósforo (0,8%) para una nutrición diaria equilibrada.",
    "Piel sana, pelaje brillante y cojinetes protegidos: combinación de Omega 3 y 6 con zinc orgánico para cuidar la dermis y las almohadillas plantares.",
    "DHA y EPA marinos (aceite y harina de pescado): apoyan la integridad fisiológica del sistema nervioso central y entregan un efecto antiinflamatorio natural.",
    "Defensas activas y musculatura fuerte: levadura de cerveza, betaglucanos, mananos (MOS), minerales quelados y selenio orgánico que protege la membrana celular y la fibra muscular.",
    "Fecas más duras y con menos olor: triple acción digestiva con zeolita, extracto de Yucca schidigera y Quillaja saponaria.",
    "Formato ultra rendidor de 25 kg fabricado en Chile por Alimentos Concentrados Cisternas (Registro Oficial LENAA RM01-003N)."
  ]'::jsonb,
  ingredients = '[
    "Maíz grano molido",
    "Harina de carne (aves, bovinos y porcinos)",
    "Arroz grano molido",
    "Sub productos del maíz",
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
    'Proteína Cruda', '24% mín.',
    'Grasa Cruda', '9% mín.',
    'Fibra Cruda', '4% máx.',
    'Calcio', '1% mín.',
    'Fósforo', '0,8% mín.',
    'Humedad', '10% máx.',
    'Omega 3 y 6', 'Con EPA y DHA',
    'Minerales', 'Quelados + Zinc y Selenio Org.',
    'Control Olor', 'Zeolita + Yucca + Quillay',
    'Defensas', 'Levadura + Betaglucanos + MOS',
    '_shipping_unit_cost', guaranteed_analysis->'_shipping_unit_cost',
    '_bowl_config', '{
      "subtitle": "Los primeros 6 ingredientes reales en el orden exacto del saco Strong Adulto 25 kg: energía de cereales chilenos, harina de carne, arroz, harina de pescado con DHA/EPA y salvado de arroz.",
      "stickers": [
        "Omega 3 y 6 · EPA/DHA",
        "Zinc y Selenio Orgánico",
        "Zeolita + Yucca + Quillay",
        "Excede AAFCO · 25 kg"
      ],
      "wedges": [
        {
          "name": "Maíz grano molido",
          "pill": "Energía Diaria",
          "desc": "Cereal molido de alta disponibilidad energética para acompañar la actividad física diaria de perros adultos.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Harina de carne",
          "pill": "24% Proteína Mín.",
          "desc": "Mezcla de carnes de aves, bovinos y porcinos que entrega aminoácidos esenciales para mantener la masa muscular.",
          "img": "/images/bowl/ing-vacuno.webp"
        },
        {
          "name": "Arroz grano molido",
          "pill": "Fácil Digestión",
          "desc": "Carbohidrato noble de alta tolerancia gastrointestinal que aporta energía limpia y contribuye a deposiciones consistentes.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        },
        {
          "name": "Subproductos del maíz",
          "pill": "Energía & Fibra",
          "desc": "Complementa el aporte calórico y de fibra dietaria junto a los cereales principales de la fórmula.",
          "img": "/images/bowl/ing-maiz.webp"
        },
        {
          "name": "Harina de pescado",
          "pill": "DHA & EPA Naturales",
          "desc": "Fuente marina de proteína y ácidos grasos Omega-3 (EPA y DHA) que cuidan el sistema nervioso, la piel y el pelaje.",
          "img": "/images/bowl/ing-pescado-blanco.webp"
        },
        {
          "name": "Salvado de arroz",
          "pill": "Fibra & Vitaminas B",
          "desc": "Aporta fibra vegetal natural y vitaminas del complejo B, trabajando junto a zeolita, yucca y quillay para heces más firmes.",
          "img": "/images/bowl/ing-arroz-avena.webp"
        }
      ]
    }'::jsonb,
    '_feeding_guide', '{
      "type": "weight_only",
      "cupGrams": 120,
      "cupLabel": "1 taza ≈ 120 g aprox. · Cantidades orientadoras según actividad",
      "stageLabel": "Perro Adulto (Todas las Razas)",
      "stageBadge": "🐶 Adulto · Hasta +45 kg",
      "weightPrompt": "Ingresa el Peso de tu Perro Adulto",
      "quickWeights": [8, 15, 25, 40],
      "note": "Programa de Alimentación oficial Strong Adulto (1 taza = 120 g aprox.). Las cantidades recomendadas son orientadoras y fluctúan dependiendo de la actividad física de tu mascota. Mantén agua fresca siempre disponible.",
      "rows": [
        {
          "id": "strong-ad-1",
          "min": 0,
          "max": 5,
          "label": "Hasta 5 kg",
          "maint": "90 g / día (1 taza)"
        },
        {
          "id": "strong-ad-2",
          "min": 5.01,
          "max": 10,
          "label": "De 5 a 10 kg",
          "maint": "90 a 180 g / día (1 a 2 tazas)"
        },
        {
          "id": "strong-ad-3",
          "min": 10.01,
          "max": 20,
          "label": "De 10 a 20 kg",
          "maint": "180 a 360 g / día (2 a 3 tazas)"
        },
        {
          "id": "strong-ad-4",
          "min": 20.01,
          "max": 30,
          "label": "De 20 a 30 kg",
          "maint": "360 a 540 g / día (3 a 5 tazas)"
        },
        {
          "id": "strong-ad-5",
          "min": 30.01,
          "max": 45,
          "label": "De 30 a 45 kg",
          "maint": "540 a 810 g / día (5 a 7 tazas)"
        },
        {
          "id": "strong-ad-6",
          "min": 45.01,
          "max": 999,
          "label": "Más de 45 kg",
          "maint": "810 g o más / día (7 o más tazas)"
        }
      ]
    }'::jsonb
  )),
  updated_at = now()
WHERE id = 'PROD-32';
