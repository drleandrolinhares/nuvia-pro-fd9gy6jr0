-- Migration: 20261129120000_origem_trafego_pago.sql
-- Cria a origem "Tráfego Pago" no funil.
--
-- LEVANTAMENTO REAL (29/11/2026) antes de escrever esta migration:
--   A tabela funil_origens já tem uma linha "Facebook TP " (com espaço no
--   fim), ATIVA = false, ORDEM = 1, e ZERO vendas vinculadas.
--   As 8 origens em uso pelo LEANDRO ficam intocadas:
--     Recorrentes (224 vendas), Indicações Orgânicas (55), Instagram (6),
--     Facebook (0), Google (1), Espontâneos/Aleatórios (18),
--     Campanhas Sazonais (1), PROGRAMA SORRISO DOS SONHOS (29).
--
--   Por isso a origem nova é a PRÓPRIA "Facebook TP " renomeada e reativada:
--   preserva o uuid, não cria duplicata, não quebra nenhum vínculo histórico.
--
-- Idempotente: seguro para rodar mais de uma vez no SQL Editor.

DO $$
DECLARE
  v_id uuid;
BEGIN
  -- 1. Se a linha legada existe, renomeia/reativa em vez de criar outra.
  SELECT id INTO v_id
    FROM public.funil_origens
   WHERE trim(nome) = 'Facebook TP'
      OR nome = 'Facebook TP '
   LIMIT 1;

  IF v_id IS NOT NULL THEN
    UPDATE public.funil_origens
       SET nome = 'Tráfego Pago',
           ativo = true,
           ordem = 5,
           atualizado_em = now()
     WHERE id = v_id;
  ELSE
    -- 2. Não existindo, cria — mas só se ainda não houver uma "Tráfego Pago".
    IF NOT EXISTS (SELECT 1 FROM public.funil_origens WHERE nome = 'Tráfego Pago') THEN
      INSERT INTO public.funil_origens (nome, ativo, ordem)
      VALUES ('Tráfego Pago', true, 5);
    END IF;
  END IF;

  -- 3. Garante que qualquer resíduo com nome parecido esteja consistente.
  UPDATE public.funil_origens
     SET ativo = false, atualizado_em = now()
   WHERE trim(nome) = 'Facebook TP'
     AND nome <> 'Tráfego Pago';
END $$;

-- Proteção: nome único já existe na tabela (nome text UNIQUE), então a
-- renomeação nunca duplica. Índice explícito para a consulta da Sala de
-- Controle, que filtra vendas por origem — não existia antes.
CREATE INDEX IF NOT EXISTS idx_vendas_confirmadas_origem_data
  ON public.vendas_confirmadas (origem_id, data_fechamento);
