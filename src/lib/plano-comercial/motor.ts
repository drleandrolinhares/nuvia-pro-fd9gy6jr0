// ─────────────────────────────────────────────────────────────────────────
// Motor da cascata comercial — tráfego pago → faturamento
//
// Toda a matemática vive aqui, isolada da tela, para poder ser testada e
// reaproveitada. Nenhum componente deve recalcular por conta própria.
//
// A cascata:
//   investimento ─(÷ CPL)→ leads ─(× agend.)→ agendamentos
//     ─(× comparec.)→ comparecimentos ─(× fecham.)→ fechamentos
//     ─(× ticket)→ faturamento
//
// E o caminho de volta (de trás para frente), que é como o plano é montado:
//   faturamento → fechamentos → comparecimentos → agendamentos → leads → investimento
// ─────────────────────────────────────────────────────────────────────────

export type PlanoEntradas = {
  investimento: number
  cpl: number
  ticket: number
  margemBrutaPct: number
  taxaAgendamento: number // %
  taxaComparecimento: number // %
  taxaFechamento: number // %
  capacidadeAvaliacoes: number
  diasUteis: number
}

export type Cascata = {
  investimento: number
  leads: number
  agendamentos: number
  comparecimentos: number
  fechamentos: number
  faturamento: number
}

export type Indicadores = {
  cac: number // custo por fechamento
  custoPorAgendamento: number
  custoPorComparecimento: number
  roas: number // faturamento ÷ investimento
  midiaSobreFaturamento: number // %
  conversaoTotal: number // % lead→fechamento
  margemBruta: number // R$
  lucroDepoisMidia: number // R$
  cacSobreMargem: number // %
  leadsPorDia: number
  agendamentosPorDia: number
  comparecimentosPorDia: number
  fechamentosPorDia: number
}

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

/** Da frente para trás: tenho investimento/leads, onde chego. */
export function cascataAdiante(e: PlanoEntradas): Cascata {
  const investimento = safe(e.investimento)
  const cpl = safe(e.cpl)
  const leads = cpl > 0 ? investimento / cpl : 0
  return cascataDeLeads(leads, e, investimento)
}

/** Da quantidade de leads, mantendo o investimento informado. */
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

/** De trás para frente: quero faturar X, quanto preciso? */
export function cascataDeMeta(faturamento: number, e: PlanoEntradas): Cascata {
  const ticket = safe(e.ticket)
  const tA = safe(e.taxaAgendamento) / 100
  const tC = safe(e.taxaComparecimento) / 100
  const tF = safe(e.taxaFechamento) / 100
  const cpl = safe(e.cpl)

  const fechamentos = ticket > 0 ? safe(faturamento) / ticket : 0
  const comparecimentos = tF > 0 ? fechamentos / tF : 0
  const agendamentos = tC > 0 ? comparecimentos / tC : 0
  const leads = tA > 0 ? agendamentos / tA : 0

  return {
    investimento: leads * cpl,
    leads,
    agendamentos,
    comparecimentos,
    fechamentos,
    faturamento: fechamentos * ticket,
  }
}

/** Todos os indicadores derivados de uma cascata. */
export function indicadores(c: Cascata, e: PlanoEntradas): Indicadores {
  const inv = safe(c.investimento)
  const margemPct = safe(e.margemBrutaPct) / 100
  const ticket = safe(e.ticket)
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
    cacSobreMargem:
      margemBruta > 0 && c.fechamentos > 0 ? ((cac * c.fechamentos) / margemBruta) * 100 : 0,
    leadsPorDia: c.leads / dias,
    agendamentosPorDia: c.agendamentos / dias,
    comparecimentosPorDia: c.comparecimentos / dias,
    fechamentosPorDia: c.fechamentos / dias,
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Diagnóstico — o coração do "onde mexer"
// ─────────────────────────────────────────────────────────────────────────

export type Nivel = 'ok' | 'atencao' | 'critico'

export type Alerta = {
  nivel: Nivel
  titulo: string
  texto: string
  acao: string
}

export type Diagnostico = {
  ocupacaoCapacidade: number // %
  gargalo: 'capacidade' | 'conversao' | 'custo' | 'nenhum'
  gargaloTexto: string
  alertas: Alerta[]
}

export function diagnosticar(c: Cascata, e: PlanoEntradas, ind: Indicadores): Diagnostico {
  const alertas: Alerta[] = []
  const cap = safe(e.capacidadeAvaliacoes)
  const ocupacao = cap > 0 ? (c.comparecimentos / cap) * 100 : 0
  const margemPct = safe(e.margemBrutaPct) / 100

  let gargalo: Diagnostico['gargalo'] = 'nenhum'
  let gargaloTexto = 'Nenhum gargalo crítico: a meta cabe na operação e no caixa.'

  // 1. Capacidade
  if (cap > 0 && ocupacao > 100) {
    gargalo = 'capacidade'
    gargaloTexto = `A agenda é o gargalo: precisa de ${Math.round(c.comparecimentos)} avaliações e a clínica atende ${Math.round(cap)}. Faltam ${Math.round(c.comparecimentos - cap)}.`
    alertas.push({
      nivel: 'critico',
      titulo: 'Capacidade estourada',
      texto: `Precisa de ${Math.round(c.comparecimentos)} comparecimentos contra ${Math.round(cap)} de capacidade. Nenhuma taxa de conversão resolve isso — só mais agenda, mais ticket ou menos faltas.`,
      acao: 'Abrir mais horários de avaliação, contratar profissional ou subir o ticket médio.',
    })
  } else if (cap > 0 && ocupacao > 85) {
    gargalo = 'capacidade'
    gargaloTexto = `No limite da agenda: ${Math.round(ocupacao)}% de ocupação. Uma semana de faltas derruba a meta.`
    alertas.push({
      nivel: 'atencao',
      titulo: 'Agenda no limite',
      texto: `${Math.round(c.comparecimentos)} comparecimentos para ${Math.round(cap)} de capacidade (${Math.round(ocupacao)}%).`,
      acao: 'Reduzir falta melhora o número sem gastar mais em mídia.',
    })
  }

  // 2. Comparecimento baixo — o item mais barato de corrigir
  if (safe(e.taxaComparecimento) < 50 && c.agendamentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Muita gente marca e não aparece',
      texto: `${Math.round(c.agendamentos - c.comparecimentos)} avaliações marcadas e perdidas no mês. Comparecimento em ${safe(e.taxaComparecimento).toFixed(0)}%.`,
      acao: 'Confirmação no dia anterior + lembrete 2h antes. Custa zero e costuma subir 10 a 15 pontos.',
    })
  }

  // 3. Fechamento
  if (safe(e.taxaFechamento) < 25 && c.comparecimentos > 0) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Quem aparece não está fechando',
      texto: `Fechamento em ${safe(e.taxaFechamento).toFixed(0)}%. De ${Math.round(c.comparecimentos)} avaliados, ${Math.round(c.fechamentos)} fecharam.`,
      acao: 'Rever o roteiro de apresentação da proposta e a condução da negociação na cadeira.',
    })
  }
  if (safe(e.taxaFechamento) > 60) {
    alertas.push({
      nivel: 'atencao',
      titulo: 'Fechamento fora do padrão',
      texto: `${safe(e.taxaFechamento).toFixed(0)}% é alto para avaliação odontológica. Ou o perfil está muito filtrado, ou o número está sendo medido de forma generosa.`,
      acao: 'Conferir se "fechamento" está contando proposta aceita ou contrato assinado.',
    })
  }

  // 4. CAC contra a margem — o alerta que evita crescer no prejuízo
  const margemPorCliente = safe(e.ticket) * margemPct
  if (ind.cac > 0 && margemPorCliente > 0) {
    const pctMargem = (ind.cac / margemPorCliente) * 100
    if (pctMargem > 50) {
      gargalo = gargalo === 'nenhum' ? 'custo' : gargalo
      alertas.push({
        nivel: 'critico',
        titulo: 'Custo de aquisição come a margem',
        texto: `Cada cliente custa R$ ${ind.cac.toFixed(0)} e deixa R$ ${margemPorCliente.toFixed(0)} de margem bruta — ${pctMargem.toFixed(0)}% consumido só para adquirir.`,
        acao: 'Baixar o CPL, subir o ticket ou aumentar o fechamento. Investir mais aqui piora o resultado.',
      })
    } else if (pctMargem > 35) {
      alertas.push({
        nivel: 'atencao',
        titulo: 'CAC no teto',
        texto: `${pctMargem.toFixed(0)}% da margem bruta vai para aquisição (R$ ${ind.cac.toFixed(0)} de R$ ${margemPorCliente.toFixed(0)}).`,
        acao: 'Acima de 35% o marketing come o lucro. Segure o CPL antes de escalar verba.',
      })
    }
  }

  // 5. Prejuízo
  if (ind.lucroDepoisMidia < 0 && c.faturamento > 0) {
    alertas.push({
      nivel: 'critico',
      titulo: 'Mês no prejuízo',
      texto: `Margem bruta de R$ ${ind.margemBruta.toFixed(0)} não cobre os R$ ${c.investimento.toFixed(0)} de mídia.`,
      acao: 'Cortar verba ou mudar o mix de oferta antes de continuar investindo.',
    })
  }

  return { ocupacaoCapacidade: ocupacao, gargalo, gargaloTexto, alertas }
}

// ─────────────────────────────────────────────────────────────────────────
// Simulação de mudanças — "e se eu mexer nisso?"
// ─────────────────────────────────────────────────────────────────────────

export type Simulacao = {
  chave: string
  rotulo: string
  cascata: Cascata
  ind: Indicadores
  deltaFaturamento: number
  deltaLucro: number
  deltaInvestimento: number
}

/**
 * Cada alavanca muda UMA coisa e mantém o resto, para o efeito ficar isolado.
 * A base define se a simulação parte do investimento ou da meta.
 */
export function simular(
  base: PlanoEntradas,
  baseCascata: Cascata,
  baseInd: Indicadores,
  modo: 'investimento' | 'meta',
): Simulacao[] {
  const rodar = (e: PlanoEntradas, rotulo: string, chave: string): Simulacao => {
    const c = modo === 'meta' ? cascataDeMeta(baseCascata.faturamento, e) : cascataAdiante(e)
    const i = indicadores(c, e)
    return {
      chave,
      rotulo,
      cascata: c,
      ind: i,
      deltaFaturamento: c.faturamento - baseCascata.faturamento,
      deltaLucro: i.lucroDepoisMidia - baseInd.lucroDepoisMidia,
      deltaInvestimento: c.investimento - baseCascata.investimento,
    }
  }

  const out: Simulacao[] = []

  // CPL 20% menor
  const cplBaixo = { ...base, cpl: base.cpl * 0.8 }
  out.push(rodar(cplBaixo, 'CPL 20% menor', 'cpl_menor'))

  // CPL 20% maior
  const cplAlto = { ...base, cpl: base.cpl * 1.2 }
  out.push(rodar(cplAlto, 'CPL 20% maior', 'cpl_maior'))

  // Comparecimento +10pp
  const maisComp = { ...base, taxaComparecimento: Math.min(100, base.taxaComparecimento + 10) }
  out.push(rodar(maisComp, 'Comparecimento +10pp', 'comparecimento'))

  // Fechamento +10pp
  const maisFech = { ...base, taxaFechamento: Math.min(100, base.taxaFechamento + 10) }
  out.push(rodar(maisFech, 'Fechamento +10pp', 'fechamento'))

  // Agendamento +10pp
  const maisAg = { ...base, taxaAgendamento: Math.min(100, base.taxaAgendamento + 10) }
  out.push(rodar(maisAg, 'Agendamento +10pp', 'agendamento'))

  // Ticket +10%
  const maisTicket = { ...base, ticket: base.ticket * 1.1 }
  out.push(rodar(maisTicket, 'Ticket +10%', 'ticket'))

  return out
}

/**
 * Sensibilidade do CPL: quanto custaria a mesma meta em cada faixa.
 */
export function sensibilidadeCpl(
  base: PlanoEntradas,
  cascataBase: Cascata,
  modo: 'investimento' | 'meta',
  valores: number[] = [10, 15, 20, 25, 30, 40, 50],
) {
  return valores.map((cpl) => {
    const e = { ...base, cpl }
    const c = modo === 'meta' ? cascataDeMeta(cascataBase.faturamento, e) : cascataAdiante(e)
    const i = indicadores(c, e)
    return { cpl, investimento: c.investimento, cac: i.cac, leads: c.leads }
  })
}

// ─────────────────────────────────────────────────────────────────────────
// Ritmo — estamos no caminho? (o "tempo real" do mês)
// ─────────────────────────────────────────────────────────────────────────

export type Ritmo = {
  diaAtual: number
  diasNoMes: number
  percentualDoMes: number // %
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

/**
 * Compara o realizado até hoje com o que era esperado até hoje.
 * A projeção assume que o ritmo médio diário se mantém até o fim do mês.
 */
export function calcularRitmo(
  plano: Cascata,
  realizado: Cascata,
  diasNoMes: number,
  diaAtual: number,
  diasUteisNoMes: number,
): Ritmo {
  const dias = Math.max(1, diasNoMes)
  const dia = Math.min(Math.max(1, diaAtual), dias)
  const fracao = dia / dias
  const pct = fracao * 100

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

  const fatorProjecao = fracao > 0 ? 1 / fracao : 0
  const projecao: Cascata = {
    investimento: realizado.investimento * fatorProjecao,
    leads: realizado.leads * fatorProjecao,
    agendamentos: realizado.agendamentos * fatorProjecao,
    comparecimentos: realizado.comparecimentos * fatorProjecao,
    fechamentos: realizado.fechamentos * fatorProjecao,
    faturamento: realizado.faturamento * fatorProjecao,
  }

  // O status olha o indicador mais atrasado da cascata — é ele que manda.
  const pior = Math.min(progresso.leads, progresso.agendamentos, progresso.faturamento)
  let status: Ritmo['status'] = 'no_ritmo'
  let statusTexto = 'No ritmo do plano.'

  if (pior >= 110) {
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
    statusTexto = `Crítico: ${Math.round(pior)}% do esperado com ${Math.round(pct)}% do mês decorrido.`
  }

  return {
    diaAtual: dia,
    diasNoMes: dias,
    percentualDoMes: pct,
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

export const num = (v: number | null | undefined, d = 0) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(
    Number(v ?? 0),
  )

export const pct = (v: number | null | undefined, d = 0) => `${num(v, d)}%`
