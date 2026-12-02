import { supabase } from '@/lib/supabase/client'
import {
  CATALOGO_ATALHOS,
  atalhoPorId,
  ORDEM_GRUPOS,
  type Atalho,
  type AtalhoId,
  type GrupoAtalho,
} from '@/lib/atalhos'

/**
 * ============ ACESSOS RÁPIDOS POR PESSOA ============
 *
 * Decisão do Leandro (02/12/2026), em duas rodadas:
 *  1. "cada usuário teria sua realidade que mais usa" → escolha por pessoa;
 *  2. "deveria ser possível criar novos que vc não expôs aqui" → o catálogo
 *     passou a ser o MENU INTEIRO (40 destinos), não os 10 cards antigos.
 *
 * Regras:
 *  - até MAX_ATALHOS, em ordem; o 1º é o que mais usa;
 *  - a escolha é preferência de EXIBIÇÃO, nunca permissão: se perder a
 *    permissão, o atalho some sozinho (a rota continua barrando);
 *  - quem nunca escolheu recebe o PADRÃO DO CARGO;
 *  - pode chegar a zero: aí a seção desaparece da home.
 *
 * `usuarios.atalhos_home` (jsonb): { "ids": [...], "personalizado": true }
 * `personalizado` separa "escolhi estes" de "nunca escolhi, usa o padrão".
 */
export const MAX_ATALHOS = 8

export type PreferenciaAtalhos = {
  ids: AtalhoId[]
  personalizado: boolean
}

const vazia: PreferenciaAtalhos = { ids: [], personalizado: false }

/** normaliza o que veio do banco (jsonb pode vir nulo, array solto ou objeto) */
export function lerPreferencia(bruto: unknown): PreferenciaAtalhos {
  if (!bruto) return vazia
  if (Array.isArray(bruto)) {
    return { ids: bruto.filter((x): x is AtalhoId => typeof x === 'string'), personalizado: true }
  }
  if (typeof bruto === 'object') {
    const o = bruto as any
    const ids = Array.isArray(o.ids)
      ? o.ids.filter((x: unknown): x is AtalhoId => typeof x === 'string')
      : []
    return { ids, personalizado: o.personalizado === true }
  }
  return vazia
}

/**
 * PADRÃO POR CARGO — o que a pessoa vê no primeiro acesso.
 * Ninguém começa com a tela em branco tendo de descobrir o que escolher.
 */
export function padraoDoCargo(cargo?: string | null, setor?: string | null): AtalhoId[] {
  const c = `${cargo ?? ''} ${setor ?? ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (/crc|comercial|vendas|negocia/.test(c)) return ['funil', 'vendas', 'negociacao']
  if (/financeiro|fiscal|caixa/.test(c)) return ['inadimplencia', 'fiscal', 'fluxo-caixa']
  if (/recep|agendamento|atendimento/.test(c)) return ['pacientes', 'pro-agenda']
  if (/asb|auxiliar|dentista|clinico|ortodont/.test(c)) return ['fet', 'estoque']
  if (/laborator|protese|invisalign/.test(c)) return ['invisalign', 'laboratorios']
  if (/rh|pessoas|treinamento/.test(c)) return ['ponto', 'performance']
  if (/estoque|compras|almoxarifado/.test(c)) return ['estoque', 'pedidos']
  if (/gerente|administrativo|diretoria|admin/.test(c))
    return ['inadimplencia', 'vendas', 'fluxo-caixa']

  return ['inadimplencia', 'estoque']
}

/** só os atalhos que a pessoa tem permissão de abrir */
export function permitidos(ids: string[], hasPermission: (p: string[]) => boolean): Atalho[] {
  return ids
    .map((id) => atalhoPorId(id))
    .filter((a): a is Atalho => !!a)
    .filter((a) => !a.permission || hasPermission(a.permission))
}

/**
 * Lista final que a HOME mostra.
 * Precedência: escolha da pessoa → padrão do cargo → os 4 primeiros do
 * catálogo que ela pode abrir (a home nunca fica sem atalho).
 */
export function atalhosDaHome(params: {
  preferencia: PreferenciaAtalhos
  cargo?: string | null
  setor?: string | null
  hasPermission: (p: string[]) => boolean
}): Atalho[] {
  const { preferencia, cargo, setor, hasPermission } = params

  if (preferencia.personalizado) {
    // escolha explícita manda — inclusive vazia
    return permitidos(preferencia.ids, hasPermission).slice(0, MAX_ATALHOS)
  }

  const padrao = permitidos(padraoDoCargo(cargo, setor), hasPermission)
  if (padrao.length > 0) return padrao.slice(0, MAX_ATALHOS)

  return CATALOGO_ATALHOS.filter((a) => !a.permission || hasPermission(a.permission)).slice(0, 4)
}

/** catálogo que a pessoa PODE ver na configuração, agrupado como o menu */
export function catalogoPermitido(
  hasPermission: (p: string[]) => boolean,
): { grupo: GrupoAtalho; itens: Atalho[] }[] {
  const livres = CATALOGO_ATALHOS.filter((a) => !a.permission || hasPermission(a.permission))
  return ORDEM_GRUPOS.map((grupo) => ({
    grupo,
    itens: livres.filter((a) => a.grupo === grupo),
  })).filter((g) => g.itens.length > 0)
}

/* ------------------------------------------------------------------ */

/** grava a escolha da pessoa e avisa a home na hora */
export async function salvarAtalhos(ids: AtalhoId[]): Promise<void> {
  const { data: auth } = await supabase.auth.getUser()
  const uid = auth?.user?.id
  if (!uid) throw new Error('Sessão expirada. Entre de novo para salvar.')

  const payload = { ids: ids.slice(0, MAX_ATALHOS), personalizado: true }
  const { error } = await supabase.from('usuarios').update({ atalhos_home: payload }).eq('id', uid)
  if (error) throw new Error(error.message)

  window.dispatchEvent(new CustomEvent('atalhos_alterados', { detail: payload }))
}

/** carrega a preferência do usuário logado */
export async function carregarAtalhos(uid: string): Promise<PreferenciaAtalhos> {
  const { data, error } = await supabase
    .from('usuarios')
    .select('atalhos_home')
    .eq('id', uid)
    .maybeSingle()
  if (error) return vazia
  return lerPreferencia((data as any)?.atalhos_home)
}
