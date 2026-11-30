import { supabase } from '@/lib/supabase/client'
import type { PermissaoTipo } from '@/services/permissoes'

/**
 * MATRIZ DE PERMISSÕES POR FUNÇÃO (LEANDRO, 30/11/2026)
 * ──────────────────────────────────────────────────────────────────────
 * O caminho que já existe continua intocado: pessoa → permissões.
 *
 * Este é o SEGUNDO caminho, o inverso: escolho a FUNÇÃO (página ou ação) e
 * vejo todos os usuários de uma vez, com marcação e desmarcação em massa.
 *
 * Regra de resolução — a MESMA do banco (`get_effective_permissions` e
 * `has_permission`), para a tela não mentir:
 *
 *   1. admin  → acesso total, não é editável aqui;
 *   2. negada explícita  → BLOQUEADO (vence o cargo);
 *   3. concedida explícita → LIBERADO (exceção da pessoa);
 *   4. cargo (principal ou secundário) tem → LIBERADO pelo cargo;
 *   5. nada disso → SEM ACESSO.
 *
 * Nada aqui cria tabela nem muda schema: usa `usuario_permissoes`,
 * `usuario_permissoes_negadas`, `cargo_permissoes` e `permissoes`.
 */

export type EstadoLinha = 'admin' | 'bloqueada' | 'concedida' | 'cargo' | 'sem'

export type FuncaoOpcao = {
  id: string
  nome: string
  slug: string
  modulo: string | null
  tipo: PermissaoTipo
  parent_slug: string | null
  ordem: number
}

export type UsuarioLinha = {
  id: string
  nome: string
  email: string | null
  status: string | null
  role: string | null
  cargo_id: string | null
  cargo_secundario_id: string | null
  cargo_nome: string | null
  cargo_secundario_nome: string | null
  isAdmin: boolean
}

export type MatrizDados = {
  funcoes: FuncaoOpcao[]
  usuarios: UsuarioLinha[]
  /** cargo_id → permissao_id[] */
  porCargo: Map<string, Set<string>>
  /** usuario_id → permissao_id[] (concessões) */
  concedidas: Map<string, Set<string>>
  /** usuario_id → permissao_id[] (negações) */
  negadas: Map<string, Set<string>>
}

const ROLES_ADMIN = ['admin', 'administrador', 'ceo', 'diretoria', 'diretor', 'gestor', 'master']

const normalizar = (v: string | null | undefined) =>
  (v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/** Espelha `public.is_admin()` do banco. */
export function ehAdmin(u: {
  email?: string | null
  role?: string | null
  cargo_nome?: string | null
  cargo_secundario_nome?: string | null
}): boolean {
  if (normalizar(u.email) === 'drleandrolinhares@gmail.com') return true
  return (
    ROLES_ADMIN.includes(normalizar(u.role)) ||
    ROLES_ADMIN.includes(normalizar(u.cargo_nome)) ||
    ROLES_ADMIN.includes(normalizar(u.cargo_secundario_nome))
  )
}

/** Uma passada só no banco — a tela inteira sai daqui. */
export async function carregarMatriz(): Promise<MatrizDados> {
  const [permRes, usuRes, cargoPermRes, concRes, negRes] = await Promise.all([
    supabase
      .from('permissoes')
      .select('id, nome, slug, modulo, tipo, parent_slug, ordem')
      .eq('ativo', true)
      .order('ordem'),
    supabase
      .from('usuarios')
      .select(
        'id, nome, email, status, role, cargo_id, cargo_secundario_id, cargo_principal:cargos!usuarios_cargo_id_fkey(nome), cargo_secundario:cargos!usuarios_cargo_secundario_id_fkey(nome)',
      )
      .order('nome'),
    supabase.from('cargo_permissoes').select('cargo_id, permissao_id'),
    supabase.from('usuario_permissoes').select('usuario_id, permissao_id'),
    supabase.from('usuario_permissoes_negadas').select('usuario_id, permissao_id'),
  ])

  if (permRes.error) throw permRes.error
  if (usuRes.error) throw usuRes.error

  const funcoes = ((permRes.data ?? []) as any[]).map((p) => ({
    id: p.id,
    nome: p.nome,
    slug: p.slug,
    modulo: p.modulo,
    tipo: (p.tipo || (String(p.nome).startsWith('Acessar ') ? 'pagina' : 'acao')) as PermissaoTipo,
    parent_slug: p.parent_slug ?? null,
    ordem: p.ordem ?? 0,
  })) as FuncaoOpcao[]

  const porCargo = new Map<string, Set<string>>()
  for (const cp of (cargoPermRes.data ?? []) as any[]) {
    if (!cp.cargo_id || !cp.permissao_id) continue
    if (!porCargo.has(cp.cargo_id)) porCargo.set(cp.cargo_id, new Set())
    porCargo.get(cp.cargo_id)!.add(cp.permissao_id)
  }

  const concedidas = new Map<string, Set<string>>()
  for (const up of (concRes.data ?? []) as any[]) {
    if (!up.usuario_id || !up.permissao_id) continue
    if (!concedidas.has(up.usuario_id)) concedidas.set(up.usuario_id, new Set())
    concedidas.get(up.usuario_id)!.add(up.permissao_id)
  }

  const negadas = new Map<string, Set<string>>()
  for (const un of (negRes.data ?? []) as any[]) {
    if (!un.usuario_id || !un.permissao_id) continue
    if (!negadas.has(un.usuario_id)) negadas.set(un.usuario_id, new Set())
    negadas.get(un.usuario_id)!.add(un.permissao_id)
  }

  const usuarios = ((usuRes.data ?? []) as any[]).map((u) => {
    const linha: UsuarioLinha = {
      id: u.id,
      nome: u.nome,
      email: u.email,
      status: u.status,
      role: u.role,
      cargo_id: u.cargo_id,
      cargo_secundario_id: u.cargo_secundario_id,
      cargo_nome: u.cargo_principal?.nome ?? null,
      cargo_secundario_nome: u.cargo_secundario?.nome ?? null,
      isAdmin: false,
    }
    linha.isAdmin = ehAdmin(linha)
    return linha
  })

  return { funcoes, usuarios, porCargo, concedidas, negadas }
}

/** A pessoa tem essa função pelo cargo (principal ou secundário)? */
export function vemDoCargo(
  u: UsuarioLinha,
  permissaoId: string,
  porCargo: Map<string, Set<string>>,
) {
  const p = porCargo.get(u.cargo_id ?? '')
  const s = porCargo.get(u.cargo_secundario_id ?? '')
  return Boolean(p?.has(permissaoId) || s?.has(permissaoId))
}

/** Estado da função para a pessoa, na mesma ordem de precedência do banco. */
export function estadoDaLinha(
  u: UsuarioLinha,
  permissaoId: string,
  d: Pick<MatrizDados, 'porCargo' | 'concedidas' | 'negadas'>,
): EstadoLinha {
  if (u.isAdmin) return 'admin'
  if (d.negadas.get(u.id)?.has(permissaoId)) return 'bloqueada'
  if (d.concedidas.get(u.id)?.has(permissaoId)) return 'concedida'
  if (vemDoCargo(u, permissaoId, d.porCargo)) return 'cargo'
  return 'sem'
}

export const liberada = (e: EstadoLinha) => e === 'admin' || e === 'cargo' || e === 'concedida'

export type AcaoEmMassa = 'liberar' | 'bloquear' | 'padrao'

/**
 * Aplica a ação a várias pessoas numa só passada.
 *
 * Nunca reescreve a lista inteira de ninguém — só toca na permissão em
 * questão. Assim, marcar "Sala de Controle" para 3 pessoas não apaga as
 * exceções que elas já tinham em outras funções.
 */
export async function aplicarEmMassa(
  usuarioIds: string[],
  permissaoId: string,
  acao: AcaoEmMassa,
  dados: Pick<MatrizDados, 'usuarios' | 'porCargo' | 'concedidas' | 'negadas'>,
): Promise<{ ok: number; falhas: { nome: string; motivo: string }[] }> {
  const falhas: { nome: string; motivo: string }[] = []
  let ok = 0

  const porId = new Map(dados.usuarios.map((u) => [u.id, u]))

  for (const uid of usuarioIds) {
    const u = porId.get(uid)
    if (!u) {
      falhas.push({ nome: uid, motivo: 'usuário não encontrado' })
      continue
    }
    // Admin tem acesso total pelo banco: mexer aqui criaria exceção inútil.
    if (u.isAdmin) continue

    const temConcedida = Boolean(dados.concedidas.get(uid)?.has(permissaoId))
    const temNegada = Boolean(dados.negadas.get(uid)?.has(permissaoId))
    const herda = vemDoCargo(u, permissaoId, dados.porCargo)

    try {
      if (acao === 'liberar') {
        // Tira o bloqueio. Concede só se o cargo não der — exceção mínima.
        if (temNegada) {
          const { error } = await supabase
            .from('usuario_permissoes_negadas')
            .delete()
            .eq('usuario_id', uid)
            .eq('permissao_id', permissaoId)
          if (error) throw error
        }
        if (!herda && !temConcedida) {
          const { error } = await supabase
            .from('usuario_permissoes')
            .insert({ usuario_id: uid, permissao_id: permissaoId })
          if (error) throw error
          if (!dados.concedidas.has(uid)) dados.concedidas.set(uid, new Set())
          dados.concedidas.get(uid)!.add(permissaoId)
        }
        dados.negadas.get(uid)?.delete(permissaoId)
      }

      if (acao === 'bloquear') {
        // Remove a concessão (senão ela não teria efeito) e grava a negação.
        if (temConcedida) {
          const { error } = await supabase
            .from('usuario_permissoes')
            .delete()
            .eq('usuario_id', uid)
            .eq('permissao_id', permissaoId)
          if (error) throw error
          dados.concedidas.get(uid)?.delete(permissaoId)
        }
        if (!temNegada) {
          const { error } = await supabase
            .from('usuario_permissoes_negadas')
            .insert({ usuario_id: uid, permissao_id: permissaoId })
          if (error) throw error
          if (!dados.negadas.has(uid)) dados.negadas.set(uid, new Set())
          dados.negadas.get(uid)!.add(permissaoId)
        }
      }

      if (acao === 'padrao') {
        // Volta a herdar do cargo: some a exceção positiva e a negativa.
        if (temConcedida) {
          const { error } = await supabase
            .from('usuario_permissoes')
            .delete()
            .eq('usuario_id', uid)
            .eq('permissao_id', permissaoId)
          if (error) throw error
          dados.concedidas.get(uid)?.delete(permissaoId)
        }
        if (temNegada) {
          const { error } = await supabase
            .from('usuario_permissoes_negadas')
            .delete()
            .eq('usuario_id', uid)
            .eq('permissao_id', permissaoId)
          if (error) throw error
          dados.negadas.get(uid)?.delete(permissaoId)
        }
      }

      ok++
    } catch (e: any) {
      falhas.push({ nome: u.nome, motivo: e?.message ?? 'erro desconhecido' })
    }
  }

  return { ok, falhas }
}

/** Rótulo e cor de cada estado, para a tela não divergir entre linhas. */
export const ROTULO_ESTADO: Record<EstadoLinha, { texto: string; classe: string }> = {
  admin: {
    texto: 'Admin (total)',
    classe: 'border-violet-500/40 bg-violet-500/10 text-violet-700',
  },
  bloqueada: { texto: 'Bloqueada', classe: 'border-red-500/40 bg-red-500/10 text-red-700' },
  concedida: {
    texto: 'Liberada (exceção)',
    classe: 'border-amber-500/50 bg-amber-500/15 text-amber-800',
  },
  cargo: { texto: 'Liberada (cargo)', classe: 'border-sky-500/40 bg-sky-500/10 text-sky-800' },
  sem: { texto: 'Sem acesso', classe: 'border-slate-400/40 bg-slate-500/10 text-slate-700' },
}
