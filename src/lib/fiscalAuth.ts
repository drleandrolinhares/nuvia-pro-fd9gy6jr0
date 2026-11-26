/**
 * Autenticação e permissões fiscais — DENTRO do NUVIA PRO.
 *
 * No sistema separado (Skip 73899) este arquivo criava um cliente Supabase
 * próprio com storageKey 'nuvia-fiscal-auth' e uma tela de login. Agora é o
 * mesmo login do sistema: usa o cliente Supabase único do NUVIA PRO e as
 * mesmas permissões (RPC `has_permission`, que usa auth.uid() — não aceita
 * "quem eu quero" como parâmetro).
 *
 * A interface foi mantida idêntica (`fiscalAuth`, `supa`, `PERM_*`, tipos)
 * porque o painel fiscal foi portado sem alterações.
 *
 * NUNCA chamar has_permission com a chave anonima: sem sessao ela responde
 * 401 e a tela ficaria sem botao para todo mundo.
 */
import { supabase } from '@/lib/supabase/client'

export const supa = supabase

export const PERM_BAIXA = 'Dar Baixa Fiscal'
export const PERM_REVERTER = 'Reverter Baixa Fiscal'

/** Permissão que abre o menu FINANCEIRO > GESTÃO FISCAL. */
export const PERM_PAINEL = 'Acessar Gestão Fiscal'

export type FiscalUser = {
  id: string
  email: string
  nome: string
}

export type FiscalPerms = {
  podeDarBaixa: boolean
  podeReverter: boolean
}

function nomeDoUsuario(session: any): string {
  if (!session) return ''
  const u = session.user
  return (
    u?.user_metadata?.nome ||
    u?.user_metadata?.name ||
    u?.user_metadata?.full_name ||
    (u?.email ? String(u.email).split('@')[0] : '')
  )
}

export const fiscalAuth = {
  async sessao(): Promise<{ user: FiscalUser | null; session: any }> {
    const { data } = await supa.auth.getSession()
    const s = data.session
    if (!s) return { user: null, session: null }
    return {
      user: { id: s.user.id, email: s.user.email || '', nome: nomeDoUsuario(s) },
      session: s,
    }
  },

  /** Mantido por compatibilidade — o login agora é o do sistema. */
  async entrar(email: string, senha: string) {
    const { data, error } = await supa.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })
    if (error) throw new Error(traduzErro(error.message))
    return {
      id: data.session?.user.id || '',
      email: data.session?.user.email || '',
      nome: nomeDoUsuario(data.session),
    } as FiscalUser
  },

  async sair() {
    // A saída é do sistema inteiro, não só deste painel.
    await supa.auth.signOut()
  },

  /** Avisa quando o usuario entra ou sai (inclusive em outra aba). */
  aoMudarSessao(cb: () => void) {
    return supa.auth.onAuthStateChange(function () {
      cb()
    })
  },

  /**
   * Pergunta ao banco do NUVIA PRO o que ESTE usuario pode fazer.
   * Duas chamadas independentes: uma falha nao derruba a outra.
   */
  async permissoes(): Promise<FiscalPerms> {
    const [baixa, reverte] = await Promise.all([
      supa.rpc('has_permission', { permission_name: PERM_BAIXA }),
      supa.rpc('has_permission', { permission_name: PERM_REVERTER }),
    ])
    return {
      podeDarBaixa: baixa.error ? false : baixa.data === true,
      podeReverter: reverte.error ? false : reverte.data === true,
    }
  },
}

function traduzErro(msg: string): string {
  const m = (msg || '').toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'E-mail ainda não confirmado no NUVIA PRO.'
  if (m.includes('too many requests') || m.includes('rate limit'))
    return 'Muitas tentativas. Aguarde um minuto e tente de novo.'
  return msg
}
