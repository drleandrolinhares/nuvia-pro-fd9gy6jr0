// ─────────────────────────────────────────────────────────────────────────
// Motor da Sala de Controle Comercial
//
// PRINCÍPIO (29/11/2026, definido pelo LEANDRO):
//   A META DE FATURAMENTO É A SOBERANA. Ela é digitada à mão e nada mais
//   a altera. Todo o resto se organiza para responder uma pergunta só:
//   "quantos leads eu preciso para chegar nesse faturamento?".
//
// Duas cadeias paralelas, e o confronto entre elas é o diagnóstico:
//
//   NECESSIDADE (de trás para frente, derivada da meta)
//     faturamento desejado ÷ ticket = fechamentos necessários
//       ÷ taxa de fechamento        = comparecimentos necessários
//       ÷ taxa de comparecimento    = agendamentos necessários
//       ÷ taxa de agendamento       = LEADS NECESSÁRIOS
//
//   DISPONIBILIDADE (da frente para trás, o que a verba compra)
//     investimento ÷ custo do lead  = LEADS POSSÍVEIS
//       × agendamento × comparecimento × fechamento
//       × ticket                    = faturamento alcançável
//
//   Se leads possíveis < leads necessários, a conta NÃO fecha — e a tela
//   diz exatamente quanto falta.
//
// Nada aqui é preenchido à mão além do faturamento desejado, das taxas,
// do ticket, do investimento e do CPL. Leads é sempre CONSEQUÊNCIA.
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
  /** Margem bruta em %. */
  margemBrutaPct: number
  taxaAgendamento: number // %
  taxaComparecimento: number // %
  taxaFechamento: number // %
  /** Quantas avaliações a clínica consegue atender por mês (teto operacional). */
  capacidadeAvaliacoes: number
  diasUteis: number
}

/** A cascata é sempre um conjunto de números; a origem varia. */
export type Cascata = {
  investimento: number
  leads: number
  agendamentos: number
  comparecimentos: number
  fechamentos: number
  faturamento: number
}

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

/**
 * NECESSIDADE: partindo do faturamento desejado, quantos leads são precisos.
 * É a cadeia de trás para frente — a que responde a pergunta do gestor.
 */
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

  // O investimento exibido aqui é o que SERIA necessário para comprar
  // esses leads. O investimento real do plano é comparado depois.
  const investimento = leads * safe(e.cpl)

  return { investimento, leads, agendamentos, comparecimentos, fechamentos, faturamento }
}

/**
 * DISPONIBILIDADE: com a verba e o custo do lead, aonde a operação chega.
 */
export function cascataDisponivel(e: PlanoEntradas): Cascata {
  const investimento = safe(e.investimento)
  const cpl = safe(e.cpl)
  const leads = cpl > 0 ? investimento / cpl : 0
  return cascataDeLeads(leads, e, investimento)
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

/** Quantos leads a verba compra. Atalho usado pelos cards de destaque. */
export function leadsPossiveis(e: PlanoEntradas): number {
  const cpl = safe(e.cpl)
  return cpl > 0 ? safe(e.investimento) / cpl : 0
}

/** Quantos leads a meta exige. Atalho usado pelos cards de destaque. */
export function leadsNecessarios(e: PlanoEntradas): number {
  return cascataNecessaria(e).leads
}

// ─────────────────────────────────────────────────────────────────────────
// O confronto — é aqui que a tela ganha valor
// ─────────────────────────────────────────────────────────────────────────

export type Situacao = 'fecha' | 'apertado' | 'nao_fecha' | 'incompleto'

export type Confronto = {
  leadsNecessarios: number
  leadsPossiveis: number
  faltaLeads: number // positivo = falta; negativo = sobra
  percentualCobertura: number // % — possíveis ÷ necessários
  investimentoNecessario: number
  investimentoDisponivel: number
  faltaInvestimento: number
  faturamentoDesejado: number
  faturamentoAlcancavel: number
  gapFaturamento: number
  situacao: Situacao
  situacaoTexto: string
}

export function confrontar(e: PlanoEntradas): Confronto {
  const nec = cascataNecessaria(e)
  const disp = cascataDisponivel(e)

  const faltaLeads = nec.leads - disp.leads
  const cobertura = nec.leads > 0 ? (disp.leads / nec.leads) * 100 : 0
  const faltaInvestimento = nec.investimento - safe(e.investimento)

  let situacao: Situacao = 'fecha'
  let situacaoTexto = 'A verba compra os leads que a meta exige.'

  const temDados = safe(e.faturamentoDesejado) > 0 && safe(e.ticket) > 0 && safe(e.cpl) > 0

  if (!temDados) {
    situacao = 'incompleto'
    situacaoTexto = 'Faltam dados: informe faturamento desejado, ticket médio e custo do lead.'
  } else if (cobertura < 85) {
    situacao = 'nao_fecha'
    situacaoTexto = `Não fecha. Faltam ${Math.round(faltaLeads)} leads e ${Math.round(faltaInvestimento)} reais de mídia para a meta de ${e.faturamentoDesejado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`
  } else if (cobertura < 100) {
    situacao = 'apertado'
    situacaoTexto = `Aperta. A verba cobre ${Math.round(cobertura)}% dos leads necessários — qualquer falta de comparecimento derruba a meta.`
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
    situacao,
    situacaoTexto,
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Indicadores
// ─────────────────────────────────────────────────────────────────────────

export type Indicadores = {
  cac: number
  custoPorAgendamento: number
  custoPorComparecimento: number
  roas: number
  midiaSobreFaturamento: number
  conversaoTotal: number
  margemBruta: number
  lucroDepoisMidia: number
  leadsPorDia: number
  fechamentosPorDia: number
}

/**
 * Indicadores calculados sobre a cascata que de fato vai acontecer —
 * ou seja, a DISPONÍVEL (o que a verba compra), não o desejo.
 * Para comparar com a meta, use `confrontar`.
 */
export function indicadores(c: Cascata, e: PlanoEntradas): Indicadores {
  const inv = c.investimento
  const margemPct = safe(e.margemBrutaPct) / 100
  const dias = Math.max(1, safe(e.diasUteis) || 22)

  const margemBruta = c.faturamento * margemPct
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
    margemBruta,
    lucroDepoisMidia: margemBruta - inv,
    leadsPorDia: c.leads / dias,
    fechamentosPorDia: c.fechamentos / dias,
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
  ocupacaoCapacidade: number
  gargalo: 'verba' | 'capacidade' | 'conversao' | 'custo' | 'nenhum'
  gargaloTexto: string
  alertas: Alerta[]
}

export function diagnosticar(e: PlanoEntradas): Diagnostico {
  const alertas: Alerta[] = []
  const nec = cascataNecessaria(e)
  const disp = cascataDisponivel(e)
  const cf = confrontar(e)
  const ind = indicadores(disp, e)

  const cap = safe(e.capacidadeAvaliacoes)
  const ocupacao = cap > 0 ? (nec.comparecimentos / cap) * 100 : 0
  const margemPct = safe(e.margemBrutaPct) / 100
  const brlLocal = (v: number) =>
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(v)

  let gargalo: Diagnostico['gargalo'] = 'nenhum'
  let gargaloTexto = 'A conta fecha: a verba compra os leads que a meta exige.'

  // 1. A verba não compra os leads — o gap mais importante
  if (cf.situacao === 'nao_fecha') {
    gargalo = 'verba'
    gargaloTexto = `Para faturar ${brlLocal(cf.faturamentoDesejado)} são precisos ${Math.round(cf.leadsNecessarios)} leads. Com ${brlLocal(e.investimento)} a ${brlLocal(e.cpl)} cada, a verba compra ${Math.round(cf.leadsPossiveis)}. Faltam ${Math.round(cf.faltaLeads)} leads — o equivalente a ${brlLocal(cf.faltaInvestimento)} a mais de mídia.`
    alertas.push({
      nivel: 'critico',
      titulo: 'A verba não sustenta a meta',
      texto: `Faltam ${Math.round(cf.faltaLeads)} leads (${Math.round(cf.percentualCobertura)}% de cobertura). Sem eles o mês fecha em ${brlLocal(cf.faturamentoAlcancavel)}, ${brlLocal(cf.gapFaturamento)} abaixo do desejado.`,
      acao: `Três saídas: subir a verba em ${brlLocal(cf.faltaInvestimento)}, baixar o custo do lead, ou reduzir a meta para ${brlLocal(cf.faturamentoAlcancavel)}.`,
    })
  } else if (cf.situacao === 'apertado') {
    gargalo = 'verba'
    gargaloTexto = `A verba cobre ${Math.round(cf.percentualCobertura)}% dos leads necessários. A meta é alcançável, mas sem folga: uma queda de comparecimento derruba o mês.`
    alertas.push({
      nivel: 'atencao',
      titulo: 'Margem apertada na verba',
      texto: `Cobertura de ${Math.round(cf.percentualCobertura)}%. Faltam ${Math.round(cf.faltaLeads)} leads para ter folga.`,
      acao: `Adicionar ${brlLocal(cf.faltaInvestimento)} de mídia ou melhorar o comparecimento para compensar.`,
    })
  }

  // 2. Capacidade — agora é NECESSIDADE, não "capacidade"
  if (cap > 0 && ocupacao > 100) {
    if (gargalo === 'nenhum') gargalo = 'capacidade'
    gargaloTexto = `A agenda é o gargalo: a meta exige ${Math.round(nec.comparecimentos)} avaliações e a clínica atende ${Math.round(cap)}. Faltam ${Math.round(nec.comparecimentos - cap)} vagas.`
    alertas.push({
      nivel: 'critico',
      titulo: 'A agenda não comporta a meta',
      texto: `A meta exige ${Math.round(nec.comparecimentos)} avaliações por mês; a capacidade é ${Math.round(cap)}. Nem verba nem conversão resolvem isso — falta cadeira.`,
      acao: 'Abrir horários, contratar profissional ou subir o ticket médio para precisar de menos avaliações.',
    })
  } else if (cap > 0 && ocupacao > 85) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Agenda quase lotada',
      texto: `${Math.round(nec.comparecimentos)} avaliações para ${Math.round(cap)} de capacidade (${Math.round(ocupacao)}%).`,
      acao: 'Reduzir falta de comparecimento libera vaga sem gastar mais em mídia.',
    })
  }

  // 3. Comparecimento
  if (safe(e.taxaComparecimento) < 50 && nec.agendamentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Muita gente marca e não aparece',
      texto: `Comparecimento em ${safe(e.taxaComparecimento).toFixed(0)}%: a meta exige ${Math.round(nec.agendamentos)} agendamentos para ${Math.round(nec.comparecimentos)} comparecimentos — ${Math.round(nec.agendamentos - nec.comparecimentos)} perdidos.`,
      acao: 'Confirmação no dia anterior e lembrete 2h antes. Custa zero e sobe 10 a 15 pontos.',
    })
  }

  // 4. Fechamento
  if (safe(e.taxaFechamento) < 25 && nec.comparecimentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Quem aparece não está fechando',
      texto: `Fechamento em ${safe(e.taxaFechamento).toFixed(0)}%. A meta exige ${Math.round(nec.comparecimentos)} avaliações para ${Math.round(nec.fechamentos)} tratamentos.`,
      acao: 'Rever o roteiro de proposta e a condução da negociação na cadeira.',
    })
  }

  // 5. CAC contra margem
  const margemPorCliente = safe(e.ticket) * margemPct
  if (ind.cac > 0 && margemPorCliente > 0) {
    const pctMargem = (ind.cac / margemPorCliente) * 100
    if (pctMargem > 50) {
      if (gargalo === 'nenhum') gargalo = 'custo'
      alertas.push({
        nivel: 'critico',
        titulo: 'Custo de aquisição come a margem',
        texto: `Cada cliente custa ${brlLocal(ind.cac)} e deixa ${brlLocal(margemPorCliente)} de margem bruta — ${pctMargem.toFixed(0)}% consumido só para adquirir.`,
        acao: 'Baixar o CPL, subir o ticket ou aumentar o fechamento. Investir mais aqui piora o resultado.',
      })
    } else if (pctMargem > 35) {
      alertas.push({
        nivel: 'atencao',
        titulo: 'CAC no teto',
        texto: `${pctMargem.toFixed(0)}% da margem bruta vai para aquisição (${brlLocal(ind.cac)} de ${brlLocal(margemPorCliente)}).`,
        acao: 'Segure o custo do lead antes de escalar verba.',
      })
    }
  }

  // 6. Prejuízo
  if (ind.lucroDepoisMidia < 0 && disp.faturamento > 0) {
    alertas.push({
      nivel: 'critico',
      titulo: 'Mês no prejuízo',
      texto: `Margem bruta de ${brlLocal(ind.margemBruta)} não cobre ${brlLocal(e.investimento)} de mídia.`,
      acao: 'Cortar verba ou mudar o mix de oferta antes de continuar investindo.',
    })
  }

  return { ocupacaoCapacidade: ocupacao, gargalo, gargaloTexto, alertas }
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
  /** Quanto A MAIS de faturamento o cenário alcança com a verba atual. */
  deltaFaturamento: number
}

/**
 * Cada alavanca muda UMA coisa e recalcula a necessidade da mesma meta.
 * A leitura é: "se eu melhorar isso, quantos leads a menos eu preciso?"
 * — ou seja, quanto a meta fica mais barata de atingir.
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
      deltaFaturamento: cf.faturamentoAlcancavel - confrontar(e).faturamentoAlcancavel,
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

/**
 * Sensibilidade do custo do lead: quanto a meta custa em cada faixa.
 */
export function sensibilidadeCpl(
  e: PlanoEntradas,
  valores: number[] = [10, 15, 20, 25, 30, 40, 50],
) {
  return valores.map((cpl) => {
    const novo = { ...e, cpl }
    const cf = confrontar(novo)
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
  progresso: {
    investimento: number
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
  _diasUteisNoMes: number,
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
    investimento: prog(realizado.investimento, esperado.investimento),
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

  const pior = Math.min(progresso.leads, progresso.agendamentos, progresso.faturamento)
  let status: Ritmo['status'] = 'no_ritmo'
  let statusTexto = 'No ritmo do plano.'

  if (pior === 0 && realizado.leads === 0 && realizado.faturamento === 0) {
    status = 'no_ritmo'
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
