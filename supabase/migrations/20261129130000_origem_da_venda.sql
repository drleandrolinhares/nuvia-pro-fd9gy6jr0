-- Migration: 20261129130000_origem_da_venda.sql
-- Separa DUAS coisas que estavam misturadas (pedido do LEANDRO, 29/11/2026):
--
--   ORIGEM DA INDICAÇÃO  = como o paciente chegou (Recorrentes, Instagram,
--                          Facebook, Google, Indicações Orgânicas...). É o
--                          campo `vendas_confirmadas.origem_id` e continua
--                          existindo exatamente como está.
--
--   ORIGEM DA VENDA      = qual canal PAGO produziu a venda. É o campo novo
--                          `vendas_confirmadas.origem_venda_id`, com o
--                          vocabulário da tabela `origem_venda`.
--
-- Motivo: eu havia colocado "Tráfego Pago" dentro de funil_origens, o que
-- poluiu a lista de indicação. Aqui isso é desfeito e recriado no lugar certo.
--
-- Idempotente.

DO $$
DECLARE
  v_trafego_id uuid;
BEGIN
  -- ─────────────────────────────────────────────────────────────
  -- 1. Vocabulário próprio da ORIGEM DA VENDA
  -- ─────────────────────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS public.origem_venda (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    nome text NOT NULL UNIQUE,
    ativo boolean NOT NULL DEFAULT true,
    ordem integer NOT NULL DEFAULT 0,
    criado_em timestamptz NOT NULL DEFAULT now(),
    atualizado_em timestamptz NOT NULL DEFAULT now()
  );

  ALTER TABLE public.origem_venda ENABLE ROW LEVEL SECURITY;

  DROP POLICY IF EXISTS "origem_venda_all" ON public.origem_venda;
  CREATE POLICY "origem_venda_all" ON public.origem_venda
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

  INSERT INTO public.origem_venda (nome, ordem) VALUES
    ('Tráfego Pago', 1)
  ON CONFLICT (nome) DO NOTHING;

  -- ─────────────────────────────────────────────────────────────
  -- 2. Coluna nova em vendas_confirmadas
  -- ─────────────────────────────────────────────────────────────
  ALTER TABLE public.vendas_confirmadas
    ADD COLUMN IF NOT EXISTS origem_venda_id uuid
    REFERENCES public.origem_venda(id) ON DELETE SET NULL;

  CREATE INDEX IF NOT EXISTS idx_vendas_origem_venda_data
    ON public.vendas_confirmadas (origem_venda_id, data_fechamento);

  -- ─────────────────────────────────────────────────────────────
  -- 3. DESFAZER o que eu fiz em funil_origens
  --    Não apago a linha: desativo. Apagar poderia quebrar qualquer vínculo
  --    que exista em funil_leads / funil_dados_mensais.
  --    As outras origens NÃO são tocadas.
  -- ─────────────────────────────────────────────────────────────
  SELECT id INTO v_trafego_id
    FROM public.funil_origens
   WHERE nome = 'Tráfego Pago'
   LIMIT 1;

  IF v_trafego_id IS NOT NULL THEN
    -- Só desativa se ninguém estiver usando: se já houver venda ou lead
    -- apontando para ela, manter ativa é mais seguro do que esconder.
    IF NOT EXISTS (SELECT 1 FROM public.vendas_confirmadas WHERE origem_id = v_trafego_id)
       AND NOT EXISTS (SELECT 1 FROM public.funil_leads WHERE origem_id = v_trafego_id) THEN
      UPDATE public.funil_origens
         SET ativo = false,
             nome = 'Facebook TP',
             atualizado_em = now()
       WHERE id = v_trafego_id;
    END IF;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
