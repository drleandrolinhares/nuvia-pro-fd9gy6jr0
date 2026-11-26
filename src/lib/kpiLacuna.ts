/**
 * KPI de lacuna calculado POR TOMADOR, e a lista de quem nao tem documento.
 *
 * O numero antigo do painel era `venda total - nota total`. Essa conta tem dois
 * defeitos:
 *   1. deixa a nota a MAIOR de um tomador abater a falta de OUTRO (sao pessoas
 *      diferentes: a nota de A nao documenta a venda de B);
 *   2. ignora o recibo do Receita Saude (pessoa fisica).
 *
 * O numero correto soma, tomador por tomador, o que falta descontando as duas
 * fontes: `max(0, venda - nota - recibo)`.
 */
export type KpiLacuna = {
  venda: number
  nota: number
  recibo: number
  lacuna: number
  lacuna_pct: number
  reduzido_pf: number
  n_sem_documento: number
  valor_sem_documento: number
  n_parcial: number
  valor_parcial: number
  n_coberto: number
  n_tomadores: number
  metodo_antigo: number
}

export type SemDocumento = {
  doc: string
  nome: string
  venda: number
  nota: number
  falta: number
  classe: string
}

/** O que a base NAO alcanca. Sem isso o numero parece absoluto e nao e. */
export type Cobertura = {
  ultima_nota: string
  ultima_venda: string
  n_tomadores_sem_cpf: number
  valor_tomadores_sem_cpf: number
  tomadores_sem_cpf: { nome: string; venda: number }[]
  recibos_titular_divergente: number
  valor_titular_divergente: number
}

let KPI: KpiLacuna | null = null
let LISTA: SemDocumento[] = []
let COB: Cobertura | null = null

export function definirCobertura(c: Cobertura | null) {
  COB = c || null
}

export const getCobertura = () => COB

export function definirKpiLacuna(k: KpiLacuna | null, lista: SemDocumento[] | null) {
  KPI = k || null
  LISTA = Array.isArray(lista) ? lista : []
}

export const getKpiLacuna = () => KPI
export const getSemDocumento = () => LISTA
