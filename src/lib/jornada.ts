/**
 * ============ CÁLCULO DA JORNADA DE TRABALHO ============
 *
 * FONTE ÚNICA (27/11/2026). Antes existia uma cópia desta conta dentro de
 * `pages/Usuarios.tsx`, usada só para a coluna TOTAL da lista — e ela tinha um
 * defeito: descontava APENAS o almoço, ignorando o lanche da manhã e o da
 * tarde. Com a jornada do print (entrada 07:52, saída 18:10, almoço 12:00–13:30,
 * lanches 09:50–10:00 e 15:50–16:00) a lista mostrava **08:48** quando o
 * correto é **08:28** — 20 minutos a mais por dia, 1h40 por semana.
 *
 * Por isso a conta saiu de dois lugares e passou a viver AQUI: o formulário
 * mostra a prévia enquanto digita e a lista mostra o mesmo número. Duas cópias
 * da mesma regra foi o que produziu a divergência.
 *
 * Regras (as mesmas do dia a dia da clínica):
 * - total do dia = saída − entrada − almoço − lanche manhã − lanche tarde;
 * - janela que atravessa a meia-noite (turno da noite) é somada em 24h, então
 *   22:00 → 06:00 dá 8h e não −16h;
 * - pausa com fim antes do início (ou incompleta) é IGNORADA, não vira negativa;
 * - sem entrada e sem saída → não há jornada para calcular.
 */

/** "HH:MM" (ou "HH:MM:SS") -> minutos desde a meia-noite; inválido -> null */
export function horaParaMinutos(t?: string | null): number | null {
  if (!t) return null
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t).trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (Number.isNaN(h) || Number.isNaN(min) || h > 23 || min > 59) return null
  return h * 60 + min
}

/** duração de uma pausa em minutos; 0 quando incompleta ou invertida */
function duracaoPausa(inicio?: string | null, fim?: string | null): number {
  const a = horaParaMinutos(inicio)
  const b = horaParaMinutos(fim)
  if (a === null || b === null) return 0
  const d = b - a
  return d > 0 ? d : 0
}

export type JornadaEntrada = {
  dias_trabalho?: number[] | null
  horario_entrada?: string | null
  horario_saida?: string | null
  inicio_lanche_manha?: string | null
  fim_lanche_manha?: string | null
  saida_almoco?: string | null
  retorno_almoco?: string | null
  inicio_lanche_tarde?: string | null
  fim_lanche_tarde?: string | null
}

export type ResumoJornada = {
  /** minutos brutos entre entrada e saída (sem descontar pausas) */
  bruto: number
  /** almoço + lanches, em minutos */
  pausas: number
  /** bruto − pausas */
  liquido: number
  /** quantos dias por semana estão marcados */
  dias: number
  /** dias × líquido */
  semanal: number
  /** o que impede o cálculo, quando não dá para calcular */
  problema: string | null
  /** há alguma hora preenchida? (para não mostrar prévia vazia) */
  preenchido: boolean
}

/** "08:28" — sempre 2 dígitos, para alinhar em tabela */
export function minutosParaHHMM(min: number): string {
  const total = Math.max(0, Math.round(min))
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** "8h 28min" — para leitura humana na prévia */
export function minutosParaTexto(min: number): string {
  const total = Math.max(0, Math.round(min))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

export function calcularJornada(e: JornadaEntrada): ResumoJornada {
  const entrada = horaParaMinutos(e.horario_entrada)
  const saida = horaParaMinutos(e.horario_saida)
  const dias = Array.isArray(e.dias_trabalho) ? e.dias_trabalho.length : 0
  const preenchido = entrada !== null || saida !== null

  const vazio: ResumoJornada = {
    bruto: 0,
    pausas: 0,
    liquido: 0,
    dias,
    semanal: 0,
    problema: null,
    preenchido,
  }

  if (entrada === null && saida === null) return vazio
  if (entrada === null) return { ...vazio, problema: 'Falta o horário de entrada.' }
  if (saida === null) return { ...vazio, problema: 'Falta o horário de saída.' }

  // turno que vira a noite: 22:00 -> 06:00 são 8h, não -16h
  let bruto = saida - entrada
  if (bruto < 0) bruto += 24 * 60

  const pausas =
    duracaoPausa(e.inicio_lanche_manha, e.fim_lanche_manha) +
    duracaoPausa(e.saida_almoco, e.retorno_almoco) +
    duracaoPausa(e.inicio_lanche_tarde, e.fim_lanche_tarde)

  let liquido = bruto - pausas
  let problema: string | null = null

  if (liquido < 0) {
    // pausa maior que o turno: quase sempre é digitação trocada
    problema = 'As pausas somam mais que o turno — confira os horários.'
    liquido = 0
  }

  return {
    bruto,
    pausas,
    liquido,
    dias,
    semanal: liquido * dias,
    problema,
    preenchido: true,
  }
}

/**
 * Avisos de sanidade que o formulário mostra ANTES de salvar (é o ponto do
 * pedido: "só sei depois que salvo, correndo risco de estar errado").
 * Cada item é um problema real de digitação, não uma regra de negócio.
 */
export function avisosJornada(e: JornadaEntrada, r: ResumoJornada): string[] {
  const avisos: string[] = []
  if (!r.preenchido) return avisos
  if (r.problema) avisos.push(r.problema)
  if (r.dias === 0) avisos.push('Nenhum dia da semana marcado — a jornada não será usada.')
  if (r.liquido > 12 * 60) avisos.push('Jornada acima de 12h por dia — confira entrada e saída.')
  if (r.liquido > 0 && r.liquido < 2 * 60)
    avisos.push('Jornada abaixo de 2h por dia — confira os horários.')

  // pausa preenchida só de um lado (esqueceu o fim ou o início)
  const meia = (a?: string | null, b?: string | null, rotulo?: string) =>
    (!!a && !b) || (!a && !!b) ? `Pausa incompleta: ${rotulo}.` : null
  const incompletas = [
    meia(e.inicio_lanche_manha, e.fim_lanche_manha, 'lanche da manhã'),
    meia(e.saida_almoco, e.retorno_almoco, 'almoço'),
    meia(e.inicio_lanche_tarde, e.fim_lanche_tarde, 'lanche da tarde'),
  ].filter(Boolean) as string[]
  avisos.push(...incompletas)

  // pausa invertida (fim antes do início) é ignorada no cálculo: avisar
  const invertida = (a?: string | null, b?: string | null, rotulo?: string): string | null => {
    const ia = horaParaMinutos(a)
    const ib = horaParaMinutos(b)
    if (ia === null || ib === null) return null
    return ib <= ia ? `Pausa invertida: ${rotulo} (o fim é antes do início).` : null
  }
  const invertidas = [
    invertida(e.inicio_lanche_manha, e.fim_lanche_manha, 'lanche da manhã'),
    invertida(e.saida_almoco, e.retorno_almoco, 'almoço'),
    invertida(e.inicio_lanche_tarde, e.fim_lanche_tarde, 'lanche da tarde'),
  ].filter(Boolean) as string[]
  avisos.push(...invertidas)

  return avisos
}
