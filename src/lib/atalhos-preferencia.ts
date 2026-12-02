import { supabase } from '@/lib/supabase/client'
import { CATALOGO_ATALHOS, atalhoPorId, type Atalho, type AtalhoId } from '@/lib/atalhos'

/**
 * ============ ACESSOS RÁPIDOS POR PESSOA ============
 *
 * Regra de 02/12/2026 (decisão do Leandro):
 *  - cada usuário escolhe ATÉ 8 atalhos, em ordem — o primeiro é o que mais usa;
 *  - a escolha é preferência de EXIBIÇÃO, nunca permissão: se o usuário perder
 *    a permissão, o atalho some sozinho (não vira porta dos fundos);
 *  - quem nunca escolheu recebe o PADRÃO DO CARGO, para não abrir a home vazia;
 *  - pode chegar a zero atalhos: aí a seção inteira desaparece da home.
 *
 * Guardamos em `usuarios.atalhos_home` (jsonb):
 *   { "ids": ["inadimplencia","estoque"], "personalizado": true }
 * `personalizado` distingue "escolhi só esses dois" de "nunca escolhi, usa o
 * padrão do cargo" — sem essa marca, limpar a seleção voltaria o padrão.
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
    // formato antigo/simples: só a lista de ids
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
 * A ideia é abrir já útil: ninguém começa com a tela em branco e uma lista de
 * dez opções para descobrir o que escolher.
 */
export function padraoDoCargo(cargo?: string | null, setor?: string | null): AtalhoId[] {
  const c = `${cargo ?? ''} ${setor ?? ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

  if (/crc|comercial|vendas|negocia/.test(c)) return ['funil', 'vendas']
  if (/financeiro|fiscal|caixa/.test(c)) return ['inadimplencia', 'fiscal']
  if (/recep|agendamento|atendimento/.test(c)) return ['estoque', 'pedidos']
  if (/asb|auxiliar|dentista|clinico/.test(c)) return ['fet', 'estoque']
  if (/gerente|administrativo|diretoria|admin/.test(c)) return ['inadimplencia', 'vendas']
  if (/estoque|compras|almoxarifado/.test(c)) return ['estoque', 'pedidos']

  // sem pista do cargo: os dois mais usados no dia a dia da clínica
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
 * Lista final que a HOME deve mostrar.
 * Precedência: escolha da pessoa → padrão do cargo → nada disso, os 4 primeiros
 * do catálogo que ela pode abrir (garante que a home nunca fique sem atalho
 * quando o cargo não bate em nenhum padrão conhecido).
 */
export function atalhosDaHome(params: {
  preferencia: PreferenciaAtalhos
  cargo?: string | null
  setor?: string | null
  hasPermission: (p: string[]) => boolean
}): Atalho[] {
  const { preferencia, cargo, setor, hasPermission } = params

  if (preferencia.personalizado) {
    // escolha explícita manda — inclusive quando é vazia (ele quer sem atalhos)
    return permitidos(preferencia.ids, hasPermission).slice(0, MAX_ATALHOS)
  }

  const padrao = permitidos(padraoDoCargo(cargo, setor), hasPermission)
  if (padrao.length > 0) return padrao.slice(0, MAX_ATALHOS)

  return CATALOGO_ATALHOS.filter((a) => !a.permission || hasPermission(a.permission)).slice(0, 4)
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

  // mesma aba escuta e recalcula sem esperar um F5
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
