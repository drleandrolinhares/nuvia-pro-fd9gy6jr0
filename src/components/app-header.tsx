import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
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
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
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
  armarAudio,
  tocarAlerta,
  atualizarAlertaAba,
  pararAlertaAba,
  notificarNavegador,
} from '@/lib/chat-alerta'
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

/**
 * Grupo dono da rota atual.
 *
 * Passou a devolver o GRUPO inteiro (não só o título) em 29/11/2026 para que o
 * breadcrumb possa levar o usuário à página mestre do menu em que ele está —
 * pedido do Leandro: "torne a palavra COMERCIAL clicável também".
 */
/**
 * Fração dos itens do grupo que moram na mesma raiz da página.
 *
 * Serve para desempatar telas que aparecem em dois grupos (RATEIO ENTRE
 * EMPRESAS existe em COMERCIAL e em FINANCEIRO, ambos apontando para
 * /financeiro/vendas-pj). O grupo "dono" é o que concentra itens naquela raiz.
 */
const afinidadeComRaiz = (group: any, raiz: string) => {
  const itens: any[] = (group.items ?? []).filter((i) => i.url)
  if (itens.length === 0) return 0
  const naRaiz = itens.filter((i) => String(i.url).startsWith(`/${raiz}`)).length
  return naRaiz / itens.length
}

const acharGrupo = (pathname: string) => {
  const raiz = pathname.split('/').filter(Boolean)[0] ?? ''

  // 1. Correspondência EXATA, com desempate por afinidade com a raiz.
  const exatos: any[] = []
  for (const group of navData as any[]) {
    if (group.isDirectLink && group.url === pathname) return null
    if (group.items?.some((item: any) => pathname === item.url)) exatos.push(group)
  }
  if (exatos.length === 1) return exatos[0]
  if (exatos.length > 1) {
    return exatos.sort((a, b) => afinidadeComRaiz(b, raiz) - afinidadeComRaiz(a, raiz))[0]
  }

  // 2. Correspondência por prefixo (telas filhas), mesmo desempate.
  const prefixo: any[] = []
  for (const group of navData as any[]) {
    if (group.items?.some((item: any) => pathname.startsWith(`${item.url}/`))) {
      prefixo.push(group)
    }
  }
  if (prefixo.length === 1) return prefixo[0]
  if (prefixo.length > 1) {
    return prefixo.sort((a, b) => afinidadeComRaiz(b, raiz) - afinidadeComRaiz(a, raiz))[0]
  }

  return null
}

/**
 * Grupo provável quando `acharGrupo` não reconhece a rota.
 *
 * Defeito encontrado em 29/11/2026: em algumas telas o breadcrumb não achava o
 * grupo, caía no `prettifySegment('comercial')` e escrevia "Comercial" — com
 * rótulo diferente de "COMERCIAL" do menu, o clique abria um grupo que não
 * existe e não fazia nada. Este fallback casa pelo primeiro segmento da URL,
 * que é o mesmo critério do menu, e devolve o título EXATO do grupo.
 */
const grupoPorSegmento = (pathname: string) => {
  const raiz = pathname.split('/').filter(Boolean)[0]
  if (!raiz) return null

  const candidatos: any[] = []
  for (const group of navData as any[]) {
    if (group.isDirectLink) continue
    const itens: any[] = group.items ?? []
    if (itens.some((item) => String(item.url).startsWith(`/${raiz}`))) candidatos.push(group)
  }
  if (candidatos.length === 0) return null

  /**
   * Há telas repetidas em dois grupos (RATEIO ENTRE EMPRESAS está em COMERCIAL
   * e em FINANCEIRO apontando para /financeiro/vendas-pj). Pegar o primeiro
   * candidato fazia /financeiro/vendas-pj dizer "COMERCIAL" no breadcrumb.
   * Aqui vence o grupo que tem um item cuja URL começa exatamente pela raiz da
   * página — ou seja, o grupo dono de fato.
   */
  const dono = candidatos.find((g) =>
    (g.items ?? []).some(
      (item: any) => String(item.url) === pathname || String(item.url).startsWith(`/${raiz}/`),
    ),
  )
  return dono ?? candidatos[0]
}

/** Primeira página do grupo que este usuário realmente pode abrir. */
const primeiraRotaDoGrupo = (
  group: any,
  pode: (p: string | string[]) => boolean,
): string | null => {
  for (const item of group?.items ?? []) {
    if (!item.permission || pode(item.permission)) return item.url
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
  /**
   * Estado real da gaveta. Antes o clique no grupo mexia só em localStorage e
   * num evento — e não abria nada, porque com o menu recolhido o conteúdo dos
   * grupos nem é montado. Foi o defeito que o LEANDRO viu em 29/11/2026.
   */
  const { open: menuAberto, setOpen: abrirMenu, isMobile, setOpenMobile, openMobile } = useSidebar()
  const [isOpen, setIsOpen] = useState(menuAberto)

  useEffect(() => {
    setIsOpen(menuAberto || (isMobile && openMobile))
  }, [menuAberto, isMobile, openMobile])
  const [calculadoraOpen, setCalculadoraOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [naoLidas, setNaoLidas] = useState(0)

  const podeVerChat = hasPermission(['Acessar Chat'])
  const noChat = location.pathname.startsWith('/chat')

  /**
   * ============ BOTÃO VOLTAR (27/11/2026) ============
   *
   * Pedido do Leandro: "colocar na parte de cima da tela de cada página a opção
   * de voltar à tela anterior".
   *
   * POR QUE UMA PILHA PRÓPRIA E NÃO `navigate(-1)`:
   * `navigate(-1)` usa o histórico do NAVEGADOR, e isso dá dois problemas reais:
   *  - se a pessoa abriu o link direto (aba nova, favorito, e-mail), o histórico
   *    anterior é de FORA do sistema — o voltar a joga no Google ou numa tela de
   *    login vazia;
   *  - depois de um F5 o histórico do app se perde e o botão fica apontando para
   *    o lugar errado.
   * Aqui a pilha é nossa: guarda só as rotas visitadas DENTRO do sistema, em
   * `sessionStorage` para sobreviver ao F5 e sumir quando a aba fecha.
   */
  const CHAVE_PILHA = 'nuvia_pilha_navegacao'
  const [podeVoltar, setPodeVoltar] = useState(false)
  const voltandoRef = useRef(false)
  const lerPilha = (): string[] => {
    try {
      const cru = sessionStorage.getItem(CHAVE_PILHA)
      const l = cru ? JSON.parse(cru) : []
      return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []
    } catch {
      return []
    }
  }
  const gravarPilha = (l: string[]) => {
    try {
      sessionStorage.setItem(CHAVE_PILHA, JSON.stringify(l.slice(-40)))
    } catch {
      /* sem storage: o botão volta a depender só da sessão em memória */
    }
  }

  const rotaAtual = location.pathname + location.search

  /**
   * Rotas de ENTRADA ficam FORA da pilha. Testado em 27/11/2026: sem este
   * filtro, o login entrava na pilha e o "voltar" levava de volta para
   * `/login` — que o guarda de sessão imediatamente redireciona para `/`, ou
   * seja: o botão parecia não fazer nada.
   */
  const rotasDeEntrada = ['/login', '/recuperar-senha', '/redefinir-senha', '/recadastrar-senha']
  const ehRotaDeEntrada = (r: string) =>
    rotasDeEntrada.some((x) => r === x || r.startsWith(`${x}?`))

  useEffect(() => {
    // voltar não empilha de novo (senão o botão nunca sai do lugar)
    if (voltandoRef.current) {
      voltandoRef.current = false
      setPodeVoltar(lerPilha().length > 1)
      return
    }
    // tela de entrada não vira destino de "voltar"
    if (ehRotaDeEntrada(rotaAtual)) {
      setPodeVoltar(lerPilha().length > 1)
      return
    }
    const pilha = lerPilha()
    if (pilha[pilha.length - 1] !== rotaAtual) {
      pilha.push(rotaAtual)
      gravarPilha(pilha)
    }
    setPodeVoltar(pilha.length > 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotaAtual])

  const voltar = () => {
    const pilha = lerPilha()
    if (pilha.length < 2) return
    pilha.pop() // sai da tela atual
    const destino = pilha[pilha.length - 1]
    gravarPilha(pilha)
    voltandoRef.current = true
    navigate(destino)
  }

  /** atalho de teclado: Alt+← é o padrão dos navegadores para "voltar" */
  useEffect(() => {
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.altKey && ev.key === 'ArrowLeft') {
        ev.preventDefault()
        voltar()
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**
   * "Esta conversa é minha?" — checagem explícita de participação.
   *
   * O Realtime entrega o INSERT da tabela; não podemos confiar que o RLS
   * filtre o evento com a mesma garantia de um SELECT (e um alerta de
   * conversa alheia seria vazamento: som + prévia do texto na tela de quem
   * não é participante). `fn_chat_minhas_conversas` já é filtrada por
   * participação, então ela é a fonte da verdade.
   *
   * Guardamos a lista por 20 s para não consultar a cada mensagem — o chat
   * usa o mesmo intervalo de segurança.
   */
  const minhasConversasRef = useRef<{ ids: Set<string>; em: number }>({
    ids: new Set(),
    em: 0,
  })
  const conversaEhMinha = async (conversaId?: string): Promise<boolean> => {
    if (!conversaId) return false
    const cache = minhasConversasRef.current
    if (Date.now() - cache.em > 20000) {
      try {
        const { data } = await supabase.rpc('fn_chat_minhas_conversas')
        const lista = Array.isArray(data) ? data : []
        minhasConversasRef.current = {
          ids: new Set(lista.map((c: any) => String(c?.id ?? ''))),
          em: Date.now(),
        }
      } catch {
        return false // sem confirmação, não alerta (privacidade primeiro)
      }
    }
    return minhasConversasRef.current.ids.has(String(conversaId))
  }

  /**
   * ============ ALERTA GLOBAL DE MENSAGEM (27/11/2026) ============
   *
   * Pedido do Leandro: "quando alguém mandar msg no chat, além de sinal sonoro
   * e o número de msg na página do chat, deve piscar e ter número de msg no
   * botão do chat na barra principal que fica no topo de todas as telas".
   *
   * O QUE ESTAVA ERRADO: todo o alerta (som, título piscando, notificação do
   * navegador) vivia DENTRO da página do chat, no efeito que escutava o
   * Realtime. Consequência: quem estava em ESTOQUE, FINANCEIRO ou qualquer
   * outra tela não recebia NADA — nem som, nem aviso. O botão do topo só
   * consultava o número a cada 60 s, então era o último a saber.
   *
   * COMO FUNCIONA AGORA (aqui, no cabeçalho, que existe em TODAS as telas):
   *  1. `armarAudio()` no primeiro clique/tecla libera o áudio do navegador;
   *  2. um canal Realtime escuta `chat_mensagens`; ao chegar mensagem de outra
   *     pessoa, toca o bipe, pisca o título da aba e dispara a notificação;
   *  3. o contador é recarregado na hora (não espera o timer de 60 s);
   *  4. um relógio de 30 s e o evento `chat_read` mantêm o número honesto
   *     quando o websocket cair (rede de segurança, não a via principal).
   *
   * IMPORTANTE: o som só toca para mensagem de OUTRA pessoa e que eu ainda não
   * li. Sem esses dois filtros, cada mensagem que eu mesmo enviasse (ou que já
   * estivesse lida) apitava.
   */
  useEffect(() => {
    if (!podeVerChat || !user?.id) return
    let vivo = true

    const buscar = async () => {
      try {
        // `fn_chat_nao_lidas()` devolve JSONB { total, por_conversa }. Aceitar
        // os formatos antigos evita o contador ficar em 0 sem avisar.
        const { data, error } = await supabase.rpc('fn_chat_nao_lidas')
        if (!vivo || error) return
        let total = 0
        if (typeof data === 'number') total = data
        else if (typeof data === 'string') total = Number(data) || 0
        else if (Array.isArray(data))
          total = data.reduce((s: number, r: any) => s + (Number(r?.nao_lidas) || 0), 0)
        else if (data && typeof data === 'object') {
          const d: any = data
          total = Number(d.total ?? d.nao_lidas ?? d.count ?? 0)
          if (!total && d.por_conversa && typeof d.por_conversa === 'object') {
            total = Object.values(d.por_conversa).reduce(
              (s: number, v: any) => s + (Number(v) || 0),
              0,
            )
          }
        }
        if (!vivo) return
        setNaoLidas(total)
        atualizarAlertaAba(total)
      } catch {
        /* sem rede: mantém o último número */
      }
    }

    // libera o áudio na primeira interação (o navegador exige isso)
    armarAudio()
    buscar()

    // --- Realtime: a via principal do alerta ---
    // Nome de canal ÚNICO por montagem: nome fixo faz o supabase devolver o
    // mesmo canal e estourar "tried to subscribe multiple times".
    const canal = supabase
      .channel(`chat-topo-${crypto.randomUUID()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_mensagens' },
        async (payload: any) => {
          const m = payload?.new
          if (!m) return
          // minha própria mensagem não alerta
          if (m.remetente_id === user.id) {
            buscar()
            return
          }
          /**
           * PRIVACIDADE: o evento do Realtime NÃO passa pelo RLS do mesmo
           * jeito que um SELECT passa — se a política deixar escapar, o som
           * toca por mensagem de conversa da qual eu não participo. Por isso
           * a confirmação é explícita: só alerto se a conversa estiver na
           * minha lista (a mesma RPC que alimenta o chat, que já é filtrada
           * por participação).
           */
          if (!(await conversaEhMinha(m.conversa_id))) {
            buscar()
            return
          }
          const conteudo = String(m.conteudo ?? '')
          tocarAlerta()
          notificarNavegador(
            `Nova mensagem — ${m.remetente_nome ?? 'Chat'}`,
            conteudo.length > 90 ? `${conteudo.slice(0, 90)}…` : conteudo,
            m.conversa_id,
          )
          buscar()
        },
      )
      .subscribe()

    // rede de segurança: se o websocket cair, o número se corrige em 30 s
    const t = setInterval(buscar, 30000)
    const aoLer = () => buscar()
    const aoVoltar = () => {
      buscar()
      // voltou para a aba: o título e a notificação já cumpriram o papel
      if (naoLidasRef.current > 0) atualizarAlertaAba(naoLidasRef.current)
    }
    window.addEventListener('chat_read', aoLer)
    window.addEventListener('focus', aoVoltar)
    document.addEventListener('visibilitychange', aoVoltar)

    return () => {
      vivo = false
      clearInterval(t)
      window.removeEventListener('chat_read', aoLer)
      window.removeEventListener('focus', aoVoltar)
      document.removeEventListener('visibilitychange', aoVoltar)
      supabase.removeChannel(canal)
      pararAlertaAba()
    }
  }, [podeVerChat, user?.id])

  /** valor atual do contador para os listeners não lerem estado velho */
  const naoLidasRef = useRef(0)
  naoLidasRef.current = naoLidas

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
  const grupoAtual = acharGrupo(location.pathname)
  const grupoFallback = grupoAtual ? null : grupoPorSegmento(location.pathname)
  const grupoResolvido = grupoAtual ?? grupoFallback
  const parentGroup = grupoResolvido?.title ?? null
  const groupTitle = parentGroup || (segments.length ? prettifySegment(segments[0]) : null)
  const rotaDoGrupo = grupoResolvido ? primeiraRotaDoGrupo(grupoResolvido, hasPermission) : null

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

      {/* VOLTAR — fica ao lado do menu, presente em TODAS as páginas.
          Desabilitado (não escondido) quando não há para onde voltar: escondido
          o layout dançaria a cada navegação, e o botão "sumindo" faz a pessoa
          achar que quebrou. */}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={voltar}
            disabled={!podeVoltar}
            aria-label="Voltar à tela anterior"
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-lg transition-colors',
              podeVoltar
                ? 'text-foreground hover:bg-muted'
                : 'cursor-not-allowed text-muted-foreground/35',
            )}
          >
            <ArrowLeft className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {podeVoltar ? 'Voltar à tela anterior' : 'Nenhuma tela anterior nesta sessão'}
        </TooltipContent>
      </Tooltip>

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
                  {/* O grupo é SEMPRE clicável — inclusive quando já estamos na
                      página mestre dele. Era esse o defeito: com
                      `rotaDoGrupo !== location.pathname`, o clique morria na
                      própria página destino da navegação anterior (29/11/2026).
                      Agora clicar só abre o menu, e a navegação para a página
                      mestre acontece apenas se ainda não estivermos nela. */}
                  <button
                    type="button"
                    title={`Abrir o menu ${groupTitle}`}
                    onClick={() => {
                      // 1. Persiste a preferência: o menu nasce aberto no grupo.
                      try {
                        const bruto = localStorage.getItem('nuvia_sidebar_open_groups')
                        const atual = bruto ? JSON.parse(bruto) : {}
                        localStorage.setItem(
                          'nuvia_sidebar_open_groups',
                          JSON.stringify({ ...atual, [groupTitle as string]: true }),
                        )
                      } catch {
                        /* preferência não persistida — não impede a abertura */
                      }
                      // 2. Abre a gaveta se estiver recolhida (desktop) e
                      //    pede ao menu que expanda o grupo.
                      if (isMobile) setOpenMobile(true)
                      else abrirMenu(true)
                      window.dispatchEvent(
                        new CustomEvent('nuvia:abrir-grupo', {
                          detail: { grupo: groupTitle },
                        }),
                      )
                      // 3. NÃO navega. O pedido é abrir o menu no grupo
                      //    clicado — trocar de tela de surpresa tira o usuário
                      //    do lugar onde ele estava trabalhando (visto em
                      //    29/11/2026 clicando em COMERCIAL a partir de Fluxo
                      //    de Caixa). Quem quer ir para a página mestre usa o
                      //    item do menu.
                    }}
                    className="block max-w-[150px] truncate text-left font-medium uppercase tracking-[0.08em] text-[11px] text-muted-foreground/80 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                  >
                    {groupTitle}
                  </button>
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
                    : /* violet-700 sobre violet-500/10 dá 1,68:1 — o pior contraste
                         do cabeçalho (medido em 07/12/2026). violet-800 sobre o
                         mesmo véu rende 6,4:1 e mantém a identidade roxa. */
                      'border-violet-500/40 bg-violet-500/10 text-violet-800 hover:bg-violet-500/20 dark:text-violet-300',
                  // PISCA enquanto houver mensagem não lida (pedido 27/11/2026).
                  // Só fora da página do chat: dentro dela o próprio chat já
                  // mostra a conversa aberta, e piscar no rosto de quem está
                  // lendo vira ruído.
                  naoLidas > 0 && !noChat && 'chat-pisca-botao border-violet-500',
                )}
                aria-label={`Chat${naoLidas > 0 ? ` — ${naoLidas} não lidas` : ''}`}
              >
                <MessageSquare
                  className={cn(
                    'size-4 shrink-0',
                    // o ícone balança de leve no mesmo ritmo do badge
                    naoLidas > 0 && !noChat && 'chat-pisca-badge',
                  )}
                />
                <span className="hidden sm:inline">Chat</span>
                {naoLidas > 0 && (
                  <span
                    className={cn(
                      'grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-[18px]',
                      // O número é o aviso principal: fica em VERMELHO de
                      // alerta e pulsa, para não se confundir com o violeta
                      // do botão.
                      'chat-pisca-badge bg-red-600 text-white shadow-sm',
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
