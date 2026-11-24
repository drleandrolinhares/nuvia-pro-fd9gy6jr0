import { supabase } from '@/lib/supabase/client'

export interface FornecedorBasico {
  id: string
  nome: string
}

export interface Compra {
  id: string
  fornecedor_id: string | null
  data: string
  nfe: string | null
  sala_id?: string | null
  valor_total_compra: number
  status: string
  data_criacao: string
  fornecedores?: {
    nome: string
  } | null
}

export interface CompraItem {
  id?: string
  compra_id?: string
  produto_id: string
  produto_nome?: string
  produto_marca?: string
  produto_especialidade?: string
  produto_sala?: string
  valor_total: number
  qtd_comprada: number
  itens_embalagem: number | null
  referencia_consumo: string | null
  valor_unitario: number
  estoque_adicionado?: number | null
  data_validade?: string | null
  numero_armario?: string | null
  sala_id?: string | null
  observacoes?: string | null
  /** congelado no momento da compra — serve de base para comparar cotações */
  marca_snapshot?: string | null
  produto_nome_snapshot?: string | null
  quantidade_por_embalagem?: number | null
  embalagem_descricao?: string | null
}

/** colunas de contexto congelado, comuns ao insert e ao update */
const contextoFrozen = (i: CompraItem) => ({
  marca_snapshot: i.marca_snapshot ?? null,
  produto_nome_snapshot: i.produto_nome_snapshot ?? null,
  quantidade_por_embalagem: i.quantidade_por_embalagem ?? null,
  embalagem_descricao: i.embalagem_descricao ?? null,
})

export const fetchCompras = async () => {
  return await supabase
    .from('compras' as any)
    .select(`
      *,
      fornecedores(nome)
    `)
    .order('data_criacao', { ascending: false })
}

export const createCompra = async (
  compra: Omit<Compra, 'id' | 'data_criacao' | 'fornecedores'>,
  itens?: CompraItem[],
) => {
  const { data, error } = await supabase
    .from('compras' as any)
    .insert([compra])
    .select()
    .single()

  if (error) return { data: null, error }

  if (itens && itens.length > 0) {
    const itensPayload = itens.map((i) => ({
      compra_id: (data as any)?.id,
      produto_id: i.produto_id,
      valor_total: i.valor_total,
      qtd_comprada: i.qtd_comprada,
      itens_embalagem: i.itens_embalagem,
      referencia_consumo: i.referencia_consumo,
      valor_unitario: i.valor_unitario,
      estoque_adicionado: i.estoque_adicionado,
      data_validade: i.data_validade,
      numero_armario: i.numero_armario,
      sala_id: i.sala_id,
      observacoes: i.observacoes,
      ...contextoFrozen(i),
    }))

    const { error: errItens } = await supabase.from('compra_itens' as any).insert(itensPayload)
    if (errItens) return { data, error: errItens }
  }

  return { data, error: null }
}

export const updateCompra = async (
  id: string,
  compra: Partial<Omit<Compra, 'id' | 'data_criacao' | 'fornecedores'>>,
  itens?: CompraItem[],
) => {
  const { data, error } = await supabase
    .from('compras' as any)
    .update(compra)
    .eq('id', id)
    .select()
    .single()

  if (error) return { data: null, error }

  if (itens) {
    await supabase
      .from('compra_itens' as any)
      .delete()
      .eq('compra_id', id)

    if (itens.length > 0) {
      const itensPayload = itens.map((i) => ({
        compra_id: id,
        produto_id: i.produto_id,
        valor_total: i.valor_total,
        qtd_comprada: i.qtd_comprada,
        itens_embalagem: i.itens_embalagem,
        referencia_consumo: i.referencia_consumo,
        valor_unitario: i.valor_unitario,
        estoque_adicionado: i.estoque_adicionado,
        data_validade: i.data_validade,
        numero_armario: i.numero_armario,
        sala_id: i.sala_id,
        observacoes: i.observacoes,
        ...contextoFrozen(i),
      }))
      const { error: errItens } = await supabase.from('compra_itens' as any).insert(itensPayload)
      if (errItens) return { data, error: errItens }
    }
  }

  return { data, error: null }
}

export const deleteCompra = async (id: string) => {
  return await supabase
    .from('compras' as any)
    .delete()
    .eq('id', id)
}

export const fetchFornecedoresBasico = async () => {
  return await supabase.from('fornecedores').select('id, nome').order('nome')
}

export const fetchUltimasComprasProduto = async (produtoId: string) => {
  return await supabase
    .from('compra_itens' as any)
    .select(`
      data_criacao,
      valor_unitario,
      qtd_comprada,
      compras (
        data,
        fornecedores (nome)
      )
    `)
    .eq('produto_id', produtoId)
    .order('data_criacao', { ascending: false })
    .limit(3)
}

export const fetchCompraItens = async (compraId: string) => {
  return await supabase
    .from('compra_itens' as any)
    .select(`
      *,
      salas (nome),
      produtos (
        nome,
        marca,
        especialidades (nome),
        salas (nome)
      )
    `)
    .eq('compra_id', compraId)
}

export const finalizarCompra = async (id: string) => {
  return await supabase
    .from('compras' as any)
    .update({ status: 'Finalizada' })
    .eq('id', id)
    .select()
    .single()
}
