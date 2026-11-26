/**
 * Cruzamento Receita Saude x auditoria — dados de runtime.
 *
 * `pf` mapeia CPF/CNPJ -> { rec, n, sit, falta } para o tomador que tem recibo
 * de pessoa fisica. Serve para a busca do painel nao acusar "sem nota" quem
 * na verdade foi documentado em PF.
 *
 * `pfResumo` traz os totais da reconciliacao para o aviso do topo.
 */
export type PfTomador = {
  rec: number
  n: number
  sit: 'COBERTO_PF' | 'NOTA_PF_SOMA' | 'PARCIAL_PF' | 'PF_SEM_VENDA' | 'SEM_PF'
  falta: number
}

export type PfResumo = {
  antes: number
  depois: number
  coberto: number
  soma: number
  parcial: number
  sem: number
}

let PF: Record<string, PfTomador> = {}
let RESUMO: PfResumo | null = null

export function definirCruzamentoPf(
  mapa: Record<string, PfTomador> | null,
  resumo: PfResumo | null,
) {
  PF = mapa && typeof mapa === 'object' ? mapa : {}
  RESUMO = resumo || null
}

export const pfDoTomador = (doc: string): PfTomador | null => {
  const k = String(doc || '').replace(/\D/g, '')
  return PF[k] || null
}

export const getResumoPf = () => RESUMO
