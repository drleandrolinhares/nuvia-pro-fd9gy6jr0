import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import {
  chatService,
  type ContatoChat,
  type ConversaChat,
  type MensagemChat,
} from '@/services/chat'
import { armarAudio, tocarAlerta, atualizarAlertaAba, pararAlertaAba } from '@/lib/chat-alerta'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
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
} from 'lucide-react'
import { cn } from '@/lib/utils'

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const dataHora = (iso: string) => {
  const d = new Date(iso)
  const hoje = new Date()
  const mesmoDia = d.toDateString() === hoje.toDateString()
  return mesmoDia
    ? hora(iso)
    : `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora(iso)}`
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
  const fimRef = useRef<HTMLDivElement>(null)
  const ativaRef = useRef<string | null>(null)

  ativaRef.current = ativa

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

  // carga inicial + presença
  useEffect(() => {
    armarAudio()
    let vivo = true
    const iniciar = async () => {
      try {
        const [cs, cts, nl] = await Promise.all([
          chatService.minhasConversas(),
          chatService.contatos(),
          chatService.naoLidas(),
        ])
        if (!vivo) return
        setConversas(cs)
        setContatos(cts)
        setTotalNaoLidas(nl.total)
      } finally {
        if (vivo) setCarregando(false)
      }
    }
    iniciar()
    chatService.ping().catch(() => {})
    const ping = setInterval(() => chatService.ping().catch(() => {}), 60000)
    return () => {
      vivo = false
      clearInterval(ping)
    }
  }, [])

  // auditoria
  useEffect(() => {
    if (modo !== 'auditoria' || !isAdmin) return
    chatService
      .auditoria(apenasAtivos)
      .then(setAuditoria)
      .catch(() => {})
  }, [modo, apenasAtivos, isAdmin])

  // tempo real: mensagens novas em qualquer conversa minha
  useEffect(() => {
    const canal = supabase
      .channel(`chat-v2-${crypto.randomUUID()}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_mensagens' },
        async (payload) => {
          const m = payload.new as any
          if (m.remetente_id === user?.id) {
            if (ativaRef.current === m.conversa_id) {
              const msgs = await chatService.mensagens(m.conversa_id)
              setMensagens(msgs)
            }
            return
          }
          // mensagem de outra pessoa: toca e atualiza
          tocarAlerta()
          if (ativaRef.current === m.conversa_id && !document.hidden) {
            const msgs = await chatService.mensagens(m.conversa_id)
            setMensagens(msgs)
            await chatService.marcarLido(m.conversa_id)
          }
          await recarregarConversas()
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [user?.id, recarregarConversas])

  // badge + título da aba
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

  const contatosFiltrados = useMemo(() => {
    const q = norm(busca)
    return contatos.filter((c) => !q || norm(c.nome).includes(q) || norm(c.setor ?? '').includes(q))
  }, [contatos, busca])

  const conversasFiltradas = useMemo(() => {
    const q = norm(busca)
    return conversas.filter((c) => !q || norm(c.nome).includes(q))
  }, [conversas, busca])

  const conversaAtiva = conversas.find((c) => c.id === ativa)
  const contatoAtivo = contatos.find((c) => norm(c.nome) === norm(conversaAtiva?.nome ?? ''))

  if (carregando) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-background">
      {/* ================= COLUNA ESQUERDA ================= */}
      <aside className="flex w-[330px] shrink-0 flex-col border-r border-border bg-card">
        <div className="border-b border-border p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-foreground">
              <MessageSquare className="size-4" /> Chat
            </h2>
            {isAdmin && (
              <div className="flex rounded-md bg-muted p-0.5">
                <button
                  onClick={() => setModo('minhas')}
                  className={cn(
                    'rounded px-2 py-1 text-[10.5px] font-bold uppercase',
                    modo === 'minhas'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground',
                  )}
                >
                  Minhas
                </button>
                <button
                  onClick={() => setModo('auditoria')}
                  className={cn(
                    'flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-bold uppercase',
                    modo === 'auditoria'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground',
                  )}
                >
                  <ShieldCheck className="size-3" /> Auditoria
                </button>
              </div>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Buscar pessoa ou grupo…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="h-9 pl-8 text-[13px]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {modo === 'minhas' ? (
            <>
              {isAdmin && (
                <div className="p-3 pb-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-dashed text-[12px]"
                    onClick={() => setNovoGrupo(true)}
                  >
                    <Plus className="mr-1.5 size-3.5" /> Novo grupo
                  </Button>
                </div>
              )}

              {/* conversas */}
              {conversasFiltradas.length > 0 && (
                <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Conversas
                </p>
              )}
              {conversasFiltradas.map((c) => (
                <button
                  key={c.id}
                  onClick={() => abrir(c.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors',
                    ativa === c.id ? 'bg-muted' : 'hover:bg-muted/60',
                    c.nao_lidas > 0 && ativa !== c.id && 'bg-amber-500/5',
                  )}
                >
                  <div className="relative shrink-0">
                    <div
                      className={cn(
                        'grid size-9 place-items-center rounded-full text-[11px] font-bold',
                        c.tipo === 'grupo'
                          ? 'bg-slate-700 text-white'
                          : 'bg-muted text-foreground/70',
                      )}
                    >
                      {c.tipo === 'grupo' ? <Users className="size-4" /> : iniciais(c.nome)}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p
                        className={cn(
                          'truncate text-[13px]',
                          c.nao_lidas > 0
                            ? 'font-bold text-foreground'
                            : 'font-medium text-foreground/90',
                        )}
                      >
                        {c.nome}
                      </p>
                      {c.ultima_em && (
                        <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                          {dataHora(c.ultima_em)}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {c.ultima_msg
                        ? `${c.tipo === 'grupo' && c.ultimo_autor ? c.ultimo_autor.split(' ')[0] + ': ' : ''}${c.ultima_msg}`
                        : 'Sem mensagens ainda'}
                    </p>
                  </div>
                  {c.nao_lidas > 0 && (
                    <span className="grid min-w-[20px] shrink-0 place-items-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10.5px] font-extrabold text-white">
                      {c.nao_lidas > 99 ? '99+' : c.nao_lidas}
                    </span>
                  )}
                </button>
              ))}

              {/* contatos */}
              <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Pessoas
              </p>
              {contatosFiltrados.length === 0 && (
                <p className="px-3 py-2 text-[12px] text-muted-foreground">
                  Nenhuma pessoa encontrada.
                </p>
              )}
              {contatosFiltrados.map((c) => (
                <button
                  key={c.id}
                  onClick={() => abrirComContato(c.id)}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-muted/60"
                >
                  <div className="relative shrink-0">
                    <div className="grid size-8 place-items-center rounded-full bg-muted text-[10.5px] font-bold text-foreground/70">
                      {iniciais(c.nome)}
                    </div>
                    <Circle
                      className={cn(
                        'absolute -bottom-0.5 -right-0.5 size-2.5',
                        c.online
                          ? 'fill-emerald-500 text-emerald-500'
                          : 'fill-slate-400 text-slate-400',
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-foreground/90">
                      {c.nome}
                    </p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      {c.cargo || c.setor || (c.online ? 'Online' : 'Offline')}
                    </p>
                  </div>
                </button>
              ))}
            </>
          ) : (
            /* ================= AUDITORIA ================= */
            <>
              <div className="flex items-center justify-between px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Todas as conversas ({auditoria.length})
                </p>
                <button
                  onClick={() => setApenasAtivos((v) => !v)}
                  className="text-[10px] font-semibold text-amber-700 hover:underline"
                >
                  {apenasAtivos ? 'Só com membros ativos' : 'Todas'}
                </button>
              </div>
              {auditoria.map((c) => (
                <button
                  key={c.id}
                  onClick={() => abrir(c.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors',
                    ativa === c.id ? 'bg-muted' : 'hover:bg-muted/60',
                  )}
                >
                  <div className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-foreground/60">
                    {c.tipo === 'grupo' ? (
                      <Users className="size-3.5" />
                    ) : (
                      <MessageSquare className="size-3.5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-foreground/90">
                      {c.nome}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground">
                      {c.total_msgs} msg · {c.membros_ativos} ativo(s)
                      {c.membros_inativos > 0 && ` · ${c.membros_inativos} inativo(s)`}
                    </p>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      </aside>

      {/* ================= ÁREA DA CONVERSA ================= */}
      <section className="flex min-w-0 flex-1 flex-col bg-background">
        {!ativa ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <MessageSquareOff className="size-12 opacity-20" />
            <p className="text-[13px]">Selecione uma pessoa ou grupo para começar</p>
          </div>
        ) : (
          <>
            <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-4 py-2.5">
              <div className="grid size-9 place-items-center rounded-full bg-muted text-[11px] font-bold text-foreground/70">
                {conversaAtiva?.tipo === 'grupo' ? (
                  <Users className="size-4" />
                ) : (
                  iniciais(conversaAtiva?.nome ?? '')
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold text-foreground">
                  {conversaAtiva?.nome}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {conversaAtiva?.tipo === 'grupo'
                    ? `${conversaAtiva.membros} participantes`
                    : contatoAtivo?.online
                      ? 'Online'
                      : 'Offline'}
                  {modo === 'auditoria' && ' · modo auditoria (somente leitura)'}
                </p>
              </div>
              <Badge variant="outline" className="shrink-0 text-[10px] uppercase">
                {conversaAtiva?.tipo === 'grupo' ? 'Grupo' : 'Direta'}
              </Badge>
            </header>

            <div className="flex-1 space-y-1 overflow-y-auto px-4 py-3">
              {mensagens.map((m, i) => {
                const anterior = mensagens[i - 1]
                const mesmoAutor = anterior && anterior.remetente_id === m.remetente_id
                return (
                  <div
                    key={m.id}
                    className={cn('flex flex-col', m.meu ? 'items-end' : 'items-start')}
                  >
                    <div
                      className={cn(
                        'max-w-[72%] rounded-lg px-3 py-2 shadow-sm',
                        m.meu
                          ? 'bg-[#16233a] text-white'
                          : 'border border-border bg-card text-foreground',
                      )}
                    >
                      {/* nome e hora: exigência do Leandro para auditoria */}
                      {!m.meu && !mesmoAutor && (
                        <p className="mb-0.5 text-[10.5px] font-bold uppercase tracking-wide text-amber-700">
                          {m.remetente_nome}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">
                        {m.conteudo}
                      </p>
                      <p
                        className={cn(
                          'mt-1 flex items-center justify-end gap-1 text-[9.5px] tabular-nums',
                          m.meu ? 'text-white/60' : 'text-muted-foreground',
                        )}
                      >
                        {m.remetente_nome.split(' ')[0]} · {dataHora(m.criado_em)}
                        {m.meu && <Check className="size-3" />}
                      </p>
                    </div>
                  </div>
                )
              })}
              {mensagens.length === 0 && (
                <p className="py-10 text-center text-[12.5px] text-muted-foreground">
                  Nenhuma mensagem ainda. Diga olá 👋
                </p>
              )}
              <div ref={fimRef} />
            </div>

            {modo === 'auditoria' ? (
              <div className="border-t border-border bg-muted/40 px-4 py-3 text-center text-[11.5px] font-medium text-muted-foreground">
                Modo auditoria — as mensagens são registro permanente e não podem ser apagadas.
              </div>
            ) : (
              <div className="flex shrink-0 items-end gap-2 border-t border-border bg-card p-3">
                <textarea
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      enviar()
                    }
                  }}
                  rows={1}
                  placeholder="Escreva uma mensagem… (Enter envia, Shift+Enter quebra linha)"
                  className="max-h-32 min-h-[38px] flex-1 resize-none rounded-md border border-border bg-background px-3 py-2 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  onClick={enviar}
                  disabled={!texto.trim() || enviando}
                  className="h-[38px] shrink-0 bg-[#16233a] text-[#f0cf6a] hover:bg-[#1e2f4c]"
                >
                  {enviando ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ================= NOVO GRUPO ================= */}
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
            <Input
              placeholder="Nome do grupo"
              value={nomeGrupo}
              onChange={(e) => setNomeGrupo(e.target.value)}
              className="mb-3"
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
