/**
 * Acesso aos dados da INADIMPLÊNCIA dentro do NUVIA PRO.
 *
 * Migrado do projeto separado (Skip 73551) em 26/11/2026, a pedido do Leandro:
 * antes era outro sistema, outro endereço e outro login; agora é um menu aqui
 * dentro e quem entra é a sessão do NUVIA PRO, com a permissão
 * "Ver Inadimplencia".
 *
 * POR QUE NÃO FOI COPIADO PARA O SUPABASE:
 * as automações diárias (job das 07:00 e o publicar) gravam o snapshot no
 * PocketBase do projeto 73551. Mover o dado exigiria mexer nelas, e o pedido
 * foi explícito: NÃO alterar as automações. Então a tela lê o snapshot onde
 * ele já está, pela rota /backend/v1/inadimplencia daquele backend, que:
 *   1. valida o token do Supabase (a sessão do NUVIA PRO);
 *   2. confere a permissão "Ver Inadimplencia";
 *   3. devolve o snapshot mais recente.
 *
 * O host INTERNO (shrd01.internal.goskip.dev) responde CORS aberto e é
 * alcançável pelo navegador — testado em 26/11/2026 (OPTIONS 204 +
 * access-control-allow-origin: *). O domínio público devolve 405 no preflight,
 * por isso NÃO é usado aqui.
 */
import { supabase } from '@/lib/supabase/client'

/** Backend do painel de inadimplência (PocketBase do projeto 73551). */
export const BASE_INADIMPLENCIA =
  'https://dashboard-inadimplencia-nuvia-27be4.shrd01.internal.goskip.dev'

export const PERM_INADIMPLENCIA = 'Ver Inadimplencia'

export type UsuarioInad = { id: string; email: string; nome: string }

/** Erro de sessão: a tela manda para o login em vez de virar beco sem saída. */
export class ErroSessaoInad extends Error {
  expirada = true
  constructor(msg: string) {
    super(msg)
    this.name = 'ErroSessaoInad'
  }
}

/**
 * Token válido para chamar o backend.
 *
 * `getSession()` devolve a sessão GUARDADA, cujo access_token pode estar
 * vencido (o refresh automático não roda com a aba pausada). Aqui o refresh é
 * forçado quando o token está vencido ou perto disso.
 */
export async function tokenInadimplencia(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  let sessao = data.session
  if (!sessao?.access_token) throw new ErroSessaoInad('Sessão expirada. Entre novamente.')

  const expiraEm = (sessao.expires_at || 0) * 1000
  if (expiraEm <= Date.now() + 60000) {
    const r = await supabase.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessaoInad('Sessão expirada. Entre novamente.')
    }
    sessao = r.data.session
  }
  return sessao.access_token
}

/** Busca o snapshot autenticado, com erro explícito em cada caso. */
export async function buscarDadosInadimplencia(): Promise<{ data: string; payload: any }> {
  const url = BASE_INADIMPLENCIA.replace(/\/$/, '') + '/backend/v1/inadimplencia'
  let tk = await tokenInadimplencia()

  let resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })

  // o token pode vencer ENTRE a checagem e a chamada: renova e repete 1 vez
  if (resp.status === 401) {
    const r = await supabase.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessaoInad('Sessão expirada. Entre novamente.')
    }
    tk = r.data.session.access_token
    resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })
  }

  if (resp.status === 401) throw new ErroSessaoInad('Sessão expirada. Entre novamente.')
  if (resp.status === 403)
    throw new Error('Sua conta não tem a permissão "Ver Inadimplência" liberada.')
  if (resp.status === 404) throw new Error('Ainda não há dados publicados para este painel.')
  if (!resp.ok) throw new Error('Não foi possível carregar os dados (erro ' + resp.status + ').')

  return resp.json()
}
