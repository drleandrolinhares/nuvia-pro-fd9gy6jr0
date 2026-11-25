import { supabase } from '@/lib/supabase/client'

export interface EdicaoPedido {
  id: string
  pedido_id: string
  usuario_nome: string | null
  resumo: string
  criado_em: string
}

/** carimbo append-only: cada mudança no pedido fica registrada, sem update/delete */
export const pedidosEdicoesService = {
  async registrar(
    pedidoId: string,
    usuarioId: string | null | undefined,
    usuarioNome: string,
    resumo: string,
  ) {
    const { error } = await supabase.from('pedidos_edicoes').insert({
      pedido_id: pedidoId,
      usuario_id: usuarioId ?? null,
      usuario_nome: usuarioNome,
      resumo,
    })
    if (error) throw error
  },

  async listar(pedidoId: string): Promise<EdicaoPedido[]> {
    const { data, error } = await supabase
      .from('pedidos_edicoes')
      .select('*')
      .eq('pedido_id', pedidoId)
      .order('criado_em', { ascending: false })
    if (error) throw error
    return (data ?? []) as EdicaoPedido[]
  },
}
