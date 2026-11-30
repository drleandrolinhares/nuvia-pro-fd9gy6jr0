/**
 * ============ MOMENTOS DO DIA — montagem no app ============
 *
 * PROBLEMA QUE ISTO RESOLVE (LEANDRO, 30/11/2026)
 * ──────────────────────────────────────────────────────────────────────
 * Na aba "Como foi o dia" aparecia "Sem horário previsto no Genyo para este
 * dia" para TODO MUNDO — inclusive para quem tinha batido ponto e tinha
 * 04:44 trabalhadas. A investigação mostrou:
 *
 *   • o banco (RPC `ponto_relatorio_dia`) devolve `previstos` com os 4
 *     horários corretos (ex.: 07:52, 11:30, 13:00, 18:10) e as `marcacoes`;
 *   • mas devolve `momentos: []` (vazio) — a montagem dos 4 momentos dentro
 *     daquela função está quebrada;
 *   • a tela usava `momentos.length === 4` como teste, então caía sempre no
 *     texto de erro. O teste estava errado: `previstos` já tinha os 4.
 *
 * Correção: montar os momentos AQUI, a partir de `previstos` + `marcacoes`,
 * que já vêm certos. O banco não foi alterado.
 *
 * ============ COMO CADA MARCAÇÃO É ATRIBUÍDA ============
 *
 * `marcacoes` vem em ordem cronológica e pode ter menos de 4 batidas (foi o
 * caso da Ana Clara: 3 marcações para 4 horários). A atribuição usa,
 * primeiro, o que o nome do horário diz (manhã cedo/tarde = entrada, manhã
 * tarde/tarde da tarde = saída) e depois a proximidade:
 *
 *   1) entrada manhã   → a 1ª marcação do dia
 *   2) saída manhã     → a 1ª marcação do dia depois da entrada manhã
 *   3) entrada tarde   → a 1ª marcação do dia depois da saída manhã
 *   4) saída tarde     → a ÚLTIMA marcação do dia
 *
 * Marcação que não achar par fica como não batida — é informação real, não
 * erro de tela. Assim os 4 quadros sempre aparecem, com "—" onde faltou.
 */

import type { Momento, LinhaDia } from '@/services/ponto'

/** "HH:MM" (ou "HH:MM:SS") -> minutos desde a meia-noite. */
export function paraMinutos(t?: string | null): number | null {
  if (!t) return null
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t).trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (Number.isNaN(h) || Number.isNaN(min) || h > 23 || min > 59) return null
  return h * 60 + min
}

/** minutos -> "HH:MM" */
export function paraHHMM(min: number): string {
  const a = Math.abs(Math.round(min))
  return `${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
}

/**
 * Nomes oficiais das 4 batidas do dia.
 * A ordem é a do dia de trabalho: manhã entra, manhã sai, tarde entra, tarde sai.
 */
export const NOMES_MOMENTOS = ['Entrada manhã', 'Saída manhã', 'Entrada tarde', 'Saída tarde']

/** Tolerância padrão (min) quando a pessoa não tem escala cadastrada. */
const TOLERANCIA_PADRAO = 10
/** Quanto antes do horário ainda conta como "no previsto". */
const ANTECEDENCIA_PADRAO = 5

export type OpcoesMomentos = {
  tolerancia_min?: number
  antecedencia_min?: number
}

/**
 * Classifica o farol de um momento.
 *   sem marcação        → nao_bateu
 *   até `antecedencia` antes → verde (chegou antes, dentro do esperado)
 *   até `tolerancia` depois  → verde
 *   até 2× tolerância        → amarelo (ressalva)
 *   além disso               → vermelho
 */
export function farolDoMomento(dif: number | null, opts: OpcoesMomentos = {}): Momento['farol'] {
  if (dif === null) return 'nao_bateu'
  const tol = opts.tolerancia_min ?? TOLERANCIA_PADRAO
  const ant = opts.antecedencia_min ?? ANTECEDENCIA_PADRAO
  // CHEGAR ANTES: a antecedência esperada é o limite. Mais cedo que isso é
  // ressalva (amarelo) — a mesma régua do card "ANTES DAS 5 MIN", que conta
  // quem bate fora da antecedência. Antes eu exigia 2× tolerância para marcar
  // amarelo, e o teste com dado real (Ana Clara, -28 min) pegou a divergência
  // entre a tabela e o card. Agora as duas concordam.
  if (dif < -ant) return 'amarelo'
  if (dif <= tol) return 'verde'
  if (dif <= tol * 2) return 'amarelo'
  return 'vermelho'
}

/**
 * Monta os 4 momentos de uma linha do relatório.
 *
 * Regra de atribuição (documentada no topo do arquivo):
 *   entrada manhã = 1ª marcação
 *   saída manhã   = 1ª marcação depois da entrada manhã
 *   entrada tarde = 1ª marcação depois da saída manhã
 *   saída tarde   = ÚLTIMA marcação (se sobrar alguma)
 *
 * Devolve sempre 4 itens — a tela não deve mais esconder a tabela.
 */
export function montarMomentos(
  previstos: string[] | null | undefined,
  marcacoes: string[] | null | undefined,
  opts: OpcoesMomentos = {},
): Momento[] {
  const prev = (previstos ?? []).filter(Boolean)
  if (prev.length === 0) return []

  const marcas = (marcacoes ?? [])
    .filter(Boolean)
    .map((m) => ({ texto: String(m).slice(0, 5), min: paraMinutos(m) }))
    .filter((m) => m.min !== null)
    .sort((a, b) => (a.min as number) - (b.min as number)) as { texto: string; min: number }[]

  // Índice da marcação a usar em cada momento; -1 = não bateu.
  const usado = new Set<number>()
  const escolhido: number[] = [-1, -1, -1, -1]

  const pegar = (predicado: (m: { min: number }, idx: number) => boolean): number => {
    for (let i = 0; i < marcas.length; i++) {
      if (usado.has(i)) continue
      if (predicado(marcas[i], i)) {
        usado.add(i)
        return i
      }
    }
    return -1
  }

  if (marcas.length > 0) {
    // 1) entrada manhã = primeira marcação
    escolhido[0] = 0
    usado.add(0)

    // 2) saída manhã = primeira depois da entrada
    if (prev.length > 1) escolhido[1] = pegar((m) => m.min > marcas[0].min)

    // 3) entrada tarde = primeira depois da saída manhã
    const baseTarde = escolhido[1] >= 0 ? marcas[escolhido[1]].min : marcas[0].min
    if (prev.length > 2) escolhido[2] = pegar((m) => m.min > baseTarde)

    // 4) saída tarde = última marcação que sobrou (a mais recente do dia)
    if (prev.length > 3) {
      for (let i = marcas.length - 1; i >= 0; i--) {
        if (!usado.has(i)) {
          escolhido[3] = i
          usado.add(i)
          break
        }
      }
    }
  }

  return prev.slice(0, 4).map((horarioPrevisto, i) => {
    const idx = escolhido[i] ?? -1
    const marca = idx >= 0 ? marcas[idx] : null
    const p = paraMinutos(horarioPrevisto)
    const dif = marca && p !== null ? marca.min - p : null
    return {
      i,
      nome: NOMES_MOMENTOS[i] ?? `Momento ${i + 1}`,
      previsto: String(horarioPrevisto).slice(0, 5),
      marca: marca ? marca.texto : null,
      dif,
      farol: farolDoMomento(dif, opts),
    } satisfies Momento
  })
}

/**
 * Deixa a linha pronta para a tela: se o banco devolveu `momentos` vazio mas
 * há `previstos`, monta aqui. Se não há previsão nenhuma, devolve a linha
 * como veio (é o caso legítimo de "sem horário previsto").
 */
export function normalizarLinhaDia(linha: LinhaDia, opts: OpcoesMomentos = {}): LinhaDia {
  const temMomentos = Array.isArray(linha.momentos) && linha.momentos.length > 0
  const temPrevistos = Array.isArray(linha.previstos) && linha.previstos.length > 0
  if (temMomentos || !temPrevistos) return linha
  return { ...linha, momentos: montarMomentos(linha.previstos, linha.marcacoes, opts) }
}
