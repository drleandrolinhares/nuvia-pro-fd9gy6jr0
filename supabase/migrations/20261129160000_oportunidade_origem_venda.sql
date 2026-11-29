-- Migration: 20261129160000_oportunidade_origem_venda.sql
-- Liga a OPORTUNIDADE ao canal pago, igual à venda.
--
-- Motivo (LEANDRO, 29/11/2026): informar que a venda OU a oportunidade veio
-- de Tráfego Pago deve alimentar a Sala de Controle automaticamente. A venda
-- já grava em `vendas_confirmadas.origem_venda_id`; a oportunidade vive em
-- `avaliacoes`, que ainda não tinha o campo.
--
-- Idempotente.

ALTER TABLE public.avaliacoes
  ADD COLUMN IF NOT EXISTS origem_venda_id uuid
  REFERENCES public.origem_venda(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_avaliacoes_origem_venda
  ON public.avaliacoes (origem_venda_id, data_avaliacao);

NOTIFY pgrst, 'reload schema';
