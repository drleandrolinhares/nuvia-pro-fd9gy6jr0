/**
 * Cliente das baixas fiscais — camada DURAVEL.
 *
 * A LEITURA vai direto na coleção `baixas_fiscais` (regra aberta: a coleta no
 * workspace roda sem sessão). A ESCRITA passa pela rota
 * POST /backend/v1/baixas/registrar do backend, que valida o token do NUVIA PRO
 * e a permissão "Dar Baixa Fiscal".
 *
 * Por que não `pb.collection(...).create()` (defeito de 11/11/2026): o hook
 * `onRecordCreateRequest` não dispara com `e.request` neste runtime e toda
 * gravação morria com "Cannot read property 'header' of undefined". A rota
 * própria (`routerAdd`) é o padrão que funciona neste projeto.
 */
import pb from './pocketbase/fiscal'

export type Baixa = {
  id: string
  tipo: string
  chave_natural: string
  retrato: any
  decisao: string
  evidencia: any
  autor: string
  autor_id: string
  validade: string
  status: 'ATIVA' | 'ORFA' | 'DIVERGENTE' | 'VENCIDA' | 'REVERTIDA'
  motivo_reversao?: string
  revertido_por?: string
  revertido_em?: string
  created: string
  updated: string
}

const COL = 'baixas_fiscais'

async function tokenFiscal(): Promise<string> {
  const { supa } = await import('./fiscalAuth')
  const { data } = await supa.auth.getSession()
  return data.session?.access_token || ''
}

/** Chama uma rota do backend com o token do NUVIA PRO. */
async function rota(caminho: string, corpo: any): Promise<any> {
  const tk = await tokenFiscal()
  if (!tk) throw new Error('Sessão expirada. Entre novamente para dar baixa.')

  const base = (pb.baseUrl || '').replace(/\/$/, '')
  let resp: Response
  try {
    resp = await fetch(base + caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
      body: JSON.stringify(corpo || {}),
    })
  } catch (e: any) {
    throw new Error('Não foi possível falar com o servidor. ' + (e?.message || ''))
  }

  let d: any = null
  try {
    d = await resp.json()
  } catch (_) {
    /* resposta sem corpo */
  }
  if (!resp.ok) {
    // O backend devolve { error } com a razão real; mostrar isso ao usuário
    // evita o genérico "algo deu errado".
    throw new Error(d?.error || 'Falha ao registrar (' + resp.status + ').')
  }
  return d
}

export const baixasApi = {
  async listar(somenteAtivas = true): Promise<Baixa[]> {
    const filtro = somenteAtivas ? "status != 'REVERTIDA'" : ''
    const regs = await pb.collection(COL).getFullList<Baixa>({
      filter: filtro,
      sort: '-created',
    })
    return regs
  },

  async criar(dados: Partial<Baixa>): Promise<Baixa> {
    const r = await rota('/backend/v1/baixas/registrar', dados)
    // A rota devolve o id; a tela só precisa saber que gravou.
    return { ...(dados as any), id: r?.id || '' } as Baixa
  },

  async reverter(id: string, motivo: string): Promise<Baixa> {
    const quem =
      (pb.authStore.model as any)?.email ||
      localStorage.getItem('fiscal_autor') ||
      'não identificado'
    await rota('/backend/v1/baixas/reverter', { id, motivo, autor: quem })
    return { id, status: 'REVERTIDA' } as Baixa
  },

  /**
   * Corrige a decisão de uma baixa já gravada.
   *
   * Existe porque um card foi salvo com a decisão "Teste" durante os erros de
   * gravação. O backend guarda o texto anterior no histórico — a correção fica
   * auditável, nada é reescrito em silêncio.
   */
  async editar(
    id: string,
    dados: { decisao?: string; evidencia?: any; validade?: string; tipo?: string; nota?: string },
  ): Promise<{ ok: boolean; mudou: boolean }> {
    return rota('/backend/v1/baixas/editar', { id, ...dados })
  },

  /** Baixas agrupadas por chave — usado para marcar a linha da tabela. */
  async porChave(): Promise<Record<string, Baixa[]>> {
    const lista = await baixasApi.listar()
    const mapa: Record<string, Baixa[]> = {}
    for (const b of lista) {
      const k = b.chave_natural
      if (!mapa[k]) mapa[k] = []
      mapa[k].push(b)
    }
    return mapa
  },
}
