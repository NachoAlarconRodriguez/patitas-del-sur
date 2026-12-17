import React, { useMemo } from 'react';
import PetCatalogView from './PetCatalogView';
import ModernPetLoadingSpinner from '../components/ModernPetLoadingSpinner';
import { getSpeciesConfig } from '../config/speciesConfig';
import { SPECIES_FAQS_MAP, GENERAL_FAQS } from '../data/faqData';

/**
 * Vista unificada y escalable para nuevas especies (Conejos, Peces, Aves de Corral, etc.)
 * construida sobre PetCatalogView y speciesConfig.js.
 */
export default function SpeciesCatalogView({ speciesId, onSelectProduct, onAddToCart }) {
  const species = getSpeciesConfig(speciesId, null);

  const config = useMemo(() => {
    if (!species) return null;
    const speciesFaqs = SPECIES_FAQS_MAP[species.id] || [];
    return {
      petType: species.id,
      publicMode: species.publicMode,
      realtimeChannel: `products-realtime-${species.id}`,
      fallbackBrandGroup: `Nutrición para ${species.label}`,
      fallbackBrandTagline: `Selección Patitas del Sur para ${species.label}`,
      emptyMessage: `No encontramos productos para ${species.label.toLowerCase()} con los filtros seleccionados`,
      srTitle: `${species.seo.title} con Despacho en Frutillar`,
      seo: {
        title: species.seo.title,
        description: species.seo.description,
        canonical: species.route,
        ogImage: species.ogImage,
        keywords: species.seo.keywords,
        breadcrumbName: species.seo.breadcrumbName,
        faqs: [...speciesFaqs, ...GENERAL_FAQS.slice(0, 2)],
      },
      hero: species.hero,
      faq: species.faq,
      matchWeightFallback: (weightFilter, weights) => {
        if (weightFilter === 'snacks' && weights.some((w) => w.includes('g') && !w.includes('kg'))) return true;
        if (weightFilter === 'standard' && weights.some((w) => w.includes('1 kg') || w.includes('2 kg') || w.includes('3 kg') || w.includes('500 g'))) return true;
        if (weightFilter === 'bulk' && weights.some((w) => w.includes('5 kg') || w.includes('10 kg') || w.includes('15 kg') || w.includes('20 kg') || w.includes('25 kg'))) return true;
        return false;
      },
    };
  }, [species]);

  const SpinnerForSpecies = useMemo(() => {
    const id = species?.id || 'both';
    return function SpeciesSpinner({ showSkeletons = true }) {
      return <ModernPetLoadingSpinner petType={id} showSkeletons={showSkeletons} />;
    };
  }, [species?.id]);

  if (!config) return null;

  return (
    <PetCatalogView
      config={config}
      LoadingSpinner={SpinnerForSpecies}
      onSelectProduct={onSelectProduct}
      onAddToCart={onAddToCart}
    />
  );
}
