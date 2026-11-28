import { supabase } from '../lib/supabase.js';

/**
 * Servicio de Finanzas: Facturas de Bodega y Gastos Operacionales
 */

// 1. Facturas de Compra de Proveedores (Bodega)
export async function fetchPurchaseInvoicesFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('purchase_invoices')
      .select('*')
      .order('date', { ascending: false });

    if (error) throw error;
    return (data || []).map((inv) => {
      const cleanNum = String(inv.invoice_number || '').trim();
      let invItems = inv.items;
      if ((!Array.isArray(invItems) || invItems.length === 0) && !['94258', '81006', '78954'].includes(cleanNum)) {
        try {
          const cached = localStorage.getItem('patitas_invoice_items_' + (inv.invoice_number || inv.id));
          if (cached) invItems = JSON.parse(cached);
        } catch {
          // ignore
        }
      }
      const is81006 = cleanNum === '81006';
      const is78954 = cleanNum === '78954';
      const hasSavedShippingValue = inv.shipping_cost_neto !== null && inv.shipping_cost_neto !== undefined;
      const hasSavedShippingFlag = inv.has_shipping_cost !== null && inv.has_shipping_cost !== undefined;
      const defaultShippingNeto = hasSavedShippingValue
        ? (parseFloat(inv.shipping_cost_neto) || 0)
        : is81006
          ? 23277
          : is78954
            ? 20084
            : 0;
      const defaultHasShipping = hasSavedShippingFlag
        ? Boolean(inv.has_shipping_cost)
        : defaultShippingNeto > 0;
      const defaultShippingMethod = inv.shipping_distribution_method || 'value';

      return {
        ...inv,
        invoiceNumber: inv.invoice_number,
        dueDate: inv.due_date,
        productName: inv.product_name,
        quantityReceived: inv.quantity_received,
        unitCostNeto: inv.unit_cost_neto,
        totalNeto: inv.total_neto,
        totalBruto: inv.total_bruto,
        paymentMethod: inv.payment_method,
        hasShippingCost: defaultHasShipping,
        shippingCostNeto: defaultShippingNeto,
        shippingInvoiceNumber: inv.shipping_invoice_number || '',
        shippingProvider: inv.shipping_provider || (is81006 || is78954 ? 'Despacho Proveedor' : ''),
        shippingDistributionMethod: defaultShippingMethod,
        items: Array.isArray(invItems) ? invItems : [],
      };
    });
  } catch (err) {
    console.error('Error fetching purchase invoices from Supabase:', err);
    return [];
  }
}

export async function createPurchaseInvoiceInSupabase(invoiceData) {
  try {
    const payload = {
      invoice_number: invoiceData.invoiceNumber || invoiceData.invoice_number,
      provider: invoiceData.provider,
      rut: invoiceData.rut || '',
      date: invoiceData.date || new Date().toISOString().split('T')[0],
      due_date: invoiceData.dueDate || invoiceData.due_date || null,
      product_name: invoiceData.productName || invoiceData.product_name || '',
      quantity_received: parseInt(invoiceData.quantityReceived || invoiceData.quantity_received, 10) || 0,
      unit_cost_neto: parseFloat(invoiceData.unitCostNeto || invoiceData.unit_cost_neto) || 0,
      total_neto: parseFloat(invoiceData.totalNeto || invoiceData.total_neto) || 0,
      iva: parseFloat(invoiceData.iva) || 0,
      total_bruto: parseFloat(invoiceData.totalBruto || invoiceData.total_bruto) || 0,
      status: invoiceData.status || 'pendiente',
      payment_method: invoiceData.paymentMethod || invoiceData.payment_method || 'Transferencia',
      has_shipping_cost: Boolean(invoiceData.hasShippingCost || invoiceData.has_shipping_cost),
      shipping_cost_neto: parseFloat(invoiceData.shippingCostNeto || invoiceData.shipping_cost_neto) || 0,
      shipping_invoice_number: invoiceData.shippingInvoiceNumber || invoiceData.shipping_invoice_number || null,
      shipping_provider: invoiceData.shippingProvider || invoiceData.shipping_provider || null,
      shipping_distribution_method: invoiceData.shippingDistributionMethod || invoiceData.shipping_distribution_method || 'units',
      items: Array.isArray(invoiceData.items) ? invoiceData.items : [],
    };

    let { data, error } = await supabase
      .from('purchase_invoices')
      .insert(payload)
      .select()
      .single();

    // Fallback defensivo si las nuevas columnas no han sido migradas en la base de datos remota
    if (error && (error.message?.includes('column') || error.code === '42703')) {
      console.warn('Columnas de flete no detectadas en purchase_invoices, aplicando fallback seguro:', error.message);
      const basicPayload = {
        invoice_number: payload.invoice_number,
        provider: payload.provider,
        rut: payload.rut,
        date: payload.date,
        due_date: payload.due_date,
        product_name: payload.product_name,
        quantity_received: payload.quantity_received,
        unit_cost_neto: payload.unit_cost_neto,
        total_neto: payload.total_neto,
        iva: payload.iva,
        total_bruto: payload.total_bruto,
        status: payload.status,
        payment_method: payload.payment_method,
      };
      const fallbackRes = await supabase.from('purchase_invoices').insert(basicPayload).select().single();
      if (fallbackRes.error) throw fallbackRes.error;
      data = fallbackRes.data;
      error = null;
    } else if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('Error creating purchase invoice in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function updatePurchaseInvoiceInSupabase(identifier, invoiceData) {
  try {
    const payload = {
      product_name: invoiceData.productName || invoiceData.product_name || 'Varios productos',
      quantity_received: parseInt(invoiceData.quantityReceived || invoiceData.quantity_received || invoiceData.itemsCount, 10) || 0,
      unit_cost_neto: parseFloat(invoiceData.unitCostNeto || invoiceData.unit_cost_neto) || 0,
      total_neto: parseFloat(invoiceData.totalNeto || invoiceData.total_neto) || 0,
      iva: parseFloat(invoiceData.iva) || 0,
      total_bruto: parseFloat(invoiceData.totalBruto || invoiceData.total_bruto) || 0,
      has_shipping_cost: Boolean(invoiceData.hasShippingCost ?? invoiceData.has_shipping_cost),
      shipping_cost_neto: parseFloat(invoiceData.shippingCostNeto ?? invoiceData.shipping_cost_neto) || 0,
      shipping_invoice_number: invoiceData.shippingInvoiceNumber ?? invoiceData.shipping_invoice_number ?? null,
      shipping_provider: invoiceData.shippingProvider ?? invoiceData.shipping_provider ?? null,
      shipping_distribution_method: invoiceData.shippingDistributionMethod ?? invoiceData.shipping_distribution_method ?? 'units',
      items: Array.isArray(invoiceData.items) ? invoiceData.items : [],
    };

    if (invoiceData.provider) payload.provider = invoiceData.provider;
    if (invoiceData.rut) payload.rut = invoiceData.rut;
    if (invoiceData.date) payload.date = invoiceData.date;
    if (invoiceData.dueDate || invoiceData.due_date) payload.due_date = invoiceData.dueDate || invoiceData.due_date;
    if (invoiceData.paymentMethod || invoiceData.payment_method) payload.payment_method = invoiceData.paymentMethod || invoiceData.payment_method;
    if (invoiceData.status) payload.status = invoiceData.status;

    let query = supabase.from('purchase_invoices').update(payload);
    const isNumOrUuid = /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(identifier);
    if (isNumOrUuid) {
      query = query.eq('id', identifier);
    } else {
      query = query.eq('invoice_number', identifier);
    }

    let { data, error } = await query.select();

    // Fallback defensivo si la tabla remota no tiene aún las columnas de flete/items
    if (error && (error.message?.includes('column') || error.code === '42703')) {
      console.warn('Columnas de flete no detectadas en purchase_invoices al actualizar, aplicando fallback seguro:', error.message);
      const basicPayload = {
        product_name: payload.product_name,
        quantity_received: payload.quantity_received,
        unit_cost_neto: payload.unit_cost_neto,
        total_neto: payload.total_neto,
        iva: payload.iva,
        total_bruto: payload.total_bruto,
      };
      if (payload.provider) basicPayload.provider = payload.provider;
      if (payload.rut) basicPayload.rut = payload.rut;
      if (payload.date) basicPayload.date = payload.date;
      if (payload.due_date) basicPayload.due_date = payload.due_date;
      if (payload.payment_method) basicPayload.payment_method = payload.payment_method;
      if (payload.status) basicPayload.status = payload.status;

      let fallbackQuery = supabase.from('purchase_invoices').update(basicPayload);
      if (isNumOrUuid) {
        fallbackQuery = fallbackQuery.eq('id', identifier);
      } else {
        fallbackQuery = fallbackQuery.eq('invoice_number', identifier);
      }
      const fallbackRes = await fallbackQuery.select();
      if (fallbackRes.error) throw fallbackRes.error;
      data = fallbackRes.data;
      error = null;
    } else if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('Error updating purchase invoice in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function updatePurchaseInvoiceStatus(identifier, status) {
  try {
    let query = supabase.from('purchase_invoices').update({ status });
    // Check if it's a UUID/ID or invoice_number string
    const isNumOrUuid = /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(identifier);
    if (isNumOrUuid) {
      query = query.eq('id', identifier);
    } else {
      query = query.eq('invoice_number', identifier);
    }

    const { data, error } = await query.select();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error('Error updating invoice status:', err);
    return { success: false, error: err };
  }
}

export async function deletePurchaseInvoiceFromSupabase(identifier) {
  try {
    if (!identifier) return { success: false, error: new Error('Missing invoice identifier') };
    let query = supabase.from('purchase_invoices').delete();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(String(identifier));
    if (isUuid) {
      query = query.eq('id', identifier);
    } else {
      query = query.eq('invoice_number', identifier);
    }
    const { error } = await query;
    if (error) throw error;
    return { success: true };
  } catch (err) {
    console.error('Error deleting purchase invoice from Supabase:', err);
    return { success: false, error: err };
  }
}

// 2. Gastos Operacionales (Combustible, Fijo, Packaging, etc.)
export async function fetchExpensesFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });

    if (error) throw error;
    return (data || []).map((exp) => ({
      ...exp,
      categoryLabel: exp.category_label,
      documentType: exp.document_type,
      documentNumber: exp.document_number,
      hasIvaCredit: exp.has_iva_credit,
      paymentMethod: exp.payment_method,
      isRecurring: exp.is_recurring,
    }));
  } catch (err) {
    console.error('Error fetching expenses from Supabase:', err);
    return [];
  }
}

export async function createExpenseInSupabase(expenseData) {
  try {
    const payload = {
      category: expenseData.category || 'combustible',
      category_label: expenseData.categoryLabel || expenseData.category_label || '',
      icon: expenseData.icon || '💸',
      description: expenseData.description,
      provider: expenseData.provider || '',
      document_type: expenseData.documentType || expenseData.document_type || 'boleta',
      document_number: expenseData.documentNumber || expenseData.document_number || '',
      date: expenseData.date || new Date().toISOString().split('T')[0],
      amount: parseFloat(expenseData.amount) || 0,
      neto: parseFloat(expenseData.neto) || 0,
      iva: parseFloat(expenseData.iva) || 0,
      has_iva_credit: expenseData.hasIvaCredit ?? expenseData.has_iva_credit ?? false,
      payment_method: expenseData.paymentMethod || expenseData.payment_method || 'Efectivo',
      is_recurring: expenseData.isRecurring ?? expenseData.is_recurring ?? false,
    };

    const { data, error } = await supabase
      .from('expenses')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error('Error creating expense in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function updateExpenseInSupabase(expenseId, expenseData) {
  try {
    const payload = {
      category: expenseData.category || 'combustible',
      category_label: expenseData.categoryLabel || expenseData.category_label || '',
      icon: expenseData.icon || '💸',
      description: expenseData.description,
      provider: expenseData.provider || '',
      document_type: expenseData.documentType || expenseData.document_type || 'boleta',
      document_number: expenseData.documentNumber || expenseData.document_number || '',
      date: expenseData.date || new Date().toISOString().split('T')[0],
      amount: parseFloat(expenseData.amount) || 0,
      neto: parseFloat(expenseData.neto) || 0,
      iva: parseFloat(expenseData.iva) || 0,
      has_iva_credit: expenseData.hasIvaCredit ?? expenseData.has_iva_credit ?? false,
      payment_method: expenseData.paymentMethod || expenseData.payment_method || 'Efectivo',
      is_recurring: expenseData.isRecurring ?? expenseData.is_recurring ?? false,
    };

    const { data, error } = await supabase
      .from('expenses')
      .update(payload)
      .eq('id', expenseId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error('Error updating expense in Supabase:', err);
    return { success: false, error: err };
  }
}

export async function deleteExpenseFromSupabase(expenseId) {
  try {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', expenseId);

    if (error) throw error;
    return { success: true };
  } catch (err) {
    console.error('Error deleting expense from Supabase:', err);
    return { success: false, error: err };
  }
}

// 3. Configuración de Mercado Pago en store_settings
export async function getMercadoPagoSettingsFromSupabase() {
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', 'mercadopago')
      .maybeSingle();

    if (error) throw error;
    return data ? data.value : null;
  } catch (err) {
    console.error('Error fetching Mercado Pago settings from Supabase:', err);
    return null;
  }
}

export async function updateMercadoPagoSettingsInSupabase(settings) {
  try {
    const { data: existing } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', 'mercadopago')
      .maybeSingle();

    const mergedValue = {
      ...(existing?.value || {}),
      ...(settings || {}),
    };

    const { data, error } = await supabase
      .from('store_settings')
      .upsert({
        key: 'mercadopago',
        value: mergedValue,
        updated_at: new Date().toISOString(),
      })
      .select();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error('Error saving Mercado Pago settings to Supabase:', err);
    return { success: false, error: err };
  }
}

// 4. Inversiones y Aportes de Socios (Partner Investments)
export async function fetchPartnerInvestmentsFromSupabase() {
  try {
    // Intentar primero desde tabla partner_investments si existe
    const { data: tableData, error: tableError } = await supabase
      .from('partner_investments')
      .select('*')
      .order('date', { ascending: false });

    if (!tableError && Array.isArray(tableData) && tableData.length > 0) {
      return tableData.map((inv) => ({
        id: inv.id,
        partnerName: inv.partner_name,
        partnerRut: inv.partner_rut,
        amount: parseFloat(inv.amount) || 0,
        date: inv.date,
        investmentType: inv.investment_type,
        investmentTypeLabel: inv.investment_type_label,
        paymentMethod: inv.payment_method,
        destinationAccount: inv.destination_account,
        referenceNumber: inv.reference_number,
        notes: inv.notes,
        createdAt: inv.created_at,
      }));
    }

    // Fallback garantizado: store_settings
    const { data: storeData, error: storeError } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', 'partner_investments')
      .maybeSingle();

    if (storeError) throw storeError;
    if (storeData && Array.isArray(storeData.value)) {
      return storeData.value;
    }
    return [];
  } catch (err) {
    console.error('Error fetching partner investments from Supabase:', err);
    return [];
  }
}

export async function savePartnerInvestmentsToSupabase(investments) {
  try {
    // Guardar en store_settings para sincronización inmediata
    const { data, error } = await supabase
      .from('store_settings')
      .upsert({
        key: 'partner_investments',
        value: investments,
        updated_at: new Date().toISOString(),
      })
      .select();

    if (error) throw error;

    // Intentar también en tabla partner_investments si está disponible
    if (Array.isArray(investments) && investments.length > 0) {
      try {
        const rows = investments.map((inv) => ({
          id: inv.id,
          partner_name: inv.partnerName || inv.partner_name,
          partner_rut: inv.partnerRut || inv.partner_rut || '',
          amount: parseFloat(inv.amount) || 0,
          date: inv.date,
          investment_type: inv.investmentType || inv.investment_type || 'capital_inicial',
          investment_type_label: inv.investmentTypeLabel || inv.investment_type_label || '',
          payment_method: inv.paymentMethod || inv.payment_method || 'Transferencia Bancaria',
          destination_account: inv.destinationAccount || inv.destination_account || '',
          reference_number: inv.referenceNumber || inv.reference_number || '',
          notes: inv.notes || '',
        }));
        await supabase.from('partner_investments').upsert(rows);
      } catch {
        // Ignorar si la tabla física aún no ha corrido la migración
      }
    }

    return { success: true, data };
  } catch (err) {
    console.error('Error saving partner investments to Supabase:', err);
    return { success: false, error: err };
  }
}

export async function deletePartnerInvestmentFromSupabase(investmentId, remainingInvestments = []) {
  try {
    // 1. Eliminar fila en tabla física partner_investments (evita que resucite al recargar)
    try {
      const { error: delError } = await supabase
        .from('partner_investments')
        .delete()
        .eq('id', investmentId);
      if (delError) {
        console.warn('No se pudo eliminar fila en partner_investments:', delError.message);
      }
    } catch {
      // Ignorar si la tabla física aún no existe
    }

    // 2. Actualizar arreglo consolidado en store_settings
    const { data, error } = await supabase
      .from('store_settings')
      .upsert({
        key: 'partner_investments',
        value: remainingInvestments,
        updated_at: new Date().toISOString(),
      })
      .select();

    if (error) throw error;
    return { success: true, data };
  } catch (err) {
    console.error('Error deleting partner investment from Supabase:', err);
    return { success: false, error: err };
  }
}

// =========================================================================
// 5. Cierres Mensuales y Reparto de Socios (monthly_closings + fallback store_settings)
// =========================================================================

function normalizeMonthlyClosingRow(row) {
  if (!row || !row.period) return null;
  return {
    period: String(row.period),
    status: row.status === 'pagado' ? 'pagado' : 'cerrado',
    closedAt: row.closedAt || row.closed_at || row.created_at || new Date().toISOString(),
    closedByName: row.closedByName || row.closed_by_name || 'Administrador',
    closedByEmail: row.closedByEmail || row.closed_by_email || '',
    paidAt: row.paidAt || row.paid_at || null,
    paidByName: row.paidByName || row.paid_by_name || null,
    paidByEmail: row.paidByEmail || row.paid_by_email || null,
    totalSales: Number(row.totalSales ?? row.total_sales) || 0,
    profitBeforeIva: Number(row.profitBeforeIva ?? row.profit_before_iva) || 0,
    ivaReserveAmount: Number(row.ivaReserveAmount ?? row.iva_reserve_amount) || 0,
    companyReserveAmount: Number(row.companyReserveAmount ?? row.company_reserve_amount) || 0,
    partnerPoolAmount: Number(row.partnerPoolAmount ?? row.partner_pool_amount) || 0,
    ignacioProfitShare: Number(row.ignacioProfitShare ?? row.ignacio_profit_share) || 0,
    ignacioDeliveryFees: Number(row.ignacioDeliveryFees ?? row.ignacio_delivery_fees) || 0,
    ignacioTransferAmount: Number(row.ignacioTransferAmount ?? row.ignacio_transfer_amount) || 0,
    alamiroProfitShare: Number(row.alamiroProfitShare ?? row.alamiro_profit_share) || 0,
    alamiroDeliveryFees: Number(row.alamiroDeliveryFees ?? row.alamiro_delivery_fees) || 0,
    alamiroTransferAmount: Number(row.alamiroTransferAmount ?? row.alamiro_transfer_amount) || 0,
    totalPartnerPayout: Number(row.totalPartnerPayout ?? row.total_partner_payout) || 0,
    notes: row.notes || '',
    snapshot: row.snapshot && typeof row.snapshot === 'object' ? row.snapshot : {},
    updatedAt: row.updatedAt || row.updated_at || row.closedAt || row.closed_at || new Date().toISOString(),
  };
}

function toDbMonthlyClosingRow(closing) {
  const norm = normalizeMonthlyClosingRow(closing);
  return {
    period: norm.period,
    status: norm.status,
    closed_at: norm.closedAt,
    closed_by_name: norm.closedByName,
    closed_by_email: norm.closedByEmail,
    paid_at: norm.paidAt,
    paid_by_name: norm.paidByName,
    paid_by_email: norm.paidByEmail,
    total_sales: norm.totalSales,
    profit_before_iva: norm.profitBeforeIva,
    iva_reserve_amount: norm.ivaReserveAmount,
    company_reserve_amount: norm.companyReserveAmount,
    partner_pool_amount: norm.partnerPoolAmount,
    ignacio_profit_share: norm.ignacioProfitShare,
    ignacio_delivery_fees: norm.ignacioDeliveryFees,
    ignacio_transfer_amount: norm.ignacioTransferAmount,
    alamiro_profit_share: norm.alamiroProfitShare,
    alamiro_delivery_fees: norm.alamiroDeliveryFees,
    alamiro_transfer_amount: norm.alamiroTransferAmount,
    total_partner_payout: norm.totalPartnerPayout,
    notes: norm.notes,
    snapshot: norm.snapshot,
    updated_at: new Date().toISOString(),
  };
}

export async function fetchMonthlyClosingsFromSupabase() {
  try {
    // 1. Intentar leer desde tabla dedicada monthly_closings
    const { data: tableData, error: tableError } = await supabase
      .from('monthly_closings')
      .select('*')
      .order('period', { ascending: false });

    if (!tableError && Array.isArray(tableData)) {
      if (tableData.length > 0) {
        return tableData.map(normalizeMonthlyClosingRow).filter(Boolean);
      }
      // Si la tabla existe pero está vacía, verificar también si hay respaldos en store_settings
      const { data: storeFallback } = await supabase
        .from('store_settings')
        .select('value')
        .eq('key', 'monthly_closings')
        .maybeSingle();
      if (storeFallback && Array.isArray(storeFallback.value) && storeFallback.value.length > 0) {
        return storeFallback.value
          .map(normalizeMonthlyClosingRow)
          .filter(Boolean)
          .sort((a, b) => b.period.localeCompare(a.period));
      }
      return [];
    }

    // 2. Fallback garantizado: store_settings
    const { data: storeData, error: storeError } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', 'monthly_closings')
      .maybeSingle();

    if (storeError) throw storeError;
    if (storeData && Array.isArray(storeData.value)) {
      return storeData.value
        .map(normalizeMonthlyClosingRow)
        .filter(Boolean)
        .sort((a, b) => b.period.localeCompare(a.period));
    }
    return [];
  } catch (err) {
    console.error('Error fetching monthly closings from Supabase:', err);
    return [];
  }
}

export async function saveMonthlyClosingToSupabase(closingRecord, allClosings = []) {
  try {
    const normalized = normalizeMonthlyClosingRow(closingRecord);
    if (!normalized) {
      return { success: false, error: new Error('Registro de cierre mensual inválido') };
    }

    const mergedList = [
      normalized,
      ...(Array.isArray(allClosings) ? allClosings.filter((c) => c.period !== normalized.period) : []),
    ]
      .map(normalizeMonthlyClosingRow)
      .filter(Boolean)
      .sort((a, b) => b.period.localeCompare(a.period));

    // 1. Guardar respaldo en store_settings para disponibilidad inmediata
    const { error: settingsError } = await supabase
      .from('store_settings')
      .upsert({
        key: 'monthly_closings',
        value: mergedList,
        updated_at: new Date().toISOString(),
      });

    if (settingsError) throw settingsError;

    // 2. Persistir en tabla física monthly_closings si ya está migrada
    try {
      await supabase
        .from('monthly_closings')
        .upsert(toDbMonthlyClosingRow(normalized), { onConflict: 'period' });
    } catch {
      // Ignorar si la tabla física aún no ha sido creada en el entorno remoto
    }

    return { success: true, closing: normalized, closings: mergedList };
  } catch (err) {
    console.error('Error saving monthly closing to Supabase:', err);
    return { success: false, error: err };
  }
}

export async function markMonthlyClosingPaidInSupabase(period, paidInfo = {}, allClosings = []) {
  try {
    const existing = (allClosings || []).find((c) => c.period === period);
    if (!existing) {
      return { success: false, error: new Error(`No existe un cierre guardado para el período ${period}`) };
    }

    const updated = normalizeMonthlyClosingRow({
      ...existing,
      status: 'pagado',
      paidAt: paidInfo.paidAt || new Date().toISOString(),
      paidByName: paidInfo.paidByName || 'Administrador',
      paidByEmail: paidInfo.paidByEmail || '',
      notes: paidInfo.notes !== undefined ? paidInfo.notes : existing.notes,
      updatedAt: new Date().toISOString(),
    });

    return await saveMonthlyClosingToSupabase(updated, allClosings);
  } catch (err) {
    console.error('Error marking monthly closing as paid:', err);
    return { success: false, error: err };
  }
}

export async function reopenMonthlyClosingInSupabase(period, remainingClosings = []) {
  try {
    const normalizedRemaining = (remainingClosings || [])
      .filter((c) => c && c.period !== period)
      .map(normalizeMonthlyClosingRow)
      .filter(Boolean)
      .sort((a, b) => b.period.localeCompare(a.period));

    // 1. Eliminar fila en tabla física si existe
    try {
      await supabase.from('monthly_closings').delete().eq('period', period);
    } catch {
      // Ignorar si la tabla aún no existe
    }

    // 2. Actualizar arreglo consolidado en store_settings
    const { error } = await supabase
      .from('store_settings')
      .upsert({
        key: 'monthly_closings',
        value: normalizedRemaining,
        updated_at: new Date().toISOString(),
      });

    if (error) throw error;
    return { success: true, closings: normalizedRemaining };
  } catch (err) {
    console.error('Error reopening monthly closing:', err);
    return { success: false, error: err };
  }
}



