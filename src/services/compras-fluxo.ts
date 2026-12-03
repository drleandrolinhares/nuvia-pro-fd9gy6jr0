import { supabase } from '@/lib/supabase/client'
import { estaCritico } from '@/lib/estoque-regras'

export interface Direcionamento {
  id: string
  pedido_item_id: string | null
  produto_id: string | null
  descricao: string
  quantidade: number
  prioridade: 'baixa' | 'normal' | 'alta' | 'urgente'
  sugerido_para: string | null
  status: 'pendente' | 'cotando' | 'cotado' | 'comprado' | 'cancelado'
  criado_em: string
  observacoes: string | null
  // enriquecido
  pedido_solicitante?: string | null
  pedido_setor?: string | null
}

export interface Cotacao {
  id: string
  direcionamento_id: string
  fornecedor_nome: string
  valor_unitario: number
  observacoes: string | null
  escolhida: boolean
  criado_em: string
}

/** última compra finalizada de um produto (preço de referência) */
export async function ultimaCompra(produtoId: string): Promise<{
  valor_unitario: number | null
  data: string | null
  fornecedor: string | null
} | null> {
  const { data, error } = await supabase.rpc('fn_ultima_compra', { p_produto: produtoId })
  if (error) throw error
  const r = (Array.isArray(data) ? data[0] : data) as any
  if (!r) return null
  return { valor_unitario: r.valor_unitario, data: r.data, fornecedor: r.fornecedor }
}

/**
 * REGRA DO FLUXO DE COMPRAS (LEANDRO, 03/12/2026)
 *
 * "fluxo de compra, só itens que estão em estoque crítico."
 *
 * Antes a lista devolvia TODA linha de `compras_direcionamentos` com status
 * aberto. Como o item é lançado no fluxo no dia em que fica crítico, ele
 * continuava listado para sempre — mesmo depois de inativado ("inativei
 * inúmeros itens... mas no fluxo de compras ele continua aparecendo").
 *
 * Agora a lista reflete o estoque de HOJE:
 *  - item ligado a produto INATIVO → não aparece;
 *  - item ligado a produto que já saiu do crítico (compra chegou, estoque
 *    subiu) → não aparece;
 *  - item sem produto (texto livre vindo de pedido) → continua aparecendo.
 *
 * O histórico não é apagado: `compras_direcionamentos` guarda tudo, e a
 * linha só volta a ser finalizada/cancelada pelo fluxo normal.
 */
export async function listarDirecionamentos(status?: string) {
  let q = supabase
    .from('compras_direcionamentos')
    .select(
      '*, produto:produtos!compras_direcionamentos_produto_id_fkey(id, nome, ativo, quantidade_estoque, quantidade_minima, alerta_prazo_dias, data_proxima_revisao), pedido_item:pedido_itens(pedido_id, pedido:pedidos_materiais(usuario:usuarios!pedidos_materiais_usuario_id_fkey(nome)))',
    )
    .order('criado_em', { ascending: false })
  if (status && status !== 'todos') q = q.eq('status', status)
  const { data, error } = await q
  if (error) throw error

  const linhas = (data ?? []).map((d: any) => ({
    ...d,
    pedido_solicitante: d.pedido_item?.pedido?.usuario?.nome ?? null,
  })) as (Direcionamento & { produto?: any })[]

  return linhas
    .filter((d) => {
      // pedido sem produto vinculado (texto livre) continua valendo
      if (!d.produto_id) return true
      const p = d.produto
      if (!p) return true // produto removido: preserva a linha para conferência
      if (p.ativo === false) return false
      // só permanece no fluxo quem continua crítico HOJE
      return estaCritico(p)
    })
    .map(({ produto, ...d }) => d) as Direcionamento[]
}

export async function criarDirecionamento(d: {
  pedido_item_id?: string | null
  produto_id?: string | null
  descricao: string
  quantidade: number
  prioridade?: string
  sugerido_para?: string | null
  observacoes?: string | null
  criado_por?: string | null
}) {
  const { data, error } = await supabase
    .from('compras_direcionamentos')
    .insert(d)
    .select('*')
    .single()
  if (error) throw error
  return data as Direcionamento
}

export async function atualizarDirecionamento(id: string, patch: Partial<Direcionamento>) {
  const { error } = await supabase.from('compras_direcionamentos').update(patch).eq('id', id)
  if (error) throw error
}

export async function listarCotacoes(direcionamentoId: string) {
  const { data, error } = await supabase
    .from('compras_cotacoes')
    .select('*')
    .eq('direcionamento_id', direcionamentoId)
    .order('valor_unitario', { ascending: true })
  if (error) throw error
  return data as Cotacao[]
}

export async function criarCotacao(c: {
  direcionamento_id: string
  fornecedor_nome: string
  valor_unitario: number
  observacoes?: string | null
  criado_por?: string | null
}) {
  const { data, error } = await supabase.from('compras_cotacoes').insert(c).select('*').single()
  if (error) throw error
  return data as Cotacao
}

export async function escolherCotacao(id: string, direcionamentoId: string) {
  // desmarca as outras e marca esta
  await supabase
    .from('compras_cotacoes')
    .update({ escolhida: false })
    .eq('direcionamento_id', direcionamentoId)
  const { error } = await supabase.from('compras_cotacoes').update({ escolhida: true }).eq('id', id)
  if (error) throw error
}

/** comparação: última compra × cotação escolhida */
export function compararCotacao(ultima: number | null, cotada: number) {
  if (!ultima || ultima <= 0) return { pct: null, diferenca: null, rotulo: 'sem referência' }
  const diferenca = cotada - ultima
  const pct = (diferenca / ultima) * 100
  return {
    pct,
    diferenca,
    rotulo:
      pct < -0.01
        ? `economia de ${Math.abs(pct).toFixed(1)}%`
        : pct > 0.01
          ? `gasto a mais de ${pct.toFixed(1)}%`
          : 'mesmo preço',
  }
}
