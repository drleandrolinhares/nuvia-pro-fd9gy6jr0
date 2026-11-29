import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, startOfMonth, endOfMonth, subMonths, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  AlertCircle,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  Loader2,
  Search,
  Target,
  TrendingUp,
  User,
} from 'lucide-react'

import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CompromissoComercialModal } from '@/components/comercial/funil/compromisso-comercial-modal'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'

/**
 * OPORTUNIDADES DE VENDAS (pedido do LEANDRO, 29/11/2026)
 * ──────────────────────────────────────────────────────────────────────
 * Toda avaliação que NÃO virou venda fica aqui. É o "balcão aberto" do
 * comercial: o que foi avaliado, quanto custa e em que pé está.
 *
 * Regras que vieram do pedido:
 *  1. Agrupa as oportunidades de TODOS os períodos, mas abre mostrando o
 *     MÊS CORRENTE. Os outros meses são alcançáveis por filtro — antes o
 *     filtro existia só no código e o usuário não conseguia pedir outro mês.
 *  2. Cada linha tem o botão de AGENDA, espelho do botão da Agenda da CRC:
 *     abre o mesmo CompromissoComercialModal, já com o paciente escolhido,
 *     para registrar a ação combinada com o paciente.
 *  3. Mede o avaliador de verdade: fechamentos ÷ avaliações. Ganhar mais
 *     dinheiro com menos avaliação é melhor performance — e isso agora
 *     aparece no card de cada um.
 */

const brl = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
const num = (v: number, d = 0) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v)
const pct = (v: number, d = 0) => `${num(v, d)}%`
const dataBR = (d?: string | null) => {
  if (!d) return '—'
  const [y, m, day] = d.substring(0, 10).split('-')
  return `${day}/${m}/${y}`
}

/** Status que significam "ainda dá para vender". */
const ABERTOS = ['avaliacao_realizada', 'em_negociacao', 'follow_up', 'adiado']

type Linha = {
  id: string
  paciente_id: string | null
  paciente_nome: string
  data_avaliacao: string | null
  valor_orcamento: number
  temperatura_lead: string | null
  status: string | null
  proxima_data_contato: string | null
  dentista: string
  dentista_id: string | null
  origem: string | null
}

type Avaliador = {
  id: string | null
  nome: string
  avaliacoes: number
  vendas: number
  valor: number
}

export function OportunidadesDeVendas({ mesReferencia }: { mesReferencia: string }) {
  const { toast } = useToast()

  const [carregando, setCarregando] = useState(true)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [avaliadores, setAvaliadores] = useState<Avaliador[]>([])

  /** Filtros pedidos: o mês corrente abre por padrão; os outros por escolha. */
  const [periodo, setPeriodo] = useState<string>(mesReferencia)
  const [busca, setBusca] = useState('')
  const [filtroAvaliador, setFiltroAvaliador] = useState('todos')
  const [filtroTemperatura, setFiltroTemperatura] = useState('todas')
  const [filtroStatus, setFiltroStatus] = useState('todos')

  /** Modal de agenda — MESMO componente da Agenda da CRC. */
  const [agendaAberta, setAgendaAberta] = useState(false)
  const [pacienteDaAcao, setPacienteDaAcao] = useState<{ id?: string; nome?: string } | null>(null)

  const meses = useMemo(
    () =>
      Array.from({ length: 18 }).map((_, i) => {
        const d = subMonths(new Date(), i)
        return {
          value: format(d, 'yyyy-MM'),
          label: format(d, 'MMMM yyyy', { locale: ptBR }).toUpperCase(),
        }
      }),
    [],
  )

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const hoje = new Date()
      let inicio: Date
      let fim: Date

      if (periodo === 'todas') {
        inicio = new Date(2000, 0, 1)
        fim = new Date(2100, 0, 1)
      } else if (/^\d{4}-\d{2}$/.test(periodo)) {
        const [a, m] = periodo.split('-').map(Number)
        const base = new Date(a, m - 1, 1)
        inicio = startOfMonth(base)
        fim = endOfMonth(base)
      } else {
        inicio = startOfMonth(hoje)
        fim = endOfMonth(hoje)
      }

      const di = format(inicio, 'yyyy-MM-dd')
      const df = format(fim, 'yyyy-MM-dd')

      /**
       * Oportunidade = avaliação que não fechou. A data que importa é a da
       * AVALIAÇÃO (é quando o paciente veio). Quando ela não existe, cai na
       * data de criação — senão o registro some da lista sem ninguém saber.
       */
      const { data, error } = await supabase
        .from('avaliacoes')
        .select(
          `id, paciente_id, data_avaliacao, criado_em, valor_orcamento, status,
           temperatura_lead, proxima_data_contato, dentista_avaliador_id,
           dentistas_avaliadores (id, nome), pacientes (id, nome), origem_id`,
        )
        .in('status', ABERTOS)
        .or(`data_avaliacao.gte.${di},and(data_avaliacao.is.null,criado_em.gte.${di})`)
        .or(`data_avaliacao.lte.${df},and(data_avaliacao.is.null,criado_em.lte.${df})`)
        .order('data_avaliacao', { ascending: false, nullsFirst: false })
        .limit(5000)

      if (error) throw error

      // Resolve o nome da origem (a FK não vem no join para manter a query leve)
      const { data: origens } = await supabase.from('funil_origens').select('id, nome')
      const nomeOrigem = new Map((origens ?? []).map((o: any) => [o.id, o.nome]))

      const lista: Linha[] = ((data ?? []) as any[]).map((a) => ({
        id: a.id,
        paciente_id: a.paciente_id ?? null,
        paciente_nome: a.pacientes?.nome ?? 'Sem nome',
        data_avaliacao: a.data_avaliacao ?? (a.criado_em ? a.criado_em.slice(0, 10) : null),
        valor_orcamento: Number(a.valor_orcamento ?? 0),
        temperatura_lead: a.temperatura_lead ?? null,
        status: a.status ?? null,
        proxima_data_contato: a.proxima_data_contato ?? null,
        dentista: a.dentistas_avaliadores?.nome ?? 'Sem avaliador',
        dentista_id: a.dentista_avaliador_id ?? null,
        origem: a.origem_id ? (nomeOrigem.get(a.origem_id) ?? null) : null,
      }))

      setLinhas(lista)

      /**
       * Performance do avaliador = fechamentos ÷ avaliações do MESMO período.
       * As avaliações vêm de `avaliacoes` (todas, inclusive as que viraram
       * venda); os fechamentos, de `vendas_confirmadas` no mesmo intervalo.
       */
      const { data: todasAval } = await supabase
        .from('avaliacoes')
        .select('id, dentista_avaliador_id, dentistas_avaliadores(nome)')
        .or(`data_avaliacao.gte.${di},and(data_avaliacao.is.null,criado_em.gte.${di})`)
        .or(`data_avaliacao.lte.${df},and(data_avaliacao.is.null,criado_em.lte.${df})`)
        .limit(10000)

      const { data: vendas } = await supabase
        .from('vendas_confirmadas')
        .select('id, valor_tratamento, dentista_avaliador, dentistas_avaliadores(nome)')
        .gte('data_fechamento', di)
        .lte('data_fechamento', df)
        .limit(10000)

      const mapa = new Map<string, Avaliador>()
      const chave = (id: string | null, nome: string) => id ?? `nome:${nome}`

      for (const a of (todasAval ?? []) as any[]) {
        const id = a.dentista_avaliador_id ?? null
        const nome = a.dentistas_avaliadores?.nome ?? 'Sem avaliador'
        const k = chave(id, nome)
        if (!mapa.has(k)) mapa.set(k, { id, nome, avaliacoes: 0, vendas: 0, valor: 0 })
        mapa.get(k)!.avaliacoes += 1
      }

      for (const v of (vendas ?? []) as any[]) {
        const id = v.dentista_avaliador ?? null
        const nome = v.dentistas_avaliadores?.nome ?? 'Sem avaliador'
        const k = chave(id, nome)
        if (!mapa.has(k)) mapa.set(k, { id, nome, avaliacoes: 0, vendas: 0, valor: 0 })
        const item = mapa.get(k)!
        item.vendas += 1
        item.valor += Number(v.valor_tratamento ?? 0)
      }

      setAvaliadores(
        [...mapa.values()].sort((a, b) => {
          // "Conversão direta" e afins vão para o fim: não são avaliador.
          const relevante = (n: string) => (/convers|direta|sem avaliador/i.test(n) ? 1 : 0)
          const dr = relevante(a.nome) - relevante(b.nome)
          if (dr !== 0) return dr
          return b.valor - a.valor
        }),
      )
    } catch (e: any) {
      toast({
        title: 'Não foi possível carregar as oportunidades',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }, [periodo, toast])

  useEffect(() => {
    carregar()
  }, [carregar])

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return linhas.filter((l) => {
      if (termo && !l.paciente_nome.toLowerCase().includes(termo)) return false
      if (filtroAvaliador !== 'todos' && (l.dentista_id ?? 'sem') !== filtroAvaliador) return false
      if (filtroTemperatura !== 'todas' && (l.temperatura_lead ?? '') !== filtroTemperatura)
        return false
      if (filtroStatus !== 'todos' && (l.status ?? '') !== filtroStatus) return false
      return true
    })
  }, [linhas, busca, filtroAvaliador, filtroTemperatura, filtroStatus])

  const totalValor = filtradas.reduce((s, l) => s + l.valor_orcamento, 0)
  const totalGeral = linhas.reduce((s, l) => s + l.valor_orcamento, 0)
  const semContato = linhas.filter((l) => !l.proxima_data_contato).length

  const opcoesAvaliador = useMemo(() => {
    const m = new Map<string, string>()
    for (const a of avaliadores) if (a.id) m.set(a.id, a.nome)
    for (const l of linhas) if (l.dentista_id) m.set(l.dentista_id, l.dentista)
    return [...m.entries()].map(([id, nome]) => ({ id, nome }))
  }, [avaliadores, linhas])

  /** Espelho do botão da Agenda da CRC: abre o MESMO modal de compromisso. */
  const abrirAgenda = (l?: Linha) => {
    setPacienteDaAcao(l ? { id: l.paciente_id ?? undefined, nome: l.paciente_nome } : null)
    setAgendaAberta(true)
  }

  return (
    <div className="space-y-4">
      {/* ── CARD DE PERFORMANCE POR AVALIADOR ──────────────────────────
          Além de fechamentos e valor, mostra ticket médio, nº de avaliações
          e conversão. É o que permite comparar avaliadores de verdade:
          ganhar mais dinheiro com MENOS avaliação é melhor performance. */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {avaliadores.length === 0 && !carregando && (
          <div className="col-span-full rounded-xl border border-border bg-muted/40 px-4 py-6 text-center text-[12px] text-muted-foreground">
            Nenhuma avaliação registrada neste período.
          </div>
        )}
        {avaliadores.map((a) => {
          const ticket = a.vendas > 0 ? a.valor / a.vendas : 0
          const conversao = a.avaliacoes > 0 ? (a.vendas / a.avaliacoes) * 100 : 0
          const direto = /convers|direta|sem avaliador/i.test(a.nome)
          const cor = direto ? 'bg-success' : a.avaliacoes === 0 ? 'bg-primary' : 'bg-info'
          return (
            <div
              key={a.id ?? a.nome}
              className={cn(cor, 'sobre-escuro rounded-xl px-3.5 py-3 text-white shadow-card')}
            >
              <p className="truncate text-[9.5px] font-bold uppercase leading-tight tracking-[0.07em] opacity-90">
                {a.nome}
              </p>
              <p className="mt-1 text-[21px] font-extrabold leading-none tabular-nums">
                {brl(a.valor)}
              </p>
              <p className="mt-0.5 text-[10.5px] font-semibold opacity-90">
                {a.vendas} {a.vendas === 1 ? 'venda' : 'vendas'}
              </p>
              <div className="mt-2 space-y-0.5 border-t border-white/25 pt-1.5 text-[10px] tabular-nums opacity-95">
                <div className="flex justify-between gap-2">
                  <span className="opacity-85">Ticket médio</span>
                  <span className="font-bold">{brl(ticket)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="opacity-85">Avaliações</span>
                  <span className="font-bold">{num(a.avaliacoes)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="opacity-85">Conversão</span>
                  <span className="font-bold">{pct(conversao)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── FILTROS ─────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Buscar paciente..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="h-9 pl-8 text-[12px]"
            />
          </div>

          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="h-9 text-[12px]">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todos os períodos</SelectItem>
              {meses.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filtroAvaliador} onValueChange={setFiltroAvaliador}>
            <SelectTrigger className="h-9 text-[12px]">
              <SelectValue placeholder="Avaliador" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os avaliadores</SelectItem>
              <SelectItem value="sem">Sem avaliador</SelectItem>
              {opcoesAvaliador.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filtroTemperatura} onValueChange={setFiltroTemperatura}>
            <SelectTrigger className="h-9 text-[12px]">
              <SelectValue placeholder="Temperatura" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as temperaturas</SelectItem>
              <SelectItem value="quente">Quente</SelectItem>
              <SelectItem value="morno">Morno</SelectItem>
              <SelectItem value="frio">Frio</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="h-9 text-[12px]">
              <SelectValue placeholder="Situação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas as situações</SelectItem>
              <SelectItem value="avaliacao_realizada">Avaliação realizada</SelectItem>
              <SelectItem value="em_negociacao">Em negociação</SelectItem>
              <SelectItem value="follow_up">Follow-up</SelectItem>
              <SelectItem value="adiado">Adiado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-2 text-[11px]">
          <span className="font-semibold text-foreground">
            {filtradas.length} {filtradas.length === 1 ? 'oportunidade' : 'oportunidades'}
          </span>
          <span className="text-muted-foreground">
            em aberto <strong className="text-foreground">{brl(totalValor)}</strong>
          </span>
          <span className="text-muted-foreground">
            total no período <strong className="text-foreground">{brl(totalGeral)}</strong>
          </span>
          {semContato > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">
              <AlertCircle className="size-3" />
              {semContato} sem próximo contato marcado
            </span>
          )}
          <Button size="sm" className="ml-auto h-8" onClick={() => abrirAgenda()}>
            <CalendarCheck className="mr-1.5 size-3.5" />
            Nova ação na agenda
          </Button>
        </div>
      </div>

      {/* ── LISTA ───────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Paciente
                </th>
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Avaliação
                </th>
                <th className="px-3 py-2 text-right font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Orçamento
                </th>
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Avaliador
                </th>
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Temp.
                </th>
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Situação
                </th>
                <th className="px-3 py-2 font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Próx. contato
                </th>
                <th className="px-3 py-2 text-right font-bold uppercase tracking-wide text-[9.5px] text-muted-foreground">
                  Agenda
                </th>
              </tr>
            </thead>
            <tbody>
              {carregando && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center">
                    <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                  </td>
                </tr>
              )}

              {!carregando && filtradas.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-muted-foreground">
                    Nenhuma oportunidade neste filtro.
                    {periodo !== 'todas' && (
                      <button
                        type="button"
                        onClick={() => setPeriodo('todas')}
                        className="ml-1 font-semibold text-foreground underline underline-offset-2"
                      >
                        Ver todos os períodos
                      </button>
                    )}
                  </td>
                </tr>
              )}

              {!carregando &&
                filtradas.map((l) => (
                  <tr
                    key={l.id}
                    className="border-b border-border/60 last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-3 py-2 font-semibold text-foreground">{l.paciente_nome}</td>
                    <td className="px-3 py-2 tabular-nums text-muted-foreground">
                      {dataBR(l.data_avaliacao)}
                    </td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums text-foreground">
                      {brl(l.valor_orcamento)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{l.dentista}</td>
                    <td className="px-3 py-2">
                      {l.temperatura_lead ? (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase',
                            l.temperatura_lead === 'quente' && 'bg-destructive/15 text-destructive',
                            l.temperatura_lead === 'morno' && 'bg-secondary/25 text-gold-ink',
                            l.temperatura_lead === 'frio' && 'bg-info/15 text-info',
                          )}
                        >
                          {l.temperatura_lead}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-muted-foreground">
                      {(l.status ?? '').replace(/_/g, ' ')}
                    </td>
                    <td className="px-3 py-2 tabular-nums">
                      {l.proxima_data_contato ? (
                        <span className="font-semibold text-foreground">
                          {dataBR(l.proxima_data_contato)}
                        </span>
                      ) : (
                        <span className="text-destructive/80">sem data</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[10.5px]"
                        onClick={() => abrirAgenda(l)}
                        title="Agendar ação comercial para este paciente"
                      >
                        <CalendarDays className="mr-1 size-3" />
                        Agenda
                      </Button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MESMO modal da Agenda da CRC — nenhuma regra duplicada. */}
      {agendaAberta && (
        <CompromissoComercialModal
          isOpen={agendaAberta}
          onClose={() => {
            setAgendaAberta(false)
            setPacienteDaAcao(null)
          }}
          onSave={() => {
            setAgendaAberta(false)
            setPacienteDaAcao(null)
            carregar()
          }}
          evento={null}
          pacienteInicial={pacienteDaAcao}
        />
      )}
    </div>
  )
}
