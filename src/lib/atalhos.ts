import {
  Activity,
  AlertTriangle,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  Calculator,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  Gauge,
  GraduationCap,
  Handshake,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  TrendingDown,
  Truck,
  UserPlus,
  Users,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'

/**
 * ============ CATÁLOGO DE ACESSOS RÁPIDOS ============
 *
 * FONTE ÚNICA (02/12/2026). A lista original vivia dentro de `pages/Index.tsx`
 * e tinha 10 cards fixos para todo mundo. Primeiro ela virou preferência por
 * pessoa; depois o Leandro apontou o furo que sobrava:
 *
 *   "vc add como possibilidade de atalho apenas os 10 que ja tínhamos... mas
 *    deveria ser possível criar novos que vc não expôs aqui. mero exemplo:
 *    temos uma página chamada INVISALIGN que eu gostaria que fosse um atalho"
 *
 * Ele estava certo: o sistema tem 40 destinos no menu e eu tinha exposto 10.
 * Este catálogo agora espelha o MENU INTEIRO (`components/app-sidebar.tsx`),
 * com o mesmo nome que a pessoa lê na navegação, mais os destinos que o menu
 * não tem como item próprio (Vendas Concretizadas, Chat, Perfil).
 *
 * REGRAS
 *  - `permission` é a MESMA permissão que `ProtectedRoute` exige na rota
 *    (`App.tsx`). Quando a rota aceita mais de uma, basta UMA delas.
 *  - Nada aqui concede acesso: a rota continua sendo a autoridade. O catálogo
 *    só decide o que é OFERECIDO, para ninguém marcar um atalho que não abre.
 *  - `grupo` existe só para a lista de configuração não virar um paredão de 40
 *    linhas — é a mesma divisão do menu.
 */
export type AtalhoId = string

export type GrupoAtalho =
  | 'Clínica'
  | 'Comercial'
  | 'Financeiro'
  | 'Operações'
  | 'Pessoas'
  | 'Navegação'
  | 'Configurações'

export type Atalho = {
  id: AtalhoId
  titulo: string
  descricao: string
  url: string
  icon: LucideIcon
  permission?: string[]
  grupo: GrupoAtalho
  /** cor do ícone (hex, fora da escala do Tailwind — `amber` é remapeado
   *  para ouro neste projeto e some em fundo claro) */
  cor: string
}

export const CATALOGO_ATALHOS: Atalho[] = [
  /* ============================ CLÍNICA ============================ */
  {
    id: 'pro-agenda',
    titulo: 'Pro Agenda',
    descricao: 'Diretrizes de agenda da clínica',
    url: '/diretrizes/pro-agenda',
    icon: CalendarCheck,
    permission: ['Acessar Pro Agenda'],
    grupo: 'Clínica',
    cor: '#0f766e',
  },
  {
    id: 'fet',
    titulo: 'FET',
    descricao: 'Ficha de evolução, execução dos tratamentos',
    url: '/operacional/fet',
    icon: FileText,
    permission: ['Acessar FET'],
    grupo: 'Clínica',
    cor: '#6d28d9',
  },
  {
    id: 'invisalign',
    titulo: 'Invisalign',
    descricao: 'Casos, alinhadores e acompanhamento',
    url: '/operacional/invisalign',
    icon: Smile,
    permission: ['Acessar Gestão de Terceiros', 'Acessar Laboratórios'],
    grupo: 'Clínica',
    cor: '#0891b2',
  },
  {
    id: 'execucao',
    titulo: 'Execução de Tratamentos',
    descricao: 'Executado x pago por paciente',
    url: '/clinica/execucao',
    icon: Activity,
    permission: ['Ver Execucao de Tratamentos'],
    grupo: 'Clínica',
    cor: '#be123c',
  },
  {
    id: 'sac',
    titulo: 'SAC',
    descricao: 'Solicitações e demandas da equipe',
    url: '/operacional/sac',
    icon: LifeBuoy,
    permission: ['Acessar SAC'],
    grupo: 'Clínica',
    cor: '#c2410c',
  },
  {
    id: 'rotina',
    titulo: 'Rotina Diária',
    descricao: 'O que precisa ser feito hoje',
    url: '/operacional/rotina',
    icon: ListChecks,
    permission: ['Acessar Rotina Diária'],
    grupo: 'Clínica',
    cor: '#4d7c0f',
  },
  {
    id: 'roteiros',
    titulo: 'Roteiros',
    descricao: 'Roteiros de atendimento e conduta',
    url: '/diretrizes/roteiros',
    icon: BookOpen,
    permission: ['Acessar Roteiros'],
    grupo: 'Clínica',
    cor: '#7c2d12',
  },
  {
    id: 'pacientes',
    titulo: 'Pacientes',
    descricao: 'Cadastro e histórico de pacientes',
    url: '/comercial/pacientes',
    icon: Users,
    permission: ['Acessar Pacientes'],
    grupo: 'Clínica',
    cor: '#0369a1',
  },

  /* =========================== COMERCIAL =========================== */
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
    grupo: 'Comercial',
    cor: '#0f766e',
  },
  {
    id: 'funil',
    titulo: 'Funil de vendas',
    descricao: 'Leads, negociação e conversão',
    url: '/comercial/funil',
    icon: Handshake,
    permission: ['Acessar Funil de Vendas'],
    grupo: 'Comercial',
    cor: '#4338ca',
  },
  {
    id: 'negociacao',
    titulo: 'Negociação',
    descricao: 'Propostas em aberto com o paciente',
    url: '/comercial/negociacao',
    icon: ClipboardList,
    permission: ['Acessar Negociações'],
    grupo: 'Comercial',
    cor: '#a16207',
  },
  {
    id: 'vendas',
    titulo: 'Vendas',
    descricao: 'Resultado comercial e performance CRC',
    url: '/comercial/vendas',
    icon: Briefcase,
    permission: ['Acessar Gestão de Vendas'],
    grupo: 'Comercial',
    cor: '#1d4ed8',
  },
  {
    id: 'crc',
    titulo: 'Performance CRC',
    descricao: 'Desempenho do time de agendamento',
    url: '/comercial/crc',
    icon: Gauge,
    permission: ['Acessar Performance CRC'],
    grupo: 'Comercial',
    cor: '#db2777',
  },
  {
    id: 'sala-controle',
    titulo: 'Sala de Controle',
    descricao: 'Visão do dia comercial em tempo real',
    url: '/comercial/sala-de-controle',
    icon: LayoutDashboard,
    permission: ['Acessar Sala de Controle'],
    grupo: 'Comercial',
    cor: '#15803d',
  },
  {
    id: 'comissoes',
    titulo: 'Comissões',
    descricao: 'Regras e cálculo de comissão',
    url: '/comercial/comissoes',
    icon: Wallet,
    permission: ['Acessar Controle de Comissões'],
    grupo: 'Comercial',
    cor: '#b45309',
  },

  /* =========================== FINANCEIRO =========================== */
  {
    id: 'fiscal',
    titulo: 'Gestão fiscal',
    descricao: 'Nota emitida x venda do Clinicorp',
    url: '/financeiro/fiscal',
    icon: Landmark,
    permission: ['Acessar Gestão Fiscal'],
    grupo: 'Financeiro',
    cor: '#a16207',
  },
  {
    id: 'inadimplencia',
    titulo: 'Inadimplência',
    descricao: 'Quem deve, quanto e há quanto tempo',
    url: '/financeiro/inadimplencia',
    icon: CircleDollarSign,
    permission: ['Ver Inadimplencia'],
    grupo: 'Financeiro',
    cor: '#be123c',
  },
  {
    id: 'inadimplencia_agenda',
    titulo: 'Inadimplência · Agenda',
    descricao: 'Cobrança organizada por dia',
    url: '/financeiro/inadimplencia/agenda',
    icon: CalendarCheck,
    permission: ['Ver Inadimplencia'],
    grupo: 'Financeiro',
    cor: '#9d174d',
  },
  {
    id: 'fluxo-caixa',
    titulo: 'Fluxo de caixa',
    descricao: 'Entradas, saídas e saldo projetado',
    url: '/financeiro/fluxo-caixa',
    icon: TrendingDown,
    permission: ['Ver Fluxo de Caixa'],
    grupo: 'Financeiro',
    cor: '#047857',
  },
  {
    id: 'fluxo-credores',
    titulo: 'Fluxo · Credores',
    descricao: 'Contas a pagar por credor',
    url: '/financeiro/fluxo-caixa/credores',
    icon: Receipt,
    permission: ['Ver Fluxo de Caixa'],
    grupo: 'Financeiro',
    cor: '#065f46',
  },
  {
    id: 'rateio',
    titulo: 'Rateio entre empresas',
    descricao: 'Vendas PJ por empresa',
    url: '/financeiro/vendas-pj',
    icon: Building2,
    permission: ['Acessar Gestão de Vendas PJ'],
    grupo: 'Financeiro',
    cor: '#3730a3',
  },
  {
    id: 'precificacao',
    titulo: 'Precificação',
    descricao: 'Custos e margem dos procedimentos',
    url: '/administrativo/precificacao',
    icon: Calculator,
    permission: ['Acessar Precificação'],
    grupo: 'Financeiro',
    cor: '#7e22ce',
  },

  /* ============================ OPERAÇÕES ============================ */
  {
    id: 'estoque',
    titulo: 'Estoque',
    descricao: 'Itens em falta, entradas e saídas',
    url: '/estoque',
    icon: Package,
    permission: ['Acessar Estoque'],
    grupo: 'Operações',
    cor: '#4d7c0f',
  },
  {
    id: 'pedidos',
    titulo: 'Pedidos de material',
    descricao: 'Solicitações da equipe e compras',
    url: '/operacional/pedidos',
    icon: CheckCircle2,
    permission: ['Acessar Pedidos'],
    grupo: 'Operações',
    cor: '#0e7490',
  },
  {
    id: 'fornecedores',
    titulo: 'Fornecedores',
    descricao: 'Cadastro, condições e histórico',
    url: '/fornecedores',
    icon: Truck,
    permission: ['Acessar Fornecedores'],
    grupo: 'Operações',
    cor: '#92400e',
  },
  {
    id: 'laboratorios',
    titulo: 'Laboratórios',
    descricao: 'Próteses e serviços de terceiros',
    url: '/operacional/laboratorios',
    icon: FlaskConical,
    permission: ['Acessar Laboratórios', 'Acessar Gestão de Terceiros'],
    grupo: 'Operações',
    cor: '#155e75',
  },
  {
    id: 'parceiros',
    titulo: 'Parceiros',
    descricao: 'Terceiros que atendem na clínica',
    url: '/operacional/parceiros',
    icon: Boxes,
    permission: ['Acessar Gestão de Terceiros'],
    grupo: 'Operações',
    cor: '#5b21b6',
  },
  {
    id: 'manutencoes',
    titulo: 'Manutenções',
    descricao: 'Equipamentos e preventivas',
    url: '/administrativo/manutencoes',
    icon: Wrench,
    permission: ['Acessar Manutenções'],
    grupo: 'Operações',
    cor: '#c2410c',
  },

  /* ============================= PESSOAS ============================= */
  {
    id: 'ponto',
    titulo: 'Controle de Ponto',
    descricao: 'Entradas, saídas e espelho de ponto',
    url: '/administrativo/ponto',
    icon: Clock,
    permission: ['Acessar Controle de Ponto'],
    grupo: 'Pessoas',
    cor: '#0369a1',
  },
  {
    id: 'performance',
    titulo: 'Performance da equipe',
    descricao: 'Indicadores por colaborador',
    url: '/intranet/performance',
    icon: Target,
    permission: ['Acessar Performance'],
    grupo: 'Pessoas',
    cor: '#b91c1c',
  },
  {
    id: 'onboarding',
    titulo: 'Onboarding',
    descricao: 'Trilha de entrada de novos colaboradores',
    url: '/intranet/onboarding',
    icon: UserPlus,
    permission: ['Acessar Onboarding'],
    grupo: 'Pessoas',
    cor: '#0d9488',
  },
  {
    id: 'treinamentos',
    titulo: 'Treinamentos',
    descricao: 'Cursos e capacitações da equipe',
    url: '/intranet/treinamentos',
    icon: GraduationCap,
    permission: ['Acessar Treinamentos'],
    grupo: 'Pessoas',
    cor: '#7c3aed',
  },
  {
    id: 'comunicados',
    titulo: 'Comunicados',
    descricao: 'Avisos internos para a equipe',
    url: '/operacional/comunicados',
    icon: Megaphone,
    permission: ['Acessar Comunicados'],
    grupo: 'Pessoas',
    cor: '#c026d3',
  },
  {
    id: 'chat',
    titulo: 'Chat',
    descricao: 'Conversas internas da equipe',
    url: '/chat',
    icon: MessageSquare,
    permission: ['Acessar Chat'],
    grupo: 'Pessoas',
    cor: '#2563eb',
  },

  /* =========================== CONFIGURAÇÕES =========================== */
  {
    id: 'configuracoes',
    titulo: 'Configurações',
    descricao: 'Parâmetros gerais do sistema',
    url: '/configuracoes',
    icon: Settings,
    permission: ['Acessar Parâmetros Gerais'],
    grupo: 'Configurações',
    cor: '#475569',
  },
  {
    id: 'usuarios',
    titulo: 'Usuários e permissões',
    descricao: 'Quem acessa o quê',
    url: '/usuarios',
    icon: ShieldCheck,
    permission: ['Acessar Usuários', 'Gerenciar Colaboradores'],
    grupo: 'Configurações',
    cor: '#334155',
  },
  {
    id: 'cadastros',
    titulo: 'Cadastros básicos',
    descricao: 'Especialidades, salas, embalagens',
    url: '/admin/cadastros',
    icon: Boxes,
    permission: ['Acessar Cadastros Básicos'],
    grupo: 'Configurações',
    cor: '#52525b',
  },
  {
    id: 'registro',
    titulo: 'Registro de usuários',
    descricao: 'Cadastro de novos acessos',
    url: '/admin/registro',
    icon: UserPlus,
    permission: ['Acessar Registro de Usuários'],
    grupo: 'Configurações',
    cor: '#3f3f46',
  },
  {
    id: 'acesso',
    titulo: 'Controle de acesso',
    descricao: 'Perfis e regras de permissão',
    url: '/configuracoes/acesso',
    icon: Lock,
    permission: ['Acessar Controle de Acesso'],
    grupo: 'Configurações',
    cor: '#44403c',
  },
  {
    id: 'smart-lock',
    titulo: 'Smart Lock',
    descricao: 'Bloqueios automáticos do sistema',
    url: '/configuracoes/smart-lock',
    icon: Zap,
    permission: ['Acessar Smart Lock'],
    grupo: 'Configurações',
    cor: '#a21caf',
  },
  {
    id: 'rotinas',
    titulo: 'Rotinas automáticas',
    descricao: 'Coletas e envios agendados',
    url: '/configuracoes/rotinas',
    icon: RefreshCw,
    permission: ['Acessar Configurações de Rotinas'],
    grupo: 'Configurações',
    cor: '#1e40af',
  },
  {
    id: 'descontos',
    titulo: 'Descontos por prazo',
    descricao: 'Faixas de desconto na antecipação',
    url: '/configuracoes/descontos',
    icon: Sparkles,
    permission: ['Acessar Descontos'],
    grupo: 'Configurações',
    cor: '#b45309',
  },
  {
    id: 'faixas',
    titulo: 'Entrada e faixas',
    descricao: 'Regras de entrada e parcelamento',
    url: '/configuracoes/faixas',
    icon: AlertTriangle,
    permission: ['Acessar Faixas'],
    grupo: 'Configurações',
    cor: '#78350f',
  },
  {
    id: 'perfil',
    titulo: 'Meu perfil',
    descricao: 'Seus dados, senha e atalhos',
    url: '/perfil',
    icon: Users,
    grupo: 'Navegação',
    cor: '#0f766e',
  },
]

export const atalhoPorId = (id: string) => CATALOGO_ATALHOS.find((a) => a.id === id)

/** ordem dos grupos na tela de configuração — a mesma do menu */
export const ORDEM_GRUPOS: GrupoAtalho[] = [
  'Clínica',
  'Comercial',
  'Financeiro',
  'Operações',
  'Pessoas',
  'Configurações',
  'Navegação',
]
