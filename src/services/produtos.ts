import { supabase } from '@/lib/supabase/client'

export interface Produto {
  id: string
  nome: string
  marca: string | null
  variacao: string | null
  categoria: string | null
  especialidade_id: string | null
  embalagem_id: string | null
  sala_id: string | null
  codigo_barras: string | null
  embalagem: string | null
  sala: string | null
  numero_armario: string | null
  validade: string | null
  lote: string | null
  custo_unitario: number
  quantidade_estoque: number
  quantidade_minima: number
  observacoes?: string | null
  oculto?: boolean
  /** false = inativado (descontinuado). Sai das listas e do crítico; histórico fica. */
  ativo?: boolean | null
  inativado_em?: string | null
  inativado_por?: string | null
  motivo_inativacao?: string | null
  referencia_consumo?: 'qtd_comprada' | 'itens_embalagem' | null
  alerta_prazo_dias?: number | null
  data_proxima_revisao?: string | null
  consumo_estimado_valor?: number | null
  consumo_estimado_frequencia?: string | null
  especialidades?: {
    nome: string
  } | null
  embalagens?: {
    nome: string
  } | null
  salas?: {
    nome: string
  } | null
  compra_itens?:
    | {
        valor_unitario: number
        compras: {
          data: string
          status: string
        } | null
      }[]
    | null
  produto_campos_valores?:
    | {
        campo_id: string
        valor: string | null
        campos_personalizados?: {
          nome: string
        } | null
      }[]
    | null
}

export const formatProdutoVariacoes = (p: Produto | undefined) => {
  if (!p || !p.produto_campos_valores || p.produto_campos_valores.length === 0) return ''
  const parts = p.produto_campos_valores
    .filter((c) => c.valor && c.valor !== '-')
    .map((c) => {
      const nomeCampo = (c.campos_personalizados as any)?.nome || 'Var'
      return `${nomeCampo}: ${c.valor}`
    })
  return parts.join(' | ')
}

/**
 * Busca de produtos sem acento (regra do sistema).
 * Usa a coluna gerada `nome_busca` (normalizada no banco e indexada),
 * então "algodao" acha "ALGODÃO" e "ácido" acha "ACIDO".
 */
/**
 * Lista de produtos para busca/autocomplete de lançamentos (entrada/saída) e
 * da grade principal. Esconde os produtos ocultos (arquivados): não faz
 * sentido lançar movimentação para um item sem mais uso.
 */
export const fetchProdutosBusca = async (termo: string) => {
  const t = termo.trim()
  if (!t) return { data: [] as Produto[], error: null }
  const normalizado = t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  const { data, error } = await supabase
    .from('produtos')
    .select('id, nome, marca, variacao, quantidade_estoque, quantidade_minima, custo_unitario')
    .eq('oculto', false)
    .like('nome_busca', `%${normalizado}%`)
    .order('nome')
    .limit(50)

  return { data: data as unknown as Produto[] | null, error }
}

export const fetchProdutos = async () => {
  /**
   * `*` NÃO traz `ativo`: a coluna nasceu em 03/12/2026 e, até a view/cache
   * do PostgREST se atualizar, o seletor estrela continua devolvendo o schema
   * antigo. Por isso o produto inativado gravava certo mas sumia da aba
   * "Inativados" (o filtro `ativo === false` nunca casava).
   * Declarar a coluna explicitamente resolve sem depender do cache.
   */
  const { data, error } = await supabase
    .from('produtos')
    .select(`
      *,
      ativo,
      inativado_em,
      motivo_inativacao,
      especialidades (
        nome
      ),
      embalagens (
        nome
      ),
      salas (
        nome
      ),
      compra_itens (
        valor_unitario,
        compras (
          data,
          status
        )
      ),
      produto_campos_valores (
        campo_id,
        valor,
        campos_personalizados (
          nome
        )
      )
    `)
    .order('nome')

  return { data: data as Produto[] | null, error }
}

/**
 * Ocultar (arquivar) um produto: mantém movimentações, compras e preço médio
 * no banco, mas o tira das listagens e dos lançamentos. Reversível.
 */
export const ocultarProduto = async (id: string) => {
  const { error } = await supabase.from('produtos').update({ oculto: true }).eq('id', id)
  return { error }
}

/** Reexibir um produto oculto. */
export const reexibirProduto = async (id: string) => {
  const { error } = await supabase.from('produtos').update({ oculto: false }).eq('id', id)
  return { error }
}

export const fetchEspecialidades = async () => {
  const { data, error } = await supabase.from('especialidades').select('*').order('nome')

  return { data, error }
}

export const fetchEmbalagens = async () => {
  const { data, error } = await supabase.from('embalagens').select('*').order('nome')

  return { data, error }
}

export const fetchSalas = async () => {
  const { data, error } = await supabase.from('salas').select('*').order('nome')

  return { data, error }
}

export const createProduto = async (produto: Partial<Produto>) => {
  const { data, error } = await (supabase.from('produtos') as any)
    .insert([produto])
    .select(`
      *,
      especialidades (
        nome
      ),
      embalagens (
        nome
      ),
      salas (
        nome
      )
    `)
    .single()

  return { data, error }
}

export const updateProduto = async (id: string, updates: Partial<Produto>) => {
  const { data, error } = await (supabase.from('produtos') as any)
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  return { data, error }
}

export const deleteProduto = async (id: string) => {
  const { data, error } = await supabase.from('produtos').delete().eq('id', id)

  return { data, error }
}

/**
 * INATIVAR / REATIVAR (Leandro, 03/12/2026)
 *
 * Produto com movimentação não pode ser excluído — e não deve ser: excluir
 * apagaria o lastro de entradas, saídas e compras. A saída é a mesma dos
 * funcionários: o item fica INATIVO, some das listas e do estoque crítico,
 * e o histórico continua inteiro.
 */
export const inativarProduto = async (
  id: string,
  motivo?: string | null,
  usuarioId?: string | null,
) => {
  const { data: auth } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('produtos')
    .update({
      ativo: false,
      inativado_em: new Date().toISOString(),
      inativado_por: usuarioId ?? auth?.user?.id ?? null,
      motivo_inativacao: motivo?.trim() || null,
    })
    .eq('id', id)
    .select('id, ativo')
    .maybeSingle()

  return { data, error }
}

export const reativarProduto = async (id: string) => {
  const { data, error } = await supabase
    .from('produtos')
    .update({ ativo: true, inativado_em: null, inativado_por: null, motivo_inativacao: null })
    .eq('id', id)
    .select('id, ativo')
    .maybeSingle()

  return { data, error }
}

export const fetchEspecialidadeCampos = async (especialidade_id: string) => {
  const { data, error } = await supabase
    .from('especialidade_campos')
    .select(`
      campo_id,
      ordem,
      campos:campos_personalizados (
        id,
        nome,
        tipo,
        opcoes,
        descricao
      )
    `)
    .eq('especialidade_id', especialidade_id)
    .eq('ativo', true)
    .order('ordem', { ascending: true })

  return { data: data as any[], error }
}

export const fetchProdutoCamposValores = async (produto_id: string) => {
  const { data, error } = await supabase
    .from('produto_campos_valores' as any)
    .select('campo_id, valor')
    .eq('produto_id', produto_id)

  return { data: data as any[], error }
}

export const upsertProdutoCamposValores = async (
  produto_id: string,
  campos: Record<string, string>,
) => {
  const records = Object.entries(campos).map(([campo_id, valor]) => ({
    produto_id,
    campo_id,
    valor,
  }))

  if (records.length === 0) return { data: null, error: null }

  const { data, error } = await supabase
    .from('produto_campos_valores' as any)
    .upsert(records, { onConflict: 'produto_id, campo_id' })

  return { data, error }
}

export const fetchProdutoMovimentacoes = async (produto_id: string) => {
  const [entradas, saidas, compras] = await Promise.all([
    supabase
      .from('entrada_produtos')
      .select(`
        id,
        data_entrada, 
        quantidade_comprada, 
        preco_total, 
        preco_unitario,
        quantidade_embalagem,
        unidade_consumo,
        marca_snapshot,
        produto_nome_snapshot,
        quantidade_por_embalagem,
        embalagem_descricao,
        numero_nfe,
        observacoes,
        data_validade,
        fornecedores (nome)
      `)
      .eq('produto_id', produto_id)
      .order('data_entrada', { ascending: false })
      .limit(6),
    supabase
      .from('saida_produtos')
      .select(`
        data_saida, 
        quantidade, 
        tipo_saida, 
        descricao
      `)
      .eq('produto_id', produto_id)
      .order('data_saida', { ascending: false })
      .limit(3),
    supabase
      .from('compra_itens')
      .select(`
        id,
        compra_id,
        qtd_comprada,
        valor_total,
        valor_unitario,
        itens_embalagem,
        referencia_consumo,
        marca_snapshot,
        produto_nome_snapshot,
        quantidade_por_embalagem,
        embalagem_descricao,
        observacoes,
        data_validade,
        compras!inner (
          data,
          nfe,
          status,
          fornecedores (nome)
        )
      `)
      .eq('produto_id', produto_id)
      .eq('compras.status', 'Finalizada'),
  ])

  const formattedCompras = (compras.data || []).map((ci: any) => ({
    data_entrada: ci.compras?.data,
    quantidade_comprada: ci.qtd_comprada,
    preco_total: ci.valor_total,
    preco_unitario: ci.valor_unitario,
    fornecedores: ci.compras?.fornecedores,
    // contexto congelado no momento da compra — permite comparar cotacoes
    marca_snapshot: ci.marca_snapshot,
    produto_nome_snapshot: ci.produto_nome_snapshot,
    quantidade_por_embalagem: ci.quantidade_por_embalagem,
    embalagem_descricao: ci.embalagem_descricao,
    numero_nfe: ci.compras?.nfe ?? null,
    compra_id: ci.compra_id,
    id: ci.id,
    origem: 'compra' as const,
  }))

  const allEntradas = [...(entradas.data || []), ...formattedCompras]
    .sort(
      (a, b) => new Date(b.data_entrada || 0).getTime() - new Date(a.data_entrada || 0).getTime(),
    )
    .slice(0, 6)

  return {
    entradas: allEntradas,
    saidas: saidas.data || [],
    error: entradas.error || saidas.error || compras.error,
  }
}
