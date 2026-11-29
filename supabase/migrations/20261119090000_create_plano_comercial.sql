-- Migration: 20261119090000_create_plano_comercial.sql
-- Sala de Controle Comercial (NUVIA PRO)
-- Plano mensal de tráfego pago x realizado diário.
-- Idempotente: seguro para execução no SQL Editor do Supabase.

-- ─────────────────────────────────────────────────────────────
-- 1. plano_comercial — o plano fechado do mês (o que foi combinado)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.plano_comercial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_my_tenant_id() REFERENCES public.tenants(id) ON DELETE CASCADE,
  mes DATE NOT NULL,                       -- sempre o dia 01 do mês
  nome TEXT NOT NULL DEFAULT 'Plano do mês',

  -- Entradas de marketing (tráfego pago)
  investimento_previsto NUMERIC(14,2) NOT NULL DEFAULT 0,
  cpl_previsto NUMERIC(14,2) NOT NULL DEFAULT 0,

  -- Entradas comerciais
  ticket_previsto NUMERIC(14,2) NOT NULL DEFAULT 0,
  margem_bruta_pct NUMERIC(5,2) NOT NULL DEFAULT 60,
  taxa_agendamento NUMERIC(5,2) NOT NULL DEFAULT 50,
  taxa_comparecimento NUMERIC(5,2) NOT NULL DEFAULT 40,
  taxa_fechamento NUMERIC(5,2) NOT NULL DEFAULT 20,
  capacidade_avaliacoes INTEGER NOT NULL DEFAULT 110,
  dias_uteis INTEGER NOT NULL DEFAULT 22,

  -- Metas derivadas (guardadas para comparação histórica)
  meta_leads INTEGER NOT NULL DEFAULT 0,
  meta_agendamentos INTEGER NOT NULL DEFAULT 0,
  meta_comparecimentos INTEGER NOT NULL DEFAULT 0,
  meta_fechamentos INTEGER NOT NULL DEFAULT 0,
  meta_faturamento NUMERIC(14,2) NOT NULL DEFAULT 0,

  observacoes TEXT,
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('rascunho', 'ativo', 'encerrado')),
  criado_por UUID REFERENCES public.usuarios(id) ON DELETE SET NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, mes)
);

CREATE INDEX IF NOT EXISTS idx_plano_comercial_tenant ON public.plano_comercial(tenant_id);
CREATE INDEX IF NOT EXISTS idx_plano_comercial_mes ON public.plano_comercial(mes DESC);

ALTER TABLE public.plano_comercial ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "universal_select_plano_comercial" ON public.plano_comercial;
CREATE POLICY "universal_select_plano_comercial" ON public.plano_comercial
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_insert_plano_comercial" ON public.plano_comercial;
CREATE POLICY "universal_insert_plano_comercial" ON public.plano_comercial
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_update_plano_comercial" ON public.plano_comercial;
CREATE POLICY "universal_update_plano_comercial" ON public.plano_comercial
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL)
  WITH CHECK (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_delete_plano_comercial" ON public.plano_comercial;
CREATE POLICY "universal_delete_plano_comercial" ON public.plano_comercial
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

-- ─────────────────────────────────────────────────────────────
-- 2. plano_comercial_diario — o que realmente aconteceu (1 linha por dia)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.plano_comercial_diario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID DEFAULT public.get_my_tenant_id() REFERENCES public.tenants(id) ON DELETE CASCADE,
  plano_id UUID NOT NULL REFERENCES public.plano_comercial(id) ON DELETE CASCADE,
  data DATE NOT NULL,

  investimento NUMERIC(14,2) NOT NULL DEFAULT 0,
  leads INTEGER NOT NULL DEFAULT 0,
  agendamentos INTEGER NOT NULL DEFAULT 0,
  comparecimentos INTEGER NOT NULL DEFAULT 0,
  fechamentos INTEGER NOT NULL DEFAULT 0,
  faturamento NUMERIC(14,2) NOT NULL DEFAULT 0,

  observacao TEXT,
  registrado_por UUID REFERENCES public.usuarios(id) ON DELETE SET NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (plano_id, data)
);

CREATE INDEX IF NOT EXISTS idx_plano_diario_tenant ON public.plano_comercial_diario(tenant_id);
CREATE INDEX IF NOT EXISTS idx_plano_diario_plano ON public.plano_comercial_diario(plano_id);
CREATE INDEX IF NOT EXISTS idx_plano_diario_data ON public.plano_comercial_diario(data DESC);

ALTER TABLE public.plano_comercial_diario ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "universal_select_plano_diario" ON public.plano_comercial_diario;
CREATE POLICY "universal_select_plano_diario" ON public.plano_comercial_diario
  FOR SELECT TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_insert_plano_diario" ON public.plano_comercial_diario;
CREATE POLICY "universal_insert_plano_diario" ON public.plano_comercial_diario
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_update_plano_diario" ON public.plano_comercial_diario;
CREATE POLICY "universal_update_plano_diario" ON public.plano_comercial_diario
  FOR UPDATE TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL)
  WITH CHECK (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "universal_delete_plano_diario" ON public.plano_comercial_diario;
CREATE POLICY "universal_delete_plano_diario" ON public.plano_comercial_diario
  FOR DELETE TO authenticated
  USING (tenant_id = public.get_my_tenant_id() OR public.is_admin() OR tenant_id IS NULL);

-- ─────────────────────────────────────────────────────────────
-- 3. Trigger de atualizado_em
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.trg_plano_comercial_touch()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_touch_plano_comercial ON public.plano_comercial;
CREATE TRIGGER trg_touch_plano_comercial
  BEFORE UPDATE ON public.plano_comercial
  FOR EACH ROW EXECUTE FUNCTION public.trg_plano_comercial_touch();

DROP TRIGGER IF EXISTS trg_touch_plano_diario ON public.plano_comercial_diario;
CREATE TRIGGER trg_touch_plano_diario
  BEFORE UPDATE ON public.plano_comercial_diario
  FOR EACH ROW EXECUTE FUNCTION public.trg_plano_comercial_touch();

NOTIFY pgrst, 'reload schema';
