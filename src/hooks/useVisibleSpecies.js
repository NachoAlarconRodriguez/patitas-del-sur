import { useState, useEffect, useMemo } from 'react';
import { fetchProductsFromSupabase, getCachedProducts } from '../services/productsService';
import { getHiddenProductIdentifiers, isProductHidden } from '../utils/productVisibility';
import { getVisiblePublicSpecies } from '../config/speciesConfig';

/**
 * Hook reactivo que calcula las especies públicamente visibles según el stock real en Supabase.
 * - Perros y Gatos siempre están visibles (publicMode: 'always').
 * - Conejos, Peces y Aves de Corral se activan automáticamente apenas exista >= 1 producto activo con stock > 0.
 */
export function useVisibleSpecies() {
  const [products, setProducts] = useState(() => getCachedProducts() || []);
  const [hiddenProducts, setHiddenProducts] = useState(() => getHiddenProductIdentifiers());

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        const data = await fetchProductsFromSupabase({ allowMockFallback: false });
        if (isMounted && Array.isArray(data)) {
          setProducts(data);
        }
      } catch {
        // Mantener caché actual ante errores temporales de red
      }
    };

    load();

    const handleRefresh = () => {
      setHiddenProducts(getHiddenProductIdentifiers());
      load();
    };

    window.addEventListener('patitas_products_updated', handleRefresh);
    window.addEventListener('storage', handleRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('patitas_products_updated', handleRefresh);
      window.removeEventListener('storage', handleRefresh);
    };
  }, []);

  const visibleSpecies = useMemo(() => {
    const nonHidden = (products || []).filter((p) => !isProductHidden(p, hiddenProducts));
    return getVisiblePublicSpecies(nonHidden);
  }, [products, hiddenProducts]);

  return visibleSpecies;
}
