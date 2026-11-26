/**
 * Mapa unificado por documento (CPF/CNPJ).
 *
 * Junta as TRES fontes numa linha so, para a busca do "Por cenário" responder
 * de uma vez o que a pessoa tem:
 *
 *   - NFS-e emitida por SOUZA (61.902.428/0001-14)
 *   - NFS-e emitida por VITALI (11.079.182/0001-54)
 *   - recibo do Receita Saúde (pessoa física)
 *
 * E também em QUAIS campos do Clinicorp o CPF foi achado: paciente, pagador ou
 * responsável. Isso importa porque muita gente tem o CPF só no responsável
 * financeiro — e a busca antiga, que olhava apenas paciente/pagador, dizia que
 * não existia.
 */
export type DocUnificado = {
  nome: string
  nota: number
  venda: number
  emp: string[] // ['SOUZA'], ['VITALI'] ou os dois
  classe: string
  rec: number
  nrec: number
  campos: string[] // 'paciente' | 'pagador' | 'responsavel'
}

let MAPA: Record<string, DocUnificado> = {}

export function definirMapaUnificado(m: Record<string, DocUnificado> | null) {
  MAPA = m && typeof m === 'object' ? m : {}
}

export const getMapaUnificado = () => MAPA

export const docUnificado = (doc: string): DocUnificado | null => {
  const k = String(doc || '').replace(/\D/g, '')
  return MAPA[k] || null
}

/** Nome curto do CNPJ emissor. */
export const EMPRESA: Record<string, { curto: string; cnpj: string; cor: string }> = {
  SOUZA: { curto: 'SOUZA', cnpj: '61.902.428/0001-14', cor: 'emerald' },
  VITALI: { curto: 'VITALI', cnpj: '11.079.182/0001-54', cor: 'sky' },
  CPF: { curto: 'CPF', cnpj: '975.441.675-34', cor: 'violet' },
}
