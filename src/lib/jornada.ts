/**
 * ============ CÁLCULO DA JORNADA DE TRABALHO ============
 *
 * FONTE ÚNICA. A conta vivia duplicada (lista + formulário) e as cópias
 * divergiram; hoje só existe aqui.
 *
 * ============ REGRA ATUAL (27/11/2026, decisão do Leandro) ============
 *
 * "a jornada de trabalho só contabiliza entrada e saída da manhã.... entrada e
 *  saída da tarde.... lanches não são descontados"
 *
 *   manhã  = Saída da Manhã − Entrada Manhã
 *   tarde  = Saída Tarde   − Entrada Tarde
 *   total  = manhã + tarde
 *
 * Consequências diretas desta regra:
 *
 * - O ALMOÇO não é campo próprio: ele é o intervalo entre a saída da manhã e a
 *   entrada da tarde. Esse intervalo NÃO entra na soma (é o que separa os dois
 *   blocos), então não há nada a descontar.
 * - Os LANCHES são registro apenas. Não descontam — nem o da manhã, nem o da
 *   tarde. Ficam gravados para o ponto/conferência, fora do total.
 *
 * Isso SUBSTITUI a regra anterior (que descontava almoço e lanches do turno
 * corrido): a mesma jornada 07:52–12:00 / 13:30–18:10 dava 08:28 antes e dá
 * 08:48 agora. Mudou a regra, não a conta.
 *
 * MAPEAMENTO DAS COLUNAS (nenhum dado se perde — os nomes do banco ficaram):
 *   horario_entrada  -> Entrada Manhã
 *   saida_almoco     -> Saída da Manhã
 *   retorno_almoco   -> Entrada Tarde
 *   horario_saida    -> Saída Tarde
 *   inicio/fim_lanche_manha, inicio/fim_lanche_tarde -> Lanches (fora da conta)
 * Manter as colunas com o nome antigo preserva o Controle de Ponto, que lê
 * exatamente esses campos.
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

/**
 * Duração de um bloco (entrada -> saída) em minutos.
 * `null` quando falta uma das pontas — quem chama decide o que fazer.
 *
 * Bloco negativo (saída antes da entrada) é tratado como turno que virou a
 * noite: 22:00 -> 06:00 são 8h. Um erro de digitação (08:00 -> 07:00) cai em
 * 23h e é pego pelo aviso de "bloco acima de 14h", não vira número mudo.
 */
function duracaoBloco(entrada?: string | null, saida?: string | null): number | null {
  const a = horaParaMinutos(entrada)
  const b = horaParaMinutos(saida)
  if (a === null || b === null) return null
  let d = b - a
  if (d < 0) d += 24 * 60
  return d
}

export type JornadaEntrada = {
  dias_trabalho?: number[] | null
  /** Entrada Manhã */
  horario_entrada?: string | null
  /** Saída da Manhã */
  saida_almoco?: string | null
  /** Entrada Tarde */
  retorno_almoco?: string | null
  /** Saída Tarde */
  horario_saida?: string | null
  /** Lanches — registrados, NÃO descontados */
  inicio_lanche_manha?: string | null
  fim_lanche_manha?: string | null
  inicio_lanche_tarde?: string | null
  fim_lanche_tarde?: string | null
}

export type ResumoJornada = {
  /** minutos do bloco da manhã (0 quando incompleto) */
  manha: number
  /** minutos do bloco da tarde (0 quando incompleto) */
  tarde: number
  /** manhã + tarde — é o total do dia */
  liquido: number
  /** quantos dias por semana estão marcados */
  dias: number
  /** dias × liquido */
  semanal: number
  /** quantos dos dois blocos estão completos (0, 1 ou 2) */
  blocos: number
  /** algum horário de expediente preenchido? */
  preenchido: boolean
}

/** "08:48" — sempre 2 dígitos, para alinhar em tabela */
export function minutosParaHHMM(min: number): string {
  const total = Math.max(0, Math.round(min))
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** "8h 48min" — para leitura humana na prévia */
export function minutosParaTexto(min: number): string {
  const total = Math.max(0, Math.round(min))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

export function calcularJornada(e: JornadaEntrada): ResumoJornada {
  const dias = Array.isArray(e.dias_trabalho) ? e.dias_trabalho.length : 0

  // Bloco da manhã: Entrada Manhã -> Saída da Manhã
  const blocoManha = duracaoBloco(e.horario_entrada, e.saida_almoco)
  // Bloco da tarde: Entrada Tarde -> Saída Tarde
  const blocoTarde = duracaoBloco(e.retorno_almoco, e.horario_saida)

  const manha = blocoManha ?? 0
  const tarde = blocoTarde ?? 0
  const blocos = (blocoManha !== null ? 1 : 0) + (blocoTarde !== null ? 1 : 0)

  const preenchido = [e.horario_entrada, e.saida_almoco, e.retorno_almoco, e.horario_saida].some(
    (v) => !!v,
  )

  // Os LANCHES não entram em nenhuma conta — por decisão do negócio.
  const liquido = manha + tarde

  return {
    manha,
    tarde,
    liquido,
    dias,
    semanal: liquido * dias,
    blocos,
    preenchido,
  }
}

/**
 * Avisos que o formulário mostra ANTES de salvar. Cada um é um problema de
 * digitação real, não regra de negócio.
 */
export function avisosJornada(e: JornadaEntrada, r: ResumoJornada): string[] {
  if (!r.preenchido) return []
  const avisos: string[] = []

  // bloco com só uma ponta preenchida
  const parIncompleto = (a?: string | null, b?: string | null, rotulo?: string): string | null =>
    !!a !== !!b ? `Bloco incompleto: ${rotulo}.` : null
  const incompletos = [
    parIncompleto(e.horario_entrada, e.saida_almoco, 'manhã (entrada e saída)'),
    parIncompleto(e.retorno_almoco, e.horario_saida, 'tarde (entrada e saída)'),
  ].filter(Boolean) as string[]
  avisos.push(...incompletos)

  // um bloco só: a jornada dele cobre meio período
  if (r.blocos === 1 && incompletos.length === 0) {
    avisos.push(
      r.manha > 0
        ? 'Só o bloco da manhã está preenchido — o total considera meio período.'
        : 'Só o bloco da tarde está preenchido — o total considera meio período.',
    )
  }

  if (r.blocos === 0) avisos.push('Preencha ao menos um bloco completo para haver jornada.')

  // bloco longo demais quase sempre é digitação trocada
  if (r.manha > 14 * 60) avisos.push('Bloco da manhã acima de 14h — confira os horários.')
  if (r.tarde > 14 * 60) avisos.push('Bloco da tarde acima de 14h — confira os horários.')
  if (r.liquido > 16 * 60) avisos.push('Jornada acima de 16h por dia — confira os horários.')

  if (r.dias === 0) avisos.push('Nenhum dia da semana marcado — a jornada não será usada.')

  // lanche com só uma ponta: não afeta a conta, mas é registro pela metade
  const lanchesIncompletos = [
    parIncompleto(e.inicio_lanche_manha, e.fim_lanche_manha, 'lanche da manhã'),
    parIncompleto(e.inicio_lanche_tarde, e.fim_lanche_tarde, 'lanche da tarde'),
  ].filter(Boolean) as string[]
  avisos.push(...lanchesIncompletos)

  return avisos
}
