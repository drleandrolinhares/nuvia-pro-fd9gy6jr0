/**
 * Dados do painel fiscal.
 *
 * IMPORTANTE: nao ha mais dado embutido neste arquivo. Antes havia — tomador,
 * CPF, valor de NFS-e e valor vendido ficavam no bundle JavaScript e qualquer
 * pessoa que abrisse o link baixava o .js e lia tudo.
 *
 * Agora o payload chega em tempo de execucao pela rota /backend/v1/fiscal, que
 * exige sessao do NUVIA PRO e a permissao "Acessar Gestão Fiscal".
 *
 * `carregarDados()` roda antes de montar o painel (ver src/pages/Index.tsx).
 * `dados` usa binding vivo do ES module: quem importou ve o valor novo assim
 * que ele e atribuido, sem precisar reimportar.
 */

export type InfoFonte = { nome: string; cnpj: string; regime: string; doc: string }

export type Dados = {
  periodo: string
  gerado: string
  meses: string[]
  fontes: string[]
  nfeMes: Record<string, number[]>
  nfeN: Record<string, number[]>
  pagMes: Record<string, number[]>
  resumo: Record<string, { n: number; venda: number; nota: number }>
  ordemCenario: string[]
  totais: Record<string, number>
  gap: number
  gapPct: number
  infoFontes: Record<string, InfoFonte>
}

/** Vazio de proposito: nada sensivel no bundle. Preenchido por carregarDados. */
export let dados: Dados = {
  periodo: '',
  gerado: '',
  meses: [],
  fontes: [],
  nfeMes: {},
  nfeN: {},
  pagMes: {},
  resumo: {},
  ordemCenario: [],
  totais: {},
  gap: 0,
  gapPct: 0,
  infoFontes: {},
}

let carregado = false

export const dadosCarregados = () => carregado

export function carregarDados(payload: any) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Payload invalido do backend.')
  }
  if (!Array.isArray(payload.meses) || payload.meses.length === 0) {
    throw new Error('Payload sem meses — publicacao incompleta.')
  }
  dados = payload as Dados
  carregado = true
}
