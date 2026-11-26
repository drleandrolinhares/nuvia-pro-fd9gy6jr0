import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Calculator,
  ChevronRight,
  Clock,
  CornerDownLeft,
  Loader2,
  MessageSquare,
  Package,
  Search,
  User,
  LayoutGrid,
  FileText,
} from 'lucide-react'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { useClock } from '@/hooks/use-clock'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CalculadoraSheet } from '@/components/calculadora'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useAuth } from '@/hooks/use-auth'
import { supabase } from '@/lib/supabase/client'
import { navData } from './app-sidebar'
import { cn } from '@/lib/utils'
import {
  buscarNoBanco,
  buscarNoMenu,
  ROTULO_TIPO,
  type ResultadoBusca,
  type TipoResultado,
} from '@/lib/buscaGlobal'

/** Títulos legíveis para rotas que não aparecem no menu principal */
const EXTRA_ROUTE_TITLES: Record<string, string> = {
  '/': 'Painel',
  '/perfil': 'Meu Perfil',
  '/chat': 'Chat',
  '/usuarios': 'Usuários e permissões',
  '/fornecedores': 'Fornecedores',
  '/estoque': 'Estoque',
  '/configuracoes': 'Parâmetros Gerais',
  '/configuracoes/rotinas': 'Rotinas Automáticas',
  '/configuracoes/descontos': 'Descontos por Prazo',
  '/configuracoes/faixas': 'Entrada e Faixas',
  '/configuracoes/smart-lock': 'Smart Lock',
  '/configuracoes/acesso': 'Controle de Acesso',
  '/admin/cadastros': 'Cadastros Básicos',
  '/admin/registro': 'Registro de Usuários',
  '/intranet/performance': 'Performance da Equipe',
  '/intranet/onboarding': 'Onboarding',
  '/intranet/treinamentos': 'Treinamentos',
  '/operacional/pedidos': 'Pedidos',
  '/operacional/sac': 'SAC',
  '/operacional/rotina': 'Rotina Diária',
  '/operacional/fet': 'FET',
  '/operacional/comunicados': 'Comunicados',
  '/operacional/parceiros': 'Parceiros',
  '/operacional/laboratorios': 'Laboratórios',
  '/operacional/invisalign': 'Invisalign',
  '/administrativo/precificacao': 'Precificação',
  '/administrativo/manutencoes': 'Manutenções',
  '/administrativo/ponto': 'Controle de Ponto',
  '/diretrizes/pro-agenda': 'Pro Agenda',
  '/diretrizes/roteiros': 'Roteiros',
  '/comercial/funil': 'Funil de Vendas',
  '/comercial/vendas': 'Vendas',
  '/comercial/crc': 'Performance CRC',
  '/comercial/negociacao': 'Negociação',
  '/comercial/comissoes': 'Comissões',
  '/comercial/pacientes': 'Pacientes',
  '/financeiro/fiscal': 'Gestão Fiscal',
  '/financeiro/inadimplencia': 'Inadimplência',
  '/financeiro/vendas-pj': 'Rateio entre Empresas',
}

const KEBAB_TO_TITLE: Record<string, string> = {
  perfil: 'Meu Perfil',
  chat: 'Chat',
  usuarios: 'Usuários',
  fornecedores: 'Fornecedores',
  estoque: 'Estoque',
  configuracoes: 'Configurações',
  rotinas: 'Rotinas',
  descontos: 'Descontos',
  faixas: 'Faixas',
  acesso: 'Controle de Acesso',
  cadastros: 'Cadastros Básicos',
  registro: 'Registro de Usuários',
}

const prettifySegment = (segment: string) =>
  KEBAB_TO_TITLE[segment] ||
  segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

const findParentGroup = (pathname: string) => {
  for (const group of navData as any[]) {
    if (group.isDirectLink && group.url === pathname) return null
    if (group.items?.some((item: any) => pathname === item.url)) return group.title
  }
  return null
}

const ICONE_TIPO: Record<TipoResultado, any> = {
  tela: LayoutGrid,
  pagina: FileText,
  paciente: User,
  produto: Package,
}

export function AppHeader() {
  const timeString = useClock()
  const location = useLocation()
  const navigate = useNavigate()
  const { hasPermission, user } = useAuth()
  const [calculadoraOpen, setCalculadoraOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [naoLidas, setNaoLidas] = useState(0)

  const podeVerChat = hasPermission(['Acessar Chat'])
  const noChat = location.pathname.startsWith('/chat')

  /**
   * Contador de não lidas do chat, para o botão do topo.
   *
   * Mesma RPC que o menu usava (`fn_chat_nao_lidas`). Roda uma vez e depois a
   * cada 60 s, e também quando o chat avisa que leu (`chat_read`) — assim o
   * número cai na hora em que a pessoa abre a conversa, sem esperar o timer.
   * Só busca com a aba visível, para não gastar chamada à toa.
   */
  useEffect(() => {
    if (!podeVerChat || !user?.id) return
    let vivo = true

    const buscar = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        // `fn_chat_nao_lidas()` devolve JSONB. O formato real (conferido em
        // 26/11/2026) é um valor único ou uma lista de {nao_lidas}. Aceitar os
        // três formatos evita o contador ficar em 0 sem avisar.
        const { data, error } = await supabase.rpc('fn_chat_nao_lidas')
        if (!vivo || error) return
        let total = 0
        if (typeof data === 'number') total = data
        else if (typeof data === 'string') total = Number(data) || 0
        else if (Array.isArray(data))
          total = data.reduce((s: number, r: any) => s + (Number(r?.nao_lidas) || 0), 0)
        else if (data && typeof data === 'object') {
          // formato real conferido em 26/11/2026: { total, por_conversa: {id: n} }
          const d: any = data
          total = Number(d.total ?? d.nao_lidas ?? d.count ?? 0)
          if (!total && d.por_conversa && typeof d.por_conversa === 'object') {
            total = Object.values(d.por_conversa).reduce(
              (s: number, v: any) => s + (Number(v) || 0),
              0,
            )
          }
        }
        setNaoLidas(total)
      } catch {
        /* sem rede: mantém o último número */
      }
    }

    buscar()
    const t = setInterval(buscar, 60000)
    const aoLer = () => buscar()
    window.addEventListener('chat_read', aoLer)
    window.addEventListener('focus', aoLer)

    return () => {
      vivo = false
      clearInterval(t)
      window.removeEventListener('chat_read', aoLer)
      window.removeEventListener('focus', aoLer)
    }
  }, [podeVerChat, user?.id])

  // termo digitado + resultados do banco (menu é síncrono, banco é assíncrono)
  const [termo, setTermo] = useState('')
  const [doBanco, setDoBanco] = useState<ResultadoBusca[]>([])
  const [buscandoBanco, setBuscandoBanco] = useState(false)
  const pedidoRef = useRef(0)

  /** Itens navegáveis do menu, já filtrados por permissão */
  const searchableItems = useMemo(() => {
    const items: { title: string; url: string; group: string; icon?: any }[] = []

    for (const group of navData as any[]) {
      if (group.isDirectLink) {
        if (!group.permission || hasPermission(group.permission)) {
          items.push({
            title: group.title,
            url: group.url,
            group: 'Principal',
            icon: group.icon,
          })
        }
        continue
      }

      for (const item of group.items || []) {
        if (item.permission && !hasPermission(item.permission)) continue
        items.push({
          title: item.title,
          url: item.url,
          group: group.title,
          icon: item.icon,
        })
      }
    }

    return items
  }, [hasPermission])

  // menu + páginas internas: instantâneo, a cada tecla
  const doMenu = useMemo(
    () => buscarNoMenu(termo, searchableItems, (p) => (p ? hasPermission(p) : true)),
    [termo, searchableItems, hasPermission],
  )

  // pacientes e produtos: com atraso curto, para não consultar a cada tecla
  useEffect(() => {
    if (!paletteOpen) return
    const limpo = normalizar(termo)
    if (limpo.length < 2) {
      setDoBanco([])
      return
    }
    const meu = ++pedidoRef.current
    setBuscandoBanco(true)
    const t = setTimeout(async () => {
      const r = await buscarNoBanco(termo, (p) => (p ? hasPermission(p) : true))
      if (meu === pedidoRef.current) {
        setDoBanco(r)
        setBuscandoBanco(false)
      }
    }, 280)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo, paletteOpen])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key?.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ao fechar, limpa para a próxima busca começar do zero
  useEffect(() => {
    if (!paletteOpen) {
      setTermo('')
      setDoBanco([])
      setBuscandoBanco(false)
    }
  }, [paletteOpen])

  const segments = location.pathname.split('/').filter(Boolean)
  const currentTitle =
    EXTRA_ROUTE_TITLES[location.pathname] ||
    (segments.length ? prettifySegment(segments[segments.length - 1]) : 'Painel')
  const parentGroup = findParentGroup(location.pathname)
  const groupTitle = parentGroup || (segments.length ? prettifySegment(segments[0]) : null)

  const abrir = (url: string) => {
    navigate(url)
    setPaletteOpen(false)
  }

  const grupos = useMemo(() => {
    const todos = [...doMenu, ...doBanco]
    const porGrupo: Record<string, ResultadoBusca[]> = {}
    for (const r of todos) (porGrupo[r.grupo] = porGrupo[r.grupo] || []).push(r)
    return porGrupo
  }, [doMenu, doBanco])

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border/70 bg-card/85 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-card/70 md:h-16 md:px-5">
      <SidebarTrigger
        className="size-9 shrink-0 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Abrir menu lateral"
      />

      <div className="flex min-w-0 flex-1 items-center">
        <nav aria-label="Trilha de navegação" className="min-w-0">
          <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
            {/* INÍCIO sempre disponível: com o menu recolhido, é a saída para a
                página mestre. */}
            <li className="shrink-0">
              <Link
                to="/"
                className={cn(
                  'font-medium transition-colors hover:text-foreground',
                  location.pathname === '/' ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                Início
              </Link>
            </li>
            {groupTitle && (
              <>
                <li className="hidden text-muted-foreground/40 sm:block" aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li className="hidden min-w-0 sm:block">
                  <span className="block truncate font-medium uppercase tracking-[0.08em] text-[11px] text-muted-foreground/80">
                    {groupTitle}
                  </span>
                </li>
              </>
            )}
            <li className="text-muted-foreground/40" aria-hidden="true">
              <ChevronRight className="size-3.5 sm:hidden" />
            </li>
            <li className="min-w-0">
              <span
                aria-current="page"
                className="block truncate text-[14px] font-semibold tracking-tight text-foreground"
              >
                {currentTitle}
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 md:gap-2">
        <div className="hidden items-center gap-2 rounded-lg border border-border/70 bg-muted/45 px-2.5 py-1.5 text-muted-foreground xl:flex">
          <Clock className="size-3.5" aria-hidden="true" />
          <span className="tabular text-[11px] font-semibold tracking-[0.04em]">{timeString}</span>
        </div>

        {/* CHAT fixo no topo (pedido de 26/11/2026): saiu do menu lateral porque
            é usado o tempo todo — precisa estar sempre à mão e com destaque
            próprio, não escondido atrás dos 3 tracinhos. Cor própria (violeta)
            para não se confundir com os botões neutros ao lado. */}
        {podeVerChat && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/chat"
                className={cn(
                  'relative flex h-9 items-center gap-2 rounded-lg border px-3 text-[12.5px] font-semibold transition-colors',
                  noChat
                    ? 'border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
                    : 'border-violet-500/40 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 dark:text-violet-300',
                )}
                aria-label={`Chat${naoLidas > 0 ? ` — ${naoLidas} não lidas` : ''}`}
              >
                <MessageSquare className="size-4 shrink-0" />
                <span className="hidden sm:inline">Chat</span>
                {naoLidas > 0 && (
                  <span
                    className={cn(
                      'grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-[18px]',
                      noChat ? 'bg-white text-violet-700' : 'bg-violet-600 text-white',
                    )}
                  >
                    {naoLidas > 99 ? '99+' : naoLidas}
                  </span>
                )}
              </Link>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {naoLidas > 0 ? `${naoLidas} conversa(s) com mensagem nova` : 'Abrir o chat'}
            </TooltipContent>
          </Tooltip>
        )}

        <Button
          type="button"
          variant="outline"
          onClick={() => setPaletteOpen(true)}
          className="hidden h-9 w-56 justify-start gap-2 px-3 text-[13px] font-normal text-muted-foreground lg:flex xl:w-64"
          aria-label="Buscar no sistema"
        >
          <Search className="size-4 shrink-0 opacity-60" />
          <span className="truncate">Buscar no sistema…</span>
          <kbd className="ml-auto hidden shrink-0 items-center gap-0.5 rounded border border-border/80 bg-muted px-1.5 py-0.5 font-sans text-[10px] font-semibold text-muted-foreground xl:inline-flex">
            Ctrl K
          </kbd>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setPaletteOpen(true)}
          className="size-9 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          aria-label="Buscar no sistema"
        >
          <Search className="size-4" />
        </Button>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setCalculadoraOpen(true)}
              aria-label="Abrir Calculadora NUVIA"
              className="size-9 shrink-0"
            >
              <Calculator className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Calculadora NUVIA</TooltipContent>
        </Tooltip>

        <CalculadoraSheet open={calculadoraOpen} onOpenChange={setCalculadoraOpen} />
      </div>

      <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen}>
        <CommandInput
          placeholder="Buscar tela, página, paciente ou produto…"
          value={termo}
          onValueChange={setTermo}
        />
        <CommandList className="max-h-[min(60vh,440px)]">
          <CommandEmpty>
            {buscandoBanco ? 'Buscando…' : 'Nada encontrado com esse termo.'}
          </CommandEmpty>

          {Object.entries(grupos).map(([grupo, itens]) => (
            <CommandGroup key={grupo} heading={grupo}>
              {itens.map((item) => {
                const Icone = ICONE_TIPO[item.tipo] || CornerDownLeft
                const isActive = location.pathname === item.url
                return (
                  <CommandItem
                    key={item.id}
                    value={`${item.titulo} ${grupo} ${item.id}`}
                    onSelect={() => abrir(item.url)}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2',
                      isActive && 'bg-accent/70',
                    )}
                  >
                    <Icone className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate text-[13px] font-medium">{item.titulo}</span>
                    {item.detalhe && (
                      <span className="truncate text-[11px] text-muted-foreground">
                        {item.detalhe}
                      </span>
                    )}
                    <span className="ml-auto shrink-0 rounded bg-muted px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {ROTULO_TIPO[item.tipo]}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          ))}

          {buscandoBanco && (
            <div className="flex items-center gap-2 px-3 py-2 text-[11.5px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> procurando em pacientes e estoque…
            </div>
          )}
        </CommandList>
      </CommandDialog>
    </header>
  )
}

/** Mesma normalização da busca do banco (sem acento, minúsculo). */
function normalizar(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}
