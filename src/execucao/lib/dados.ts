/**
 * Dados do painel de execucao de tratamentos.
 *
 * IMPORTANTE: nao ha dado embutido neste arquivo. Antes havia (nomes, valores,
 * faixas) e qualquer pessoa que abrisse o link baixava o .js e lia nome de
 * paciente, valor pago e valor executado. Agora o payload chega em tempo de
 * execucao pela rota /backend/v1/execucao, que exige sessao do NUVIA PRO e a
 * permissao "Ver Execucao de Tratamentos".
 *
 * `carregarDados(payload)` precisa rodar ANTES de montar o painel. O portao de
 * acesso fica em src/components/Gate.tsx: ele so renderiza a tela depois que o
 * payload chegou, entao quando o JSX le KPIS / RESUMO / POSICAO os valores ja
 * estao preenchidos.
 *
 * KPIS e RESUMO sao mutados no lugar (Object.assign / splice) de proposito:
 * a referencia exportada nunca muda, entao quem ja importou continua vendo o
 * valor novo. POSICAO e string e usa binding vivo do ES module.
 */

export type Faixa = '>100' | '80-100' | '60-80' | '<60'

export type Registro = {
  nome: string
  total: number
  pago: number
  executado: number
  pct: number
  faixa: Faixa
  agendado: boolean
  proximo: string
}

export type Finalizado = {
  nome: string
  total: number
  pago: number
  executado: number
  pct: number
  aprovado: string
}

export type Kpis = {
  tratamentos: number
  pacientes: number
  alerta: number
  alertaValor: number
  semAgPac: number
  semAgTrat: number
  comAgPac: number
  finTrat: number
  finPac: number
  finExec: number
}

export type ResumoItem = {
  chave: string
  rotulo: string
  pacientes: number
  tratamentos: number
  executado: number
  pago: number
}

const FAIXA: Faixa[] = ['60-80', '80-100', '>100', '<60']

// ---------------------------------------------------------------- estado

let NOMES: string[] = []
let ABERTOS = ''
let FINALIZADOS = ''

export let POSICAO = ''

export const KPIS: Kpis = {
  tratamentos: 0,
  pacientes: 0,
  alerta: 0,
  alertaValor: 0,
  semAgPac: 0,
  semAgTrat: 0,
  comAgPac: 0,
  finTrat: 0,
  finPac: 0,
  finExec: 0,
}

export const RESUMO: ResumoItem[] = []

let carregado = false

export const dadosCarregados = () => carregado

/**
 * Preenche o modulo com o payload vindo do backend. Idempotente.
 * Chamada uma unica vez, logo apos o login dar certo.
 */
export function carregarDados(payload: any) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload invalido do backend.')
  }
  NOMES = Array.isArray(payload.nomes) ? payload.nomes : []
  ABERTOS = typeof payload.abertos === 'string' ? payload.abertos : ''
  FINALIZADOS = typeof payload.finalizados === 'string' ? payload.finalizados : ''
  POSICAO = payload.posicao || ''

  // Muta no lugar: a referencia de KPIS nao muda.
  Object.assign(KPIS, payload.kpis || {})

  // idem para o array
  RESUMO.length = 0
  if (Array.isArray(payload.resumo)) RESUMO.push(...payload.resumo)

  carregado = true
}

// ---------------------------------------------------------------- parser

const iso = (a: string) => {
  if (!a || a === '0') return ''
  return a.length === 6 ? `20${a.slice(0, 2)}-${a.slice(2, 4)}-${a.slice(4, 6)}` : ''
}

const parse = (linha: string): Registro | null => {
  const p = linha.split(',')
  if (p.length < 6) return null
  const total = Number(p[1])
  const pago = Number(p[2])
  const executado = Number(p[3])
  const prox = iso(p[5])
  return {
    nome: NOMES[Number(p[0])] || '—',
    total,
    pago,
    executado,
    pct: pago > 0 ? Math.round((executado / pago) * 1000) / 10 : 0,
    faixa: FAIXA[Number(p[4])],
    agendado: prox !== '',
    proximo: prox,
  }
}

const parseFin = (linha: string): Finalizado | null => {
  const p = linha.split(',')
  if (p.length < 4) return null
  const total = Number(p[1])
  const pago = Number(p[2])
  const executado = Number(p[3])
  return {
    nome: NOMES[Number(p[0])] || '—',
    total,
    pago,
    executado,
    pct: pago > 0 ? Math.round((executado / pago) * 1000) / 10 : 0,
  }
}

export const registros = (): Registro[] =>
  ABERTOS.split('|')
    .map(parse)
    .filter((x): x is Registro => x !== null)

export const finalizados = (): Finalizado[] =>
  FINALIZADOS.split('|')
    .map(parseFin)
    .filter((x): x is Finalizado => x !== null)

// ---------------------------------------------------------------- formato

export const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const brlCurto = (n: number) => {
  const abs = Math.abs(n)
  if (abs >= 1000000)
    return 'R$ ' + (n / 1000000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M'
  if (abs >= 1000)
    return 'R$ ' + (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil'
  return brl(n)
}

export const num = (n: number) => n.toLocaleString('pt-BR')

export const pct = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'

export const dt = (s: string) => {
  if (!s) return '—'
  const [a, m, d] = s.split('-')
  return `${d}/${m}/${a}`
}

export const faixaInfo = (f: string) => {
  if (f === '>100')
    return { rotulo: 'Acima de 100%', cor: '#d32b2b', bg: '#fdeaea', curto: 'ALERTA' }
  if (f === '80-100')
    return { rotulo: '80 a 100%', cor: '#e08b00', bg: '#fef3e2', curto: 'ATENÇÃO' }
  if (f === '<60')
    return { rotulo: 'Abaixo de 60%', cor: '#7b3fbf', bg: '#f3ecfb', curto: 'PARADO' }
  if (f === 'final')
    return { rotulo: 'Finalizados', cor: '#12a150', bg: '#e8f8ee', curto: 'CONCLUÍDO' }
  return { rotulo: '60 a 80%', cor: '#1e6fd9', bg: '#e8f1fd', curto: 'ACOMPANHAR' }
}
