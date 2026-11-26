/**
 * Autenticação e leitura dos dados do FLUXO DE CAIXA
 * — agora DENTRO do NUVIA PRO.
 *
 * No sistema separado (Skip 74164) este arquivo criava um cliente Supabase
 * próprio (storageKey 'nuvia-fluxo-auth') e uma tela de login. Aqui é o mesmo
 * login do sistema: usa o cliente Supabase único de `@/lib/supabase/client`.
 *
 * A interface foi mantida idêntica (`auth`, `supa`, `ErroSessao`, `buscarDados`,
 * `dispararAtualizacao`, `efetivarBaixa`) porque o painel foi portado sem
 * alterações — inclusive a regra que separa VER de PODER DAR BAIXA.
 */
import { supabase } from '@/lib/supabase/client'
import pb from './pocketbase/client'

export const supa = supabase

/** Permissão para ver o painel. */
export const PERM_VER = 'Ver Fluxo de Caixa'
/** Permissão para dar baixa. Ver não implica poder pagar. */
export const PERM_BAIXA = 'Dar Baixa em Contas a Pagar'

export type Usuario = { id: string; email: string; nome: string; podeBaixar: boolean }

function nomeDe(session: any): string {
  const u = session?.user
  return (
    u?.user_metadata?.nome ||
    u?.user_metadata?.name ||
    (u?.email ? String(u.email).split('@')[0] : '')
  )
}

export const auth = {
  async sessao(): Promise<Usuario | null> {
    const { data } = await supa.auth.getSession()
    if (!data.session) return null
    const podeBaixar = await temPermissao(data.session.access_token, PERM_BAIXA)
    return {
      id: data.session.user.id,
      email: data.session.user.email || '',
      nome: nomeDe(data.session),
      podeBaixar,
    }
  },

  /** Mantido por compatibilidade — o login agora é o do sistema. */
  async entrar(email: string, senha: string): Promise<Usuario> {
    const { data, error } = await supa.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })
    if (error) throw new Error(traduz(error.message))
    const tk = data.session?.access_token || ''
    return {
      id: data.session?.user.id || '',
      email: data.session?.user.email || '',
      nome: nomeDe(data.session),
      podeBaixar: await temPermissao(tk, PERM_BAIXA),
    }
  },

  async sair() {
    // A saída é do sistema inteiro, não só deste painel.
    await supa.auth.signOut()
  },

  aoMudar(cb: () => void) {
    return supa.auth.onAuthStateChange(function () {
      cb()
    })
  },
}

/** Pergunta ao NUVIA PRO se a pessoa tem a permissão. */
export async function temPermissao(token: string, nome: string): Promise<boolean> {
  if (!token) return false
  try {
    const { data, error } = await supa.rpc('has_permission', { permission_name: nome })
    if (error) return false
    return data === true || String(data).toLowerCase() === 'true'
  } catch {
    return false
  }
}

/**
 * Erro de sessão. A tela usa `.expirada` para mandar de volta ao LOGIN em vez
 * de mostrar um beco sem saída.
 */
export class ErroSessao extends Error {
  expirada = true
  constructor(msg: string) {
    super(msg)
    this.name = 'ErroSessao'
  }
}

/**
 * Access token válido. O refresh é FORÇADO quando o token está vencido ou perto
 * disso: o refresh automático do Supabase não roda com a aba pausada, e aí tudo
 * passa a levar 401.
 */
export async function tokenValido(): Promise<string> {
  const { data } = await supa.auth.getSession()
  let sessao = data.session
  if (!sessao?.access_token) throw new ErroSessao('Sessão expirada. Entre novamente.')

  const expiraEm = (sessao.expires_at || 0) * 1000
  if (expiraEm <= Date.now() + 60000) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    sessao = r.data.session
  }
  return sessao.access_token
}

/** Busca o snapshot autenticado. Erro explícito em cada caso. */
export async function buscarDados(): Promise<{ data: string; payload: any }> {
  const url = (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/fluxo'
  let tk = await tokenValido()

  let resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })

  // O token pode vencer ENTRE a checagem e a chamada: renova e repete 1x.
  if (resp.status === 401) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    tk = r.data.session.access_token
    resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })
  }

  if (resp.status === 401) throw new ErroSessao('Sessão expirada. Entre novamente.')
  if (resp.status === 403) throw new Error('Sua conta não tem permissão para ver este painel.')
  if (resp.status === 404) throw new Error('Ainda não há dados publicados para este painel.')
  if (!resp.ok) throw new Error('Não foi possível carregar os dados (erro ' + resp.status + ').')

  return resp.json()
}

/**
 * Pede uma coleta fresca nas fontes (Clinicorp + Conta Azul).
 * O backend só enfileira/avisa o Maestro — a coleta roda em Python, fora do
 * PocketBase. Por isso o retorno é 202 e o painel acompanha o `gerado_em`.
 */
export async function dispararAtualizacao(): Promise<void> {
  const url = (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/fluxo/atualizar'
  let tk = await tokenValido()

  const chamar = (token: string) =>
    fetch(url, { method: 'POST', headers: { 'X-Fiscal-Token': token } })

  let resp = await chamar(tk)
  if (resp.status === 401) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    tk = r.data.session.access_token
    resp = await chamar(tk)
  }

  if (resp.status === 401) throw new ErroSessao('Sessão expirada. Entre novamente.')
  if (resp.status === 403) throw new Error('Sua conta não tem permissão para atualizar o painel.')
  if (resp.status === 409) {
    let msg = 'A atualização de hoje já foi feita.'
    try {
      const j = await resp.json()
      if (j?.mensagem || j?.error) msg = j.mensagem || j.error
    } catch {
      /* corpo não-JSON */
    }
    throw new Error(msg)
  }
  if (resp.status === 502)
    throw new Error('O disparo da coleta falhou. Tente de novo em instantes.')
  if (!resp.ok && resp.status !== 202)
    throw new Error('Não foi possível pedir a atualização (erro ' + resp.status + ').')
}

/** Chama a baixa com o token do NUVIA PRO. */
export async function efetivarBaixa(corpo: Record<string, unknown>): Promise<any> {
  const url = (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/baixas'
  let tk = await tokenValido()

  const chamar = (token: string) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': token },
      body: JSON.stringify(corpo),
    })

  let resp = await chamar(tk)
  if (resp.status === 401) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    tk = r.data.session.access_token
    resp = await chamar(tk)
  }

  const dados = await resp.json().catch(() => ({}))
  if (resp.status === 401) throw new ErroSessao('Sessão expirada. Entre novamente.')
  if (resp.status === 403)
    throw new Error('Sua conta não tem permissão para dar baixa em contas a pagar.')
  if (!resp.ok)
    throw new Error(dados?.error || 'Falha ao efetivar a baixa (erro ' + resp.status + ').')
  return dados
}

function traduz(msg: string): string {
  const m = (msg || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'E-mail ainda não confirmado no NUVIA PRO.'
  if (m.includes('too many requests') || m.includes('rate limit'))
    return 'Muitas tentativas. Aguarde um minuto.'
  return msg
}
