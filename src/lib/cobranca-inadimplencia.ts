/**
 * Cobrança da inadimplência: interações, compromissos e resoluções.
 *
 * Tudo passa pelas rotas /backend/v1/cobranca* do backend do painel, que
 * validam o token do NUVIA PRO e a permissão "Ver Inadimplencia". O autor de
 * cada registro é decidido NO SERVIDOR, a partir do token — nada aqui manda
 * "quem eu sou".
 */
import { BASE_INADIMPLENCIA, tokenInadimplencia } from './inadimplencia-api'

const base = () => BASE_INADIMPLENCIA.replace(/\/$/, '')

async function chamar(caminho: string, init?: RequestInit) {
  const tk = await tokenInadimplencia()
  const resp = await fetch(base() + '/backend/v1/cobranca' + caminho, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Fiscal-Token': tk,
      ...(init?.headers || {}),
    },
  })
  if (!resp.ok) {
    let msg = 'falha na comunicação com o servidor'
    try {
      const j = await resp.json()
      msg = j.error || msg
    } catch {
      /* corpo não-JSON */
    }
    throw new Error(msg)
  }
  return resp.json()
}

export type Canal = 'LIGACAO' | 'WHATSAPP' | 'EMAIL' | 'PRESENCIAL' | 'SMS' | 'OUTRO'

/** Nome usado pelo código portado do projeto 73551. */
export type Resultado = ResultadoInad

export type ResultadoInad =
  | 'SEM_CONTATO'
  | 'CONTATO_FEITO'
  | 'PROMESSA_PAGAMENTO'
  | 'ACORDO_FECHADO'
  | 'PAGOU'
  | 'RECUSOU'
  | 'NUMERO_INVALIDO'
  | 'OUTRO'

export type Interacao = {
  id: string
  paciente_nome: string
  paciente_pid?: string
  canal: Canal
  resultado: ResultadoInad
  detalhes: string
  autor_nome: string
  autor_email: string
  proximo_contato?: string
  created: string
}

export type Compromisso = {
  id: string
  paciente_nome: string
  paciente_pid?: string
  titulo: string
  detalhes?: string
  data: string
  hora?: string
  canal?: Canal
  status: 'PENDENTE' | 'CONCLUIDO' | 'CANCELADO'
  interacao_id?: string
  autor_nome?: string
  created: string
}

export type TipoResolucao =
  | 'PAGOU'
  | 'ACORDO_FECHADO'
  | 'NEGOCIADO'
  | 'PROTESTO'
  | 'JURIDICO'
  | 'PERDAO'
  | 'DUPLICIDADE'
  | 'EM_ANALISE'
  | 'OUTRO'

export type Resolucao = {
  id: string
  paciente_nome: string
  paciente_pid?: string
  tipo: TipoResolucao
  valor: number
  valor_vencido?: number
  descricao: string
  referencia?: string
  data_fato?: string
  status: 'RESOLVIDA' | 'PENDENTE' | 'REVERTIDA'
  autor_nome?: string
  created: string
}

export const CANAIS: { valor: Canal; rotulo: string; icone: string }[] = [
  { valor: 'LIGACAO', rotulo: 'Ligação', icone: '📞' },
  { valor: 'WHATSAPP', rotulo: 'WhatsApp', icone: '💬' },
  { valor: 'EMAIL', rotulo: 'E-mail', icone: '✉️' },
  { valor: 'PRESENCIAL', rotulo: 'Presencial', icone: '🏥' },
  { valor: 'SMS', rotulo: 'SMS', icone: '📱' },
  { valor: 'OUTRO', rotulo: 'Outro', icone: '•' },
]

export const RESULTADOS: { valor: ResultadoInad; rotulo: string; cor: string }[] = [
  { valor: 'SEM_CONTATO', rotulo: 'Não atendeu', cor: '#b45309' },
  { valor: 'CONTATO_FEITO', rotulo: 'Falou, sem acordo', cor: '#1e6fd9' },
  { valor: 'PROMESSA_PAGAMENTO', rotulo: 'Prometeu pagar', cor: '#0891b2' },
  { valor: 'ACORDO_FECHADO', rotulo: 'Acordo fechado', cor: '#12a150' },
  { valor: 'PAGOU', rotulo: 'Pagou', cor: '#15803d' },
  { valor: 'RECUSOU', rotulo: 'Recusou pagar', cor: '#d32b2b' },
  { valor: 'NUMERO_INVALIDO', rotulo: 'Número inválido', cor: '#64748b' },
  { valor: 'OUTRO', rotulo: 'Outro', cor: '#64748b' },
]

export const TIPOS_RESOLUCAO: {
  valor: TipoResolucao
  rotulo: string
  ajuda: string
  padrao: 'RESOLVIDA' | 'PENDENTE'
}[] = [
  {
    valor: 'PAGOU',
    rotulo: 'Pagou (entrou o dinheiro)',
    ajuda: 'O valor caiu na conta. Resolve de verdade.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'ACORDO_FECHADO',
    rotulo: 'Acordo fechado (parcelou / desconto)',
    ajuda: 'Renegociou. O caso sai da régua e vira compromisso na agenda.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'NEGOCIADO',
    rotulo: 'Negociado — aguardando pagamento',
    ajuda: 'Combinou mas o dinheiro ainda não entrou. Continua pendente.',
    padrao: 'PENDENTE',
  },
  {
    valor: 'PROTESTO',
    rotulo: 'Enviado para protesto',
    ajuda: 'Saiu da cobrança interna e foi para cartório.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'JURIDICO',
    rotulo: 'Cobrança judicial',
    ajuda: 'Caso entregue ao jurídico.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'PERDAO',
    rotulo: 'Não cobrar (perdão / erro interno)',
    ajuda: 'Decisão de não cobrar. Deixe o motivo escrito.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'DUPLICIDADE',
    rotulo: 'Estava contado em dobro',
    ajuda: 'O mesmo valor apareceu duas vezes na leitura.',
    padrao: 'RESOLVIDA',
  },
  {
    valor: 'EM_ANALISE',
    rotulo: 'Ainda em análise',
    ajuda: 'Sabe que existe, mas não decidiu o caminho.',
    padrao: 'PENDENTE',
  },
  {
    valor: 'OUTRO',
    rotulo: 'Outro (descreva)',
    ajuda: 'Caso que não se encaixa nos anteriores.',
    padrao: 'PENDENTE',
  },
]

export const cobrancaApi = {
  async interacoes(paciente?: string, limite = 200): Promise<Interacao[]> {
    const q = new URLSearchParams()
    if (paciente) q.set('paciente', paciente)
    q.set('limite', String(limite))
    const r = await chamar('/interacoes?' + q.toString())
    return r.itens || []
  },

  async criarInteracao(dados: {
    paciente_nome: string
    paciente_pid?: string
    canal: Canal
    resultado: ResultadoInad
    detalhes: string
    proximo_contato?: string
    proximo_hora?: string
  }): Promise<{ ok: boolean; id: string; autor_nome: string; compromisso_id: string }> {
    return chamar('/interacoes', { method: 'POST', body: JSON.stringify(dados) })
  },

  async agenda(de: string, ate: string, status?: string): Promise<Compromisso[]> {
    const q = new URLSearchParams({ de, ate })
    if (status) q.set('status', status)
    const r = await chamar('/agenda?' + q.toString())
    return r.itens || []
  },

  async criarCompromisso(dados: {
    paciente_nome: string
    paciente_pid?: string
    titulo?: string
    detalhes?: string
    data: string
    hora?: string
    canal?: Canal
    interacao_id?: string
  }): Promise<{ ok: boolean; id: string }> {
    return chamar('/agenda', { method: 'POST', body: JSON.stringify(dados) })
  },

  async atualizarCompromisso(dados: {
    id: string
    status?: string
    data?: string
    hora?: string
    detalhes?: string
  }): Promise<{ ok: boolean }> {
    return chamar('/agenda', { method: 'POST', body: JSON.stringify(dados) })
  },

  async resolucoes(paciente?: string): Promise<Resolucao[]> {
    const q = new URLSearchParams()
    if (paciente) q.set('paciente', paciente)
    const r = await chamar('/resolucoes?' + q.toString())
    return r.itens || []
  },

  async criarResolucao(dados: {
    paciente_nome: string
    paciente_pid?: string
    tipo: TipoResolucao
    valor: number
    valor_vencido?: number
    descricao: string
    referencia?: string
    data_fato?: string
    status?: 'RESOLVIDA' | 'PENDENTE'
  }): Promise<{ ok: boolean; id: string }> {
    return chamar('/resolucoes', { method: 'POST', body: JSON.stringify(dados) })
  },

  async reverterResolucao(id: string): Promise<{ ok: boolean }> {
    return chamar('/resolucoes', { method: 'POST', body: JSON.stringify({ id }) })
  },

  /** Quanto do caso já foi resolvido por decisão humana. */
  resumo(resolucoes: Resolucao[]) {
    const vivas = resolucoes.filter((r) => r.status !== 'REVERTIDA')
    const resolvido = vivas
      .filter((r) => r.status === 'RESOLVIDA')
      .reduce((s, r) => s + (Number(r.valor) || 0), 0)
    const pendente = vivas
      .filter((r) => r.status === 'PENDENTE')
      .reduce((s, r) => s + (Number(r.valor) || 0), 0)
    return { resolvido, pendente, itens: vivas.length, fechado: resolvido > 0 }
  },
}

/** Hoje no fuso de São Paulo, em AAAA-MM-DD. */
export function hojeISO(): string {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return f.format(new Date())
}

/** Soma dias a uma data AAAA-MM-DD sem armadilha de fuso. */
export function somaDias(iso: string, dias: number): string {
  const [a, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(a, m - 1, d))
  t.setUTCDate(t.getUTCDate() + dias)
  return t.toISOString().slice(0, 10)
}

/** 'AAAA-MM-DD' -> 'DD/MM'. */
export function diaMes(iso: string): string {
  if (!iso) return ''
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

/** 'AAAA-MM-DD' -> 'qua, 11/11'. */
export function diaSemana(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(a, m - 1, d))
  return `${DIAS[t.getUTCDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

/** '2026-11-11 15:42:00.123Z' -> '11/11 15:42' no fuso de São Paulo. */
export function dataHora(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
