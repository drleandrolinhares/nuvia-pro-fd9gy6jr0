import { supabase } from '@/lib/supabase/client'
import { estaCritico, rotuloCritico, type RegrasProduto } from '@/lib/estoque-regras'

/**
 * ESTOQUE CRÍTICO → FLUXO DE COMPRAS (LEANDRO, 29/11/2026)
 * ──────────────────────────────────────────────────────────────────────
 * A regra da casa: "a ideia do sistema é que não haja nada para ser
 * comprado, que o estoque esteja em dia. Logo, do item que estiver em
 * alerta, com estoque mínimo ativado — ou seja, em estoque crítico — deve
 * ser feita compra imediatamente. Se estiver em estoque crítico = deve
 * fazer compra = logo deve estar em fluxo de compra."
 *
 * Por que isso não acontecia: `compras_direcionamentos` só recebia item
 * quando alguém digitava um à mão. O estoque crítico nunca entrava sozinho,
 * então a aba "Fluxo de compras" vivia vazia mesmo com 50 itens em ALERTA.
 *
 * O que este arquivo faz: varre o estoque, separa quem está crítico e
 * lança no fluxo o que ainda não está lá. É IDEMPOTENTE — rodar duas vezes
 * não duplica, porque casa por `produto_id` com status não finalizado.
 */

export type ItemCritico = {
  id: string
  nome: string
  quantidade_estoque: number | null
  quantidade_minima: number | null
  alerta_prazo_dias: number | null
  data_proxima_revisao: string | null
  custo_unitario?: number | null
  fornecedor_id?: string | null
}

export type ResultadoSincronizacao = {
  criticos: number
  lancados: number
  jaEstavam: number
  /** saíram do fluxo por não serem mais críticos (ou por inativação) */
  removidos?: number
  erro: string | null
}

/** O produto está crítico AGORA? Usa a regra única de `estoque-regras`. */
export function produtoCritico(p: any): boolean {
  return estaCritico(p as RegrasProduto)
}

/**
 * Sincroniza o estoque crítico com o fluxo de compras.
 * Não apaga nada: só insere o que falta.
 */
export async function sincronizarCriticosNoFluxo(opts?: {
  criadoPor?: string | null
}): Promise<ResultadoSincronizacao> {
  const out: ResultadoSincronizacao = {
    criticos: 0,
    lancados: 0,
    jaEstavam: 0,
    removidos: 0,
    erro: null,
  }

  try {
    // A tabela é `produtos` (conferida em src/services/produtos.ts).
    // Eu havia escrito `estoque_produtos`, que não existe — e por isso a
    // sincronização falhava em silêncio e o fluxo continuava vazio.
    // `ativo` precisa vir na consulta: sem ele, o filtro `p.ativo !== false`
    // abaixo nunca via o valor real e produto inativado voltava ao fluxo.
    const { data: produtos, error } = await supabase
      .from('produtos')
      .select(
        'id, nome, ativo, quantidade_estoque, quantidade_minima, alerta_prazo_dias, data_proxima_revisao, custo_unitario',
      )
      .order('nome')

    if (error) throw error

    const criticos = ((produtos ?? []) as any[]).filter(
      (p) => p.ativo !== false && produtoCritico(p),
    )
    out.criticos = criticos.length
    if (criticos.length === 0) return out

    // O que já está no fluxo e ainda não foi finalizado.
    const { data: existentes, error: errEx } = await supabase
      .from('compras_direcionamentos')
      .select('produto_id, status')
      .not('produto_id', 'is', null)
      .in('status', ['pendente', 'cotando', 'cotado'])

    if (errEx) throw errEx

    const jaNoFluxo = new Set(
      ((existentes ?? []) as any[]).map((d) => d.produto_id).filter(Boolean),
    )
    out.jaEstavam = criticos.filter((p) => jaNoFluxo.has(p.id)).length

    /**
     * LIMPEZA (03/12/2026): o que está no fluxo e NÃO é mais crítico sai.
     *
     * Antes só se inseria: item inativado ou já recomprado continuava na lista
     * para sempre. Isso fazia o fluxo mentir sobre o que precisa comprar.
     * A linha não é apagada — vai para `cancelado` com o motivo, preservando
     * o histórico de quem a lançou.
     */
    const criticosAgora = new Set(criticos.map((p) => p.id))
    const { data: abertos } = await supabase
      .from('compras_direcionamentos')
      .select('id, produto_id')
      .not('produto_id', 'is', null)
      .in('status', ['pendente', 'cotando', 'cotado'])

    const sair = ((abertos ?? []) as any[]).filter(
      (d) => d.produto_id && !criticosAgora.has(d.produto_id),
    )
    if (sair.length > 0) {
      await supabase
        .from('compras_direcionamentos')
        .update({
          status: 'cancelado',
          observacoes:
            'Saiu do fluxo automaticamente: o item deixou de estar em estoque crítico (ou foi inativado).',
        })
        .in(
          'id',
          sair.map((d) => d.id),
        )
      out.removidos = sair.length
    }

    const novos = criticos.filter((p) => !jaNoFluxo.has(p.id))
    if (novos.length === 0) return out

    /**
     * Prioridade sai do próprio estado do item, não de opinião:
     *  - por PRAZO vencido, ou zerado, é URGENTE (a clínica para sem ele);
     *  - abaixo do mínimo, ALTA.
     */
    const linhas = novos.map((p) => {
      const qtdAtual = Number(p.quantidade_estoque ?? 0)
      const minimo = Number(p.quantidade_minima ?? 0)
      const porPrazo = rotuloCritico(p as RegrasProduto) === 'prazo'
      const urgente = porPrazo || qtdAtual <= 0

      // Quanto comprar: repõe até o dobro do mínimo (padrão enxuto e
      // previsível). Sem mínimo configurado, compra 1 — nunca inventa volume.
      const sugerida = minimo > 0 ? Math.max(1, Math.ceil(minimo * 2 - qtdAtual)) : 1

      return {
        produto_id: p.id,
        descricao: p.nome,
        quantidade: sugerida,
        prioridade: urgente ? 'urgente' : 'alta',
        status: 'pendente',
        observacoes: porPrazo
          ? 'Entrou automaticamente: revisão por prazo vencida.'
          : `Entrou automaticamente: ${qtdAtual} em estoque, mínimo ${minimo}.`,
        criado_por: opts?.criadoPor ?? null,
      }
    })

    const { error: errIns } = await supabase.from('compras_direcionamentos').insert(linhas)
    if (errIns) throw errIns

    out.lancados = linhas.length
    return out
  } catch (e: any) {
    out.erro = e?.message ?? 'Falha ao sincronizar'
    return out
  }
}

/** Lista os críticos que AINDA não estão no fluxo (para avisar na tela). */
export async function criticosForaDoFluxo(): Promise<ItemCritico[]> {
  const { data: produtos } = await supabase
    .from('produtos')
    .select(
      'id, nome, ativo, quantidade_estoque, quantidade_minima, alerta_prazo_dias, data_proxima_revisao, custo_unitario',
    )
    .order('nome')

  const criticos = ((produtos ?? []) as any[]).filter((p) => p.ativo !== false && produtoCritico(p))
  if (criticos.length === 0) return []

  const { data: existentes } = await supabase
    .from('compras_direcionamentos')
    .select('produto_id, status')
    .not('produto_id', 'is', null)
    .in('status', ['pendente', 'cotando', 'cotado'])

  const noFluxo = new Set(((existentes ?? []) as any[]).map((d) => d.produto_id))
  return criticos.filter((p) => !noFluxo.has(p.id)) as ItemCritico[]
}
