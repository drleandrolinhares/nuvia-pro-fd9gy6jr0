/**
 * Fila de conciliação — agora no sentido que importa: PAGAMENTO -> DOCUMENTO.
 *
 * O erro anterior (Leandro, 10/11/2026): a fila usava a soma das PARCELAS DO
 * PLANO como "pago no ano". Parcela vencida e não paga inflava o número — a
 * Marcia Regina aparecia com R$ 23.487,50 quando o Clinicorp registra
 * R$ 12.925,46 realmente recebidos.
 *
 * Aqui cada linha vem dos PAGAMENTOS (PaymentDate): o que entrou de verdade,
 * com data e forma. E o que falta é medido contra o que foi emitido.
 */
export type Pagamento = { data: string; valor: number; forma: string; venc?: string }
export type DocEmitido = {
  chave: string
  valor: number
  data: string
  empresa: string | null
  numero: string | number
}
export type CasoCaixa = {
  doc: string
  nome: string
  recebido: number
  documentado: number
  falta: number
  n_pagamentos: number
  pagamentos: Pagamento[]
  documentos: DocEmitido[]
}
export type Analise1Tomador = {
  doc: string
  nome: string
  emitido: number
  recebido: number
  excedente: number
  n_notas: number
  documentos: DocEmitido[]
  classe: 'SEM_RECEBIMENTO' | 'NOTA_ACIMA_DO_RECEBIDO'
}
export type DoisSentidos = {
  ano: string
  recebido: number
  recebido_sem_documento: number
  n_tomadores_devendo_documento: number
  pagamentos_sem_cpf: { n: number; valor: number }
  analise1: { n: number; excedente: number; tomadores: Analise1Tomador[] }
  analise2: { tomadores: CasoCaixa[] }
}

export type TratConc = {
  treatment_id: string
  aprovado: string
  orcamento: number
  pago_no_ano: number
  n_parcelas: number
}

let D: DoisSentidos | null = null
let CONC: { tomadores?: TratConc[] } = {}

export function definirDoisSentidos(d: DoisSentidos | null) {
  D = d || null
}

export const getDoisSentidos = () => D
