import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateMonthlyIncomeStatement,
  computePaidClosingsOutflow,
  computeAccumulatedCompanyReserve,
  buildWhatsAppClosingSummary,
} from '../src/utils/monthlyStatementUtils.js';
import {
  getExpenseIvaCreditAmount,
  getExpenseNetoAmount,
  calculateF29WithCarryover,
} from '../src/views/admin/adminUtils.js';

test('Caso exacto del usuario ($1.000.000 ventas, $100.000 IVA, 10% crecimiento, Opción A)', () => {
  const orders = [
    { id: 'PED-1', channel: 'web', total: 800000, status: 'entregado', paymentMethod: 'Web', city: 'Frutillar', deliveredByName: 'Ignacio Alarcón' },
    { id: 'PED-2', channel: 'manual', total: 200000, status: 'entregado', paymentMethod: 'Transferencia', city: 'Frutillar', deliveredByName: 'Alamiro Huerta' },
  ];
  const expenses = [
    { id: 'e1', category: 'fijo', description: 'Arriendo bodega', amount: 80000 },
  ];

  const distById = {
    'PED-1': {
      productCostWithIva: 480000,
      paymentFee: 20000,
      deliveryCost: 24000,
      isDelivered: true,
      isIgnacio: true,
      isAlamiro: false,
      zoneName: 'Frutillar',
    },
    'PED-2': {
      productCostWithIva: 120000,
      paymentFee: 0,
      deliveryCost: 6000,
      isDelivered: true,
      isIgnacio: false,
      isAlamiro: true,
      zoneName: 'Frutillar',
    },
  };

  const stmt = calculateMonthlyIncomeStatement({
    orders,
    expenses,
    f29Summary: { ivaBalance: 100000 },
    getOrderDistribution: (o) => distById[o.id],
    targetPeriod: '2026-11',
  });

  assert.equal(stmt.sales.total, 1000000);
  assert.equal(stmt.costs.cogsWithIva, 600000);
  assert.equal(stmt.costs.paymentFees, 20000);
  assert.equal(stmt.costs.totalExpenses, 80000);
  assert.equal(stmt.waterfall.profitBeforeIva, 300000);
  assert.equal(stmt.waterfall.ivaPayableF29, 100000);
  assert.equal(stmt.waterfall.profitAfterIva, 200000);
  assert.equal(stmt.waterfall.companyReserveAmount, 20000);
  assert.equal(stmt.waterfall.partnerPool, 180000);

  // Opción A: primero despachos/bencina ($24k Ignacio + $6k Alamiro = $30k), sobrante $150k en 50/50 ($75k cada uno)
  assert.equal(stmt.waterfall.totalDeliveryPaid, 30000);
  assert.equal(stmt.waterfall.remainingProfitForPartners, 150000);
  assert.equal(stmt.partners.ignacio.deliveryFeesPaid, 24000);
  assert.equal(stmt.partners.ignacio.profitShare, 75000);
  assert.equal(stmt.partners.ignacio.totalTransfer, 99000);
  assert.equal(stmt.partners.alamiro.deliveryFeesPaid, 6000);
  assert.equal(stmt.partners.alamiro.profitShare, 75000);
  assert.equal(stmt.partners.alamiro.totalTransfer, 81000);
  assert.equal(stmt.waterfall.totalPartnerPayout, 180000);

  // Cuadre exacto al peso
  assert.equal(stmt.reconciliation.isBalanced, true);
  assert.equal(stmt.reconciliation.difference, 0);
  assert.equal(stmt.reconciliation.liquidSalesIn, 980000);
  assert.equal(stmt.reconciliation.totalAllocated, 980000);

  const wa = buildWhatsAppClosingSummary(stmt, 'Noviembre 2026');
  assert.match(wa, /Ignacio Alarcón.*\$99\.000/);
  assert.match(wa, /Alamiro Huerta.*\$81\.000/);
});

test('Mes con remanente de IVA a favor (ivaBalance negativo -> ivaPayableF29 = 0)', () => {
  const orders = [
    { id: 'PED-1', channel: 'web', total: 500000, status: 'entregado', paymentMethod: 'Transferencia' },
  ];
  const stmt = calculateMonthlyIncomeStatement({
    orders,
    expenses: [{ id: 'e1', category: 'packaging', amount: 25000 }],
    f29Summary: { ivaBalance: -85000 },
    getOrderDistribution: () => ({
      productCostWithIva: 300000,
      paymentFee: 0,
      deliveryCost: 5000,
      isDelivered: true,
      isIgnacio: true,
      isAlamiro: false,
      zoneName: 'Frutillar',
    }),
    targetPeriod: '2026-11',
  });

  assert.equal(stmt.waterfall.profitBeforeIva, 175000);
  assert.equal(stmt.waterfall.ivaPayableF29, 0);
  assert.equal(stmt.waterfall.ivaCreditRemaining, 85000);
  assert.equal(stmt.waterfall.companyReserveAmount, 17500);
  assert.equal(stmt.waterfall.partnerPool, 157500);
  assert.equal(stmt.partners.ignacio.deliveryFeesPaid, 5000);
  assert.equal(stmt.waterfall.remainingProfitForPartners, 152500);
  assert.equal(stmt.partners.ignacio.profitShare + stmt.partners.alamiro.profitShare, 152500);
  assert.equal(stmt.reconciliation.difference, 0);
});

test('Mes mixto Delivery + POS con horas desiguales (70% Ignacio / 30% Alamiro) cuadra al peso exacto', () => {
  const orders = [
    { id: 'DEL-1', channel: 'web', total: 400000, status: 'entregado', paymentMethod: 'Transferencia' },
    { id: 'POS-1', channel: 'pos', total: 400000, status: 'entregado', paymentMethod: 'Efectivo' },
  ];
  const distMap = {
    'DEL-1': { productCostWithIva: 250000, paymentFee: 0, deliveryCost: 10000, isDelivered: true, isIgnacio: false, isAlamiro: true, zoneName: 'Llanquihue' },
    'POS-1': { productCostWithIva: 260000, paymentFee: 0, deliveryCost: 0, isDelivered: true, isIgnacio: true, isAlamiro: false, zoneName: 'POS' },
  };
  const posSplit = {
    totalPosNetProfit: 140000,
    totalMinutes: 600,
    ignacio: { minutes: 420, hoursLabel: '7h', sharePercent: 70, shiftsCount: 2 },
    alamiro: { minutes: 180, hoursLabel: '3h', sharePercent: 30, shiftsCount: 1 },
    dailyBreakdown: [],
  };

  const stmt = calculateMonthlyIncomeStatement({
    orders,
    expenses: [{ id: 'e1', category: 'servicios', amount: 30001 }], // número impar a propósito para probar redondeo al peso
    f29Summary: { ivaBalance: 40000 },
    posSplit,
    getOrderDistribution: (o) => distMap[o.id],
    targetPeriod: '2026-11',
  });

  // Delivery contrib = 400k - 250k - 10k = 140k; POS contrib = 140k -> 50% delivery, 50% POS
  // profitBeforeIva = 800k - 510k - 30001 = 259999
  // profitAfterIva = 259999 - 40000 = 219999
  // companyReserve10 = round(21999.9) = 22000
  // partnerPool = 197999 -> menos $10000 despachos Alamiro = 187999
  assert.equal(stmt.waterfall.partnerPool, 197999);
  assert.equal(stmt.partners.alamiro.deliveryFeesPaid, 10000);
  assert.equal(stmt.waterfall.remainingProfitForPartners, 187999);
  assert.equal(stmt.partners.ignacio.profitShare + stmt.partners.alamiro.profitShare, 187999);
  // Ignacio debe ganar más que Alamiro en la parte POS (70% vs 30%)
  assert.ok(stmt.partners.ignacio.posProfitShare > stmt.partners.alamiro.posProfitShare);
  assert.equal(stmt.waterfall.totalPartnerPayout, stmt.waterfall.partnerPool);
  assert.equal(stmt.reconciliation.isBalanced, true);
  assert.equal(stmt.reconciliation.difference, 0);
});

test('Mes con ganancia menor al IVA: protege empresa, reserva 10% = $0, transferencias = $0', () => {
  const orders = [
    { id: 'DEL-1', channel: 'web', total: 200000, status: 'entregado', paymentMethod: 'Transferencia' },
  ];
  const stmt = calculateMonthlyIncomeStatement({
    orders,
    expenses: [{ id: 'e1', category: 'fijo', amount: 50000 }],
    f29Summary: { ivaBalance: 80000 },
    getOrderDistribution: () => ({
      productCostWithIva: 100000,
      paymentFee: 0,
      deliveryCost: 12000,
      isDelivered: true,
      isIgnacio: true,
      isAlamiro: false,
      zoneName: 'Puerto Varas',
    }),
    targetPeriod: '2026-11',
  });

  // profitBeforeIva = 200k - 100k - 50k = 50k < IVA 80k
  assert.equal(stmt.waterfall.profitBeforeIva, 50000);
  assert.equal(stmt.waterfall.ivaReservedFromProfit, 50000);
  assert.equal(stmt.waterfall.ivaShortfall, 30000);
  assert.equal(stmt.waterfall.companyReserveAmount, 0);
  assert.equal(stmt.waterfall.partnerPool, 0);
  assert.equal(stmt.partners.ignacio.totalTransfer, 0);
  assert.equal(stmt.partners.alamiro.totalTransfer, 0);
  assert.equal(stmt.partners.ignacio.deliveryFeesPending, 12000);
  assert.equal(stmt.reconciliation.isBalanced, true);
  assert.equal(stmt.reconciliation.difference, 0);
});

test('Mes con pozo positivo pero menor que el total de despachos: no toca IVA ni 10%', () => {
  const orders = [
    { id: 'DEL-1', channel: 'web', total: 200000, status: 'entregado', paymentMethod: 'Transferencia' },
    { id: 'DEL-2', channel: 'web', total: 100000, status: 'entregado', paymentMethod: 'Transferencia' },
  ];
  const distMap = {
    'DEL-1': { productCostWithIva: 140000, paymentFee: 0, deliveryCost: 15000, isDelivered: true, isIgnacio: true, isAlamiro: false, zoneName: 'Puerto Varas' },
    'DEL-2': { productCostWithIva: 70000, paymentFee: 0, deliveryCost: 5000, isDelivered: true, isIgnacio: false, isAlamiro: true, zoneName: 'Frutillar' },
  };
  // profitBeforeIva = 300k - 210k - 70k = 20k; IVA = 10k -> profitAfterIva = 10k -> 10% = 1k -> partnerPool = 9k (< 20k despachos)
  const stmt = calculateMonthlyIncomeStatement({
    orders,
    expenses: [{ id: 'e1', category: 'fijo', amount: 70000 }],
    f29Summary: { ivaBalance: 10000 },
    getOrderDistribution: (o) => distMap[o.id],
    targetPeriod: '2026-11',
  });

  assert.equal(stmt.waterfall.ivaReservedFromProfit, 10000);
  assert.equal(stmt.waterfall.companyReserveAmount, 1000);
  assert.equal(stmt.waterfall.partnerPool, 9000);
  assert.equal(stmt.waterfall.totalPartnerPayout, 9000);
  assert.equal(stmt.waterfall.remainingProfitForPartners, 0);
  assert.equal(stmt.waterfall.totalDeliveryPending, 11000);
  assert.equal(stmt.reconciliation.isBalanced, true);
  assert.equal(stmt.reconciliation.difference, 0);
});

test('computePaidClosingsOutflow y computeAccumulatedCompanyReserve filtran correctamente por estado', () => {
  const closings = [
    { period: '2026-10', status: 'pagado', totalPartnerPayout: 180000, companyReserveAmount: 20000 },
    { period: '2026-11', status: 'cerrado', totalPartnerPayout: 250000, companyReserveAmount: 28000 },
  ];

  // Solo el cierre pagado descuenta de Caja Real
  assert.equal(computePaidClosingsOutflow(closings), 180000);
  // El fondo acumulado cuenta ambos cierres guardados
  assert.equal(computeAccumulatedCompanyReserve(closings), 48000);
});

test('getExpenseIvaCreditAmount y getExpenseNetoAmount calculan IVA crédito y monto sin IVA al peso', () => {
  // 1. Factura con IVA explícito guardado en el documento
  const facturaExplicita = { documentType: 'factura', amount: 119000, iva: 19005 };
  assert.equal(getExpenseIvaCreditAmount(facturaExplicita), 19005);
  assert.equal(getExpenseNetoAmount(facturaExplicita), 99995);

  // 2. Factura sin IVA explícito -> deriva 19% exacto (total - round(total / 1.19))
  const facturaDerivada = { documentType: 'factura', amount: 50000 };
  const expectedNeto = Math.round(50000 / 1.19);
  assert.equal(getExpenseIvaCreditAmount(facturaDerivada), 50000 - expectedNeto);
  assert.equal(getExpenseNetoAmount(facturaDerivada), expectedNeto);

  // 3. Boleta simple -> sin derecho a crédito fiscal (IVA = 0, neto = total)
  const boleta = { documentType: 'boleta', amount: 35000, iva: 5588 };
  assert.equal(getExpenseIvaCreditAmount(boleta), 0);
  assert.equal(getExpenseNetoAmount(boleta), 35000);
});

test('calculateF29WithCarryover coincide al peso con helpers de gastos, desglose POS y arrastre de remanente', () => {
  const orders = [
    { id: 'W1', channel: 'web', total: 119000, date: '2026-11-05', status: 'entregado', paymentStatus: 'pagado' },
    { id: 'M1', channel: 'manual', total: 59500, date: '2026-11-10', status: 'entregado', paymentStatus: 'pagado' },
    { id: 'P1', channel: 'pos', total: 238000, date: '2026-11-12', status: 'entregado', paymentStatus: 'pagado' },
  ];
  const invoices = [
    // Mes anterior (octubre) con fuerte IVA crédito para generar remanente
    { id: 'INV-OCT', date: '2026-10-15', total: 238000, iva: 38000, netTotal: 200000 },
    // Noviembre
    { id: 'INV-NOV', date: '2026-11-02', total: 119000, iva: 19000, netTotal: 100000 },
  ];
  const expenses = [
    { id: 'EXP-1', date: '2026-11-03', documentType: 'factura', amount: 119000, iva: 19005 },
    { id: 'EXP-2', date: '2026-11-04', documentType: 'factura', amount: 50000 },
    { id: 'EXP-3', date: '2026-11-06', documentType: 'boleta', amount: 25000 },
  ];

  const f29Nov = calculateF29WithCarryover({
    orders,
    invoices,
    expenses,
    targetPeriod: '2026-11',
  });

  // Paridad exacta con helpers de gastos
  const expectedExpensesIva = expenses.reduce((sum, e) => sum + getExpenseIvaCreditAmount(e), 0);
  const expectedExpensesNetoWithFactura = expenses.reduce(
    (sum, e) => sum + (getExpenseIvaCreditAmount(e) > 0 ? getExpenseNetoAmount(e) : 0),
    0,
  );
  assert.equal(f29Nov.expensesIvaCredito, expectedExpensesIva);
  assert.equal(f29Nov.expensesNetoWithFactura, expectedExpensesNetoWithFactura);
  assert.equal(f29Nov.expenseInvoicesCount, 2);

  // Desglose por canal incluyendo POS
  assert.equal(f29Nov.webIvaDebito, 19000);
  assert.equal(f29Nov.manualIvaDebito, 9500);
  assert.equal(f29Nov.posIvaDebito, 38000);
  assert.equal(f29Nov.ivaDebito, 66500);

  // Arrastre automático del remanente de octubre ($38.000)
  assert.equal(f29Nov.remanenteAnterior, 38000);
  assert.equal(f29Nov.totalIvaCredito, 19000 + expectedExpensesIva + 38000);
  assert.equal(f29Nov.ivaBalance, f29Nov.ivaDebito - f29Nov.totalIvaCredito);
  assert.equal(f29Nov.ivaStatus, 'remanente');
});
