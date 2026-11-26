import { supabase } from '@/lib/supabase/client'

export interface ContatoChat {
  id: string
  nome: string
  email: string | null
  avatar_url: string | null
  setor: string | null
  cargo: string | null
  online: boolean
  /** índice da cor do autor (0..13) — vem de usuarios.cor_chat */
  cor?: number
}

/**
 * Usuário para o painel ONLINE (26/11/2026).
 *
 * `ContatoChat` sai de `fn_chat_contatos`, que EXCLUI o próprio usuário logado
 * — bom para abrir conversa, ruim para mostrar "quem está online": o Leandro
 * não aparecia na contagem. Esta lista inclui todos, com a marca `eu`.
 */
export interface UsuarioOnline {
  id: string
  nome: string
  avatar_url: string | null
  setor: string | null
  cargo: string | null
  online: boolean
  online_em: string | null
  eu: boolean
  cor?: number
}

export interface ConversaChat {
  id: string
  tipo: 'individual' | 'grupo'
  nome: string
  avatar_url: string | null
  ultima_msg: string | null
  ultima_em: string | null
  ultimo_autor: string | null
  nao_lidas: number
  membros: number
  arquivada: boolean
  cor?: number | null
}

export interface MensagemChat {
  id: string
  conteudo: string
  remetente_id: string
  remetente_nome: string
  criado_em: string
  meu: boolean
  /** índice da cor do autor (0..13) — vem de usuarios.cor_chat */
  cor?: number
}

const rpc = async <T>(fn: string, args?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await (supabase.rpc as any)(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const chatService = {
  contatos: () => rpc<ContatoChat[]>('fn_chat_contatos'),
  usuariosOnline: () => rpc<UsuarioOnline[]>('fn_chat_usuarios_online'),
  minhasConversas: () => rpc<ConversaChat[]>('fn_chat_minhas_conversas'),
  auditoria: (apenasAtivos: boolean) =>
    rpc<any[]>('fn_chat_auditoria', { p_apenas_ativos: apenasAtivos }),
  mensagens: (conversaId: string) =>
    rpc<MensagemChat[]>('fn_chat_mensagens', { p_conversa: conversaId }),
  naoLidas: () => rpc<{ total: number; por_conversa: Record<string, number> }>('fn_chat_nao_lidas'),
  abrirDireta: (outroId: string) => rpc<string>('fn_chat_abrir_direta', { p_outro: outroId }),
  criarGrupo: (nome: string, membros: string[]) =>
    rpc<string>('fn_chat_criar_grupo', { p_nome: nome, p_membros: membros }),
  enviar: (conversaId: string, texto: string) =>
    rpc<{ ok: boolean; id: string; criado_em: string }>('fn_chat_enviar', {
      p_conversa: conversaId,
      p_texto: texto,
    }),
  marcarLido: (conversaId: string) =>
    rpc<{ ok: boolean; total: number }>('fn_chat_marcar_lido', { p_conversa: conversaId }),
  ping: () => rpc<void>('fn_chat_ping'),
  arquivar: (conversaId: string, arquivar: boolean) =>
    rpc<{ ok: boolean }>('fn_chat_arquivar', { p_conversa: conversaId, p_arquivar: arquivar }),
}
