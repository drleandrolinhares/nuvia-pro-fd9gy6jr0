// ─────────────────────────────────────────────────────────────────────────
// Motor da Sala de Controle Comercial — a bússola do gestor
//
// PRINCÍPIO (29/11/2026, LEANDRO):
//   A META DE FATURAMENTO É A SOBERANA. Entra à mão, nada a altera.
//   LEADS NECESSÁRIOS é sempre CALCULADO — nunca preenchido.
//
// Duas cadeias e o confronto entre elas:
//
//   NECESSIDADE (de trás para frente, a partir da meta)
//     faturamento ÷ ticket = fechamentos
//       ÷ taxa de fechamento      = comparecimentos
//       ÷ taxa de comparecimento  = agendamentos
//       ÷ taxa de agendamento     = LEADS NECESSÁRIOS
//
//   DISPONIBILIDADE (o que a verba compra)
//     investimento ÷ custo do lead = LEADS POSSÍVEIS
//       × taxas × ticket           = faturamento alcançável
//
// Margem bruta e capacidade de agenda foram REMOVIDAS da conta em
// 29/11/2026: não são prioridade desta tela. O que importa é necessidade
// de investimento, de leads, de agenda e de venda por dia/semana.
// ─────────────────────────────────────────────────────────────────────────

export type PlanoEntradas = {
  /** Meta de faturamento do mês. Entrada manual, soberana. */
  faturamentoDesejado: number
  /** Verba de tráfego pago disponível no mês. */
  investimento: number
  /** Quanto custa cada lead. */
  cpl: number
  /** Valor médio de um tratamento fechado. */
  ticket: number
  /** Dias úteis de atendimento no mês. */
  diasUteis: number
  taxaAgendamento: number // %
  taxaComparecimento: number // %
  taxaFechamento: number // %
}

export type Cascata = {
  investimento: number
  leads: number
  agendamentos: number
  comparecimentos: number
  fechamentos: number
  faturamento: number
}

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

/** NECESSIDADE: do faturamento desejado para trás, quantos leads são precisos. */
export function cascataNecessaria(e: PlanoEntradas): Cascata {
  const ticket = safe(e.ticket)
  const tA = safe(e.taxaAgendamento) / 100
  const tC = safe(e.taxaComparecimento) / 100
  const tF = safe(e.taxaFechamento) / 100

  const faturamento = safe(e.faturamentoDesejado)
  const fechamentos = ticket > 0 ? faturamento / ticket : 0
  const comparecimentos = tF > 0 ? fechamentos / tF : 0
  const agendamentos = tC > 0 ? comparecimentos / tC : 0
  const leads = tA > 0 ? agendamentos / tA : 0

  return {
    investimento: leads * safe(e.cpl),
    leads,
    agendamentos,
    comparecimentos,
    fechamentos,
    faturamento,
  }
}

/** DISPONIBILIDADE: com a verba e o custo do lead, aonde a operação chega. */
export function cascataDisponivel(e: PlanoEntradas): Cascata {
  const investimento = safe(e.investimento)
  const cpl = safe(e.cpl)
  return cascataDeLeads(cpl > 0 ? investimento / cpl : 0, e, investimento)
}

/** Cascata a partir de uma quantidade de leads. */
export function cascataDeLeads(
  leads: number,
  e: Pick<PlanoEntradas, 'taxaAgendamento' | 'taxaComparecimento' | 'taxaFechamento' | 'ticket'>,
  investimento = 0,
): Cascata {
  const tA = safe(e.taxaAgendamento) / 100
  const tC = safe(e.taxaComparecimento) / 100
  const tF = safe(e.taxaFechamento) / 100
  const ticket = safe(e.ticket)

  const agendamentos = leads * tA
  const comparecimentos = agendamentos * tC
  const fechamentos = comparecimentos * tF

  return {
    investimento,
    leads,
    agendamentos,
    comparecimentos,
    fechamentos,
    faturamento: fechamentos * ticket,
  }
}

export const leadsPossiveis = (e: PlanoEntradas) =>
  safe(e.cpl) > 0 ? safe(e.investimento) / safe(e.cpl) : 0

/**
 * Nome da origem no funil que alimenta esta Sala de Controle.
 *
 * Criada pela migration 20261129120000 (a antiga "Facebook TP " foi renomeada,
 * não duplicada). Toda venda lançada com esta origem entra automaticamente no
 * realizado da Sala de Controle — é o gatilho pedido em 29/11/2026.
 */
export const ORIGEM_TRAFEGO_PAGO = 'Tráfego Pago'

export const leadsNecessarios = (e: PlanoEntradas) => cascataNecessaria(e).leads

/** Quanto é preciso INVESTIR para comprar os leads que a meta exige. */
export const investimentoNecessario = (e: PlanoEntradas) => leadsNecessarios(e) * safe(e.cpl)

/** Meta por dia útil: quanto precisa ser vendido em um único dia. */
export const vendaDiaria = (e: PlanoEntradas) =>
  safe(e.diasUteis) > 0 ? safe(e.faturamentoDesejado) / safe(e.diasUteis) : 0

/** Meta por semana: o mês dividido em 4 semanas. */
export const vendaSemanal = (e: PlanoEntradas) => safe(e.faturamentoDesejado) / 4

// ─────────────────────────────────────────────────────────────────────────
// O confronto — o veredito da bússola
// ─────────────────────────────────────────────────────────────────────────

export type Situacao = 'fecha' | 'apertado' | 'nao_fecha' | 'incompleto'

export type Confronto = {
  leadsNecessarios: number
  leadsPossiveis: number
  faltaLeads: number
  percentualCobertura: number
  investimentoNecessario: number
  investimentoDisponivel: number
  faltaInvestimento: number
  faturamentoDesejado: number
  faturamentoAlcancavel: number
  gapFaturamento: number
  vendaDiaria: number
  vendaSemanal: number
  situacao: Situacao
  situacaoTexto: string
}

export function confrontar(e: PlanoEntradas): Confronto {
  const nec = cascataNecessaria(e)
  const disp = cascataDisponivel(e)

  const faltaLeads = nec.leads - disp.leads
  const cobertura = nec.leads > 0 ? (disp.leads / nec.leads) * 100 : 0
  const faltaInvestimento = nec.investimento - safe(e.investimento)

  const temDados = safe(e.faturamentoDesejado) > 0 && safe(e.ticket) > 0 && safe(e.cpl) > 0

  let situacao: Situacao = 'fecha'
  let situacaoTexto = 'A verba compra os leads que a meta exige.'

  if (!temDados) {
    situacao = 'incompleto'
    situacaoTexto = 'Faltam dados: informe faturamento desejado, ticket médio e custo do lead.'
  } else if (cobertura < 85) {
    situacao = 'nao_fecha'
    situacaoTexto = `Faltam ${Math.round(faltaLeads)} leads e ${brl(faltaInvestimento)} de mídia para chegar em ${brl(safe(e.faturamentoDesejado))}.`
  } else if (cobertura < 100) {
    situacao = 'apertado'
    situacaoTexto = `A verba cobre ${Math.round(cobertura)}% dos leads necessários. Qualquer falta de comparecimento derruba a meta.`
  }

  return {
    leadsNecessarios: nec.leads,
    leadsPossiveis: disp.leads,
    faltaLeads,
    percentualCobertura: cobertura,
    investimentoNecessario: nec.investimento,
    investimentoDisponivel: safe(e.investimento),
    faltaInvestimento,
    faturamentoDesejado: safe(e.faturamentoDesejado),
    faturamentoAlcancavel: disp.faturamento,
    gapFaturamento: safe(e.faturamentoDesejado) - disp.faturamento,
    vendaDiaria: vendaDiaria(e),
    vendaSemanal: vendaSemanal(e),
    situacao,
    situacaoTexto,
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Indicadores (sem margem — removida em 29/11/2026)
// ─────────────────────────────────────────────────────────────────────────

export type Indicadores = {
  cac: number
  custoPorAgendamento: number
  custoPorComparecimento: number
  roas: number
  midiaSobreFaturamento: number
  conversaoTotal: number
  leadsPorDia: number
  fechamentosPorDia: number
  /** Quanto do ticket médio é consumido só para adquirir um cliente. */
  cacSobreTicket: number
}

export function indicadores(c: Cascata, e: PlanoEntradas): Indicadores {
  const inv = c.investimento
  const dias = Math.max(1, safe(e.diasUteis) || 22)
  const cac = c.fechamentos > 0 ? inv / c.fechamentos : 0

  return {
    cac,
    custoPorAgendamento: c.agendamentos > 0 ? inv / c.agendamentos : 0,
    custoPorComparecimento: c.comparecimentos > 0 ? inv / c.comparecimentos : 0,
    roas: inv > 0 ? c.faturamento / inv : 0,
    midiaSobreFaturamento: c.faturamento > 0 ? (inv / c.faturamento) * 100 : 0,
    conversaoTotal:
      (safe(e.taxaAgendamento) / 100) *
      (safe(e.taxaComparecimento) / 100) *
      (safe(e.taxaFechamento) / 100) *
      100,
    leadsPorDia: c.leads / dias,
    fechamentosPorDia: c.fechamentos / dias,
    cacSobreTicket: safe(e.ticket) > 0 ? (cac / safe(e.ticket)) * 100 : 0,
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Diagnóstico
// ─────────────────────────────────────────────────────────────────────────

export type Nivel = 'ok' | 'atencao' | 'critico'

export type Alerta = {
  nivel: Nivel
  titulo: string
  texto: string
  acao: string
}

export type Diagnostico = {
  gargalo: 'verba' | 'conversao' | 'custo' | 'nenhum'
  gargaloTexto: string
  alertas: Alerta[]
}

export function diagnosticar(e: PlanoEntradas): Diagnostico {
  const alertas: Alerta[] = []
  const nec = cascataNecessaria(e)
  const disp = cascataDisponivel(e)
  const cf = confrontar(e)
  const ind = indicadores(disp, e)

  const curto = (v: number) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(v)

  let gargalo: Diagnostico['gargalo'] = 'nenhum'
  let gargaloTexto = 'A conta fecha: a verba compra os leads que a meta exige.'

  if (cf.situacao === 'nao_fecha') {
    gargalo = 'verba'
    gargaloTexto = `A meta de ${curto(cf.faturamentoDesejado)} exige ${Math.round(cf.leadsNecessarios)} leads. Com ${curto(cf.investimentoDisponivel)} a ${curto(e.cpl)} por lead, a verba compra ${Math.round(cf.leadsPossiveis)}. Faltam ${Math.round(cf.faltaLeads)} leads — ${curto(cf.faltaInvestimento)} de mídia.`
    alertas.push({
      nivel: 'critico',
      titulo: 'A verba não sustenta a meta',
      texto: `Faltam ${Math.round(cf.faltaLeads)} leads (${Math.round(cf.percentualCobertura)}% de cobertura). Do jeito que está, o mês fecha em ${curto(cf.faturamentoAlcancavel)} — ${curto(cf.gapFaturamento)} abaixo do desejado.`,
      acao: `Subir a verba em ${curto(cf.faltaInvestimento)}, baixar o custo do lead, ou revisar a meta para ${curto(cf.faturamentoAlcancavel)}.`,
    })
  } else if (cf.situacao === 'apertado') {
    gargalo = 'verba'
    gargaloTexto = `A verba cobre ${Math.round(cf.percentualCobertura)}% dos leads necessários. A meta é alcançável, mas sem folga: uma queda de comparecimento derruba o mês.`
    alertas.push({
      nivel: 'atencao',
      titulo: 'Margem apertada na verba',
      texto: `Cobertura de ${Math.round(cf.percentualCobertura)}%. Faltam ${Math.round(cf.faltaLeads)} leads para haver folga.`,
      acao: `Adicionar ${curto(cf.faltaInvestimento)} de mídia ou melhorar o comparecimento para compensar.`,
    })
  }

  if (safe(e.taxaComparecimento) < 50 && nec.agendamentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Muita gente marca e não aparece',
      texto: `Comparecimento em ${safe(e.taxaComparecimento).toFixed(0)}%: a meta exige ${Math.round(nec.agendamentos)} agendamentos para ${Math.round(nec.comparecimentos)} comparecimentos — ${Math.round(nec.agendamentos - nec.comparecimentos)} perdidos.`,
      acao: 'Confirmação no dia anterior e lembrete 2h antes. Custa zero e sobe 10 a 15 pontos.',
    })
  }

  if (safe(e.taxaFechamento) < 25 && nec.comparecimentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Quem aparece não está fechando',
      texto: `Fechamento em ${safe(e.taxaFechamento).toFixed(0)}%. A meta exige ${Math.round(nec.comparecimentos)} avaliações para ${Math.round(nec.fechamentos)} tratamentos.`,
      acao: 'Rever o roteiro de proposta e a condução da negociação na cadeira.',
    })
  }

  if (ind.cacSobreTicket > 50 && ind.cac > 0) {
    if (gargalo === 'nenhum') gargalo = 'custo'
    alertas.push({
      nivel: 'critico',
      titulo: 'Custo de aquisição alto demais',
      texto: `Cada cliente custa ${curto(ind.cac)} — ${ind.cacSobreTicket.toFixed(0)}% do ticket médio de ${curto(e.ticket)}.`,
      acao: 'Baixar o custo do lead ou subir o ticket antes de escalar verba.',
    })
  } else if (ind.cacSobreTicket > 30 && ind.cac > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Custo de aquisição no limite',
      texto: `${ind.cacSobreTicket.toFixed(0)}% do ticket médio vai para adquirir o cliente (${curto(ind.cac)} de ${curto(e.ticket)}).`,
      acao: 'Segure o custo do lead antes de aumentar a verba.',
    })
  }

  return { gargalo, gargaloTexto, alertas }
}

// ─────────────────────────────────────────────────────────────────────────
// Simulação de alavancas
// ─────────────────────────────────────────────────────────────────────────

export type Simulacao = {
  chave: string
  rotulo: string
  leadsNecessarios: number
  investimentoNecessario: number
  cobertura: number
  situacao: Situacao
}

/**
 * Cada alavanca muda UMA variável e recalcula quantos leads a MESMA meta
 * passa a exigir. É a leitura de "o que deixa a meta mais barata".
 */
export function simular(e: PlanoEntradas): Simulacao[] {
  const out: Simulacao[] = []

  const cmp = (novo: PlanoEntradas, rotulo: string, chave: string) => {
    const cf = confrontar(novo)
    out.push({
      chave,
      rotulo,
      leadsNecessarios: cf.leadsNecessarios,
      investimentoNecessario: cf.investimentoNecessario,
      cobertura: cf.percentualCobertura,
      situacao: cf.situacao,
    })
  }

  cmp({ ...e, cpl: e.cpl * 0.8 }, 'Custo do lead −20%', 'cpl_menor')
  cmp({ ...e, cpl: e.cpl * 1.2 }, 'Custo do lead +20%', 'cpl_maior')
  cmp(
    { ...e, taxaComparecimento: Math.min(100, e.taxaComparecimento + 10) },
    'Comparecimento +10pp',
    'comparecimento',
  )
  cmp(
    { ...e, taxaFechamento: Math.min(100, e.taxaFechamento + 10) },
    'Fechamento +10pp',
    'fechamento',
  )
  cmp(
    { ...e, taxaAgendamento: Math.min(100, e.taxaAgendamento + 10) },
    'Agendamento +10pp',
    'agendamento',
  )
  cmp({ ...e, ticket: e.ticket * 1.1 }, 'Ticket +10%', 'ticket')

  return out
}

/** Sensibilidade do custo do lead: quanto a meta custa em cada faixa. */
export function sensibilidadeCpl(
  e: PlanoEntradas,
  valores: number[] = [10, 15, 20, 25, 30, 40, 50],
) {
  return valores.map((cpl) => {
    const cf = confrontar({ ...e, cpl })
    return {
      cpl,
      investimentoNecessario: cf.investimentoNecessario,
      leadsNecessarios: cf.leadsNecessarios,
      cobertura: cf.percentualCobertura,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────
// Ritmo do mês
// ─────────────────────────────────────────────────────────────────────────

export type Ritmo = {
  diaAtual: number
  diasNoMes: number
  percentualDoMes: number
  esperadoAteHoje: Cascata
  realizado: Cascata
  /**
   * O investimento NÃO entra no ritmo: quem controla a verba é o LEANDRO com
   * a agência de marketing, e o valor diário deixou de ser lançado em
   * 29/11/2026. Comparar realizado x planejado de uma verba que ninguém
   * alimenta produziria um número falso de atraso.
   */
  progresso: {
    leads: number
    agendamentos: number
    comparecimentos: number
    fechamentos: number
    faturamento: number
  }
  projecaoMes: Cascata
  status: 'adiantado' | 'no_ritmo' | 'atrasado' | 'critico'
  statusTexto: string
}

export function calcularRitmo(
  plano: Cascata,
  realizado: Cascata,
  diasNoMes: number,
  diaAtual: number,
): Ritmo {
  const dias = Math.max(1, diasNoMes)
  const dia = Math.min(Math.max(1, diaAtual), dias)
  const fracao = dia / dias
  const pctMes = fracao * 100

  const esperado: Cascata = {
    investimento: plano.investimento * fracao,
    leads: plano.leads * fracao,
    agendamentos: plano.agendamentos * fracao,
    comparecimentos: plano.comparecimentos * fracao,
    fechamentos: plano.fechamentos * fracao,
    faturamento: plano.faturamento * fracao,
  }

  const prog = (real: number, esp: number) => (esp > 0 ? (real / esp) * 100 : 0)

  const progresso = {
    leads: prog(realizado.leads, esperado.leads),
    agendamentos: prog(realizado.agendamentos, esperado.agendamentos),
    comparecimentos: prog(realizado.comparecimentos, esperado.comparecimentos),
    fechamentos: prog(realizado.fechamentos, esperado.fechamentos),
    faturamento: prog(realizado.faturamento, esperado.faturamento),
  }

  const fator = fracao > 0 ? 1 / fracao : 0
  const projecao: Cascata = {
    investimento: realizado.investimento * fator,
    leads: realizado.leads * fator,
    agendamentos: realizado.agendamentos * fator,
    comparecimentos: realizado.comparecimentos * fator,
    fechamentos: realizado.fechamentos * fator,
    faturamento: realizado.faturamento * fator,
  }

  const semLancamento = realizado.leads === 0 && realizado.faturamento === 0
  const pior = Math.min(progresso.leads, progresso.agendamentos, progresso.faturamento)

  let status: Ritmo['status'] = 'no_ritmo'
  let statusTexto = 'No ritmo do plano.'

  if (semLancamento) {
    statusTexto = 'Nenhum lançamento ainda neste mês.'
  } else if (pior >= 110) {
    status = 'adiantado'
    statusTexto = `Adiantado: ${Math.round(pior)}% do esperado para hoje.`
  } else if (pior >= 90) {
    status = 'no_ritmo'
    statusTexto = `No ritmo: ${Math.round(pior)}% do esperado para hoje.`
  } else if (pior >= 70) {
    status = 'atrasado'
    statusTexto = `Atrasado: ${Math.round(pior)}% do esperado. Ainda dá tempo, mas precisa de ação nesta semana.`
  } else {
    status = 'critico'
    statusTexto = `Crítico: ${Math.round(pior)}% do esperado com ${Math.round(pctMes)}% do mês decorrido.`
  }

  return {
    diaAtual: dia,
    diasNoMes: dias,
    percentualDoMes: pctMes,
    esperadoAteHoje: esperado,
    realizado,
    progresso,
    projecaoMes: projecao,
    status,
    statusTexto,
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Formatação
// ─────────────────────────────────────────────────────────────────────────

export const brl = (v: number | null | undefined) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v ?? 0))

export const brlCurto = (v: number | null | undefined) => {
  const n = Number(v ?? 0)
  if (Math.abs(n) >= 1_000_000) return `R$ ${num(n / 1_000_000, 2)} mi`
  if (Math.abs(n) >= 1_000) return `R$ ${num(n / 1_000, 0)} mil`
  return brl(n)
}

export const num = (v: number | null | undefined, d = 0) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(
    Number(v ?? 0),
  )

export const pct = (v: number | null | undefined, d = 0) => `${num(v, d)}%`
