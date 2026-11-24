import { supabase } from '@/lib/supabase/client'

export interface Entrega {
  id: string
  saida_id: string | null
  produto_id: string
  quantidade: number
  valor_unitario: number
  valor_total: number
  entregue_por: string | null
  entregue_por_nome: string | null
  recebedor_id: string | null
  recebedor_nome: string
  recebedor_setor: string | null
  recebedor_cargo: string | null
  data_entrega: string
  observacoes: string | null
  produto_nome?: string
  produto_categoria?: string | null
  produto_embalagem?: string | null
}

export interface NovaEntrega {
  saida_id?: string | null
  produto_id: string
  quantidade: number
  valor_unitario: number
  entregue_por?: string | null
  entregue_por_nome?: string | null
  recebedor_id?: string | null
  recebedor_nome: string
  recebedor_setor?: string | null
  recebedor_cargo?: string | null
  observacoes?: string | null
}

export async function registrarEntrega(e: NovaEntrega) {
  if (!e.recebedor_nome?.trim()) throw new Error('Informe para quem o item foi entregue.')
  if (!e.quantidade || e.quantidade <= 0) throw new Error('Quantidade inválida.')
  const { data, error } = await supabase
    .from('estoque_entregas')
    .insert({
      saida_id: e.saida_id ?? null,
      produto_id: e.produto_id,
      quantidade: e.quantidade,
      valor_unitario: e.valor_unitario ?? 0,
      entregue_por: e.entregue_por ?? null,
      entregue_por_nome: e.entregue_por_nome ?? null,
      recebedor_id: e.recebedor_id ?? null,
      recebedor_nome: e.recebedor_nome.trim(),
      recebedor_setor: e.recebedor_setor ?? null,
      recebedor_cargo: e.recebedor_cargo ?? null,
      observacoes: e.observacoes ?? null,
    })
    .select('*')
    .single()
  if (error) throw error
  return data as Entrega
}

/** entregas no intervalo (ISO date), enriquecidas com o produto */
export async function listarEntregas(de: string, ate: string) {
  const { data, error } = await supabase
    .from('estoque_entregas')
    .select('*, produtos(nome, categoria, embalagem)')
    .gte('data_entrega', `${de}T00:00:00`)
    .lte('data_entrega', `${ate}T23:59:59`)
    .order('data_entrega', { ascending: false })
    .limit(3000)
  if (error) throw error
  return (data ?? []).map((r: any) => ({
    ...r,
    produto_nome: r.produtos?.nome ?? '—',
    produto_categoria: r.produtos?.categoria ?? null,
    produto_embalagem: r.produtos?.embalagem ?? null,
  })) as Entrega[]
}

export interface ConsumoPorPessoa {
  nome: string
  setor: string
  cargo: string
  itens: number
  valor: number
  produtosDistintos: number
  ultima: string | null
}

export interface ConsumoPorProduto {
  nome: string
  categoria: string
  itens: number
  valor: number
  pessoas: number
}

export interface ConsumoPorSetor {
  setor: string
  itens: number
  valor: number
  pessoas: number
}

export function agregarConsumo(entregas: Entrega[]) {
  const pessoas = new Map<string, ConsumoPorPessoa>()
  const produtos = new Map<string, ConsumoPorProduto & { _prod: Set<string> }>()
  const setores = new Map<string, ConsumoPorSetor & { _pes: Set<string> }>()
  let valorTotal = 0
  let itensTotal = 0

  for (const e of entregas) {
    const v = Number(e.valor_total ?? e.quantidade * e.valor_unitario ?? 0)
    valorTotal += v
    itensTotal += e.quantidade

    // por pessoa (a chave é o nome + setor, para não somar homônimos)
    const pk = `${e.recebedor_nome}||${e.recebedor_setor ?? ''}`
    const p = pessoas.get(pk) ?? {
      nome: e.recebedor_nome,
      setor: e.recebedor_setor ?? '—',
      cargo: e.recebedor_cargo ?? '—',
      itens: 0,
      valor: 0,
      produtosDistintos: 0,
      ultima: null,
      _prod: new Set<string>(),
    }
    p.itens += e.quantidade
    p.valor += v
    p._prod.add(e.produto_id)
    if (!p.ultima || e.data_entrega > p.ultima) p.ultima = e.data_entrega
    pessoas.set(pk, p)

    const pr = produtos.get(e.produto_id) ?? {
      nome: e.produto_nome ?? '—',
      categoria: e.produto_categoria ?? '—',
      itens: 0,
      valor: 0,
      pessoas: 0,
      _prod: new Set<string>(),
    }
    pr.itens += e.quantidade
    pr.valor += v
    pr._prod.add(pk)
    produtos.set(e.produto_id, pr)

    const sk = e.recebedor_setor ?? '—'
    const s = setores.get(sk) ?? {
      setor: sk,
      itens: 0,
      valor: 0,
      pessoas: 0,
      _pes: new Set<string>(),
    }
    s.itens += e.quantidade
    s.valor += v
    s._pes.add(pk)
    setores.set(sk, s)
  }

  return {
    valorTotal,
    itensTotal,
    pessoas: [...pessoas.values()]
      .map((p: any) => ({ ...p, produtosDistintos: p._prod.size }))
      .sort((a: any, b: any) => b.valor - a.valor),
    produtos: [...produtos.values()]
      .map((p: any) => ({ ...p, pessoas: p._prod.size }))
      .sort((a: any, b: any) => b.valor - a.valor),
    setores: [...setores.values()]
      .map((s: any) => ({ ...s, pessoas: s._pes.size }))
      .sort((a: any, b: any) => b.valor - a.valor),
  }
}
