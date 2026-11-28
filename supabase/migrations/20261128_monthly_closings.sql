-- =========================================================================
-- MIGRACIÓN: CIERRES MENSUALES Y REPARTO DE SOCIOS (monthly_closings)
-- Fecha: 2026-11-28
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.monthly_closings (
  period TEXT PRIMARY KEY, -- formato 'YYYY-MM', ej: '2026-11'
  status TEXT NOT NULL DEFAULT 'cerrado' CHECK (status IN ('cerrado', 'pagado')),
  closed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_by_name TEXT,
  closed_by_email TEXT,
  paid_at TIMESTAMPTZ,
  paid_by_name TEXT,
  paid_by_email TEXT,
  total_sales NUMERIC(12, 2) NOT NULL DEFAULT 0,
  profit_before_iva NUMERIC(12, 2) NOT NULL DEFAULT 0,
  iva_reserve_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  company_reserve_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  partner_pool_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ignacio_profit_share NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ignacio_delivery_fees NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ignacio_transfer_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  alamiro_profit_share NUMERIC(12, 2) NOT NULL DEFAULT 0,
  alamiro_delivery_fees NUMERIC(12, 2) NOT NULL DEFAULT 0,
  alamiro_transfer_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_partner_payout NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_monthly_closings_period
  ON public.monthly_closings (period DESC);

CREATE INDEX IF NOT EXISTS idx_monthly_closings_status
  ON public.monthly_closings (status);

ALTER TABLE public.monthly_closings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Solo admins gestionan cierres mensuales" ON public.monthly_closings;
CREATE POLICY "Solo admins gestionan cierres mensuales"
  ON public.monthly_closings
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
