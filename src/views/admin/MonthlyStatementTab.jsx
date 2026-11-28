import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  FileCheck2,
  History,
  Landmark,
  Lock,
  PiggyBank,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Unlock,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatCLP, formatCLPDate, formatPeriodLabel } from './adminUtils.js';
import {
  buildWhatsAppClosingSummary,
  computeAccumulatedCompanyReserve,
} from '../../utils/monthlyStatementUtils.js';

function formatDateTimeChile(isoStr) {
  if (!isoStr) return '';
  try {
    return new Intl.DateTimeFormat('es-CL', {
      timeZone: 'America/Santiago',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoStr));
  } catch {
    return formatCLPDate(isoStr);
  }
}

export default function MonthlyStatementTab({
  liveStatement,
  financesPeriodFilter,
  currentYM,
  monthlyClosings = [],
  realCashPosition,
  totalInventoryCost = 0,
  onSelectPeriod,
  onCloseMonth,
  onMarkClosingPaid,
  onReopenMonth,
  onGoToTab,
  isSavingClosing = false,
  showToast,
}) {
  const [expandedRow, setExpandedRow] = useState(null); // 'sales' | 'expenses' | 'deliveries' | null
  const [showPosDetails, setShowPosDetails] = useState(false);
  const [showCashFormula, setShowCashFormula] = useState(false);
  const [compareLiveMode, setCompareLiveMode] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // Modales locales de confirmación
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [closingNotes, setClosingNotes] = useState('');
  const [isMarkPaidModalOpen, setIsMarkPaidModalOpen] = useState(false);
  const [paidNotes, setPaidNotes] = useState('');
  const [isReopenModalOpen, setIsReopenModalOpen] = useState(false);

  const isSpecificMonth = financesPeriodFilter !== 'todos';
  const periodLabel = isSpecificMonth
    ? formatPeriodLabel(financesPeriodFilter)
    : 'Todo el histórico (consolidado)';

  const savedClosing = useMemo(
    () => (isSpecificMonth ? (monthlyClosings || []).find((c) => c.period === financesPeriodFilter) || null : null),
    [isSpecificMonth, monthlyClosings, financesPeriodFilter]
  );

  // Cuando el mes está cerrado y no estamos en modo "comparar en vivo", usamos la foto congelada
  const hasSnapshot = Boolean(savedClosing?.snapshot && savedClosing.snapshot.waterfall && savedClosing.snapshot.partners);
  const activeStatement = hasSnapshot && !compareLiveMode ? savedClosing.snapshot : liveStatement;

  const { sales, costs, waterfall, partners, reconciliation, warnings = [], cashFlowMonth } = activeStatement || {};

  // Detectar si los números en vivo cambiaron respecto a la foto congelada
  const liveDiffFromSnapshot = useMemo(() => {
    if (!hasSnapshot || !liveStatement) return 0;
    return (liveStatement.waterfall?.partnerPool || 0) - (savedClosing.snapshot.waterfall?.partnerPool || 0);
  }, [hasSnapshot, liveStatement, savedClosing]);

  const accumulatedReserve10 = useMemo(
    () => computeAccumulatedCompanyReserve(monthlyClosings),
    [monthlyClosings]
  );

  const totalPaidToPartnersAllTime = useMemo(
    () =>
      (monthlyClosings || [])
        .filter((c) => c.status === 'pagado')
        .reduce((sum, c) => sum + (Number(c.totalPartnerPayout) || 0), 0),
    [monthlyClosings]
  );

  // Proporciones para la barra visual de destino de la plata líquida de ventas
  const allocationBar = useMemo(() => {
    if (!activeStatement) return { total: 0, stockW: 0, expW: 0, companyW: 0, partnersW: 0 };
    const stock = Math.max(0, costs.cogsWithIva || 0);
    const exp = Math.max(0, costs.totalExpenses || 0);
    const company = Math.max(0, waterfall.totalCompanyRetained || 0);
    const partnerAmt = Math.max(0, waterfall.totalPartnerPayout || 0);
    const total = stock + exp + company + partnerAmt;
    if (total <= 0) return { total: 0, stockW: 0, expW: 0, companyW: 0, partnersW: 0 };
    return {
      total,
      stockW: (stock / total) * 100,
      expW: (exp / total) * 100,
      companyW: (company / total) * 100,
      partnersW: (partnerAmt / total) * 100,
    };
  }, [activeStatement, costs, waterfall]);

  // Chequeo de liquidez en caja real para cubrir este cierre
  const liquidityCheck = useMemo(() => {
    const cashAvailable = Number(realCashPosition?.realCashBalance) || 0;
    const isAlreadyPaid = savedClosing?.status === 'pagado';
    const pendingPartnerPayout = isAlreadyPaid ? 0 : Math.max(0, waterfall?.totalPartnerPayout || 0);
    const ivaNeeded = Math.max(0, waterfall?.ivaPayableF29 || 0);
    const neededCash = pendingPartnerPayout + ivaNeeded;
    const cashAfterObligations = cashAvailable - neededCash;
    return {
      cashAvailable,
      isAlreadyPaid,
      pendingPartnerPayout,
      ivaNeeded,
      neededCash,
      cashAfterObligations,
      isEnough: cashAfterObligations >= 0,
    };
  }, [realCashPosition, savedClosing, waterfall]);

  const handleCopyWhatsApp = async () => {
    const text = buildWhatsAppClosingSummary(activeStatement, periodLabel, savedClosing);
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedWhatsApp(true);
      showToast?.('Resumen del mes copiado y listo para pegar en WhatsApp.');
      setTimeout(() => setCopiedWhatsApp(false), 2600);
    } catch {
      showToast?.('No se pudo copiar automáticamente al portapapeles.');
    }
  };

  const handleConfirmCloseMonth = async () => {
    if (!onCloseMonth || !isSpecificMonth) return;
    const ok = await onCloseMonth(financesPeriodFilter, liveStatement, closingNotes.trim());
    if (ok) {
      setIsCloseModalOpen(false);
      setClosingNotes('');
      setCompareLiveMode(false);
    }
  };

  const handleConfirmMarkPaid = async () => {
    if (!onMarkClosingPaid || !savedClosing) return;
    const ok = await onMarkClosingPaid(savedClosing.period, paidNotes.trim() || savedClosing.notes || '');
    if (ok) {
      setIsMarkPaidModalOpen(false);
      setPaidNotes('');
    }
  };

  const handleConfirmReopen = async () => {
    if (!onReopenMonth || !savedClosing) return;
    const ok = await onReopenMonth(savedClosing.period);
    if (ok) {
      setIsReopenModalOpen(false);
      setCompareLiveMode(false);
    }
  };

  if (!activeStatement) return null;

  const isClosed = Boolean(savedClosing);
  const isPaid = savedClosing?.status === 'pagado';

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* 1. CABECERA DE ESTADO DEL MES Y ACCIONES                              */}
      {/* ===================================================================== */}
      <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                isPaid
                  ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                  : isClosed
                    ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#D97706]'
                    : 'bg-[#FEF3C7] border-[#FDE68A]/70 text-[#D97706]'
              }`}
            >
              {isPaid ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : isClosed ? (
                <Lock className="w-5 h-5" />
              ) : (
                <FileCheck2 className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#111827] tracking-tight capitalize">
                  Resultado y Cierre · {periodLabel}
                </h2>
                {!isSpecificMonth ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    Vista consolidada
                  </span>
                ) : isPaid ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Cerrado y pagado
                  </span>
                ) : isClosed ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Cerrado (pendiente transferencia)
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80">
                    Mes abierto (en vivo)
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {isPaid
                  ? `Cerrado por ${savedClosing.closedByName} (${formatDateTimeChile(savedClosing.closedAt)}) · Transferencias confirmadas el ${formatDateTimeChile(savedClosing.paidAt)}.`
                  : isClosed
                    ? `Foto congelada guardada el ${formatDateTimeChile(savedClosing.closedAt)} por ${savedClosing.closedByName}. Confirma cuando se realicen las transferencias.`
                    : 'Cuadre claro de ventas, costos, gastos, IVA, ahorro 10% empresa y reparto exacto entre Ignacio y Alamiro.'}
              </p>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="px-3.5 py-2 rounded-full bg-[#F8FAFC] hover:bg-[#FEF3C7]/60 border border-[#EAECEF] text-slate-700 hover:text-[#111827] text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
              title="Copiar resumen en formato WhatsApp"
            >
              {copiedWhatsApp ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#D97706]" />}
              <span>{copiedWhatsApp ? 'Copiado' : 'Copiar WhatsApp'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-full bg-[#F8FAFC] hover:bg-slate-100 border border-[#EAECEF] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
              title="Imprimir o guardar como PDF"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Imprimir / PDF</span>
            </button>

            {!isSpecificMonth && (
              <button
                type="button"
                onClick={() => onSelectPeriod?.(currentYM)}
                className="px-4 py-2 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Ir al mes actual para cerrar</span>
              </button>
            )}

            {isSpecificMonth && !isClosed && (
              <button
                type="button"
                disabled={isSavingClosing}
                onClick={() => {
                  setClosingNotes('');
                  setIsCloseModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Cerrar mes</span>
              </button>
            )}

            {isSpecificMonth && isClosed && !isPaid && (
              <button
                type="button"
                disabled={isSavingClosing}
                onClick={() => {
                  setPaidNotes(savedClosing?.notes || '');
                  setIsMarkPaidModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Marcar transferencias pagadas</span>
              </button>
            )}

            {isSpecificMonth && isClosed && (
              <button
                type="button"
                disabled={isSavingClosing}
                onClick={() => setIsReopenModalOpen(true)}
                className="px-3 py-2 rounded-full bg-white hover:bg-rose-50 border border-[#EAECEF] hover:border-rose-200 text-slate-500 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                title="Reabrir este mes para corregir algún movimiento"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reabrir</span>
              </button>
            )}
          </div>
        </div>

        {/* Banner si el mes cerrado tiene cambios posteriores en vivo */}
        {isClosed && liveDiffFromSnapshot !== 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {compareLiveMode
                  ? `Estás viendo los datos en vivo recalculados (diferencia de ${formatCLP(liveDiffFromSnapshot)} en el pozo respecto al cierre guardado).`
                  : `Este mes está congelado con su foto oficial, aunque se detectó un movimiento posterior de ${formatCLP(liveDiffFromSnapshot)} en los datos en vivo.`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCompareLiveMode((prev) => !prev)}
              className="px-3 py-1 rounded-full bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100 transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
            >
              {compareLiveMode ? 'Volver a foto congelada' : 'Ver datos en vivo'}
            </button>
          </div>
        )}

        {/* Alertas operativas previas al cierre */}
        {warnings.length > 0 && !isPaid && (
          <div className="space-y-2">
            {warnings.map((w) => (
              <div
                key={w.id}
                className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 ${
                  w.severity === 'rose'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : w.severity === 'blue'
                      ? 'bg-sky-50 border-sky-200 text-sky-900'
                      : 'bg-amber-50/70 border-amber-200/80 text-amber-900'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{w.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 2. CUATRO TARJETAS KPI PRINCIPALES (LENGUAJE SIMPLE)                  */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Ventas del mes */}
        <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-600">Ventas del mes</span>
              <span className="w-9 h-9 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A]/60 flex items-center justify-center text-[#D97706]">
                <ShoppingBag className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#111827] tracking-tight tabular-nums leading-none">
                {formatCLP(sales.total)}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium space-y-1 pt-3 border-t border-[#EAECEF]">
            <div className="flex justify-between">
              <span>{activeStatement.ordersCount} ventas pagadas</span>
              <span className="font-semibold text-[#111827] tabular-nums">Líq: {formatCLP(sales.liquidIn)}</span>
            </div>
            <div className="text-slate-400 truncate">
              Web {formatCLP(sales.web)} · Manual {formatCLP(sales.manual)}
              {sales.pos > 0 ? ` · POS ${formatCLP(sales.pos)}` : ''}
            </div>
          </div>
        </div>

        {/* KPI 2: Ganancia del mes (antes de IVA) */}
        <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-600">Ganancia del mes</span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  waterfall.profitBeforeIva >= 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                    : 'bg-rose-50 text-rose-700 border-rose-200/70'
                }`}
              >
                {waterfall.profitBeforeIva >= 0 ? 'Antes de IVA' : 'Déficit'}
              </span>
            </div>
            <div className="mt-3 flex items-baseline">
              <span
                className={`text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums leading-none ${
                  waterfall.profitBeforeIva >= 0 ? 'text-[#111827]' : 'text-rose-600'
                }`}
              >
                {formatCLP(waterfall.profitBeforeIva)}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium space-y-1 pt-3 border-t border-[#EAECEF]">
            <div className="flex justify-between">
              <span>Stock repuesto:</span>
              <span className="font-semibold text-[#111827] tabular-nums">-{formatCLP(costs.cogsWithIva)}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Gastos + comisiones:</span>
              <span className="tabular-nums">-{formatCLP(costs.totalExpenses + costs.paymentFees)}</span>
            </div>
          </div>
        </div>

        {/* KPI 3: Queda guardado en la empresa (IVA + 10%) */}
        <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-600">Queda en la empresa</span>
              <span className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-200/70 flex items-center justify-center text-sky-700">
                <PiggyBank className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#111827] tracking-tight tabular-nums leading-none">
                {formatCLP(waterfall.totalCompanyRetained)}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium space-y-1 pt-3 border-t border-[#EAECEF]">
            <div className="flex justify-between">
              <span>Para IVA (F29):</span>
              <span className={`font-semibold tabular-nums ${waterfall.ivaPayableF29 > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {waterfall.ivaPayableF29 > 0 ? formatCLP(waterfall.ivaReservedFromProfit) : '$0 (a favor)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Fondo crecimiento ({activeStatement.reserveRatePercent}%):</span>
              <span className="font-semibold text-sky-700 tabular-nums">+{formatCLP(waterfall.companyReserveAmount)}</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Total a transferir a socios */}
        <div className="finset-card bg-white border border-[#FDE68A] rounded-3xl p-5 flex flex-col justify-between gap-3 bg-gradient-to-br from-white to-[#FFFBEB]">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#78350F]">A transferir a socios</span>
              <span className="w-9 h-9 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#D97706]">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#D97706] tracking-tight tabular-nums leading-none">
                {formatCLP(waterfall.totalPartnerPayout)}
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-600 font-medium space-y-1 pt-3 border-t border-[#FDE68A]/70">
            <div className="flex justify-between">
              <span>Ignacio Alarcón:</span>
              <strong className="text-[#111827] tabular-nums">{formatCLP(partners.ignacio.totalTransfer)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Alamiro Huerta:</span>
              <strong className="text-[#111827] tabular-nums">{formatCLP(partners.alamiro.totalTransfer)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. ESCALERA DEL MES (ESTADO DE RESULTADOS PASO A PASO + CUADRE)       */}
      {/* ===================================================================== */}
      <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAECEF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              Cómo se formó el resultado del mes
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Orden exacto de prioridades: primero se asegura la empresa (stock, gastos, IVA y 10% ahorro) y luego se reparte el sobrante
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border self-start sm:self-auto ${
              reconciliation.isBalanced
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {reconciliation.isBalanced
                ? 'Cuadrado al peso · Diferencia $0'
                : `Revisar cuadre: ${formatCLP(reconciliation.difference)}`}
            </span>
          </span>
        </div>

        <div className="divide-y divide-[#EAECEF] text-xs sm:text-sm">
          {/* Fila 1: Ventas pagadas (expandible) */}
          <div className="bg-white">
            <button
              type="button"
              onClick={() => setExpandedRow((prev) => (prev === 'sales' ? null : 'sales'))}
              className="w-full px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0">
                  +
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-[#111827] flex items-center gap-1.5">
                    <span>Ventas pagadas del mes</span>
                    {expandedRow === 'sales' ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {activeStatement.ordersCount} pedido(s) pagados · clic para ver por canal y medio de pago
                  </div>
                </div>
              </div>
              <span className="font-extrabold text-[#111827] tabular-nums shrink-0">
                {formatCLP(sales.total)}
              </span>
            </button>

            {expandedRow === 'sales' && (
              <div className="px-6 pb-4 pt-1 bg-[#F8FAFC] border-t border-[#EAECEF]/70 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white border border-[#EAECEF] space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Por canal de venta</div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tienda Web ({sales.webCount})</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.web)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Pedidos Manuales ({sales.manualCount})</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.manual)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tienda Física POS ({sales.posCount})</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.pos)}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white border border-[#EAECEF] space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 uppercase">Cómo pagaron los clientes</div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Transferencia bancaria</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.byPayment.transfer)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Botón Web / Mercado Pago</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.byPayment.web)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tarjeta física (POS / máquina)</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.byPayment.card)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Efectivo</span>
                    <span className="font-bold tabular-nums">{formatCLP(sales.byPayment.cash)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Fila 2: Costo de mercadería vendida */}
          <div className="px-6 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-amber-50 text-amber-700 font-bold text-xs flex items-center justify-center shrink-0">
                −
              </span>
              <div>
                <div className="font-semibold text-slate-800">Reposición de mercadería vendida</div>
                <div className="text-[11px] text-slate-400">
                  Costo real con IVA de lo vendido · esta plata se queda en la empresa para volver a comprar stock
                </div>
              </div>
            </div>
            <span className="font-bold text-slate-700 tabular-nums shrink-0">
              -{formatCLP(costs.cogsWithIva)}
            </span>
          </div>

          {/* Subtotal: Lo que dejaron las ventas */}
          <div className="px-6 py-3 bg-[#F8FAFC] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-white border border-[#EAECEF] text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                =
              </span>
              <span className="font-bold text-slate-700">
                Lo que dejaron las ventas ({costs.grossMarginPercent}%)
              </span>
            </div>
            <span className="font-extrabold text-[#111827] tabular-nums">
              {formatCLP(costs.grossSalesMargin)}
            </span>
          </div>

          {/* Fila 3: Comisiones tarjeta / MP */}
          <div className="px-6 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-600 font-bold text-xs flex items-center justify-center shrink-0">
                −
              </span>
              <div>
                <div className="font-semibold text-slate-800">Comisiones de Mercado Pago y tarjetas</div>
                <div className="text-[11px] text-slate-400">
                  Descontado automáticamente antes de que llegue la plata a la cuenta (con IVA)
                </div>
              </div>
            </div>
            <span className="font-bold text-rose-600 tabular-nums shrink-0">
              -{formatCLP(costs.paymentFees)}
            </span>
          </div>

          {/* Fila 4: Gastos del mes (expandible por categoría) */}
          <div>
            <button
              type="button"
              onClick={() => setExpandedRow((prev) => (prev === 'expenses' ? null : 'expenses'))}
              className="w-full px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors cursor-pointer text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-rose-50 text-rose-600 font-bold text-xs flex items-center justify-center shrink-0">
                  −
                </span>
                <div>
                  <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <span>Gastos del mes (cuenta empresa)</span>
                    {costs.expensesCount > 0 &&
                      (expandedRow === 'expenses' ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ))}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {costs.expensesCount === 0
                      ? 'Sin gastos operacionales registrados este mes'
                      : `${costs.expensesCount} gasto(s) registrado(s) · clic para ver detalle por categoría`}
                  </div>
                </div>
              </div>
              <span className="font-bold text-rose-600 tabular-nums shrink-0">
                -{formatCLP(costs.totalExpenses)}
              </span>
            </button>

            {expandedRow === 'expenses' && costs.expensesByCategory.length > 0 && (
              <div className="px-6 pb-4 pt-1 bg-[#F8FAFC] border-t border-[#EAECEF]/70">
                <div className="p-3.5 rounded-2xl bg-white border border-[#EAECEF] space-y-2 text-xs">
                  {costs.expensesByCategory.map((cat) => (
                    <div key={cat.key} className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">
                        {cat.emoji} {cat.label} ({cat.count})
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">-{formatCLP(cat.amount)}</span>
                    </div>
                  ))}
                  {onGoToTab && (
                    <div className="pt-2 border-t border-[#EAECEF] text-right">
                      <button
                        type="button"
                        onClick={() => onGoToTab('gastos')}
                        className="text-[11px] font-semibold text-[#D97706] hover:text-[#B45309] cursor-pointer"
                      >
                        Ver todos los gastos →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Subtotal: Ganancia del mes (antes de IVA) */}
          <div className="px-6 py-3.5 bg-[#FAF8F4] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#FEF3C7] text-[#D97706] font-bold text-xs flex items-center justify-center shrink-0">
                =
              </span>
              <span className="font-extrabold text-[#111827]">Ganancia del mes (antes de IVA)</span>
            </div>
            <span
              className={`font-extrabold text-base tabular-nums ${
                waterfall.profitBeforeIva >= 0 ? 'text-[#111827]' : 'text-rose-600'
              }`}
            >
              {formatCLP(waterfall.profitBeforeIva)}
            </span>
          </div>

          {/* Fila 5: Reserva IVA F29 */}
          <div className="px-6 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-sky-50 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0">
                1°
              </span>
              <div>
                <div className="font-semibold text-slate-800 flex flex-wrap items-center gap-2">
                  <span>Reserva para pagar IVA del mes (F29)</span>
                  {waterfall.ivaPayableF29 === 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Cubierto con saldo a favor ({formatCLP(waterfall.ivaCreditRemaining)})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {waterfall.ivaPayableF29 > 0
                    ? 'Se separa primero para pagar al SII el día 20 del mes siguiente'
                    : 'Este mes no toca pagar IVA al SII gracias al crédito fiscal acumulado'}
                </div>
              </div>
            </div>
            <span
              className={`font-bold tabular-nums shrink-0 ${
                waterfall.ivaPayableF29 > 0 ? 'text-sky-700' : 'text-emerald-700'
              }`}
            >
              {waterfall.ivaPayableF29 > 0 ? `-${formatCLP(waterfall.ivaReservedFromProfit)}` : '$0'}
            </span>
          </div>

          {/* Fila 6: Fondo de crecimiento 10% */}
          <div className="px-6 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-full bg-sky-50 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0">
                2°
              </span>
              <div>
                <div className="font-semibold text-slate-800">
                  Fondo de crecimiento empresa ({activeStatement.reserveRatePercent}%)
                </div>
                <div className="text-[11px] text-slate-400">
                  {waterfall.profitAfterIva > 0
                    ? `${activeStatement.reserveRatePercent}% sobre los ${formatCLP(waterfall.profitAfterIva)} que quedaron después de cubrir el IVA`
                    : 'Solo se reserva cuando queda ganancia positiva después de cubrir el IVA'}
                </div>
              </div>
            </div>
            <span className="font-bold text-sky-700 tabular-nums shrink-0">
              -{formatCLP(waterfall.companyReserveAmount)}
            </span>
          </div>

          {/* Resultado Final: Pozo disponible para socios */}
          <div className="px-6 py-4 bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7]/60 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#D97706] text-white font-bold text-xs flex items-center justify-center shrink-0">
                =
              </span>
              <div>
                <div className="font-extrabold text-[#111827] text-sm sm:text-base">
                  Pozo disponible para socios (90% restante)
                </div>
                <div className="text-[11px] text-[#78350F]">
                  De aquí salen primero los despachos/bencina ({formatCLP(waterfall.totalDeliveryPaid)}) y luego la ganancia sobrante ({formatCLP(waterfall.remainingProfitForPartners)})
                </div>
              </div>
            </div>
            <span className="font-extrabold text-lg sm:text-xl text-[#D97706] tabular-nums shrink-0">
              {formatCLP(waterfall.partnerPool)}
            </span>
          </div>
        </div>

        {/* Barra visual de destino del 100% de la plata líquida de ventas */}
        <div className="p-5 sm:px-6 bg-[#F8FAFC] border-t border-[#EAECEF] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#111827]">
              ¿A dónde fue cada peso líquido de las ventas ({formatCLP(reconciliation.liquidSalesIn)})?
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Stock ({formatCLP(costs.cogsWithIva)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Gastos ({formatCLP(costs.totalExpenses)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> IVA + 10% ({formatCLP(waterfall.totalCompanyRetained)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Socios ({formatCLP(waterfall.totalPartnerPayout)})
              </span>
            </div>
          </div>

          {allocationBar.total > 0 ? (
            <div className="w-full h-3 rounded-full bg-white border border-[#EAECEF] overflow-hidden flex gap-0.5 p-0.5">
              {allocationBar.stockW > 0 && (
                <div
                  className="h-full first:rounded-l-full last:rounded-r-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${allocationBar.stockW.toFixed(2)}%` }}
                  title={`Reposición stock: ${formatCLP(costs.cogsWithIva)}`}
                />
              )}
              {allocationBar.expW > 0 && (
                <div
                  className="h-full first:rounded-l-full last:rounded-r-full bg-rose-400 transition-all duration-500"
                  style={{ width: `${allocationBar.expW.toFixed(2)}%` }}
                  title={`Gastos del mes: ${formatCLP(costs.totalExpenses)}`}
                />
              )}
              {allocationBar.companyW > 0 && (
                <div
                  className="h-full first:rounded-l-full last:rounded-r-full bg-sky-500 transition-all duration-500"
                  style={{ width: `${allocationBar.companyW.toFixed(2)}%` }}
                  title={`IVA + Fondo 10% empresa: ${formatCLP(waterfall.totalCompanyRetained)}`}
                />
              )}
              {allocationBar.partnersW > 0 && (
                <div
                  className="h-full first:rounded-l-full last:rounded-r-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${allocationBar.partnersW.toFixed(2)}%` }}
                  title={`Transferencias a socios: ${formatCLP(waterfall.totalPartnerPayout)}`}
                />
              )}
            </div>
          ) : (
            <div className="text-center text-[11px] text-slate-400 py-1">
              Sin ventas pagadas en este período todavía
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. REPARTO DETALLADO DE SOCIOS (IGNACIO vs ALAMIRO — OPCIÓN A)        */}
      {/* ===================================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              Reparto exacto entre socios
            </h3>
            <p className="text-xs text-slate-500">
              Primero se devuelve la bencina/despachos a quien repartió; la ganancia sobrante se divide 50/50 en delivery y por horas trabajadas en tienda POS
            </p>
          </div>
          {(partners.deliveryZones.length > 0 || partners.posDailyBreakdown.length > 0) && (
            <button
              type="button"
              onClick={() => setShowPosDetails((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-full bg-white hover:bg-[#FEF3C7]/60 border border-[#EAECEF] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Truck className="w-3.5 h-3.5 text-[#D97706]" />
              <span>{showPosDetails ? 'Ocultar detalle de despachos y POS' : 'Ver detalle de despachos y horas POS'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[partners.ignacio, partners.alamiro].map((partner) => (
            <div
              key={partner.key}
              className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-[#EAECEF] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center font-extrabold text-[#D97706] text-base">
                      {partner.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-[#111827]">{partner.name}</h4>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {partner.deliveryCount} despacho(s) entregado(s)
                        {partners.posOrdersCount > 0 ? ` · POS ${partner.posHoursLabel} (${partner.posSharePercent}%)` : ''}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                      isPaid
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                    }`}
                  >
                    {isPaid ? 'Pagado ✓' : 'A transferir'}
                  </span>
                </div>

                {/* Desglose línea por línea */}
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#FDE68A]/70 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Truck className="w-4 h-4 text-[#D97706] shrink-0" />
                      <div className="min-w-0">
                        <div className="font-semibold text-[#111827]">
                          1° Despachos / bencina ({partner.deliveryCount} entregas)
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Repartió {formatCLP(partner.deliveredSales)} en pedidos entregados
                        </div>
                      </div>
                    </div>
                    <span className="font-extrabold text-[#D97706] tabular-nums text-sm shrink-0">
                      +{formatCLP(partner.deliveryFeesPaid)}
                    </span>
                  </div>

                  {partner.deliveryFeesPending > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex justify-between">
                      <span>Despachos pendientes (pozo insuficiente este mes):</span>
                      <strong className="tabular-nums">{formatCLP(partner.deliveryFeesPending)}</strong>
                    </div>
                  )}

                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600 font-medium">
                        2° Ganancia ventas delivery (50%)
                      </span>
                      <span className="font-bold text-[#111827] tabular-nums">
                        +{formatCLP(partner.deliveryProfitShare)}
                      </span>
                    </div>

                    {(partners.posOrdersCount > 0 || partner.posProfitShare > 0) && (
                      <div className="flex items-center justify-between gap-2 text-indigo-700 pt-1.5 border-t border-[#EAECEF]">
                        <span className="font-medium flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            3° Ganancia tienda POS ({partner.posHoursLabel} · {partner.posSharePercent}%)
                          </span>
                        </span>
                        <span className="font-bold tabular-nums">
                          +{formatCLP(partner.posProfitShare)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Total exacto a transferir */}
              <div className="pt-4 border-t border-[#EAECEF] flex items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {isPaid ? 'Total transferido' : 'Total exacto a transferir'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Bencina {formatCLP(partner.deliveryFeesPaid)} + Ganancia {formatCLP(partner.profitShare)}
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#111827] tabular-nums tracking-tight leading-none">
                  {formatCLP(partner.totalTransfer)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Acordeón opcional: detalle de despachos por zona y turnos POS */}
        {showPosDetails && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Despachos por zona */}
            <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EAECEF] pb-3">
                <h4 className="text-sm font-bold text-[#111827]">Despachos entregados por zona</h4>
                <span className="text-xs font-semibold text-[#D97706] tabular-nums">
                  Total {formatCLP(waterfall.totalDeliveryFeesDue)}
                </span>
              </div>
              {partners.deliveryZones.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No hay despachos entregados en este período.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {partners.deliveryZones.map((z) => (
                    <div
                      key={z.zone}
                      className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#111827]">{z.zone}</div>
                        <div className="text-[11px] text-slate-500">
                          Ignacio: {z.ignacioCount} · Alamiro: {z.alamiroCount} ({z.count} total)
                        </div>
                      </div>
                      <span className="font-extrabold text-[#111827] tabular-nums">{formatCLP(z.totalFee)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Turnos POS diarios */}
            <div className="finset-card bg-white border border-[#EAECEF] rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#EAECEF] pb-3">
                <h4 className="text-sm font-bold text-[#111827]">Horas trabajadas en tienda POS</h4>
                <span className="text-xs font-semibold text-indigo-700">
                  Ignacio {partners.ignacio.posHoursLabel} · Alamiro {partners.alamiro.posHoursLabel}
                </span>
              </div>
              {partners.posDailyBreakdown.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">
                  No hay turnos ni ventas POS registradas en este período.
                </p>
              ) : (
                <div className="space-y-2 text-xs max-h-64 overflow-y-auto pr-1">
                  {partners.posDailyBreakdown.map((day) => (
                    <div
                      key={day.date}
                      className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-[#111827]">{formatCLPDate(day.date)}</div>
                        <div className="text-[11px] text-slate-500">
                          {day.salesCount} ventas · Ignacio {Math.round(day.ignacioMinutes)}m · Alamiro {Math.round(day.alamiroMinutes)}m
                        </div>
                      </div>
                      <span className="font-bold text-indigo-700 tabular-nums">{formatCLP(day.grossSales)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 5. CHEQUEO DE CAJA REAL + HISTORIAL DE MESES CERRADOS                 */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chequeo de Caja ("¿Alcanza la plata disponible?") */}
        <div className="lg:col-span-5 finset-card bg-white border border-[#EAECEF] rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#EAECEF] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#FEF3C7] border border-[#FDE68A]/70 flex items-center justify-center text-[#D97706]">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Chequeo de plata en caja</h3>
                <p className="text-[11px] text-slate-400">Banco + efectivo real vs pagos de este cierre</p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                liquidityCheck.isEnough
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {liquidityCheck.isEnough ? 'Alcanza ✓' : 'Revisar liquidez'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCashFormula((prev) => !prev)}
                className="w-full flex justify-between items-center p-3 hover:bg-slate-100/70 transition-colors cursor-pointer text-left"
              >
                <span className="text-slate-600 font-medium flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-slate-400" />
                  <span>Caja real acumulada hoy</span>
                  {showCashFormula ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </span>
                <span
                  className={`font-extrabold tabular-nums text-sm ${
                    liquidityCheck.cashAvailable >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {formatCLP(liquidityCheck.cashAvailable)}
                </span>
              </button>

              {showCashFormula && realCashPosition && (
                <div className="px-3.5 pb-3 pt-2 border-t border-[#EAECEF] bg-white space-y-1.5 text-[11px]">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">
                    ¿Cómo se calcula la caja real? (todo el histórico)
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>(+) Aportes de socios</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      +{formatCLP(realCashPosition.totalCapitalInvested || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>(+) Ventas líquidas recibidas (tras comisiones)</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      +{formatCLP(realCashPosition.totalPaidSalesNetInBank || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>(−) Facturas de stock pagadas</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      -{formatCLP(realCashPosition.paidInvoicesOutflow || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>(−) Gastos pagados</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      -{formatCLP(realCashPosition.totalExpensesOutflow || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>(−) Cierres ya transferidos a socios</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      -{formatCLP(realCashPosition.paidClosingsOutflow || 0)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center px-3 py-1.5">
              <span className="text-slate-500">Transferencias a socios pendientes este mes:</span>
              <span className="font-bold text-[#111827] tabular-nums">
                {liquidityCheck.isAlreadyPaid ? '$0 (ya pagadas)' : `-${formatCLP(liquidityCheck.pendingPartnerPayout)}`}
              </span>
            </div>

            <div className="flex justify-between items-center px-3 py-1.5">
              <span className="text-slate-500">Reserva para pagar IVA (F29 día 20):</span>
              <span className="font-bold text-sky-700 tabular-nums">
                {liquidityCheck.ivaNeeded > 0 ? `-${formatCLP(liquidityCheck.ivaNeeded)}` : '$0'}
              </span>
            </div>

            <div className="flex justify-between items-center p-3 rounded-2xl bg-[#FAF8F4] border border-[#FDE68A]/70 font-bold">
              <span className="text-[#78350F]">Saldo libre tras pagar cierre e IVA:</span>
              <span
                className={`tabular-nums text-sm ${
                  liquidityCheck.cashAfterObligations >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {formatCLP(liquidityCheck.cashAfterObligations)}
              </span>
            </div>

            <div className="pt-2 border-t border-[#EAECEF] space-y-1 text-[11px] text-slate-500">
              <div className="flex justify-between">
                <span>Facturas stock pagadas este mes:</span>
                <span className="font-semibold text-slate-700 tabular-nums">{formatCLP(cashFlowMonth?.paidInvoicesBruto || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Capital invertido en mercadería (bodega hoy):</span>
                <span className="font-semibold text-slate-700 tabular-nums">{formatCLP(totalInventoryCost)}</span>
              </div>
              <div className="flex justify-between">
                <span>Fondo crecimiento 10% acumulado (cierres):</span>
                <span className="font-semibold text-sky-700 tabular-nums">{formatCLP(accumulatedReserve10)}</span>
              </div>
              {totalPaidToPartnersAllTime > 0 && (
                <div className="flex justify-between">
                  <span>Total histórico ya transferido a socios:</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">{formatCLP(totalPaidToPartnersAllTime)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Historial de Meses Cerrados */}
        <div className="lg:col-span-7 finset-card bg-white border border-[#EAECEF] rounded-3xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[#EAECEF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] flex items-center justify-center text-slate-600">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#111827]">Historial de meses cerrados</h3>
                <p className="text-[11px] text-slate-400">
                  Fotos congeladas oficiales · haz clic en un mes para consultarlo
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#EAECEF] text-xs font-semibold text-slate-600 tabular-nums">
              {monthlyClosings.length} cierre(s)
            </span>
          </div>

          {monthlyClosings.length === 0 ? (
            <div className="p-8 text-center flex-1 flex flex-col items-center justify-center gap-2">
              <Building2 className="w-8 h-8 text-slate-300" />
              <p className="text-xs font-semibold text-slate-600">Aún no hay meses cerrados</p>
              <p className="text-[11px] text-slate-400 max-w-sm">
                Cuando termine el mes y revisen que todos los gastos y ventas estén ingresados, presiona{' '}
                <strong>“Cerrar mes”</strong> para congelar el resultado y registrar las transferencias.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500 font-semibold text-[11px] bg-[#F8FAFC] border-b border-[#EAECEF]">
                  <tr>
                    <th className="py-3 px-4">Mes</th>
                    <th className="py-3 px-3 text-right">Ventas</th>
                    <th className="py-3 px-3 text-right">IVA + 10%</th>
                    <th className="py-3 px-3 text-right">Ignacio</th>
                    <th className="py-3 px-3 text-right">Alamiro</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAECEF]">
                  {monthlyClosings.map((cl) => {
                    const isSelected = cl.period === financesPeriodFilter;
                    const clPaid = cl.status === 'pagado';
                    return (
                      <tr
                        key={cl.period}
                        onClick={() => {
                          setCompareLiveMode(false);
                          onSelectPeriod?.(cl.period);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#FFFBEB]' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-[#111827] capitalize whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span>{formatPeriodLabel(cl.period)}</span>
                            {isSelected && <ArrowRight className="w-3 h-3 text-[#D97706]" />}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-slate-700 font-semibold">
                          {formatCLP(cl.totalSales)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-sky-700 font-semibold">
                          {formatCLP((cl.ivaReserveAmount || 0) + (cl.companyReserveAmount || 0))}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-bold text-[#111827]">
                          {formatCLP(cl.ignacioTransferAmount)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-bold text-[#111827]">
                          {formatCLP(cl.alamiroTransferAmount)}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                              clPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                            }`}
                          >
                            {clPaid ? 'Pagado' : 'Cerrado'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL 1: CONFIRMAR CIERRE DE MES                                      */}
      {/* ===================================================================== */}
      {isCloseModalOpen && (
        <div
          onClick={() => setIsCloseModalOpen(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-[#FAF8F4]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D97706] text-white flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 capitalize">
                    Cerrar {periodLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Se guardará la foto congelada oficial de este mes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCloseModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-200 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-600">Ventas del mes:</span>
                  <strong className="tabular-nums">{formatCLP(liveStatement.sales.total)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Queda en empresa (IVA + 10%):</span>
                  <strong className="text-sky-700 tabular-nums">
                    {formatCLP(liveStatement.waterfall.totalCompanyRetained)}
                  </strong>
                </div>
                <div className="pt-2 border-t border-[#EAECEF] flex justify-between text-sm">
                  <span className="font-bold text-slate-800">Transferir a Ignacio Alarcón:</span>
                  <strong className="text-[#D97706] tabular-nums">
                    {formatCLP(liveStatement.partners.ignacio.totalTransfer)}
                  </strong>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-800">Transferir a Alamiro Huerta:</span>
                  <strong className="text-[#D97706] tabular-nums">
                    {formatCLP(liveStatement.partners.alamiro.totalTransfer)}
                  </strong>
                </div>
              </div>

              {liveStatement.warnings.length > 0 && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Avisos antes de cerrar:
                  </div>
                  {liveStatement.warnings.map((w) => (
                    <div key={w.id}>• {w.message}</div>
                  ))}
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1.5">
                  Nota de cierre (opcional)
                </label>
                <input
                  type="text"
                  value={closingNotes}
                  onChange={(e) => setClosingNotes(e.target.value)}
                  placeholder="Ej: Cuadrado con cartola Santander al 30 del mes"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCloseModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSavingClosing}
                  onClick={handleConfirmCloseMonth}
                  className="px-5 py-2 rounded-full bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isSavingClosing ? 'Guardando...' : 'Confirmar cierre de mes'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: MARCAR TRANSFERENCIAS PAGADAS                                */}
      {/* ===================================================================== */}
      {isMarkPaidModalOpen && savedClosing && (
        <div
          onClick={() => setIsMarkPaidModalOpen(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-emerald-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Confirmar transferencias pagadas</h3>
                  <p className="text-[11px] text-slate-600 capitalize">{periodLabel}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMarkPaidModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-200 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Al confirmar que las transferencias salieron de la cuenta de la empresa, el total de{' '}
                <strong className="text-slate-900">{formatCLP(savedClosing.totalPartnerPayout)}</strong> se
                descontará automáticamente de la <strong>Caja real</strong> y quedará registrado en el{' '}
                <strong>Libro diario de caja</strong>.
              </p>

              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#EAECEF] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">Ignacio Alarcón:</span>
                  <strong className="tabular-nums">{formatCLP(savedClosing.ignacioTransferAmount)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Alamiro Huerta:</span>
                  <strong className="tabular-nums">{formatCLP(savedClosing.alamiroTransferAmount)}</strong>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1.5">
                  Comprobante / nota de transferencia (opcional)
                </label>
                <input
                  type="text"
                  value={paidNotes}
                  onChange={(e) => setPaidNotes(e.target.value)}
                  placeholder="Ej: Transferencias enviadas desde cuenta empresa"
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMarkPaidModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSavingClosing}
                  onClick={handleConfirmMarkPaid}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isSavingClosing ? 'Guardando...' : 'Sí, ya se transfirió'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: REABRIR MES CERRADO                                          */}
      {/* ===================================================================== */}
      {isReopenModalOpen && savedClosing && (
        <div
          onClick={() => setIsReopenModalOpen(false)}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-rose-50/70">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center">
                  <Unlock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 capitalize">Reabrir {periodLabel}</h3>
                  <p className="text-[11px] text-slate-600">Se eliminará la foto congelada para recalcular</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReopenModalOpen(false)}
                className="p-2 rounded-full hover:bg-slate-200 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Usa esta opción solo si faltó ingresar una venta, gasto o factura de este mes. Los pedidos y gastos no se borran; simplemente el mes volverá a calcularse en vivo para que puedas volver a cerrarlo.
              </p>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsReopenModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSavingClosing}
                  onClick={handleConfirmReopen}
                  className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isSavingClosing ? 'Reabriendo...' : 'Sí, reabrir mes'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
