/**
 * ============ MOMENTOS DO DIA — montagem no app ============
 *
 * REGRA DEFINIDA PELO LEANDRO (30/11/2026), lida do Genyo:
 *
 *   "sempre temos marcações de horários com a letra E entre parênteses, que
 *    significa ENTRADA: a primeira é a entrada da manhã e a segunda a entrada
 *    da tarde. E o S sendo de saída: o primeiro registro é a saída da manhã e
 *    o segundo é a saída da tarde."
 *
 * Ou seja, os 4 momentos são, nesta ordem:
 *
 *   1. ENTRADA manhã   (E nº 1)
 *   2. SAÍDA   manhã   (S nº 1)
 *   3. ENTRADA tarde   (E nº 2)
 *   4. SAÍDA   tarde   (S nº 2)
 *
 * ══════════ POR QUE A VERSÃO ANTERIOR ERRAVA ══════════
 *
 * Eu montava os momentos ADIVINHANDO pela posição do horário (1ª marcação =
 * entrada, última = saída da tarde) e IGNORAVA o campo `tipos` que o Genyo já
 * manda junto de cada marcação (["IN","OUT","IN","OUT"]). Resultado: quando a
 * pessoa esquecia uma batida, tudo deslizava uma casa e a tela mostrava um
 * horário no lugar errado — exatamente a "inconsistência de leitura" relatada.
 *
 * Agora a atribuição usa o TIPO, que é o dado real:
 *   - anda-se a lista na ordem cronológica;
 *   - cada marcação vai para o PRIMEIRO momento livre cujo tipo combina;
 *   - o que não combina não é empurrado para outro lugar: fica sem bater.
 *
 * Casos reais do dia 30/11/2026 (conferidos na folha do Genyo):
 *   Jandy  IN 07:24, OUT 12:30          -> 1ª e 2ª batidas; tarde sem registro
 *   Ana    IN 07:24, OUT 12:08, IN 13:27 -> 1ª, 2ª e 3ª
 *   Saída já às 08:08 (primeiro evento OUT) -> saída da manhã, sem entrada
 *
 * O Genyo pode não ter a marcação ainda (a pessoa bateu e o sistema não
 * sincronizou). Isso NÃO se resolve aqui: é problema de atualização — por
 * isso o relatório carrega o carimbo do último sync e força atualização
 * quando o dado está velho.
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

/** Nomes oficiais das 4 batidas, na ordem do dia de trabalho. */
export const NOMES_MOMENTOS = ['Entrada manhã', 'Saída manhã', 'Entrada tarde', 'Saída tarde']

/**
 * Tipo esperado de cada momento.
 * 'IN' vem do (E) do Genyo, 'OUT' vem do (S).
 */
export const TIPO_DO_MOMENTO: ('IN' | 'OUT')[] = ['IN', 'OUT', 'IN', 'OUT']

/** Normaliza o que o banco manda: aceita 'IN'/'OUT', 'E'/'S', 'ENTRADA'/'SAIDA'. */
export function normalizarTipo(t?: string | null): 'IN' | 'OUT' | null {
  if (!t) return null
  const s = String(t).trim().toUpperCase()
  if (s === 'IN' || s === 'E' || s.startsWith('ENTRADA') || s === 'I') return 'IN'
  if (s === 'OUT' || s === 'S' || s.startsWith('SAIDA') || s.startsWith('SAÍDA') || s === 'O')
    return 'OUT'
  return null
}

/** Tolerância padrão (min) quando a pessoa não tem escala cadastrada. */
const TOLERANCIA_PADRAO = 10
/** Antecedência esperada (min) — a mesma régua do card "ANTES DAS 5 MIN". */
const ANTECEDENCIA_PADRAO = 5

export type OpcoesMomentos = {
  tolerancia_min?: number
  antecedencia_min?: number
}

/**
 * Farol de um momento.
 *   sem marcação                     → nao_bateu
 *   mais de `antecedencia` antes     → amarelo (mesma régua do card ANTES DAS 5 MIN)
 *   até `tolerancia` depois          → verde
 *   até 2× tolerância                → amarelo
 *   além disso                       → vermelho
 */
export function farolDoMomento(dif: number | null, opts: OpcoesMomentos = {}): Momento['farol'] {
  if (dif === null) return 'nao_bateu'
  const tol = opts.tolerancia_min ?? TOLERANCIA_PADRAO
  const ant = opts.antecedencia_min ?? ANTECEDENCIA_PADRAO
  if (dif < -ant) return 'amarelo'
  if (dif <= tol) return 'verde'
  if (dif <= tol * 2) return 'amarelo'
  return 'vermelho'
}

/**
 * Monta os 4 momentos usando o TIPO de cada marcação.
 *
 * @param previstos horários previstos do dia (4, do Genyo)
 * @param marcacoes horários batidos, em ordem
 * @param tipos     tipo de cada marcação ('IN'/'OUT'), na mesma ordem
 */
export function montarMomentos(
  previstos: string[] | null | undefined,
  marcacoes: string[] | null | undefined,
  tipos?: (string | null)[] | null,
  opts: OpcoesMomentos = {},
): Momento[] {
  const prev = (previstos ?? []).filter(Boolean)
  if (prev.length === 0) return []

  const marcas = (marcacoes ?? []).filter(Boolean).map((m, idx) => ({
    texto: String(m).slice(0, 5),
    min: paraMinutos(m),
    tipo: normalizarTipo(tipos?.[idx]),
  }))

  // Atribuição por tipo: cada marcação vai para o primeiro momento livre
  // cujo tipo esperado combine com o dela. Sem tipo, cai no posicional
  // (comportamento antigo) para não perder dado de base antiga.
  const slotDe: number[] = new Array(marcas.length).fill(-1)
  let cursor = 0

  marcas.forEach((m, idx) => {
    if (m.min === null) return
    const alvo = m.tipo ?? TIPO_DO_MOMENTO[cursor] ?? null
    if (!alvo) return
    // procura o primeiro momento livre a partir do cursor com esse tipo
    let achou = -1
    for (let s = cursor; s < TIPO_DO_MOMENTO.length; s++) {
      if (TIPO_DO_MOMENTO[s] === alvo) {
        achou = s
        break
      }
    }
    if (achou === -1) {
      // não há mais momento desse tipo à frente: tenta do começo
      for (let s = 0; s < TIPO_DO_MOMENTO.length; s++) {
        if (TIPO_DO_MOMENTO[s] === alvo && !slotDe.includes(s)) {
          achou = s
          break
        }
      }
    }
    if (achou === -1) return
    slotDe[idx] = achou
    cursor = achou + 1
  })

  return prev.slice(0, 4).map((horarioPrevisto, i) => {
    const idx = slotDe.indexOf(i)
    const marca = idx >= 0 ? marcas[idx] : null
    const p = paraMinutos(horarioPrevisto)
    const dif = marca && marca.min !== null && p !== null ? marca.min - p : null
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

/** Linha do relatório + o que veio do Genyo junto (tipos). */
export type LinhaComTipos = LinhaDia & { tipos?: (string | null)[] | null }

/**
 * Deixa a linha pronta para a tela: sempre tenta montar os 4 momentos a
 * partir de `previstos` + `marcacoes` + `tipos`. Só fica sem momentos quando
 * não existe previsão nenhuma — aí sim é o caso legítimo de
 * "sem horário previsto".
 */
export function normalizarLinhaDia(linha: LinhaComTipos, opts: OpcoesMomentos = {}): LinhaDia {
  const temPrevistos = Array.isArray(linha.previstos) && linha.previstos.length > 0
  if (!temPrevistos) return linha

  const montados = montarMomentos(linha.previstos, linha.marcacoes, linha.tipos, opts)
  if (montados.length === 0) return linha

  // Se o banco já mandou momentos completos E eles concordam com os tipos,
  // respeita o banco. Caso contrário, a montagem por tipo é a verdadeira.
  const doBanco = Array.isArray(linha.momentos) ? linha.momentos : []
  const bancoConfere =
    doBanco.length === montados.length &&
    doBanco.every((m, i) => String(m.marca ?? '') === String(montados[i].marca ?? ''))

  return { ...linha, momentos: bancoConfere ? doBanco : montados }
}
