/**
 * BUSCA GLOBAL DO NUVIA PRO — fase 1.
 *
 * Alcance desta fase (pedido do Leandro em 26/11/2026: "faça em fases"):
 *  1. menu e submenu (todas as telas que o usuário pode abrir);
 *  2. páginas internas que não têm item de menu (perfil, cadastros, etc.);
 *  3. pacientes e produtos (os dois cadastros que a pessoa procura por nome).
 *
 * FASE 2 (depois): botões e ações dentro das telas. Isso exige um registro de
 * ações por página — não dá para "adivinhar" o que cada tela oferece.
 *
 * A busca respeita permissão: só devolve o que a pessoa pode abrir, usando a
 * mesma RPC `has_permission` do resto do sistema.
 *
 * Tudo em minúsculas e sem acento — o banco já tem `sem_acento()` e as colunas
 * `nome_busca` (GIN), então "acido" acha "ÁCIDO".
 */
import { supabase } from '@/lib/supabase/client'

export type TipoResultado = 'tela' | 'pagina' | 'paciente' | 'produto'

export type ResultadoBusca = {
  id: string
  titulo: string
  /** Caminho a abrir. Para paciente/produto levamos à tela já filtrada. */
  url: string
  grupo: string
  tipo: TipoResultado
  /** Texto secundário: e-mail, marca, código… */
  detalhe?: string
}

/** Páginas do sistema que não aparecem no menu (ou aparecem com outro nome). */
export const PAGINAS_INTERNAS: {
  titulo: string
  url: string
  grupo: string
  permission?: string
}[] = [
  { titulo: 'Meu perfil', url: '/perfil', grupo: 'Conta' },
  {
    titulo: 'Agenda de cobrança',
    url: '/financeiro/inadimplencia/agenda',
    grupo: 'Financeiro',
    permission: 'Ver Inadimplencia',
  },
  { titulo: 'Calculadora NUVIA', url: '/calculadora', grupo: 'Ferramentas' },
  {
    titulo: 'Banco de pacientes',
    url: '/comercial/pacientes',
    grupo: 'Configurações',
    permission: 'Acessar Pacientes',
  },
  {
    titulo: 'Novo paciente',
    url: '/comercial/pacientes?novo=1',
    grupo: 'Configurações',
    permission: 'Acessar Pacientes',
  },
  {
    titulo: 'Novo pedido de material',
    url: '/operacional/pedidos?novo=1',
    grupo: 'Operações',
    permission: 'Acessar Pedidos',
  },
  {
    titulo: 'Nova entrada de estoque',
    url: '/estoque?novo=1',
    grupo: 'Operações',
    permission: 'Acessar Estoque',
  },
  {
    titulo: 'Lista de compras',
    url: '/estoque?lista=1',
    grupo: 'Operações',
    permission: 'Acessar Estoque',
  },
]

function normalizar(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

/** Busca no menu e nas páginas internas (síncrono, instantâneo). */
export function buscarNoMenu(
  termo: string,
  itensDoMenu: { title: string; url: string; group: string }[],
  podeAbrir: (perm?: string[]) => boolean,
): ResultadoBusca[] {
  const q = normalizar(termo)
  if (!q) return []

  const achados: ResultadoBusca[] = []

  for (const item of itensDoMenu) {
    if (!normalizar(item.title).includes(q) && !normalizar(item.group).includes(q)) continue
    achados.push({
      id: 'menu:' + item.url,
      titulo: item.title,
      url: item.url,
      grupo: item.group,
      tipo: 'tela',
    })
  }

  for (const p of PAGINAS_INTERNAS) {
    const bate = normalizar(p.titulo).includes(q) || normalizar(p.grupo).includes(q)
    if (!bate) continue
    if (p.permission && !podeAbrir([p.permission])) continue
    if (achados.some((a) => a.url === p.url)) continue
    achados.push({
      id: 'pagina:' + p.url,
      titulo: p.titulo,
      url: p.url,
      grupo: p.grupo,
      tipo: 'pagina',
    })
  }

  return achados
}

/** Busca pacientes e produtos no banco (assíncrono). */
export async function buscarNoBanco(
  termo: string,
  podeAbrir: (perm?: string[]) => boolean,
): Promise<ResultadoBusca[]> {
  const q = normalizar(termo)
  if (q.length < 2) return []

  const achados: ResultadoBusca[] = []

  if (podeAbrir(['Acessar Pacientes'])) {
    try {
      const { data } = await supabase
        .from('pacientes')
        .select('id, nome, telefone')
        .ilike('nome_busca', `%${q}%`)
        .limit(6)
      for (const p of (data || []) as any[]) {
        achados.push({
          id: 'paciente:' + p.id,
          titulo: p.nome,
          url: `/comercial/pacientes?busca=${encodeURIComponent(p.nome)}`,
          grupo: 'Pacientes',
          tipo: 'paciente',
          detalhe: p.telefone || undefined,
        })
      }
    } catch {
      /* sem permissão ou tabela ausente: segue sem pacientes */
    }
  }

  if (podeAbrir(['Acessar Estoque'])) {
    try {
      const { data } = await supabase
        .from('produtos')
        .select('id, nome, marca, quantidade_estoque')
        .ilike('nome_busca', `%${q}%`)
        .limit(6)
      for (const pr of (data || []) as any[]) {
        achados.push({
          id: 'produto:' + pr.id,
          titulo: pr.nome,
          url: `/estoque?busca=${encodeURIComponent(pr.nome)}`,
          grupo: 'Estoque',
          tipo: 'produto',
          detalhe: [pr.marca, pr.quantidade_estoque != null ? `${pr.quantidade_estoque} un.` : '']
            .filter(Boolean)
            .join(' · '),
        })
      }
    } catch {
      /* idem */
    }
  }

  return achados
}

/** Rótulo curto do tipo, para a etiqueta na lista de resultados. */
export const ROTULO_TIPO: Record<TipoResultado, string> = {
  tela: 'tela',
  pagina: 'página',
  paciente: 'paciente',
  produto: 'produto',
}
