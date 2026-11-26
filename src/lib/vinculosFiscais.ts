/**
 * Vínculos fiscais: ligam um documento (NFS-e ou recibo) ao tratamento.
 *
 * A gravação passa por rota própria do backend, com `X-Fiscal-Token` e a
 * permissão "Dar Baixa Fiscal" — mesmo padrão das soluções parciais.
 */
import pb from './pocketbase/fiscal'

export type Vinculo = {
  id: string
  doc_chave: string
  doc_tipo: 'NFSE' | 'RECIBO'
  doc_valor: number
  doc_data?: string
  doc_empresa?: string
  treatment_id: string
  tomador_doc?: string
  tomador_nome?: string
  orcamento_aprovado?: string
  motivo?: string
  autor?: string
  created: string
}

const COL = 'vinculos_fiscais'

function tokenFiscal(): Promise<string> {
  return import('./fiscalAuth').then(async ({ supa }) => {
    const { data } = await supa.auth.getSession()
    return data.session?.access_token || ''
  })
}

export const vinculosApi = {
  async listar(): Promise<Vinculo[]> {
    return pb.collection(COL).getFullList<Vinculo>({ sort: '-created' })
  },

  async gravar(itens: Partial<Vinculo>[]): Promise<{ ok: boolean; gravados: number }> {
    const tk = await tokenFiscal()
    const resp = await fetch(
      (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/vinculos/gravar',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
        body: JSON.stringify({ itens }),
      },
    )
    if (!resp.ok) {
      let msg = 'não foi possível gravar o vínculo'
      try {
        const j = await resp.json()
        msg = j.error || msg
      } catch {
        /* corpo não-JSON */
      }
      throw new Error(msg)
    }
    return resp.json()
  },

  async remover(doc_chave: string): Promise<{ ok: boolean }> {
    const tk = await tokenFiscal()
    const resp = await fetch(
      (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/vinculos/remover',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
        body: JSON.stringify({ doc_chave }),
      },
    )
    if (!resp.ok) throw new Error('não foi possível remover o vínculo')
    return resp.json()
  },
}

/** Marca, por tratamento, quanto já está vinculado. */
export function coberturaPorTratamento(vinculos: Vinculo[]) {
  const m: Record<string, number> = {}
  for (const v of vinculos) {
    m[v.treatment_id] = (m[v.treatment_id] || 0) + (v.doc_valor || 0)
  }
  return m
}
