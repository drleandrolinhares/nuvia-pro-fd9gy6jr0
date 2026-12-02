import {
  CalendarDays,
  Handshake,
  Briefcase,
  Landmark,
  CircleDollarSign,
  Package,
  CheckCircle2,
  FileText,
  Wrench,
  Clock,
  type LucideIcon,
} from 'lucide-react'

/**
 * ============ CATÁLOGO DE ACESSOS RÁPIDOS ============
 *
 * FONTE ÚNICA (02/12/2026). Antes a lista vivia dentro de `pages/Index.tsx` e
 * valia para TODO MUNDO igual: 10 cards fixos. O Leandro apontou o defeito —
 * "tem coisa que é melhor para um, mas não é para o outro... se for agradar
 * todo mundo, teria que colocar infinitos atalhos".
 *
 * Agora cada pessoa escolhe os seus (até 8) e o catálogo diz apenas QUAIS
 * existem e QUEM pode abrir cada um. Quem manda na escolha é a preferência
 * gravada em `usuarios.atalhos_home` (ver `@/lib/atalhos`).
 *
 * `permission` é a permissão que JÁ controla a rota. Não é uma regra nova: se
 * o usuário não tem a permissão, o atalho não aparece nem na configuração —
 * marcar um atalho que não abre seria promessa falsa.
 */
export type AtalhoId =
  | 'vendas_concretizadas'
  | 'funil'
  | 'vendas'
  | 'fiscal'
  | 'inadimplencia'
  | 'estoque'
  | 'pedidos'
  | 'fet'
  | 'manutencoes'
  | 'ponto'

export type Atalho = {
  id: AtalhoId
  titulo: string
  descricao: string
  url: string
  icon: LucideIcon
  permission?: string[]
  /** cor de destaque do ícone (hex, fora da escala do Tailwind — ver o
   *  pitfall do `amber` remapeado para ouro neste projeto) */
  cor: string
}

export const CATALOGO_ATALHOS: Atalho[] = [
  {
    id: 'vendas_concretizadas',
    // LEANDRO (29/11/2026): aqui era "Agenda", apontando para a lista de
    // pacientes. Na home o atalho agora abre a aba Vendas Concretizadas do
    // Funil (?aba=vendas_concretizadas), que é onde o fechamento é lançado.
    titulo: 'Vendas Concretizadas',
    descricao: 'Fechamentos do período por avaliador',
    url: '/comercial/funil?aba=vendas_concretizadas',
    icon: CalendarDays,
    permission: ['Acessar Funil de Vendas'],
    cor: '#0f766e',
  },
  {
    id: 'funil',
    titulo: 'Funil de vendas',
    descricao: 'Leads, negociação e conversão',
    url: '/comercial/funil',
    icon: Handshake,
    permission: ['Acessar Funil de Vendas'],
    cor: '#4338ca',
  },
  {
    id: 'vendas',
    titulo: 'Vendas',
    descricao: 'Resultado comercial e performance CRC',
    url: '/comercial/vendas',
    icon: Briefcase,
    permission: ['Acessar Gestão de Vendas'],
    cor: '#1d4ed8',
  },
  {
    id: 'fiscal',
    titulo: 'Gestão fiscal',
    descricao: 'Nota emitida x venda do Clinicorp',
    url: '/financeiro/fiscal',
    icon: Landmark,
    permission: ['Acessar Gestão Fiscal'],
    cor: '#a16207',
  },
  {
    id: 'inadimplencia',
    titulo: 'Inadimplência',
    descricao: 'Quem deve, quanto e há quanto tempo',
    url: '/financeiro/inadimplencia',
    icon: CircleDollarSign,
    permission: ['Ver Inadimplencia'],
    cor: '#be123c',
  },
  {
    id: 'estoque',
    titulo: 'Estoque',
    descricao: 'Itens em falta, entradas e saídas',
    url: '/estoque',
    icon: Package,
    permission: ['Acessar Estoque'],
    cor: '#4d7c0f',
  },
  {
    id: 'pedidos',
    titulo: 'Pedidos de material',
    descricao: 'Solicitações da equipe e compras',
    url: '/operacional/pedidos',
    icon: CheckCircle2,
    permission: ['Acessar Pedidos'],
    cor: '#0e7490',
  },
  {
    // LEANDRO (29/11/2026): no sistema o nome é FET — aqui também.
    id: 'fet',
    titulo: 'FET',
    descricao: 'Ficha de evolução, execução dos tratamentos',
    url: '/operacional/fet',
    icon: FileText,
    permission: ['Acessar FET'],
    cor: '#6d28d9',
  },
  {
    id: 'manutencoes',
    titulo: 'Manutenções',
    descricao: 'Equipamentos e preventivas',
    url: '/administrativo/manutencoes',
    icon: Wrench,
    permission: ['Acessar Manutenções'],
    cor: '#c2410c',
  },
  {
    // LEANDRO (29/11/2026): era "Pessoas" e levava para PERFORMANCE DA
    // EQUIPE. O atalho agora vai direto ao CONTROLE DE PONTO.
    id: 'ponto',
    titulo: 'Controle de Ponto',
    descricao: 'Entradas, saídas e espelho de ponto',
    url: '/administrativo/ponto',
    icon: Clock,
    permission: ['Acessar Controle de Ponto'],
    cor: '#0369a1',
  },
]

export const atalhoPorId = (id: string) => CATALOGO_ATALHOS.find((a) => a.id === id)
