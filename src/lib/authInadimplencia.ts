/**
 * Compatibilidade com o painel portado do projeto 73551.
 *
 * O código original importava `auth`, `supa` e `buscarDados` daqui. Agora a
 * sessão é a do NUVIA PRO (Supabase do próprio sistema), então este arquivo é
 * uma ponte: mantém os mesmos nomes para os componentes portados funcionarem
 * sem alteração, mas por baixo usa a sessão única do sistema.
 *
 * Não crie login novo aqui: quem não entrou no NUVIA PRO não abre o painel.
 */
import { supabase } from '@/lib/supabase/client'
import {
  BASE_INADIMPLENCIA,
  buscarDadosInadimplencia,
  ErroSessaoInad,
  tokenInadimplencia,
  PERM_INADIMPLENCIA,
  type UsuarioInad,
} from '@/lib/inadimplencia-api'

export { BASE_INADIMPLENCIA, ErroSessaoInad, PERM_INADIMPLENCIA }
export type { UsuarioInad }
export type Usuario = UsuarioInad

/** Cliente Supabase do NUVIA PRO (mesmo do sistema). */
export const supa = supabase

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
    const { data } = await supabase.auth.getSession()
    if (!data.session) return null
    return {
      id: data.session.user.id,
      email: data.session.user.email || '',
      nome: nomeDe(data.session),
    }
  },

  async sair() {
    // A saída é do sistema inteiro, não só do painel.
    await supabase.auth.signOut()
  },

  aoMudar(cb: () => void) {
    return supabase.auth.onAuthStateChange(function () {
      cb()
    })
  },
}

export const buscarDados = buscarDadosInadimplencia
export { tokenInadimplencia }
