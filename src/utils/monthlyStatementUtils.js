import { formatCLP } from './formatters.js';
import {
  getOrderPaymentBreakdown,
  getInvoiceTotalWithFreight,
  isPurchaseInvoicePaid,
} from '../views/admin/adminUtils.js';

export const DEFAULT_COMPANY_RESERVE_RATE = 0.1;

const EXPENSE_CATEGORY_META = {
  fijo: { label: 'Arriendo y gastos fijos', emoji: '🏬' },
  packaging: { label: 'Packaging, cajas y bolsas', emoji: '📦' },
  servicios: { label: 'Servicios básicos y conectividad', emoji: '📶' },
  notaria: { label: 'Notaría y trámites legales', emoji: '⚖️' },
  legal: { label: 'Notaría y trámites legales', emoji: '⚖️' },
  mantenimiento: { label: 'Mantenimiento de vehículo', emoji: '🔧' },
  combustible: { label: 'Combustible (excepcional empresa)', emoji: '⛽' },
  otros: { label: 'Otros gastos del mes', emoji: '💼' },
};

/**
 * Calcula el Estado de Resultados Mensual en lenguaje simple, el cuadre al peso
 * y la liquidación exacta entre Ignacio Alarcón y Alamiro Huerta siguiendo la cascada:
 *
 *  1) Ventas pagadas del mes (Web + Manual + POS)
 *  2) (-) Reposición de mercadería vendida (costo real c/IVA)
 *  3) (-) Comisiones de tarjeta / Mercado Pago (c/IVA)
 *  4) (-) Gastos del mes (pagados por cuenta empresa)
 *  5) (=) Ganancia del mes (antes de IVA)
 *  6) (-) Reserva IVA F29 a pagar (0 si hay remanente a favor)
 *  7) (=) Ganancia después de cubrir IVA
 *  8) (-) Fondo de crecimiento empresa (10% sobre lo que queda tras IVA)
 *  9) (=) Pozo disponible para socios (90%)
 *     -> 1° Pago de despachos / bencina (100% al socio que hizo la entrega)
 *     -> 2° Ganancia sobrante: Delivery 50%/50% · Tienda POS proporcional a horas trabajadas
 */
export function calculateMonthlyIncomeStatement({
  orders = [],
  invoices = [],
  expenses = [],
  investments = [],
  f29Summary = null,
  posSplit = null,
  getOrderDistribution,
  getOrderPaymentFee,
  targetPeriod = 'todos',
  companyReserveRate = DEFAULT_COMPANY_RESERVE_RATE,
} = {}) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeInvoices = Array.isArray(invoices) ? invoices : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeInvestments = Array.isArray(investments) ? investments : [];

  // 1. Ventas por canal y por medio de pago
  let webSales = 0;
  let webCount = 0;
  let manualSales = 0;
  let manualCount = 0;
  let posSales = 0;
  let posCount = 0;

  let paymentWeb = 0;
  let paymentCard = 0;
  let paymentTransfer = 0;
  let paymentCash = 0;

  let cogsWithIva = 0;
  let paymentFees = 0;

  let ignacioDeliveryFeesDue = 0;
  let ignacioDeliveryCount = 0;
  let ignacioDeliveredSales = 0;

  let alamiroDeliveryFeesDue = 0;
  let alamiroDeliveryCount = 0;
  let alamiroDeliveredSales = 0;

  let undeliveredDeliveryOrdersCount = 0;
  let undeliveredDeliverySales = 0;

  let deliveryMarginAfterDeliveryFees = 0;
  let posMarginFromOrders = 0;

  const deliveryZonesMap = new Map();

  safeOrders.forEach((ord) => {
    const orderTotal = Math.round(Number(ord.total) || 0);
    const channel = String(ord.channel || 'web').toLowerCase();

    if (channel === 'pos') {
      posSales += orderTotal;
      posCount += 1;
    } else if (channel === 'manual') {
      manualSales += orderTotal;
      manualCount += 1;
    } else {
      webSales += orderTotal;
      webCount += 1;
    }

    // Desglose por medio de pago (soporta pago simple y dividido)
    const breakdown = getOrderPaymentBreakdown(ord);
    breakdown.forEach((line) => {
      const amt = Math.round(Number(line.amount) || 0);
      if (line.norm === 'Web') paymentWeb += amt;
      else if (line.norm === 'Tarjeta') paymentCard += amt;
      else if (line.norm === 'Transferencia') paymentTransfer += amt;
      else if (line.norm === 'Efectivo') paymentCash += amt;
      else paymentTransfer += amt;
    });

    const dist = typeof getOrderDistribution === 'function' ? getOrderDistribution(ord) : null;
    const feeInfo = typeof getOrderPaymentFee === 'function' ? getOrderPaymentFee(ord) : null;

    const orderCogs = Math.round(Number(dist?.productCostWithIva ?? Math.round(orderTotal * 0.65)) || 0);
    const orderFee = Math.round(Number(dist?.paymentFee ?? feeInfo?.feeAmount ?? 0) || 0);
    const orderDeliveryCost = Math.round(Number(dist?.deliveryCost ?? 0) || 0);

    cogsWithIva += orderCogs;
    paymentFees += orderFee;

    if (channel === 'pos') {
      posMarginFromOrders += orderTotal - orderCogs - orderFee;
    } else {
      deliveryMarginAfterDeliveryFees += orderTotal - orderCogs - orderFee - orderDeliveryCost;

      const isDelivered = dist ? Boolean(dist.isDelivered) : String(ord.status || '').toLowerCase() === 'entregado';
      if (!isDelivered) {
        undeliveredDeliveryOrdersCount += 1;
        undeliveredDeliverySales += orderTotal;
      } else {
        const isAlamiro = dist ? Boolean(dist.isAlamiro) : String(ord.deliveredByName || ord.soldByName || '').toLowerCase().includes('alamiro');
        if (isAlamiro) {
          alamiroDeliveryFeesDue += orderDeliveryCost;
          alamiroDeliveryCount += 1;
          alamiroDeliveredSales += orderTotal;
        } else {
          ignacioDeliveryFeesDue += orderDeliveryCost;
          ignacioDeliveryCount += 1;
          ignacioDeliveredSales += orderTotal;
        }

        const zoneKey = dist?.zoneName || ord.city || 'Frutillar';
        if (!deliveryZonesMap.has(zoneKey)) {
          deliveryZonesMap.set(zoneKey, {
            zone: zoneKey,
            count: 0,
            ignacioCount: 0,
            alamiroCount: 0,
            totalFee: 0,
          });
        }
        const zRow = deliveryZonesMap.get(zoneKey);
        zRow.count += 1;
        zRow.totalFee += orderDeliveryCost;
        if (isAlamiro) zRow.alamiroCount += 1;
        else zRow.ignacioCount += 1;
      }
    }
  });

  const totalSales = webSales + manualSales + posSales;
  const totalOrdersCount = safeOrders.length;
  const liquidSalesIn = totalSales - paymentFees;
  const grossSalesMargin = totalSales - cogsWithIva;
  const grossMarginPercent = totalSales > 0 ? Number(((grossSalesMargin / totalSales) * 100).toFixed(1)) : 0;

  // 2. Gastos del mes (cuenta empresa) agrupados por categoría
  const expenseCategoriesMap = new Map();
  let totalExpenses = 0;
  let combustibleExpensesAmount = 0;

  safeExpenses.forEach((exp) => {
    const amt = Math.round(Number(exp.amount) || 0);
    totalExpenses += amt;
    const rawCat = String(exp.category || 'otros').toLowerCase();
    const catKey = rawCat === 'legal' ? 'notaria' : rawCat;
    if (catKey === 'combustible') {
      combustibleExpensesAmount += amt;
    }
    const meta = EXPENSE_CATEGORY_META[catKey] || {
      label: exp.categoryLabel || exp.category || 'Otros gastos del mes',
      emoji: exp.icon || '🧾',
    };
    if (!expenseCategoriesMap.has(catKey)) {
      expenseCategoriesMap.set(catKey, {
        key: catKey,
        label: meta.label,
        emoji: meta.emoji,
        amount: 0,
        count: 0,
      });
    }
    const row = expenseCategoriesMap.get(catKey);
    row.amount += amt;
    row.count += 1;
  });

  const expensesByCategory = Array.from(expenseCategoriesMap.values()).sort((a, b) => b.amount - a.amount);

  // 3. Facturas de compra de stock del período (flujo de caja, NO gasto operacional)
  let paidInvoicesBruto = 0;
  let pendingInvoicesBruto = 0;
  let pendingInvoicesCount = 0;

  safeInvoices.forEach((inv) => {
    const totals = getInvoiceTotalWithFreight(inv);
    const bruto = Math.round(Number(totals.totalBruto) || 0);
    if (isPurchaseInvoicePaid(inv)) {
      paidInvoicesBruto += bruto;
    } else {
      pendingInvoicesBruto += bruto;
      pendingInvoicesCount += 1;
    }
  });

  const partnerInvestmentsTotal = safeInvestments.reduce((sum, inv) => sum + Math.round(Number(inv.amount) || 0), 0);

  // 4. Cascada principal del Estado de Resultados
  const profitBeforeIva = totalSales - cogsWithIva - paymentFees - totalExpenses;

  const rawIvaBalance = Math.round(Number(f29Summary?.ivaBalance) || 0);
  const ivaPayableF29 = rawIvaBalance > 0 ? rawIvaBalance : 0;
  const ivaCreditRemaining = rawIvaBalance < 0 ? Math.abs(rawIvaBalance) : 0;

  // Paso 1 de protección: cubrir el IVA del mes
  const ivaReservedFromProfit = profitBeforeIva > 0 ? Math.min(profitBeforeIva, ivaPayableF29) : 0;
  const ivaShortfall = Math.max(0, ivaPayableF29 - ivaReservedFromProfit);
  const profitAfterIva = profitBeforeIva - ivaPayableF29;

  // Paso 2 de protección: guardar el 10% de crecimiento sobre lo que queda tras IVA
  const reserveRate = Number.isFinite(Number(companyReserveRate)) ? Math.max(0, Math.min(1, Number(companyReserveRate))) : DEFAULT_COMPANY_RESERVE_RATE;
  const companyReserveAmount = profitAfterIva > 0 ? Math.round(profitAfterIva * reserveRate) : 0;

  // Paso 3: pozo sobrante para socios (90% de lo que queda tras IVA)
  const partnerPool = profitAfterIva > 0 ? profitAfterIva - companyReserveAmount : 0;
  const totalCompanyRetained = ivaReservedFromProfit + companyReserveAmount;

  // 5. Reparto del Pozo Disponible entre Ignacio y Alamiro (Opción A)
  const totalDeliveryFeesDue = ignacioDeliveryFeesDue + alamiroDeliveryFeesDue;

  let ignacioDeliveryPaid = 0;
  let alamiroDeliveryPaid = 0;
  let remainingProfitForPartners = 0;

  if (partnerPool <= 0) {
    ignacioDeliveryPaid = 0;
    alamiroDeliveryPaid = 0;
    remainingProfitForPartners = 0;
  } else if (partnerPool >= totalDeliveryFeesDue) {
    ignacioDeliveryPaid = ignacioDeliveryFeesDue;
    alamiroDeliveryPaid = alamiroDeliveryFeesDue;
    remainingProfitForPartners = partnerPool - totalDeliveryFeesDue;
  } else {
    // Pozo positivo pero menor al total de despachos: se reparte proporcional a los despachos hechos sin tocar IVA ni 10%
    const ignacioDelRatio = totalDeliveryFeesDue > 0 ? ignacioDeliveryFeesDue / totalDeliveryFeesDue : 0.5;
    ignacioDeliveryPaid = Math.round(partnerPool * ignacioDelRatio);
    alamiroDeliveryPaid = partnerPool - ignacioDeliveryPaid;
    remainingProfitForPartners = 0;
  }

  const totalDeliveryPaid = ignacioDeliveryPaid + alamiroDeliveryPaid;
  const ignacioDeliveryPending = Math.max(0, ignacioDeliveryFeesDue - ignacioDeliveryPaid);
  const alamiroDeliveryPending = Math.max(0, alamiroDeliveryFeesDue - alamiroDeliveryPaid);
  const totalDeliveryPending = ignacioDeliveryPending + alamiroDeliveryPending;

  // Horas trabajadas POS para repartir la porción POS de la ganancia sobrante
  const totalPosMinutes = Number(posSplit?.totalMinutes) || 0;
  const ignacioPosMinutes = Number(posSplit?.ignacio?.minutes) || 0;
  const hasRecordedPosHours = totalPosMinutes > 0;
  const ignacioPosRatio = hasRecordedPosHours ? ignacioPosMinutes / totalPosMinutes : 0.5;
  const alamiroPosRatio = 1 - ignacioPosRatio;

  const effectivePosContrib = Math.max(0, Math.round(Number(posSplit?.totalPosNetProfit ?? posMarginFromOrders) || 0));
  const effectiveDeliveryContrib = Math.max(0, Math.round(deliveryMarginAfterDeliveryFees));
  const totalChannelContrib = effectiveDeliveryContrib + effectivePosContrib;

  let deliveryProfitPool = 0;
  let posProfitPool = 0;
  let ignacioDeliveryProfit = 0;
  let alamiroDeliveryProfit = 0;
  let ignacioPosProfit = 0;
  let alamiroPosProfit = 0;

  if (remainingProfitForPartners > 0) {
    if (effectivePosContrib <= 0) {
      // Solo delivery (o POS sin margen positivo): 100% dividido 50 / 50
      deliveryProfitPool = remainingProfitForPartners;
      posProfitPool = 0;
      ignacioDeliveryProfit = Math.round(deliveryProfitPool / 2);
      alamiroDeliveryProfit = deliveryProfitPool - ignacioDeliveryProfit;
    } else if (effectiveDeliveryContrib <= 0) {
      // Solo POS (o delivery sin margen positivo): 100% proporcional a horas POS
      deliveryProfitPool = 0;
      posProfitPool = remainingProfitForPartners;
      ignacioPosProfit = Math.round(posProfitPool * ignacioPosRatio);
      alamiroPosProfit = posProfitPool - ignacioPosProfit;
    } else {
      // Mes mixto: porción delivery 50/50 + porción POS proporcional a horas trabajadas
      deliveryProfitPool = Math.round(remainingProfitForPartners * (effectiveDeliveryContrib / totalChannelContrib));
      posProfitPool = remainingProfitForPartners - deliveryProfitPool;

      ignacioDeliveryProfit = Math.round(deliveryProfitPool / 2);
      alamiroDeliveryProfit = deliveryProfitPool - ignacioDeliveryProfit;

      ignacioPosProfit = Math.round(posProfitPool * ignacioPosRatio);
      alamiroPosProfit = posProfitPool - ignacioPosProfit;
    }
  }

  const ignacioProfitShare = ignacioDeliveryProfit + ignacioPosProfit;
  const alamiroProfitShare = alamiroDeliveryProfit + alamiroPosProfit;

  const ignacioTotalTransfer = ignacioDeliveryPaid + ignacioProfitShare;
  const alamiroTotalTransfer = alamiroDeliveryPaid + alamiroProfitShare;
  const totalPartnerPayout = ignacioTotalTransfer + alamiroTotalTransfer;

  // 6. Verificación de cuadre al peso (Destino de cada peso líquido de ventas)
  const operatingDeficit = profitBeforeIva < 0 ? Math.abs(profitBeforeIva) : 0;
  const totalAllocated = cogsWithIva + totalExpenses + ivaReservedFromProfit + companyReserveAmount + totalPartnerPayout;
  const balanceDifference = liquidSalesIn + operatingDeficit - totalAllocated;
  const isBalanced = balanceDifference === 0;

  // 7. Alertas operativas previas al cierre
  const warnings = [];
  if (undeliveredDeliveryOrdersCount > 0) {
    warnings.push({
      id: 'undelivered_orders',
      severity: 'amber',
      message: `Hay ${undeliveredDeliveryOrdersCount} pedido(s) pagado(s) aún sin marcar como entregado(s) (${formatCLP(undeliveredDeliverySales)}). Sus despachos aún no se suman al repartidor.`,
    });
  }
  if (pendingInvoicesCount > 0) {
    warnings.push({
      id: 'pending_invoices',
      severity: 'amber',
      message: `Hay ${pendingInvoicesCount} factura(s) de compra del período pendiente(s) de pago (${formatCLP(pendingInvoicesBruto)}).`,
    });
  }
  if (ivaShortfall > 0) {
    warnings.push({
      id: 'iva_shortfall',
      severity: 'rose',
      message: `La ganancia de este período no alcanzó para cubrir todo el IVA a pagar (faltan ${formatCLP(ivaShortfall)} que deben cubrirse desde caja acumulada). No se reparte ganancia este mes.`,
    });
  }
  if (totalDeliveryPending > 0) {
    warnings.push({
      id: 'delivery_pending',
      severity: 'amber',
      message: `Quedan ${formatCLP(totalDeliveryPending)} en despachos/bencina sin cubrir con el pozo de este mes (Ignacio ${formatCLP(ignacioDeliveryPending)} · Alamiro ${formatCLP(alamiroDeliveryPending)}).`,
    });
  }
  if (combustibleExpensesAmount > 0) {
    warnings.push({
      id: 'fuel_expense_check',
      severity: 'blue',
      message: `Se registraron ${formatCLP(combustibleExpensesAmount)} en gastos de Combustible de la empresa. Verifica que no correspondan a bencina de despachos que ya paga el repartidor.`,
    });
  }

  return {
    targetPeriod,
    reserveRatePercent: Math.round(reserveRate * 100),
    ordersCount: totalOrdersCount,
    sales: {
      total: totalSales,
      web: webSales,
      webCount,
      manual: manualSales,
      manualCount,
      pos: posSales,
      posCount,
      liquidIn: liquidSalesIn,
      byPayment: {
        web: paymentWeb,
        card: paymentCard,
        transfer: paymentTransfer,
        cash: paymentCash,
        bankAndMpLiquid: paymentWeb + paymentCard + paymentTransfer - paymentFees,
      },
    },
    costs: {
      cogsWithIva,
      grossSalesMargin,
      grossMarginPercent,
      paymentFees,
      totalExpenses,
      expensesCount: safeExpenses.length,
      expensesByCategory,
      combustibleExpensesAmount,
    },
    cashFlowMonth: {
      paidInvoicesBruto,
      pendingInvoicesBruto,
      pendingInvoicesCount,
      partnerInvestmentsTotal,
      netMonthCashDelta: liquidSalesIn + partnerInvestmentsTotal - paidInvoicesBruto - totalExpenses,
    },
    waterfall: {
      profitBeforeIva,
      ivaPayableF29,
      ivaCreditRemaining,
      ivaReservedFromProfit,
      ivaShortfall,
      profitAfterIva,
      companyReserveAmount,
      totalCompanyRetained,
      partnerPool,
      totalDeliveryFeesDue,
      totalDeliveryPaid,
      totalDeliveryPending,
      remainingProfitForPartners,
      deliveryProfitPool,
      posProfitPool,
      totalPartnerPayout,
    },
    partners: {
      ignacio: {
        key: 'ignacio',
        name: 'Ignacio Alarcón',
        deliveryCount: ignacioDeliveryCount,
        deliveredSales: ignacioDeliveredSales,
        deliveryFeesDue: ignacioDeliveryFeesDue,
        deliveryFeesPaid: ignacioDeliveryPaid,
        deliveryFeesPending: ignacioDeliveryPending,
        deliveryProfitShare: ignacioDeliveryProfit,
        posProfitShare: ignacioPosProfit,
        posHoursLabel: posSplit?.ignacio?.hoursLabel || '0m',
        posSharePercent: Number((ignacioPosRatio * 100).toFixed(1)),
        posShiftsCount: posSplit?.ignacio?.shiftsCount || 0,
        profitShare: ignacioProfitShare,
        totalTransfer: ignacioTotalTransfer,
      },
      alamiro: {
        key: 'alamiro',
        name: 'Alamiro Huerta',
        deliveryCount: alamiroDeliveryCount,
        deliveredSales: alamiroDeliveredSales,
        deliveryFeesDue: alamiroDeliveryFeesDue,
        deliveryFeesPaid: alamiroDeliveryPaid,
        deliveryFeesPending: alamiroDeliveryPending,
        deliveryProfitShare: alamiroDeliveryProfit,
        posProfitShare: alamiroPosProfit,
        posHoursLabel: posSplit?.alamiro?.hoursLabel || '0m',
        posSharePercent: Number((alamiroPosRatio * 100).toFixed(1)),
        posShiftsCount: posSplit?.alamiro?.shiftsCount || 0,
        profitShare: alamiroProfitShare,
        totalTransfer: alamiroTotalTransfer,
      },
      deliveryZones: Array.from(deliveryZonesMap.values()).sort((a, b) => b.count - a.count),
      posDailyBreakdown: Array.isArray(posSplit?.dailyBreakdown) ? posSplit.dailyBreakdown : [],
      hasRecordedPosHours,
      posOrdersCount: posCount,
    },
    reconciliation: {
      liquidSalesIn,
      operatingDeficit,
      totalAllocated,
      difference: balanceDifference,
      isBalanced,
      hasDeficit: profitAfterIva < 0,
      hasPositivePool: partnerPool > 0,
    },
    warnings,
  };
}

/**
 * Suma el total efectivamente pagado/transferido a socios desde cierres cerrados y pagados.
 */
export function computePaidClosingsOutflow(monthlyClosings = []) {
  return (monthlyClosings || [])
    .filter((c) => c && c.status === 'pagado')
    .reduce((sum, c) => sum + Math.round(Number(c.totalPartnerPayout) || 0), 0);
}

/**
 * Suma el Fondo de Crecimiento (10%) acumulado de todos los cierres guardados.
 */
export function computeAccumulatedCompanyReserve(monthlyClosings = []) {
  return (monthlyClosings || []).reduce(
    (sum, c) => sum + Math.round(Number(c?.companyReserveAmount) || 0),
    0
  );
}

/**
 * Genera un resumen limpio y sin jerga contable listo para copiar y enviar por WhatsApp.
 */
export function buildWhatsAppClosingSummary(statement, periodLabel = 'Mes', closingMeta = null) {
  if (!statement) return '';
  const { sales, costs, waterfall, partners, reconciliation } = statement;
  const statusLine = closingMeta
    ? closingMeta.status === 'pagado'
      ? 'Estado: Cerrado y transferido ✅'
      : 'Estado: Mes cerrado (pendiente transferencia) 🔒'
    : 'Estado: Vista previa (mes abierto)';

  const lines = [
    `🐾 *CIERRE FINANCIERO — PATITAS DEL SUR*`,
    `📅 Período: *${periodLabel}*`,
    statusLine,
    ``,
    `📊 *RESUMEN DEL MES*`,
    `• Ventas pagadas (${statement.ordersCount} ped.): ${formatCLP(sales.total)}`,
    `  (Web ${formatCLP(sales.web)} · Manual ${formatCLP(sales.manual)}${sales.pos > 0 ? ` · POS ${formatCLP(sales.pos)}` : ''})`,
    `• (-) Reposición de stock vendido: -${formatCLP(costs.cogsWithIva)}`,
    `• (-) Comisiones tarjeta / MP: -${formatCLP(costs.paymentFees)}`,
    `• (-) Gastos del mes: -${formatCLP(costs.totalExpenses)}`,
    `• *= Ganancia del mes:* ${formatCLP(waterfall.profitBeforeIva)}`,
    ``,
    `🛡️ *PROTECCIÓN EMPRESA*`,
    waterfall.ivaPayableF29 > 0
      ? `• (-) Reserva IVA F29 (pagar día 20): -${formatCLP(waterfall.ivaPayableF29)}`
      : `• IVA F29: $0 (cubierto con saldo a favor de ${formatCLP(waterfall.ivaCreditRemaining)})`,
    `• (-) Fondo crecimiento empresa (${statement.reserveRatePercent}%): -${formatCLP(waterfall.companyReserveAmount)}`,
    `• *= Pozo disponible para socios:* ${formatCLP(waterfall.partnerPool)}`,
    ``,
    `🤝 *TRANSFERENCIAS A SOCIOS*`,
    `• *Ignacio Alarcón:* ${formatCLP(partners.ignacio.totalTransfer)}`,
    `  ↳ Despachos/bencina (${partners.ignacio.deliveryCount}): ${formatCLP(partners.ignacio.deliveryFeesPaid)} + Ganancia: ${formatCLP(partners.ignacio.profitShare)}`,
    `• *Alamiro Huerta:* ${formatCLP(partners.alamiro.totalTransfer)}`,
    `  ↳ Despachos/bencina (${partners.alamiro.deliveryCount}): ${formatCLP(partners.alamiro.deliveryFeesPaid)} + Ganancia: ${formatCLP(partners.alamiro.profitShare)}`,
    ``,
    reconciliation.isBalanced
      ? `✅ Cuadre verificado al peso (Diferencia: $0)`
      : `⚠️ Diferencia de cuadre: ${formatCLP(reconciliation.difference)}`,
  ];

  return lines.join('\n');
}
