/**
 * Autenticação e leitura dos dados da EXECUÇÃO DE TRATAMENTOS
 * — agora DENTRO do NUVIA PRO.
 *
 * No sistema separado (Skip 73808) este arquivo criava um cliente Supabase
 * próprio (storageKey 'nuvia-exec-auth') e uma tela de login. Aqui é o mesmo
 * login do sistema: usa o cliente Supabase único de `@/lib/supabase/client`.
 *
 * A interface foi mantida idêntica (`auth`, `supa`, `ErroSessao`,
 * `buscarDados`) porque o painel foi portado sem alterações.
 *
 * O DADO continua no PocketBase do projeto 73808, porque a rotina das 07:00
 * publica lá — mesma decisão tomada na Inadimplência e na Auditoria Fiscal.
 */
import { supabase } from '@/lib/supabase/client'
import pb from './pocketbase/client'

export const supa = supabase

export const PERM = 'Ver Execucao de Tratamentos'

export type Usuario = { id: string; email: string; nome: string }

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
    return {
      id: data.session.user.id,
      email: data.session.user.email || '',
      nome: nomeDe(data.session),
    }
  },

  /** Mantido por compatibilidade — o login agora é o do sistema. */
  async entrar(email: string, senha: string): Promise<Usuario> {
    const { data, error } = await supa.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })
    if (error) throw new Error(traduz(error.message))
    return {
      id: data.session?.user.id || '',
      email: data.session?.user.email || '',
      nome: nomeDe(data.session),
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

/**
 * Erro de sessao. A tela usa `.expirada` para voltar ao LOGIN em vez de mostrar
 * um beco sem saida: "tentar de novo" reaproveitaria o mesmo token invalido.
 */
export class ErroSessao extends Error {
  expirada = true
  constructor(msg: string) {
    super(msg)
    this.name = 'ErroSessao'
  }
}

/**
 * Access token valido para chamar o backend.
 *
 * `getSession()` devolve a sessao GUARDADA, cujo `access_token` pode estar
 * expirado. O refresh automatico do Supabase so roda no timer e quando a aba
 * volta a ficar visivel — com a aba pausada (ou o computador dormindo) ele nao
 * roda, o token vence e toda chamada passa a levar 401. Aqui o refresh e
 * FORCADO quando o token esta vencido ou perto disso.
 */
export async function tokenValido(): Promise<string> {
  const { data } = await supa.auth.getSession()
  let sessao = data.session
  if (!sessao?.access_token) throw new ErroSessao('Sessão expirada. Entre novamente.')

  // margem de 60s: evita vencer no meio da requisicao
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

/** Busca o snapshot autenticado. Erro explicito em cada caso. */
export async function buscarDados(): Promise<{ data: string; payload: any }> {
  const url = (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/execucao'
  let tk = await tokenValido()

  let resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })

  // O token pode vencer ENTRE a checagem e a chamada: renova e repete UMA vez.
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

function traduz(msg: string): string {
  const m = (msg || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'E-mail ainda não confirmado no NUVIA PRO.'
  if (m.includes('too many requests') || m.includes('rate limit'))
    return 'Muitas tentativas. Aguarde um minuto.'
  return msg
}
