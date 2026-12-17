import { supabase } from '../lib/supabase.js';
import { PRODUCTS } from '../data/mockData.js';
import { getSpeciesConfig, normalizeSpeciesId } from '../config/speciesConfig.js';

/**
 * Servicio de Productos con sincronización a Supabase y fallback a catálogo local
 */

/**
 * Limpia y normaliza el nombre de un ingrediente eliminando emojis (ej: 🌿, 🌱)
 * y caracteres decorativos al inicio o final.
 */
export function cleanIngredientName(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/(?:[\p{Extended_Pictographic}\u{1F1E0}-\u{1F1FF}]|\uFE0F)/gu, '')
    .replace(/^[\s•\-*,.]+/g, '')
    .trim();
}

let memoryCachedProducts = null;

/**
 * Obtiene los productos en caché de memoria o almacenamiento si ya fueron consultados previamente.
 */
export function getCachedProducts() {
  if (memoryCachedProducts && Array.isArray(memoryCachedProducts) && memoryCachedProducts.length > 0) {
    return memoryCachedProducts;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem('patitas_cached_products') || localStorage.getItem('patitas_cached_products');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          memoryCachedProducts = parsed;
          return parsed;
        }
      }
    } catch {
      // Ignorar error de deserialización
    }
  }
  return null;
}

export async function fetchProductsFromSupabase({ allowMockFallback = true } = {}) {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.warn('Supabase products fetch failed:', error.message);
      if (!allowMockFallback) {
        return getCachedProducts() || [];
      }
      return memoryCachedProducts || PRODUCTS;
    }

    if (data && data.length > 0) {
      const safeParseJson = (val, fallback = []) => {
        if (Array.isArray(val)) return val;
        if (!val) return fallback;
        if (typeof val === 'object') return val;
        try {
          const res = JSON.parse(val);
          return Array.isArray(res) ? res : [res];
        } catch {
          return typeof val === 'string' && val.trim() ? [val.trim()] : fallback;
        }
      };

      const safeParseJsonObject = (val, fallback = {}) => {
        if (typeof val === 'object' && val !== null && !Array.isArray(val)) return val;
        if (!val) return fallback;
        try {
          const res = JSON.parse(val);
          return typeof res === 'object' && res !== null && !Array.isArray(res) ? res : fallback;
        } catch {
          return fallback;
        }
      };

      // Normalizar campos JSON y propiedades para que coincidan al 100% con el frontend
      const normalized = data.map((item) => {
        const rawGa = safeParseJsonObject(item.guaranteed_analysis || item.guaranteedAnalysis, {});
        const shippingUnitCost = Number(rawGa._shipping_unit_cost ?? item.shipping_unit_cost ?? item.shippingUnitCost) || 0;
        const bowlConfig = rawGa._bowl_config || item.bowl_config || item.bowlConfig || null;
        const feedingGuide = rawGa._feeding_guide || item.feeding_guide || item.feedingGuide || null;
        const cleanGa = { ...rawGa };
        delete cleanGa._shipping_unit_cost;
        delete cleanGa._bowl_config;
        delete cleanGa._feeding_guide;

        const normalizedPetType = normalizeSpeciesId(item.pet_type || item.petType) || item.pet_type || item.petType || 'perros';
        const speciesCfg = getSpeciesConfig(normalizedPetType);
        const isCarnivoreSpecies = speciesCfg?.dietProfile === 'carnivore';
        const isNonFoodCat = /arena|sanitaria|higiene|accesorio|juguete|antiparasit|sustrato|viruta|lecho|jaula|bebedero|comedero|filtro|acuario|pecera|nido/i.test(
          String(item.category || '')
        );

        return {
          ...item,
          weights: safeParseJson(item.weights, ['10 kg']),
          images: safeParseJson(item.images, []),
          ingredients: safeParseJson(item.ingredients, []).map(cleanIngredientName).filter(Boolean),
          guaranteedAnalysis: cleanGa,
          shippingUnitCost,
          bowlConfig,
          feedingGuide,
          targetStageLabel: item.target_stage_label || item.targetStageLabel || null,
          benefits: safeParseJson(item.benefits, []),
          animalPercent: item.animal_percent !== null && item.animal_percent !== undefined && item.animal_percent !== ''
            ? (Number(item.animal_percent) || item.animal_percent)
            : (item.animalPercent ? (Number(item.animalPercent) || item.animalPercent) : null),
          animal_percent: item.animal_percent || item.animalPercent || null,
          originalPrice: item.original_price || item.originalPrice,
          petType: normalizedPetType,
          isVeterinary: item.is_veterinary ?? item.isVeterinary,
          isPaused: item.is_paused ?? item.isPaused,
          isActive: item.is_active ?? item.isActive,
          proteinValue: item.protein_value ?? item.proteinValue,
          proteinPercent: item.protein_percent ?? item.proteinPercent,
          mainProtein:
            item.main_protein ||
            item.mainProtein ||
            (isNonFoodCat || !isCarnivoreSpecies ? null : 'Pollo'),
          grainLevel:
            item.gama ||
            item.grain_level ||
            item.grainLevel ||
            (isNonFoodCat || !isCarnivoreSpecies ? null : 'free'),
          vetDetail: item.vet_detail || item.vetDetail || null,
          lifeStage: item.life_stage || item.lifeStage || 'adulto',
          unitCostNeto: item.unit_cost_neto ?? item.unitCostNeto ?? 0,
          minStock: item.min_stock ?? item.minStock ?? 5,
          barcode: item.barcode ? String(item.barcode).trim() : '',
        };
      });

      memoryCachedProducts = normalized;
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem('patitas_cached_products', JSON.stringify(normalized));
          localStorage.setItem('patitas_cached_products', JSON.stringify(normalized));
        } catch {
          // Ignorar errores de quota en almacenamiento
        }
      }

      return normalized;
    }

    if (!allowMockFallback) {
      return [];
    }
    return memoryCachedProducts || PRODUCTS;
  } catch (err) {
    console.error('Error fetching products from Supabase:', err);
    if (!allowMockFallback) {
      return getCachedProducts() || [];
    }
    return memoryCachedProducts || PRODUCTS;
  }
}

export async function updateProductInSupabase(productId, updates) {
  try {
    const payload = {};

    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined) continue;

      if (key === 'salePrice' || key === 'price') {
        payload.price = Number(value);
      } else if (key === 'unitCostNeto' || key === 'unit_cost_neto') {
        payload.unit_cost_neto = Number(value);
      } else if (key === 'minStock' || key === 'min_stock') {
        payload.min_stock = Number(value);
      } else if (key === 'stock') {
        payload.stock = Number(value);
      } else if (key === 'petType' || key === 'pet_type') {
        payload.pet_type = value;
      } else if (key === 'isPaused' || key === 'is_paused') {
        payload.is_paused = Boolean(value);
      } else if (key === 'isActive' || key === 'is_active') {
        payload.is_active = Boolean(value);
      } else if (key === 'isVeterinary' || key === 'is_veterinary') {
        payload.is_veterinary = Boolean(value);
      } else if (key === 'originalPrice' || key === 'original_price') {
        payload.original_price = value ? Number(value) : null;
      } else if (key === 'format' || key === 'weights') {
        // Map format / weights safely to weights JSON array in Supabase
        payload.weights = Array.isArray(value) ? value : [value];
      } else if (key === 'name') {
        payload.name = value;
      } else if (key === 'brand') {
        payload.brand = value;
      } else if (key === 'category') {
        payload.category = value;
      } else if (key === 'sku') {
        payload.sku = value && String(value).trim() ? String(value).trim() : null;
      } else if (key === 'barcode') {
        payload.barcode = value && String(value).trim() ? String(value).trim() : null;
      } else if (key === 'tagline' || key === 'description') {
        payload.tagline = value || null;
      } else if (key === 'badge') {
        payload.badge = value || null;
      } else if (key === 'benefits') {
        payload.benefits = Array.isArray(value) ? value : (value ? [value] : []);
      } else if (key === 'proteinValue' || key === 'protein_value') {
        payload.protein_value = value !== '' && value !== null && !isNaN(value) ? Number(value) : null;
        payload.protein_percent = value !== '' && value !== null && !isNaN(value) ? `${value}%` : null;
      } else if (key === 'mainProtein' || key === 'main_protein') {
        payload.main_protein = value || null;
      } else if (key === 'grainLevel' || key === 'grain_level' || key === 'gama') {
        payload.gama = value || 'free';
      } else if (key === 'vetDetail' || key === 'vet_detail') {
        payload.vet_detail = value || null;
      } else if (key === 'lifeStage' || key === 'life_stage') {
        payload.life_stage = value || 'adulto';
      } else if (key === 'image') {
        payload.image = value;
      } else if (key === 'images') {
        payload.images = Array.isArray(value) ? value : (value ? [value] : []);
      } else if (key === 'ingredients') {
        const raw = Array.isArray(value) ? value : (value ? [value] : []);
        payload.ingredients = raw.map(cleanIngredientName).filter(Boolean);
      } else if (key === 'guaranteedAnalysis' || key === 'guaranteed_analysis') {
        const cleanObj = (typeof value === 'object' && value !== null) ? { ...value } : {};
        const existingProd = (memoryCachedProducts || []).find((p) => p.id === productId);
        const shipCost = updates.shippingUnitCost !== undefined
          ? Number(updates.shippingUnitCost) || 0
          : updates.shipping_unit_cost !== undefined
          ? Number(updates.shipping_unit_cost) || 0
          : Number(existingProd?.shippingUnitCost) || 0;
        if (shipCost > 0) {
          cleanObj._shipping_unit_cost = shipCost;
        } else {
          delete cleanObj._shipping_unit_cost;
        }
        const bConfig = updates.bowlConfig !== undefined
          ? updates.bowlConfig
          : updates.bowl_config !== undefined
          ? updates.bowl_config
          : existingProd?.bowlConfig;
        if (bConfig && typeof bConfig === 'object') {
          cleanObj._bowl_config = bConfig;
        } else {
          delete cleanObj._bowl_config;
        }
        const fGuide = updates.feedingGuide !== undefined
          ? updates.feedingGuide
          : updates.feeding_guide !== undefined
          ? updates.feeding_guide
          : existingProd?.feedingGuide;
        if (fGuide && typeof fGuide === 'object') {
          cleanObj._feeding_guide = fGuide;
        } else {
          delete cleanObj._feeding_guide;
        }
        payload.guaranteed_analysis = cleanObj;
      } else if (key === 'shippingUnitCost' || key === 'shipping_unit_cost') {
        const shipCost = Number(value) || 0;
        const existingProd = (memoryCachedProducts || []).find((p) => p.id === productId);
        const baseGa = payload.guaranteed_analysis || (existingProd?.guaranteedAnalysis ? { ...existingProd.guaranteedAnalysis } : {});
        if (shipCost > 0) {
          baseGa._shipping_unit_cost = shipCost;
        } else {
          delete baseGa._shipping_unit_cost;
        }
        const bConfig = updates.bowlConfig !== undefined
          ? updates.bowlConfig
          : updates.bowl_config !== undefined
          ? updates.bowl_config
          : existingProd?.bowlConfig;
        if (bConfig && typeof bConfig === 'object') {
          baseGa._bowl_config = bConfig;
        }
        const fGuide = updates.feedingGuide !== undefined
          ? updates.feedingGuide
          : updates.feeding_guide !== undefined
          ? updates.feeding_guide
          : existingProd?.feedingGuide;
        if (fGuide && typeof fGuide === 'object') {
          baseGa._feeding_guide = fGuide;
        }
        payload.guaranteed_analysis = baseGa;
      } else if (key === 'bowlConfig' || key === 'bowl_config') {
        const existingProd = (memoryCachedProducts || []).find((p) => p.id === productId);
        const baseGa = payload.guaranteed_analysis || (existingProd?.guaranteedAnalysis ? { ...existingProd.guaranteedAnalysis } : {});
        const shipCost = updates.shippingUnitCost !== undefined
          ? Number(updates.shippingUnitCost) || 0
          : updates.shipping_unit_cost !== undefined
          ? Number(updates.shipping_unit_cost) || 0
          : Number(existingProd?.shippingUnitCost) || 0;
        if (shipCost > 0) {
          baseGa._shipping_unit_cost = shipCost;
        }
        const fGuide = updates.feedingGuide !== undefined
          ? updates.feedingGuide
          : updates.feeding_guide !== undefined
          ? updates.feeding_guide
          : existingProd?.feedingGuide;
        if (fGuide && typeof fGuide === 'object') {
          baseGa._feeding_guide = fGuide;
        }
        if (value && typeof value === 'object') {
          baseGa._bowl_config = value;
        } else {
          delete baseGa._bowl_config;
        }
        payload.guaranteed_analysis = baseGa;
      } else if (key === 'feedingGuide' || key === 'feeding_guide') {
        const existingProd = (memoryCachedProducts || []).find((p) => p.id === productId);
        const baseGa = payload.guaranteed_analysis || (existingProd?.guaranteedAnalysis ? { ...existingProd.guaranteedAnalysis } : {});
        const shipCost = updates.shippingUnitCost !== undefined
          ? Number(updates.shippingUnitCost) || 0
          : updates.shipping_unit_cost !== undefined
          ? Number(updates.shipping_unit_cost) || 0
          : Number(existingProd?.shippingUnitCost) || 0;
        if (shipCost > 0) {
          baseGa._shipping_unit_cost = shipCost;
        }
        const bConfig = updates.bowlConfig !== undefined
          ? updates.bowlConfig
          : updates.bowl_config !== undefined
          ? updates.bowl_config
          : existingProd?.bowlConfig;
        if (bConfig && typeof bConfig === 'object') {
          baseGa._bowl_config = bConfig;
        }
        if (value && typeof value === 'object') {
          baseGa._feeding_guide = value;
        } else {
          delete baseGa._feeding_guide;
        }
        payload.guaranteed_analysis = baseGa;
      } else if (key === 'targetStageLabel' || key === 'target_stage_label') {
        payload.target_stage_label = value || null;
      } else if (key === 'animalPercent' || key === 'animal_percent') {
        payload.animal_percent = value !== '' && value !== null && !isNaN(value) ? String(value) : (value || null);
      }
      // Note: Unknown fields like inCarousel are intentionally kept in localStorage/UI state
      // to avoid PGRST204 errors in Supabase.
    }

    payload.updated_at = new Date().toISOString();

    // 1. Intentar actualizar por id principal
    let { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', productId)
      .select();

    // Fallback defensivo si la columna barcode aún no fue migrada en Supabase
    let barcodeMigrationMissing = false;
    if (error && (error.code === '42703' || String(error.message || '').includes('barcode')) && 'barcode' in payload) {
      barcodeMigrationMissing = true;
      const fallbackPayload = { ...payload };
      delete fallbackPayload.barcode;
      const retryNoBarcode = await supabase
        .from('products')
        .update(fallbackPayload)
        .eq('id', productId)
        .select();
      data = retryNoBarcode.data;
      error = retryNoBarcode.error;
    }

    // 2. Si no encontró por id (o el id cambió), intentar por sku
    if ((!data || data.length === 0) && updates.sku) {
      const skuPayload = barcodeMigrationMissing ? (() => { const c = { ...payload }; delete c.barcode; return c; })() : payload;
      const retryBySku = await supabase
        .from('products')
        .update(skuPayload)
        .eq('sku', updates.sku)
        .select();

      if (!retryBySku.error && retryBySku.data && retryBySku.data.length > 0) {
        data = retryBySku.data;
        error = null;
      }
    }

    // 3. Si aún no existe en Supabase, hacer un upsert completo
    if ((!data || data.length === 0) && !error) {
      const targetPetType = normalizeSpeciesId(updates.petType || updates.pet_type) || updates.petType || updates.pet_type || 'perros';
      const isCarnivore = getSpeciesConfig(targetPetType)?.dietProfile === 'carnivore';
      const insertPayload = {
        id: productId,
        name: updates.name || 'Producto',
        brand: updates.brand || 'Patitas del Sur',
        category: updates.category || 'Alimento Seco',
        pet_type: targetPetType,
        price: payload.price || 0,
        unit_cost_neto: payload.unit_cost_neto || 0,
        stock: payload.stock || 0,
        min_stock: payload.min_stock || 5,
        sku: payload.sku || null,
        ...(barcodeMigrationMissing ? {} : { barcode: payload.barcode ?? null }),
        weights: payload.weights || ['10 kg'],
        is_paused: payload.is_paused || false,
        is_active: payload.is_active !== false,
        image: payload.image || '/images/product-placeholder.webp',
        images: payload.images || [],
        tagline: payload.tagline || null,
        badge: payload.badge || null,
        benefits: payload.benefits || [],
        ingredients: payload.ingredients || [],
        guaranteed_analysis: payload.guaranteed_analysis || {},
        animal_percent: payload.animal_percent || null,
        protein_value: payload.protein_value || null,
        protein_percent: payload.protein_percent || null,
        main_protein: payload.main_protein || null,
        gama: payload.gama || (isCarnivore ? 'free' : null),
        is_veterinary: payload.is_veterinary || false,
        vet_detail: payload.vet_detail || null,
        life_stage: payload.life_stage || 'adulto',
        ...payload,
      };
      if (barcodeMigrationMissing) delete insertPayload.barcode;

      const upsertRes = await supabase
        .from('products')
        .upsert(insertPayload)
        .select();

      data = upsertRes.data;
      error = upsertRes.error;
    }

    if (error) throw error;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('patitas_products_updated'));
    }
    return { success: true, data, barcodeMigrationMissing };
  } catch (err) {
    console.error('Error updating product in Supabase backend:', err);
    return { success: false, error: err };
  }
}

export async function createProductInSupabase(productData) {
  try {
    const targetPetType = normalizeSpeciesId(productData.petType || productData.pet_type) || productData.petType || productData.pet_type || 'perros';
    const isCarnivore = getSpeciesConfig(targetPetType)?.dietProfile === 'carnivore';
    const payload = {
      id: productData.id || `PROD-${Date.now().toString().slice(-6)}`,
      name: productData.name,
      brand: productData.brand || 'Patitas del Sur',
      category: productData.category || 'Alimento Seco',
      pet_type: targetPetType,
      price: productData.salePrice || productData.price || 0,
      original_price: productData.originalPrice || productData.original_price || null,
      unit_cost_neto: productData.unitCostNeto || productData.unit_cost_neto || 0,
      stock: productData.stock ?? 10,
      min_stock: productData.minStock || productData.min_stock || 5,
      sku: productData.sku && String(productData.sku).trim() ? String(productData.sku).trim() : null,
      barcode: productData.barcode && String(productData.barcode).trim() ? String(productData.barcode).trim() : null,
      weights: Array.isArray(productData.weights) ? productData.weights : [productData.format || '12 kg'],
      is_paused: productData.isPaused ?? false,
      is_active: productData.isActive ?? true,
      image: productData.image || '/images/product-placeholder.webp',
      images: Array.isArray(productData.images) ? productData.images : [],
      tagline: productData.tagline || productData.description || null,
      badge: productData.badge || null,
      benefits: Array.isArray(productData.benefits) ? productData.benefits : [],
      protein_value: productData.proteinValue ? Number(productData.proteinValue) : null,
      protein_percent: productData.proteinValue ? `${productData.proteinValue}%` : null,
      main_protein: productData.mainProtein || null,
      gama: productData.grainLevel || productData.gama || (isCarnivore ? 'free' : null),
      is_veterinary: Boolean(productData.isVeterinary),
      vet_detail: productData.vetDetail || null,
      life_stage: productData.lifeStage || 'adulto',
      ingredients: (Array.isArray(productData.ingredients) ? productData.ingredients : []).map(cleanIngredientName).filter(Boolean),
      guaranteed_analysis: (() => {
        const baseGa = (typeof productData.guaranteedAnalysis === 'object' && productData.guaranteedAnalysis !== null)
          ? { ...productData.guaranteedAnalysis }
          : (productData.guaranteed_analysis ? { ...productData.guaranteed_analysis } : {});
        const shipCost = Number(productData.shippingUnitCost ?? productData.shipping_unit_cost) || 0;
        if (shipCost > 0) {
          baseGa._shipping_unit_cost = shipCost;
        }
        const bConfig = productData.bowlConfig ?? productData.bowl_config;
        if (bConfig && typeof bConfig === 'object') {
          baseGa._bowl_config = bConfig;
        }
        const fGuide = productData.feedingGuide ?? productData.feeding_guide;
        if (fGuide && typeof fGuide === 'object') {
          baseGa._feeding_guide = fGuide;
        }
        return baseGa;
      })(),
      animal_percent: productData.animalPercent ? String(productData.animalPercent) : (productData.animal_percent || null),
    };

    let { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select()
      .single();

    if (error && (error.code === '42703' || String(error.message || '').includes('barcode'))) {
      delete payload.barcode;
      const retryNoBarcode = await supabase.from('products').insert(payload).select().single();
      data = retryNoBarcode.data;
      error = retryNoBarcode.error;
    }

    // Si ocurre un conflicto de ID duplicado (código 23505), buscar el ID máximo real y reintentar
    if (error && (error.code === '23505' || String(error.message || '').includes('duplicate key'))) {
      console.warn('ID collision detected on createProductInSupabase, finding next available PROD ID...');
      const { data: allProds } = await supabase.from('products').select('id');
      let maxNum = 0;
      (allProds || []).forEach((p) => {
        const m = String(p.id || '').match(/PROD-(\d+)/i);
        if (m) {
          const n = parseInt(m[1], 10);
          if (!isNaN(n) && n > maxNum) maxNum = n;
        }
      });
      payload.id = `PROD-${String(maxNum + 1).padStart(2, '0')}`;
      const retryRes = await supabase.from('products').insert(payload).select().single();
      data = retryRes.data;
      error = retryRes.error;
    }

    if (error) throw error;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('patitas_products_updated'));
    }
    return { success: true, data };
  } catch (err) {
    console.error('Error creating product in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function deleteProductFromSupabase(productId) {
  try {
    // Soft delete or remove
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) throw error;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('patitas_products_updated'));
    }
    return { success: true };
  } catch (err) {
    console.error('Error deleting product in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function toggleProductPauseInSupabase(productId, isPaused) {
  return updateProductInSupabase(productId, { is_paused: isPaused });
}

