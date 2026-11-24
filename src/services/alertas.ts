import { supabase } from '@/lib/supabase/client'

export type EscopoAlerta = 'manutencao_preventiva' | 'estoque_validade' | 'estoque_critico'

export const ROTULO_ESCOPO: Record<EscopoAlerta, string> = {
  manutencao_preventiva: 'Manutenção preventiva',
  estoque_validade: 'Estoque · validade',
  estoque_critico: 'Estoque · nível crítico',
}

export interface AlertaEmail {
  id: string
  escopo: EscopoAlerta
  referencia_id: string | null
  email: string
  nome: string | null
  ativo: boolean
  criado_em: string
  /** preenchido no cliente a partir do nome do ativo/produto */
  referencia_nome?: string
}

export interface AlertaDisparo {
  id: string
  chave: string
  escopo: EscopoAlerta
  referencia_id: string | null
  assunto: string
  destinatarios: string[]
  status: 'enviado' | 'falhou'
  erro: string | null
  criado_em: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const emailValido = (e: string) => EMAIL_RE.test(e.trim())

/** lista os e-mails de uma competência (ou todos, incluindo os "vale para todos") */
export async function listarEmails(escopo?: EscopoAlerta) {
  let q = supabase.from('alerta_emails').select('*').order('criado_em', { ascending: true })
  if (escopo) q = q.eq('escopo', escopo)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as AlertaEmail[]
}

export async function criarEmail(payload: {
  escopo: EscopoAlerta
  referencia_id?: string | null
  email: string
  nome?: string | null
}) {
  const email = payload.email.trim().toLowerCase()
  if (!emailValido(email)) throw new Error('E-mail inválido.')
  const { data, error } = await supabase
    .from('alerta_emails')
    .insert({
      escopo: payload.escopo,
      referencia_id: payload.referencia_id ?? null,
      email,
      nome: payload.nome?.trim() || null,
    })
    .select('*')
    .single()
  if (error) {
    if (error.code === '23505' || /duplicate key/i.test(error.message)) {
      throw new Error('Esse e-mail já está cadastrado para este alerta.')
    }
    throw error
  }
  return data as AlertaEmail
}

export async function removerEmail(id: string) {
  const { error } = await supabase.from('alerta_emails').delete().eq('id', id)
  if (error) throw error
}

export async function alternarEmail(id: string, ativo: boolean) {
  const { error } = await supabase.from('alerta_emails').update({ ativo }).eq('id', id)
  if (error) throw error
}

/** histórico de disparos (os mais recentes primeiro) */
export async function listarDisparos(limite = 100) {
  const { data, error } = await supabase
    .from('alerta_disparos')
    .select('*')
    .order('criado_em', { ascending: false })
    .limit(limite)
  if (error) throw error
  return (data ?? []) as AlertaDisparo[]
}
