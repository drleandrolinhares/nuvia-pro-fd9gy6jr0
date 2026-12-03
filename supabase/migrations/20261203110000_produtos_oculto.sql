-- Migration: 20261203110000_produtos_oculto.sql
-- OCULTAR (arquivar) produtos do estoque — pedido do dono da clínica:
-- "sistema não permite excluir item... mas deve permitir ocultar... caso não
-- exista mais necessidade de uso deste item".
--
-- Um produto com movimentações (entrada_produtos, saida_produtos, compra_itens)
-- não pode ser excluído (FKs RESTRICT/CASCADE preservam o histórico). A
-- coluna `oculto` permite arquivá-lo: ele sai das listagens, dos lançamentos
-- e dos cálculos de estoque, mas movimentações, compras e preço médio
-- permanecem intactos no banco. Reativar é sempre possível.

-- 1. Coluna (idempotente)
ALTER TABLE public.produtos
  ADD COLUMN IF NOT EXISTS oculto BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.produtos.oculto IS
  'Produto oculto (arquivado): sai das listagens e dos lançamentos de estoque; histórico de movimentações/compras preservado no banco.';

-- 2. RLS
-- Ocultar/reativar é um UPDATE em public.produtos e já está coberto pela
-- política "produtos_update" (admin, tenant admin, Gerenciar Estoque,
-- Editar Estoque, Lançar Estoque) criada na migração
-- 20261002141700_add_estoque_operational_permissions_and_rls.sql — as mesmas
-- permissões usadas para editar. Nenhuma política nova é necessária.

-- 3. Recarrega o cache do PostgREST para expor a coluna na API
NOTIFY pgrst, 'reload schema';
