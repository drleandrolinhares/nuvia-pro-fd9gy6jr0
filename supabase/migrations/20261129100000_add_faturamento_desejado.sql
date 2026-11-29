-- Migration: 20261129100000_add_faturamento_desejado.sql
-- A meta de faturamento passa a ser uma ENTRADA manual e soberana.
-- Antes ela era derivada de investimento ÷ CPL × conversões; agora é o
-- ponto de partida: o dono diz quanto quer faturar e o sistema calcula
-- quantos leads são necessários e se o investimento planejado cobre isso.
-- Idempotente: seguro para execução no SQL Editor do Supabase.

ALTER TABLE public.plano_comercial
  ADD COLUMN IF NOT EXISTS faturamento_desejado NUMERIC(14,2) NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.plano_comercial.faturamento_desejado IS
  'Meta de faturamento definida à mão pelo gestor. Não é derivada de nenhuma outra conta.';

-- Planos antigos: herdam a meta que já estava calculada, para não ficarem zerados.
UPDATE public.plano_comercial
   SET faturamento_desejado = meta_faturamento
 WHERE faturamento_desejado = 0
   AND meta_faturamento > 0;

NOTIFY pgrst, 'reload schema';
