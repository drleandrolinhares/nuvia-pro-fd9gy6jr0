import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import {
  chatService,
  type ContatoChat,
  type ConversaChat,
  type MensagemChat,
  type UsuarioOnline,
} from '@/services/chat'
import {
  armarAudio,
  tocarAlerta,
  atualizarAlertaAba,
  pararAlertaAba,
  notificarNavegador,
  estadoNotificacao,
  observarPermissao,
  type EstadoNotificacao,
} from '@/lib/chat-alerta'
import { AvisoNotificacao, SinoNotificacao } from '@/components/chat/AvisoNotificacao'
import { Button } from '@/components/ui/button'
import {
  Hash,
  MessageSquare,
  MessageSquareOff,
  Search,
  Send,
  Plus,
  Users,
  ShieldCheck,
  Loader2,
  X,
  Check,
  Circle,
  ChevronDown,
  Smile,
  Archive,
  ArchiveRestore,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const dataHora = (iso: string) => {
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date(hoje)
  ontem.setDate(hoje.getDate() - 1)
  if (d.toDateString() === hoje.toDateString()) return hora(iso)
  if (d.toDateString() === ontem.toDateString()) return `Ontem ${hora(iso)}`
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora(iso)}`
}

const rotuloDia = (iso: string) => {
  const d = new Date(iso)
  const hoje = new Date()
  const ontem = new Date(hoje)
  ontem.setDate(hoje.getDate() - 1)
  if (d.toDateString() === hoje.toDateString()) return 'Hoje'
  if (d.toDateString() === ontem.toDateString()) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
}

const iniciais = (nome: string) =>
  nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()

const norm = (t: unknown) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/**
 * ============ COR POR PESSOA (reescrito em 26/11/2026) ============
 *
 * HISTÓRICO DO ERRO — leia antes de mexer:
 *
 * 1) A versão anterior derivava a cor do nome por HASH (`h % 8`). Com os 11
 *    nomes da equipe isso gerava só 5 cores: Dr. Leandro, Eduarda, Grasiella e
 *    Ana Clara caíam TODAS em teal, e Samara/Joice/Stephani em rose. Na tela
 *    parecia "tudo da mesma cor" — e era.
 * 2) Pior: esta base tem `amber` REMAPEADO para ouro (`tailwind.config.ts`
 *    sobrepõe âmbar com goldScale). Então `text-amber-700` não é âmbar, é
 *    `hsl(28 76% 29%)`, um MARROM. Era esse o "meio marrom" que o nome do
 *    Leandro exibia enquanto o avatar saía teal.
 *
 * SOLUÇÃO: a cor é ATRIBUÍDA (coluna `usuarios.cor_chat`, índice 0..13), não
 * sorteada por hash — 14 cores para 11 pessoas, sem colisão, estável entre
 * recarregamentos. E as cores são escritas em HSL LITERAL (style inline), fora
 * da escala do Tailwind: assim nenhum remapeamento futuro muda a cor de
 * ninguém, e avatar, nome, faixa e fundo saem sempre iguais.
 *
 * O tom `ink` é o texto (contraste ≥ 4.5:1 no branco); `solid` é o
 * preenchimento do avatar; `soft` é o fundo claríssimo da linha.
 */
type Cor = { ink: string; solid: string; soft: string }

const PALETA: Cor[] = [
  // 0 rosa
  { ink: '#be123c', solid: '#e11d48', soft: '#fff1f4' },
  // 1 laranja (é a cor do Leandro — ninguém mais usa)
  { ink: '#c2410c', solid: '#c2410c', soft: '#fff5ee' },
  // 2 âmbar de verdade — NÃO é o `amber` do Tailwind, que aqui é ouro/marrom
  { ink: '#a16207', solid: '#b45309', soft: '#fffaeb' },
  // 3 verde-lima
  { ink: '#4d7c0f', solid: '#4d7c0f', soft: '#f7fee7' },
  // 4 esmeralda
  { ink: '#047857', solid: '#047857', soft: '#ecfdf5' },
  // 5 teal
  { ink: '#0f766e', solid: '#0f766e', soft: '#f0fdfa' },
  // 6 ciano
  { ink: '#0e7490', solid: '#0e7490', soft: '#ecfeff' },
  // 7 azul-céu
  { ink: '#0369a1', solid: '#0369a1', soft: '#f0f9ff' },
  // 8 azul
  { ink: '#1d4ed8', solid: '#2563eb', soft: '#eff6ff' },
  // 9 índigo
  { ink: '#4338ca', solid: '#4f46e5', soft: '#eef2ff' },
  // 10 violeta
  { ink: '#6d28d9', solid: '#7c3aed', soft: '#f5f3ff' },
  // 11 roxo
  { ink: '#a21caf', solid: '#c026d3', soft: '#fdf4ff' },
  // 12 rosa-escuro
  { ink: '#9d174d', solid: '#db2777', soft: '#fdf2f8' },
  // 13 oliva
  { ink: '#3f6212', solid: '#4d7c0f', soft: '#fbfde8' },
]

/* Os `solid` acima foram escurecidos até TODOS passarem 4.5:1 com as iniciais
   brancas por cima. Antes, laranja (3.56:1) e âmbar (3.19:1) reprovavam — as
   letras do avatar ficavam lavadas justamente nas duas cores mais usadas. */

/** cor pelo índice atribuído no banco (0..13) */
const corPorIndice = (i: number | null | undefined): Cor => {
  const n = Number.isFinite(Number(i)) ? Math.abs(Number(i)) : 0
  return PALETA[n % PALETA.length]
}

/** fallback só para registro antigo que não traga `cor` */
const hashNome = (nome: string) => {
  let h = 0
  for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) % 997
  return h % PALETA.length
}

/** cor de um autor: usa o índice do banco; sem ele, cai no hash do nome */
const corDoAutor = (cor: number | null | undefined, nome?: string): Cor => {
  if (cor !== null && cor !== undefined && Number.isFinite(Number(cor))) {
    return corPorIndice(cor)
  }
  return PALETA[hashNome(nome ?? '')]
}

/**
 * ============ DUAS REGRAS, UMA POR TIPO DE CONVERSA (26/11/2026) ============
 *
 * Decisão do Leandro, depois de 4 tentativas minhas errando o alvo:
 *
 * - CONVERSA INDIVIDUAL: só duas cores. A dele (laranja) e UMA para todo o
 *   resto. "O que me interessa é o contraste dentro de uma conversa e não a
 *   comparação entre conversas" — com 7 cores diferentes na mesma conversa o
 *   olho tinha de reaprender a paleta a cada linha; com 2, ele separa meu
 *   envio do envio do outro de relance.
 * - CONVERSA EM GRUPO: aí sim cor POR PESSOA, porque é o único jeito de saber
 *   quem falou quando há 4, 5 pessoas na mesma conversa.
 *
 * Eu e "os outros" foram escolhidos em MATIZES OPOSTOS (17° x 263°), porque o
 * que separa duas cores não é o brilho e sim a distância no círculo cromático:
 * laranja×âmbar (o erro anterior) ficam a ΔE 30 e parecem a mesma cor;
 * laranja×violeta ficam a ΔE 132. Os dois fundos também foram separados
 * (ΔE 15,7) — antes eram indistinguíveis (ΔE 1,03).
 */
/* `solid` = `ink` de propósito: no esboço aprovado o avatar e o nome ficam na
   MESMA cor exata. Se o avatar usasse o tom de preenchimento da paleta, ele
   sairia um degrau mais claro que o nome e voltaria a "parecer outra cor". */
const MINHA_COR: Cor = { ink: '#c2410c', solid: '#c2410c', soft: '#fff5ee' }
const OUTROS_COR: Cor = { ink: '#6d28d9', solid: '#6d28d9', soft: '#ece7fd' }

/** avatar: fundo na cor cheia, iniciais brancas */
const estiloAvatar = (c: Cor) => ({ background: c.solid, color: '#ffffff' })
/** nome: a cor em tom de texto, legível no branco */
const estiloTinta = (c: Cor) => ({ color: c.ink })
/** a linha inteira: faixa à esquerda + fundo claríssimo do mesmo matiz */
const estiloLinha = (c: Cor) => ({ borderLeftColor: c.ink, background: c.soft })

/**
 * ============ EMOJIS (26/11/2026) ============
 *
 * O ícone de carinha já existia no compositor, mas era DECORAÇÃO: não era
 * botão e não abria nada — o pessoal digitava emoji pelo teclado do celular e
 * no desktop ficava sem opção.
 *
 * A lista é CURADA (não são as 1.800 do Unicode): o que a recepção usa no dia
 * a dia — confirmação, agradecimento, urgência, clínica, agenda. Uma lista
 * curta se acha em segundos; a completa exige rolar e procurar.
 *
 * Emoji NÃO precisa de tratamento especial no banco: a coluna é `text` sem
 * limite de bytes, o `btrim` do `fn_chat_enviar` não toca em multibyte e o
 * Postgres devolve o par surrogate intacto. Testado com 😀🙏✅👍🏽 e com
 * família (👨‍👩‍👧, que é uma sequência com ZWJ).
 */
const EMOJI_CATS: { nome: string; icone: string; lista: string[] }[] = [
  {
    nome: 'Reações',
    icone: '😀',
    lista: [
      '😀',
      '😃',
      '😄',
      '😁',
      '😊',
      '🙂',
      '😉',
      '😍',
      '🤩',
      '😎',
      '🤔',
      '😕',
      '😮',
      '😲',
      '😴',
      '😅',
      '😂',
      '🤣',
      '😢',
      '😭',
      '😡',
      '😤',
      '🙄',
      '😬',
      '🤗',
      '🤭',
      '🤫',
      '🥳',
      '🥺',
      '😷',
    ],
  },
  {
    nome: 'Gestos',
    icone: '👍',
    lista: [
      '👍',
      '👎',
      '👏',
      '🙌',
      '🙏',
      '🤝',
      '✌️',
      '👌',
      '🤙',
      '👋',
      '💪',
      '🫶',
      '☝️',
      '✋',
      '🖖',
      '🤞',
      '🫡',
      '👀',
      '🧠',
      '💅',
    ],
  },
  {
    nome: 'Status',
    icone: '✅',
    lista: [
      '✅',
      '✔️',
      '❌',
      '⚠️',
      '❗',
      '❓',
      '💯',
      '🔴',
      '🟡',
      '🟢',
      '🔵',
      '⏰',
      '⏳',
      '📌',
      '📍',
      '🔔',
      '🔕',
      '⭐',
      '✨',
      '🔥',
      '❤️',
      '💙',
      '💚',
      '💛',
      '🧡',
      '🖤',
      '💜',
      '🤍',
      '💔',
      '💫',
    ],
  },
  {
    nome: 'Trabalho',
    icone: '📅',
    lista: [
      '📅',
      '📆',
      '🗓️',
      '📋',
      '📝',
      '✏️',
      '📎',
      '📁',
      '📂',
      '💼',
      '🖥️',
      '💻',
      '⌨️',
      '🖨️',
      '📞',
      '☎️',
      '📱',
      '📧',
      '✉️',
      '🔗',
      '📊',
      '📈',
      '📉',
      '🧾',
      '💰',
      '💳',
      '🏦',
      '📢',
      '📣',
      '⚙️',
    ],
  },
  {
    nome: 'Clínica',
    icone: '🦷',
    lista: [
      '🦷',
      '🩺',
      '💊',
      '💉',
      '🏥',
      '🩹',
      '🧑‍⚕️',
      '👨‍⚕️',
      '👩‍⚕️',
      '🪥',
      '🧼',
      '🧴',
      '🩻',
      '🫀',
      '🧬',
      '🔬',
      '🧪',
      '🌡️',
      '💤',
      '🛏️',
      '🚑',
      '♿',
      '🧊',
      '🫁',
    ],
  },
  {
    nome: 'Dia a dia',
    icone: '☕',
    lista: [
      '☕',
      '🍵',
      '🥤',
      '💧',
      '🍰',
      '🍕',
      '🍎',
      '🥗',
      '🍪',
      '🍫',
      '☀️',
      '🌤️',
      '🌧️',
      '🌙',
      '🎉',
      '🎊',
      '🎁',
      '💡',
      '🚀',
      '⏱️',
      '🔒',
      '🔓',
      '🛠️',
      '🏠',
      '🚗',
      '🌟',
      '🫂',
      '💐',
    ],
  },
]

export default function Chat() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const isAdmin = profile?.role === 'admin'

  const [modo, setModo] = useState<'minhas' | 'auditoria'>('minhas')
  const [conversas, setConversas] = useState<ConversaChat[]>([])
  const [contatos, setContatos] = useState<ContatoChat[]>([])
  const [auditoria, setAuditoria] = useState<any[]>([])
  const [apenasAtivos, setApenasAtivos] = useState(true)
  const [ativa, setAtiva] = useState<string | null>(null)
  const [mensagens, setMensagens] = useState<MensagemChat[]>([])
  const [texto, setTexto] = useState('')
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [novoGrupo, setNovoGrupo] = useState(false)
  const [nomeGrupo, setNomeGrupo] = useState('')
  const [membros, setMembros] = useState<string[]>([])
  const [totalNaoLidas, setTotalNaoLidas] = useState(0)
  const [estadoNotif, setEstadoNotif] = useState<EstadoNotificacao>('padrao')
  const [avisoDispensado, setAvisoDispensado] = useState(
    () => localStorage.getItem('chat_aviso_notif_dispensado') === '1',
  )
  const [mostraContatos, setMostraContatos] = useState(false)
  const [mostraArquivadas, setMostraArquivadas] = useState(false)
  /** coluna ONLINE: fica aberta por padrão — o Leandro quer ver de relance
   *  quem está usando o sistema, para educar a equipe. */
  const [mostraOnline, setMostraOnline] = useState(true)
  const [mostraOffline, setMostraOffline] = useState(true)
  const [usuariosOnline, setUsuariosOnline] = useState<UsuarioOnline[]>([])
  /** seletor de emojis: aberto/fechado e qual aba está ativa */
  const [emojiAberto, setEmojiAberto] = useState(false)
  const [emojiAba, setEmojiAba] = useState(0)
  const fimRef = useRef<HTMLDivElement>(null)
  /** precisamos do textarea para inserir o emoji ONDE ESTÁ O CURSOR,
   *  e não sempre no fim — senão quem volta no meio do texto perde o lugar. */
  const textoRef = useRef<HTMLTextAreaElement>(null)
  const emojiBoxRef = useRef<HTMLDivElement>(null)
  /** última mensagem já tratada por conversa: evita aviso duplicado
   *  quando o websocket e a rede de segurança veem a mesma mensagem */
  const ultimoVistoRef = useRef<Record<string, string>>({})
  const ativaRef = useRef<string | null>(null)
  const conversasRef = useRef<ConversaChat[]>([])

  ativaRef.current = ativa
  conversasRef.current = conversas

  const recarregarConversas = useCallback(async () => {
    try {
      const [cs, nl] = await Promise.all([chatService.minhasConversas(), chatService.naoLidas()])
      setConversas(cs)
      setTotalNaoLidas(nl.total)
    } catch (e: any) {
      toast({ title: 'Erro ao carregar', description: e.message, variant: 'destructive' })
    }
  }, [toast])

  const abrir = useCallback(
    async (id: string) => {
      setAtiva(id)
      try {
        const msgs = await chatService.mensagens(id)
        setMensagens(msgs)
        await chatService.marcarLido(id)
        await recarregarConversas()
      } catch (e: any) {
        toast({ title: 'Erro', description: e.message, variant: 'destructive' })
      }
    },
    [recarregarConversas, toast],
  )

  useEffect(() => {
    armarAudio()
    setEstadoNotif(estadoNotificacao())
    // acompanha a permissão ao vivo: quando a pessoa libera no cadeado, o
    // aviso some sozinho, sem precisar clicar em "verificar"
    const pararObservacao = observarPermissao(setEstadoNotif)
    let vivo = true
    const iniciar = async () => {
      try {
        const [cs, cts, nl, on] = await Promise.all([
          chatService.minhasConversas(),
          chatService.contatos(),
          chatService.naoLidas(),
          chatService.usuariosOnline().catch(() => [] as UsuarioOnline[]),
        ])
        if (!vivo) return
        setConversas(cs)
        setContatos(cts)
        setTotalNaoLidas(nl.total)
        setUsuariosOnline(on)
      } finally {
        if (vivo) setCarregando(false)
      }
    }
    iniciar()
    chatService.ping().catch(() => {})
    const ping = setInterval(() => chatService.ping().catch(() => {}), 60000)
    // presença da equipe: a lista de online é recarregada junto com o ping,
    // senão a pessoa sai do sistema e continua verde na tela até dar F5.
    const presenca = setInterval(() => {
      chatService
        .usuariosOnline()
        .then((on) => vivo && setUsuariosOnline(on))
        .catch(() => {})
    }, 60000)
    return () => {
      vivo = false
      clearInterval(ping)
      clearInterval(presenca)
      pararObservacao()
    }
  }, [])

  useEffect(() => {
    if (modo !== 'auditoria' || !isAdmin) return
    chatService
      .auditoria(apenasAtivos)
      .then(setAuditoria)
      .catch(() => {})
  }, [modo, apenasAtivos, isAdmin])

  /**
   * TEMPO REAL
   *
   * Causa raiz encontrada em 25/11/2026: a publicação `supabase_realtime`
   * estava VAZIA e as tabelas do chat não tinham política de SELECT, então
   * o navegador jamais recebeu um evento. A mensagem só aparecia quando a
   * pessoa abria a conversa — daí o "delay".
   *
   * Correção no banco: tabelas publicadas + política de leitura.
   * Correção aqui, para valer em VÁRIAS ABAS e nunca depender de um único
   * websocket: evento em tempo real + uma rede de segurança que consulta o
   * banco a cada 3 s. Se o websocket cair, a mensagem chega em no máximo 3 s.
   */
  useEffect(() => {
    if (!user?.id) return

    const tratarNovaMensagem = async (m: any) => {
      if (!m?.conversa_id) return
      // DEDUPE: o websocket e a rede de segurança podem ver a mesma
      // mensagem; guardando a data tratada, o aviso toca uma vez só.
      const anterior = ultimoVistoRef.current[m.conversa_id]
      if (anterior && anterior >= m.criado_em) return
      ultimoVistoRef.current[m.conversa_id] = m.criado_em
      const minha = m.remetente_id === user.id

      // remetente: apenas atualiza a própria tela
      if (minha) {
        if (ativaRef.current === m.conversa_id) {
          const msgs = await chatService.mensagens(m.conversa_id)
          setMensagens(msgs)
        }
        await recarregarConversas()
        return
      }

      const vendo = ativaRef.current === m.conversa_id && !document.hidden

      // 1) som + título: qualquer aba dá o sinal (o sistema todo avisa)
      tocarAlerta()
      const conv = conversasRef.current.find((c) => c.id === m.conversa_id)
      const titulo = conv?.tipo === 'grupo' ? conv.nome : m.remetente_nome || 'Nova mensagem'
      const corpo = conv?.tipo === 'grupo' ? `${m.remetente_nome}: ${m.conteudo}` : m.conteudo

      // 2) notificação do sistema: só quando a pessoa NÃO está vendo a conversa
      if (!vendo) notificarNavegador(titulo, corpo, m.conversa_id)

      // 3) atualiza a lista IMEDIATAMENTE com o que chegou, sem esperar
      //    a ida ao banco — o contador e o negrito aparecem no ato.
      setConversas((prev) => {
        const idx = prev.findIndex((c) => c.id === m.conversa_id)
        if (idx === -1) return prev
        const copia = [...prev]
        const c = copia[idx]
        copia[idx] = {
          ...c,
          ultima_msg: m.conteudo,
          ultima_em: m.criado_em,
          ultimo_autor: m.remetente_nome,
          nao_lidas: vendo ? 0 : (c.nao_lidas ?? 0) + 1,
        }
        return copia
      })

      // 4) conversa aberta e visível: entra na hora e já marca como lida
      if (vendo) {
        setMensagens((prev) =>
          prev.some((x) => x.id === m.id)
            ? prev
            : [
                ...prev,
                {
                  id: m.id,
                  conteudo: m.conteudo,
                  remetente_id: m.remetente_id,
                  remetente_nome: m.remetente_nome,
                  // O evento do Realtime traz a LINHA da tabela, sem a cor.
                  // Buscar aqui evita a mensagem nascer com a cor errada e só
                  // se corrigir quando a conversa fosse reaberta.
                  cor: corDeRemetente(m.remetente_id, m.remetente_nome),
                  criado_em: m.criado_em,
                  meu: false,
                },
              ],
        )
        await chatService.marcarLido(m.conversa_id)
      }

      // 5) confirma com o banco (nome da conversa, ordem, total do menu)
      await recarregarConversas()
    }

    const canal = supabase
      .channel(`chat-v2-${crypto.randomUUID()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_mensagens' },
        (payload) => {
          tratarNovaMensagem(payload.new)
        },
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // não deixa a pessoa no escuro: a rede de segurança assume
          console.warn('[chat] realtime indisponível, usando verificação periódica')
        }
      })

    /**
     * REDE DE SEGURANÇA — o que faz funcionar de verdade com várias abas.
     * A cada 3 s compara a última mensagem conhecida por conversa com a do
     * banco. Qualquer coisa que o websocket tenha perdido aparece em <=3 s.
     */
    const verificar = async () => {
      try {
        const cs = await chatService.minhasConversas()
        for (const c of cs) {
          if (!c.ultima_em) continue
          const tratada = ultimoVistoRef.current[c.id]
          // só age no que o websocket NÃO tratou — evita aviso duplicado
          if (tratada && tratada >= c.ultima_em) continue
          const primeiraVez = tratada === undefined
          ultimoVistoRef.current[c.id] = c.ultima_em
          if (primeiraVez) continue

          const vendo = ativaRef.current === c.id && !document.hidden
          if (vendo) {
            const msgs = await chatService.mensagens(c.id)
            setMensagens(msgs)
            await chatService.marcarLido(c.id)
          } else if (c.ultimo_autor !== user.nome) {
            // o websocket não entregou: aqui é a garantia de que a pessoa
            // fica sabendo mesmo assim (som + notificação do sistema)
            tocarAlerta()
            notificarNavegador(
              c.tipo === 'grupo' ? c.nome : c.ultimo_autor || 'Nova mensagem',
              c.ultima_msg || '',
              c.id,
            )
          }
        }
        setConversas(cs)
        const nl = await chatService.naoLidas()
        setTotalNaoLidas(nl.total)
        atualizarAlertaAba(nl.total)
      } catch {
        /* rede instável: tenta de novo no próximo ciclo */
      }
    }

    const timer = setInterval(verificar, 3000)
    // primeira carga já preenche a referência, sem tocar alerta
    verificar()

    const abrirPorNotificacao = (ev: any) => {
      const id = ev?.detail?.conversaId
      if (id) abrir(id)
    }
    window.addEventListener('abrir_conversa', abrirPorNotificacao)

    // quando a aba volta a ficar visível, sincroniza na hora (sem esperar 3 s)
    const aoVoltar = () => {
      if (!document.hidden) verificar()
    }
    document.addEventListener('visibilitychange', aoVoltar)

    return () => {
      supabase.removeChannel(canal)
      clearInterval(timer)
      window.removeEventListener('abrir_conversa', abrirPorNotificacao)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [user?.id, user?.nome, recarregarConversas, abrir])

  useEffect(() => {
    atualizarAlertaAba(totalNaoLidas)
    window.dispatchEvent(new CustomEvent('chat_read'))
  }, [totalNaoLidas])

  useEffect(() => {
    const aoFocar = () => {
      pararAlertaAba()
      if (ativaRef.current)
        chatService
          .marcarLido(ativaRef.current)
          .then(recarregarConversas)
          .catch(() => {})
    }
    window.addEventListener('focus', aoFocar)
    document.addEventListener('visibilitychange', aoFocar)
    return () => {
      window.removeEventListener('focus', aoFocar)
      document.removeEventListener('visibilitychange', aoFocar)
    }
  }, [recarregarConversas])

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens])

  /**
   * Insere o emoji NA POSIÇÃO DO CURSOR e devolve o foco ao campo.
   *
   * Detalhes que parecem pequenos mas decidem se a pessoa usa ou não:
   * - usar `selectionStart/selectionEnd` (e não concatenar no fim) para quem
   *   voltou no meio da frase não ter o texto embaralhado;
   * - reposicionar o cursor DEPOIS do emoji, senão o próximo caractere digitado
   *   entra antes dele;
   * - devolver o foco ao textarea, senão o teclado fecha no celular e a pessoa
   *   precisa tocar de novo a cada emoji.
   */
  /* fecha o seletor ao clicar fora dele ou ao apertar Escape — sem isso o
     painel fica aberto por cima do chat e não há como fechá-lo a não ser
     clicando na carinha de novo. */
  useEffect(() => {
    if (!emojiAberto) return
    const foraDoPainel = (alvo: EventTarget | null) => {
      const el = emojiBoxRef.current
      return !!el && !!alvo && !el.contains(alvo as Node)
    }
    const aoClicar = (ev: MouseEvent) => {
      // o próprio botão da carinha controla a abertura: não fechamos por ele,
      // senão ele fecharia e reabriria no mesmo clique.
      if ((ev.target as HTMLElement)?.closest?.('[data-emoji-toggle]')) return
      if (foraDoPainel(ev.target)) setEmojiAberto(false)
    }
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setEmojiAberto(false)
    }
    document.addEventListener('mousedown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('mousedown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [emojiAberto])

  const inserirEmoji = (emoji: string) => {
    const el = textoRef.current
    if (!el) {
      setTexto((t) => t + emoji)
      return
    }
    const ini = el.selectionStart ?? texto.length
    const fim = el.selectionEnd ?? ini
    const novo = texto.slice(0, ini) + emoji + texto.slice(fim)
    setTexto(novo)
    // o valor só existe no DOM depois do render; por isso o requestAnimationFrame
    requestAnimationFrame(() => {
      const pos = ini + emoji.length
      el.focus()
      el.setSelectionRange(pos, pos)
    })
  }

  const enviar = async () => {
    const t = texto.trim()
    if (!t || !ativa || enviando) return
    setEnviando(true)
    try {
      await chatService.enviar(ativa, t)
      setTexto('')
      const msgs = await chatService.mensagens(ativa)
      setMensagens(msgs)
      await recarregarConversas()
    } catch (e: any) {
      toast({ title: 'Não foi possível enviar', description: e.message, variant: 'destructive' })
    } finally {
      setEnviando(false)
    }
  }

  const abrirComContato = async (contatoId: string) => {
    try {
      const id = await chatService.abrirDireta(contatoId)
      await recarregarConversas()
      await abrir(id)
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const criarGrupo = async () => {
    if (!nomeGrupo.trim() || membros.length === 0) return
    try {
      const id = await chatService.criarGrupo(nomeGrupo.trim(), membros)
      setNovoGrupo(false)
      setNomeGrupo('')
      setMembros([])
      await recarregarConversas()
      await abrir(id)
      toast({ title: 'Grupo criado' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  /**
   * DOIS GRUPOS, NUNCA MISTURADOS (26/11/2026).
   * `online` = presentes agora. `offline` = todo o resto (inclui quem nunca
   * entrou). Separar aqui, no dado, evita a linha "online" aparecer no meio
   * dos ausentes por causa de um filtro de CSS.
   */
  /**
   * EU NÃO ENTRO NA LISTA (26/11/2026): "eu não converso comigo mesmo".
   * A RPC devolve todos (inclusive eu) porque a contagem "X de N online" fica
   * correta assim; é aqui, na renderização das pessoas, que eu saio.
   */
  const semEu = useMemo(() => usuariosOnline.filter((u) => !u.eu), [usuariosOnline])

  const { online, offline } = useMemo(
    () => ({
      online: semEu.filter((u) => u.online),
      offline: semEu.filter((u) => !u.online),
    }),
    [semEu],
  )

  /**
   * índice de cor a partir do id/nome — para quando a mensagem chega por
   * websocket, que entrega a linha da tabela sem o campo calculado `cor`.
   *
   * Vai num REF de propósito: o efeito do Realtime tem deps `[]` e, se lesse o
   * estado direto, guardaria a lista VAZIA do primeiro render e toda mensagem
   * ao vivo cairia no fallback por hash (voltando a colidir cores).
   */
  const mapaCorRef = useRef<Map<string, number>>(new Map())
  mapaCorRef.current = useMemo(() => {
    const m = new Map<string, number>()
    for (const u of usuariosOnline) if (u.cor != null) m.set(u.id, u.cor)
    for (const c of contatos) if (c.cor != null && !m.has(c.id)) m.set(c.id, c.cor)
    return m
  }, [usuariosOnline, contatos])

  const corDeRemetente = useCallback(
    (id: string | null | undefined, nome: string | null | undefined) =>
      (id ? mapaCorRef.current.get(id) : undefined) ?? hashNome(nome ?? ''),
    [],
  )

  const contatosFiltrados = useMemo(() => {
    const q = norm(busca)
    return contatos.filter((c) => !q || norm(c.nome).includes(q) || norm(c.setor ?? '').includes(q))
  }, [contatos, busca])

  // separa ativas de arquivadas (arquivar não apaga nada: só esconde da lista)
  const { conversasAtivas, arquivadas } = useMemo(() => {
    const q = norm(busca)
    const filtradas = conversas.filter((c) => !q || norm(c.nome).includes(q))
    return {
      conversasAtivas: filtradas.filter((c) => !c.arquivada),
      arquivadas: filtradas.filter((c) => c.arquivada),
    }
  }, [conversas, busca])

  const arquivarConversa = async (id: string, arquivar: boolean) => {
    try {
      await chatService.arquivar(id, arquivar)
      setConversas((prev) => prev.map((c) => (c.id === id ? { ...c, arquivada: arquivar } : c)))
      toast({
        title: arquivar ? 'Conversa arquivada' : 'Conversa restaurada',
        description: arquivar
          ? 'Ela sai da lista principal. O histórico continua guardado.'
          : 'Ela voltou para a lista principal.',
      })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const conversaAtiva = conversas.find((c) => c.id === ativa)
  const contatoAtivo = contatos.find((c) => norm(c.nome) === norm(conversaAtiva?.nome ?? ''))

  /** mensagens agrupadas por dia, com separador (padrão Slack) */
  const porDia = useMemo(() => {
    const grupos: { dia: string; itens: MensagemChat[] }[] = []
    mensagens.forEach((m) => {
      const d = new Date(m.criado_em).toDateString()
      const ultimo = grupos[grupos.length - 1]
      if (ultimo && new Date(ultimo.itens[0].criado_em).toDateString() === d) {
        ultimo.itens.push(m)
      } else {
        grupos.push({ dia: rotuloDia(m.criado_em), itens: [m] })
      }
    })
    return grupos
  }, [mensagens])

  if (carregando) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // depois de dispensado, não volta a cada recarga: só o sino fica
  const mostrarAviso =
    !avisoDispensado && estadoNotif !== 'concedida' && estadoNotif !== 'indisponivel'

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden bg-background">
      {mostrarAviso && (
        <AvisoNotificacao
          estado={estadoNotif}
          onMudou={(e) => {
            setEstadoNotif(e)
            if (e === 'concedida') {
              toast({
                title: 'Notificações ativas',
                description: 'Você será avisado mesmo em outra tela.',
              })
            }
          }}
          onDispensar={() => {
            setAvisoDispensado(true)
            localStorage.setItem('chat_aviso_notif_dispensado', '1')
          }}
        />
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* ====== BARRA LATERAL (Slack: workspace + canais + pessoas) ====== */}
        <aside className="flex w-[300px] shrink-0 flex-col border-r border-border bg-[#16233a]">
          {/* cabeçalho do workspace */}
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-white">Nuvia Odontologia</p>
              <p className="flex items-center gap-1.5 text-[10.5px] text-white/50">
                <Circle className="size-2 fill-emerald-400 text-emerald-400" />
                {semEu.filter((u) => u.online).length} de {semEu.length} online
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <SinoNotificacao estado={estadoNotif} />
              {isAdmin && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7 text-white/70 hover:bg-white/10 hover:text-white"
                  onClick={() => setNovoGrupo(true)}
                  title="Novo grupo"
                >
                  <Plus className="size-4" />
                </Button>
              )}
            </div>
          </div>

          {/* alternância minhas / auditoria */}
          {isAdmin && (
            <div className="flex gap-1 border-b border-white/10 px-2 py-1.5">
              <button
                onClick={() => setModo('minhas')}
                className={cn(
                  'flex-1 rounded px-2 py-1 text-[10.5px] font-bold uppercase tracking-wide transition-colors',
                  modo === 'minhas'
                    ? 'bg-white/15 text-white'
                    : 'text-white/50 hover:text-white/80',
                )}
              >
                Conversas
              </button>
              <button
                onClick={() => setModo('auditoria')}
                className={cn(
                  'flex flex-1 items-center justify-center gap-1 rounded px-2 py-1 text-[10.5px] font-bold uppercase tracking-wide transition-colors',
                  modo === 'auditoria'
                    ? 'bg-amber-500/25 text-amber-300'
                    : 'text-white/50 hover:text-white/80',
                )}
              >
                <ShieldCheck className="size-3" /> Auditoria
              </button>
            </div>
          )}

          {/* busca */}
          <div className="px-2 py-2">
            <div className="relative">
              <Search className="absolute left-2 top-1.5 size-3.5 text-white/40" />
              <input
                placeholder="Buscar…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="h-7 w-full rounded border border-white/10 bg-white/5 pl-7 pr-2 text-[12px] text-white placeholder:text-white/35 focus:border-white/25 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pb-2">
            {modo === 'minhas' ? (
              <>
                {/* ====== ONLINE (primeira coluna, 26/11/2026) ======
                    Pedido do Leandro: ver de relance QUEM está usando o chat,
                    para educar a equipe. Fica no topo, sempre visível e nunca
                    colapsada — se ficasse escondida não servia para cobrar uso.
                    Quem está online vem por primeiro, com bolinha verde; os
                    demais abaixo, apagados, com a hora do último acesso. */}
                <button
                  onClick={() => setMostraOnline((v) => !v)}
                  className="mt-1 flex w-full items-center gap-1 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 hover:text-emerald-200"
                >
                  <ChevronDown
                    className={cn('size-3 transition-transform', !mostraOnline && '-rotate-90')}
                  />
                  Online ({online.length}/{semEu.length})
                </button>
                {mostraOnline && (
                  <div className="mb-1">
                    {usuariosOnline.length === 0 && (
                      <p className="px-3 py-1 text-[11px] text-[#8496ad]">Carregando…</p>
                    )}
                    {online.length === 0 && usuariosOnline.length > 0 && (
                      <p className="px-3 py-1 text-[11px] text-[#8496ad]">Ninguém online agora.</p>
                    )}
                    {online.map((u) => (
                      <div
                        key={u.id}
                        role="button"
                        tabIndex={u.eu ? -1 : 0}
                        onClick={() => !u.eu && abrirComContato(u.id)}
                        onKeyDown={(e) => e.key === 'Enter' && !u.eu && abrirComContato(u.id)}
                        title={u.eu ? `${u.nome} — você` : `${u.nome} — online agora`}
                        className="flex w-full cursor-pointer items-center gap-2 px-3 py-[5px] text-left transition-colors hover:bg-[#22354f]"
                      >
                        <span className="relative shrink-0">
                          <span
                            className="grid size-5 place-items-center rounded text-[8.5px] font-bold"
                            style={estiloAvatar(OUTROS_COR)}
                          >
                            {iniciais(u.nome)}
                          </span>
                          {/* bolinha de presença colada no avatar */}
                          <span
                            className={cn(
                              'absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border border-[#16233a]',
                              u.online ? 'bg-emerald-400' : 'bg-[#6b7f99]',
                            )}
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block truncate text-[12px]',
                              u.online ? 'font-bold text-[#ffffff]' : 'font-medium text-[#c9d6e6]',
                            )}
                          >
                            {u.nome}
                            {u.eu && (
                              <span className="ml-1 text-[9.5px] font-semibold text-[#8496ad]">
                                (você)
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[9.5px] text-[#8496ad]">
                            {u.cargo || u.setor || 'online agora'}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* ====== OFFLINE — grupo separado (26/11/2026) ======
                    Pedido do Leandro: online num grupo e quem NÃO está online
                    em outro. Aqui só entram os ausentes, apagados, com a hora
                    do último acesso — é a lista de quem precisa ser cobrado. */}
                {usuariosOnline.length > 0 && (
                  <>
                    <button
                      onClick={() => setMostraOffline((v) => !v)}
                      className="mt-1 flex w-full items-center gap-1 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8496ad] hover:text-[#c9d6e6]"
                    >
                      <ChevronDown
                        className={cn(
                          'size-3 transition-transform',
                          !mostraOffline && '-rotate-90',
                        )}
                      />
                      Offline ({offline.length})
                    </button>
                    {mostraOffline && (
                      <div className="mb-1">
                        {offline.length === 0 && (
                          <p className="px-3 py-1 text-[11px] text-[#8496ad]">
                            Todos da equipe estão online.
                          </p>
                        )}
                        {offline.map((u) => (
                          <div
                            key={u.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => abrirComContato(u.id)}
                            onKeyDown={(e) => e.key === 'Enter' && abrirComContato(u.id)}
                            title={
                              u.online_em
                                ? `${u.nome} — último acesso ${dataHora(u.online_em)}`
                                : `${u.nome} — nunca acessou o chat`
                            }
                            className="flex w-full cursor-pointer items-center gap-2 px-3 py-[5px] text-left opacity-60 transition-all hover:bg-[#22354f] hover:opacity-100"
                          >
                            <span className="relative shrink-0">
                              <span
                                className="grid size-5 place-items-center rounded text-[8.5px] font-bold"
                                style={estiloAvatar(OUTROS_COR)}
                              >
                                {iniciais(u.nome)}
                              </span>
                              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border border-[#16233a] bg-[#6b7f99]" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12px] font-medium text-[#c9d6e6]">
                                {u.nome}
                              </span>
                              <span className="block truncate text-[9.5px] text-[#8496ad]">
                                {u.online_em ? 'offline' : 'nunca acessou o chat'}
                              </span>
                            </span>
                            <span className="shrink-0 text-[9px] text-[#6b7f99]">
                              {u.online_em ? dataHora(u.online_em) : '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* CANAIS / CONVERSAS */}
                <p className="px-3 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-[#8496ad]">
                  Conversas ({conversasAtivas.length})
                </p>
                {conversasAtivas.length === 0 && (
                  <p className="px-3 py-1.5 text-[11.5px] text-[#8496ad]">
                    {busca ? 'Nada encontrado.' : 'Nenhuma conversa ainda.'}
                  </p>
                )}
                {conversasAtivas.map((c) => (
                  <div
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => abrir(c.id)}
                    onKeyDown={(e) => e.key === 'Enter' && abrir(c.id)}
                    className={cn(
                      'group flex w-full cursor-pointer items-center gap-2 px-3 py-[7px] text-left transition-colors',
                      ativa === c.id
                        ? 'bg-[#2b4166] shadow-[inset_3px_0_0_0_#d4af37]'
                        : c.nao_lidas > 0
                          ? 'bg-[#1e2f47] shadow-[inset_3px_0_0_0_#ef4444] hover:bg-[#243a57]'
                          : 'hover:bg-[#22354f]',
                    )}
                  >
                    {c.tipo === 'grupo' ? (
                      <Hash className="size-4 shrink-0 text-[#9fb0c7]" />
                    ) : (
                      <span
                        className="grid size-5 shrink-0 place-items-center rounded text-[8.5px] font-bold"
                        style={estiloAvatar(OUTROS_COR)}
                      >
                        {iniciais(c.nome)}
                      </span>
                    )}
                    {/* Nome piscando enquanto houver mensagem nova — como o Skype */}
                    <span
                      className={cn(
                        'min-w-0 flex-1 truncate text-[12.5px]',
                        c.nao_lidas > 0
                          ? 'chat-piscando font-bold text-[#ffffff]'
                          : 'font-medium text-[#dbe4f0]',
                      )}
                    >
                      {c.nome}
                    </span>
                    {c.nao_lidas > 0 ? (
                      <span className="grid min-w-[20px] shrink-0 place-items-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10.5px] font-extrabold leading-none text-[#ffffff] shadow-sm">
                        {c.nao_lidas > 99 ? '99+' : c.nao_lidas}
                      </span>
                    ) : (
                      c.ultima_em && (
                        <span className="shrink-0 text-[9.5px] tabular-nums text-[#8496ad]">
                          {dataHora(c.ultima_em)}
                        </span>
                      )
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        arquivarConversa(c.id, true)
                      }}
                      title="Arquivar conversa"
                      className="hidden shrink-0 rounded p-0.5 text-[#9fb0c7] hover:bg-[#2b4166] hover:text-[#ffffff] group-hover:block"
                    >
                      <Archive className="size-3.5" />
                    </button>
                  </div>
                ))}

                {/* ARQUIVADAS */}
                {arquivadas.length > 0 && (
                  <>
                    <button
                      onClick={() => setMostraArquivadas((v) => !v)}
                      className="mt-2 flex w-full items-center gap-1 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8496ad] hover:text-[#c9d6e6]"
                    >
                      <ChevronDown
                        className={cn(
                          'size-3 transition-transform',
                          !mostraArquivadas && '-rotate-90',
                        )}
                      />
                      Arquivadas ({arquivadas.length})
                    </button>
                    {mostraArquivadas &&
                      arquivadas.map((c) => (
                        <div
                          key={c.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => abrir(c.id)}
                          onKeyDown={(e) => e.key === 'Enter' && abrir(c.id)}
                          className={cn(
                            'group flex w-full cursor-pointer items-center gap-2 px-3 py-[6px] opacity-60 transition-opacity hover:opacity-100',
                            ativa === c.id ? 'bg-[#2b4166]' : 'hover:bg-[#22354f]',
                          )}
                        >
                          {c.tipo === 'grupo' ? (
                            <Hash className="size-4 shrink-0 text-[#9fb0c7]" />
                          ) : (
                            <span
                              className="grid size-5 place-items-center rounded text-[8.5px] font-bold"
                              style={estiloAvatar(OUTROS_COR)}
                            >
                              {iniciais(c.nome)}
                            </span>
                          )}{' '}
                          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#c9d6e6]">
                            {c.nome}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              arquivarConversa(c.id, false)
                            }}
                            title="Desarquivar"
                            className="hidden shrink-0 rounded p-0.5 text-[#9fb0c7] hover:bg-[#2b4166] hover:text-[#ffffff] group-hover:block"
                          >
                            <ArchiveRestore className="size-3.5" />
                          </button>
                        </div>
                      ))}
                  </>
                )}

                {/* CONTATOS — ocultos, aparecem na busca */}
                <button
                  onClick={() => setMostraContatos((v) => !v)}
                  className="mt-2 flex w-full items-center gap-1 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#8496ad] hover:text-[#c9d6e6]"
                >
                  <ChevronDown
                    className={cn('size-3 transition-transform', !mostraContatos && '-rotate-90')}
                  />
                  Contatos ({contatosFiltrados.length})
                </button>
                {/* na busca, os contatos aparecem sozinhos */}
                {(mostraContatos || busca.trim() !== '') &&
                  contatosFiltrados.map((c) => (
                    <div
                      key={c.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => abrirComContato(c.id)}
                      onKeyDown={(e) => e.key === 'Enter' && abrirComContato(c.id)}
                      className="flex w-full cursor-pointer items-center gap-2 px-3 py-[6px] text-left transition-colors hover:bg-[#22354f]"
                    >
                      <span className="relative shrink-0">
                        <span
                          className="grid size-5 place-items-center rounded text-[8.5px] font-bold"
                          style={estiloAvatar(OUTROS_COR)}
                        >
                          {iniciais(c.nome)}
                        </span>
                        <Circle
                          className={cn(
                            'absolute -bottom-0.5 -right-0.5 size-2',
                            c.online
                              ? 'fill-emerald-400 text-emerald-400'
                              : 'fill-[#6b7f99] text-[#6b7f99]',
                          )}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-[#dbe4f0]">
                          {c.nome}
                        </span>
                        <span className="block truncate text-[10px] text-[#8496ad]">
                          {c.cargo || c.setor || (c.online ? 'Online' : 'Offline')}
                        </span>
                      </span>
                    </div>
                  ))}
              </>
            ) : (
              <>
                <div className="flex items-center justify-between px-3 py-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                    Todas ({auditoria.length})
                  </p>
                  <button
                    onClick={() => setApenasAtivos((v) => !v)}
                    className="text-[10px] font-semibold text-amber-300 hover:underline"
                  >
                    {apenasAtivos ? 'só ativos' : 'todas'}
                  </button>
                </div>
                {auditoria.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => abrir(c.id)}
                    className={cn(
                      'flex w-full items-start gap-2 px-3 py-[7px] text-left transition-colors',
                      ativa === c.id ? 'bg-white/15' : 'hover:bg-white/8',
                    )}
                  >
                    {c.tipo === 'grupo' ? (
                      <Hash className="mt-0.5 size-4 shrink-0 text-white/50" />
                    ) : (
                      <MessageSquare className="mt-0.5 size-4 shrink-0 text-white/50" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-white/80">{c.nome}</span>
                      <span className="block text-[10px] text-white/40">
                        {c.total_msgs} msg · {c.membros_ativos} ativo(s)
                        {c.membros_inativos > 0 ? ` · ${c.membros_inativos} inativo(s)` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        </aside>

        {/* ====== ÁREA PRINCIPAL ====== */}
        <section className="flex min-w-0 flex-1 flex-col bg-background">
          {!ativa ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
              <MessageSquareOff className="size-12 opacity-20" />
              <p className="text-[13px]">Escolha uma pessoa ou grupo na lista à esquerda</p>
              <p className="max-w-sm text-center text-[11.5px] opacity-70">
                As mensagens ficam registradas para sempre — o histórico do que foi combinado não se
                perde.
              </p>
            </div>
          ) : (
            <>
              {/* cabeçalho do canal */}
              <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2.5">
                {conversaAtiva?.tipo === 'grupo' ? (
                  <Hash className="size-5 shrink-0 text-muted-foreground" />
                ) : (
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-md text-[11px] font-bold"
                    style={estiloAvatar(OUTROS_COR)}
                  >
                    {iniciais(conversaAtiva?.nome ?? '')}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  {/* Cabeçalho segue a MESMA regra da conversa: no individual o
                      interlocutor é "os outros" (violeta), no grupo vale a cor
                      da pessoa. Avatar e nome saem da mesma fonte. */}
                  <p
                    className="truncate text-[14px] font-bold"
                    style={estiloTinta(
                      conversaAtiva?.tipo === 'grupo'
                        ? corDoAutor(conversaAtiva?.cor, conversaAtiva?.nome)
                        : OUTROS_COR,
                    )}
                  >
                    {conversaAtiva?.nome}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {conversaAtiva?.tipo === 'grupo'
                      ? `${conversaAtiva.membros} participantes`
                      : contatoAtivo?.online
                        ? 'Online agora'
                        : 'Offline'}
                    {modo === 'auditoria' && ' · auditoria (somente leitura)'}
                  </p>
                </div>
              </header>

              {/* mensagens */}
              <div className="flex-1 overflow-y-auto px-5 py-3">
                {porDia.map((g) => (
                  <div key={g.dia}>
                    {/* separador de dia, padrão Slack */}
                    <div className="my-3 flex items-center gap-3">
                      <div className="h-px flex-1 bg-border" />
                      <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {g.dia}
                      </span>
                      <div className="h-px flex-1 bg-border" />
                    </div>

                    {g.itens.map((m, i) => {
                      const anterior = g.itens[i - 1]
                      const mesmoAutor =
                        anterior &&
                        anterior.remetente_id === m.remetente_id &&
                        new Date(m.criado_em).getTime() - new Date(anterior.criado_em).getTime() <
                          300000

                      /**
                       * A LINHA INTEIRA NA COR DO AUTOR (26/11/2026).
                       *
                       * Antes só o nome recebia cor e, por colisão de hash, metade
                       * da equipe caía no mesmo teal — na tela "tudo parecia da
                       * mesma cor" e não dava para separar um envio do outro.
                       * Agora a linha carrega a cor em quatro lugares ao mesmo
                       * tempo: faixa à esquerda, fundo claríssimo, avatar e nome.
                       * Tudo vem do MESMO índice (`m.cor`, gravado em
                       * usuarios.cor_chat), então nunca divergem entre si.
                       */
                      /* em GRUPO cada pessoa tem a própria cor (senão não se
                         sabe quem falou); em conversa individual só existem
                         duas: a minha e a do outro. */
                      const cor =
                        conversaAtiva?.tipo === 'grupo'
                          ? corDoAutor(m.cor, m.remetente_nome)
                          : m.meu
                            ? MINHA_COR
                            : OUTROS_COR
                      return (
                        <div
                          key={m.id}
                          className={cn(
                            'group flex gap-2.5 border-l-[3px] pl-2.5 pr-2',
                            mesmoAutor ? 'py-0.5' : 'pt-2 pb-0.5',
                          )}
                          style={estiloLinha(cor)}
                        >
                          <div className="w-8 shrink-0">
                            {!mesmoAutor && (
                              <span
                                className="grid size-8 place-items-center rounded-md text-[10px] font-bold"
                                style={estiloAvatar(cor)}
                              >
                                {iniciais(m.remetente_nome)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            {!mesmoAutor && (
                              <p className="mb-0.5 flex flex-wrap items-baseline gap-1.5">
                                <span className="text-[12.5px] font-bold" style={estiloTinta(cor)}>
                                  {m.remetente_nome}
                                  {m.meu && (
                                    <span className="ml-1 text-[10px] font-semibold text-muted-foreground">
                                      (você)
                                    </span>
                                  )}
                                </span>
                                <span className="text-[10px] tabular-nums text-muted-foreground">
                                  {hora(m.criado_em)}
                                </span>
                              </p>
                            )}
                            {/* o texto segue escuro — é o mais legível; a cor
                                fica na faixa, no fundo, no avatar e no nome */}
                            <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground/90">
                              {m.conteudo}
                            </p>
                          </div>
                          {/* hora aparece ao passar o mouse (padrão Slack) */}
                          {mesmoAutor && (
                            <span className="mt-0.5 shrink-0 text-[9.5px] tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                              {hora(m.criado_em)}
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ))}
                {mensagens.length === 0 && (
                  <div className="py-14 text-center">
                    <p className="text-[13px] font-semibold text-foreground">
                      Comece a conversa com {conversaAtiva?.nome}
                    </p>
                    <p className="mt-1 text-[11.5px] text-muted-foreground">
                      Tudo o que for combinado aqui fica registrado.
                    </p>
                  </div>
                )}
                <div ref={fimRef} />
              </div>

              {/* compositor */}
              {modo === 'auditoria' ? (
                <div className="border-t border-border bg-muted/40 px-4 py-3 text-center text-[11.5px] font-medium text-muted-foreground">
                  Modo auditoria — as mensagens são registro permanente e não podem ser apagadas.
                </div>
              ) : (
                <div className="relative shrink-0 border-t border-border bg-card p-3">
                  {/* ===== SELETOR DE EMOJIS =====
                      Abre ACIMA do campo (para não empurrar as mensagens) e
                      fecha ao clicar fora. A grade é de 10 por linha porque o
                      painel fica estreito e 10 cabe sem quebrar no mobile. */}
                  {emojiAberto && (
                    <div
                      ref={emojiBoxRef}
                      className="absolute bottom-full right-3 z-30 mb-2 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-card shadow-xl"
                    >
                      {/* abas por categoria */}
                      <div className="flex items-center gap-0.5 border-b border-border px-1.5 py-1.5">
                        {EMOJI_CATS.map((cat, i) => (
                          <button
                            key={cat.nome}
                            type="button"
                            title={cat.nome}
                            onClick={() => setEmojiAba(i)}
                            className={cn(
                              'grid size-7 shrink-0 place-items-center rounded text-[14px] leading-none transition-colors',
                              emojiAba === i
                                ? 'bg-secondary/25 ring-1 ring-border'
                                : 'hover:bg-muted',
                            )}
                          >
                            {cat.icone}
                          </button>
                        ))}
                        <span className="ml-auto truncate pl-1 pr-1.5 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                          {EMOJI_CATS[emojiAba]?.nome}
                        </span>
                      </div>
                      {/* grade de emojis */}
                      <div className="grid max-h-56 grid-cols-10 gap-0.5 overflow-y-auto p-1.5">
                        {EMOJI_CATS[emojiAba]?.lista.map((e) => (
                          <button
                            key={e}
                            type="button"
                            title={e}
                            onClick={() => inserirEmoji(e)}
                            className="grid size-7 place-items-center rounded text-[17px] leading-none transition-colors hover:bg-secondary/25 active:scale-95"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-end gap-2 rounded-lg border border-border bg-background px-3 py-2 focus-within:border-foreground/30">
                    <textarea
                      ref={textoRef}
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          enviar()
                        }
                      }}
                      rows={1}
                      placeholder={`Mensagem para ${conversaAtiva?.nome ?? ''}…`}
                      className="max-h-32 min-h-[26px] flex-1 resize-none bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
                    />
                    <button
                      type="button"
                      title="Emojis"
                      aria-label="Inserir emoji"
                      data-emoji-toggle
                      onClick={() => setEmojiAberto((v) => !v)}
                      className={cn(
                        'mb-0.5 grid size-6 shrink-0 place-items-center rounded transition-colors',
                        emojiAberto
                          ? 'bg-secondary/20 text-foreground'
                          : 'text-muted-foreground/60 hover:bg-secondary/10 hover:text-foreground',
                      )}
                    >
                      <Smile className="size-4" />
                    </button>
                    <Button
                      onClick={enviar}
                      disabled={!texto.trim() || enviando}
                      size="icon"
                      className="size-7 shrink-0 bg-[#16233a] text-[#f0cf6a] hover:bg-[#1e2f4c]"
                    >
                      {enviando ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                    </Button>
                  </div>
                  <p className="mt-1 px-1 text-[9.5px] text-muted-foreground">
                    Enter envia · Shift+Enter quebra linha · mensagens não podem ser apagadas
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* ====== NOVO GRUPO ====== */}
      {novoGrupo && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-foreground">Novo grupo</h3>
              <Button
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => setNovoGrupo(false)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <input
              placeholder="Nome do grupo (ex.: Recepção, Financeiro)"
              value={nomeGrupo}
              onChange={(e) => setNomeGrupo(e.target.value)}
              className="mb-3 h-9 w-full rounded-md border border-border bg-background px-3 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
              Participantes ({membros.length})
            </p>
            <div className="mb-3 max-h-56 space-y-0.5 overflow-y-auto rounded-md border border-border p-1.5">
              {contatos.map((c) => {
                const sel = membros.includes(c.id)
                return (
                  <button
                    key={c.id}
                    onClick={() =>
                      setMembros((prev) => (sel ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                    }
                    className={cn(
                      'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px]',
                      sel ? 'bg-muted font-semibold' : 'hover:bg-muted/60',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-4 place-items-center rounded border',
                        sel ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-border',
                      )}
                    >
                      {sel && <Check className="size-3" />}
                    </span>
                    <span className="truncate">{c.nome}</span>
                  </button>
                )
              })}
            </div>
            <Button
              className="w-full bg-[#16233a] text-[#f0cf6a] hover:bg-[#1e2f4c]"
              onClick={criarGrupo}
              disabled={!nomeGrupo.trim() || membros.length === 0}
            >
              Criar grupo
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
