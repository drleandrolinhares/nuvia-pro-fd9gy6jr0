import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  Gauge,
  Handshake,
  Info,
  Lightbulb,
  Megaphone,
  Pencil,
  Percent,
  RefreshCw,
  Save,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'

import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase/client'

import {
  type Alerta,
  type Cascata,
  type PlanoEntradas,
  brl,
  calcularRitmo,
  cascataAdiante,
  diagnosticar,
  indicadores,
  num,
  pct,
  sensibilidadeCpl,
  simular,
} from '@/lib/plano-comercial/motor'
import { CenarioLab } from './components/plano/CenarioLab'
import { EditorDiario } from './components/plano/EditorDiario'
import { HistoricoDiario } from './components/plano/HistoricoDiario'

// ─────────────────────────────────────────────────────────────────────────
// Tipos do banco
// ─────────────────────────────────────────────────────────────────────────

type PlanoRow = {
  id: string
  mes: string
  nome: string
  investimento_previsto: number
  cpl_previsto: number
  ticket_previsto: number
  margem_bruta_pct: number
  taxa_agendamento: number
  taxa_comparecimento: number
  taxa_fechamento: number
  capacidade_avaliacoes: number
  dias_uteis: number
  meta_leads: number
  meta_agendamentos: number
  meta_comparecimentos: number
  meta_fechamentos: number
  meta_faturamento: number
  observacoes: string | null
  status: string
}

type DiarioRow = {
  id: string
  plano_id: string
  data: string
  investimento: number
  leads: number
  agendamentos: number
  comparecimentos: number
  fechamentos: number
  faturamento: number
  observacao: string | null
}

// ─────────────────────────────────────────────────────────────────────────
// Helpers de apresentação
// ─────────────────────────────────────────────────────────────────────────

function mesAtualISO() {
  const h = new Date()
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-01`
}

function rotuloMes(iso: string) {
  try {
    const [a, m] = iso.split('-')
    const d = new Date(Number(a), Number(m) - 1, 1)
    const s = format(d, 'MMMM yyyy', { locale: ptBR })
    return s.charAt(0).toUpperCase() + s.slice(1)
  } catch {
    return iso
  }
}

function diasNoMes(iso: string) {
  const [a, m] = iso.split('-')
  return new Date(Number(a), Number(m), 0).getDate()
}

const SEM = { cor: 'text-muted-foreground', bg: 'bg-muted/40', borda: 'border-border' }

function corDoNivel(n: Alerta['nivel']) {
  if (n === 'critico')
    return { borda: 'border-l-destructive', bg: 'bg-destructive/5', icone: 'text-destructive' }
  if (n === 'atencao')
    return { borda: 'border-l-amber-500', bg: 'bg-amber-50', icone: 'text-amber-600' }
  return { borda: 'border-l-emerald-500', bg: 'bg-emerald-50', icone: 'text-emerald-600' }
}

/** Ícone com explicação ao passar o mouse — o "guia" dentro da tela. */
function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Como funciona"
        >
          <Info className="size-[13px]" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[280px] text-[12px] leading-relaxed">
        {texto}
      </TooltipContent>
    </Tooltip>
  )
}

function conferir(v: number, esperado: number) {
  if (esperado <= 0) return 'neutro' as const
  const r = v / esperado
  if (r >= 0.95) return 'bom' as const
  if (r >= 0.8) return 'atencao' as const
  return 'ruim' as const
}

function corDoStatus(s: ReturnType<typeof conferir>) {
  if (s === 'bom') return 'text-emerald-600'
  if (s === 'atencao') return 'text-amber-600'
  if (s === 'ruim') return 'text-destructive'
  return 'text-foreground'
}

// ─────────────────────────────────────────────────────────────────────────
// Página
// ─────────────────────────────────────────────────────────────────────────

export default function SalaDeControle() {
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [plano, setPlano] = useState<PlanoRow | null>(null)
  const [diarios, setDiarios] = useState<DiarioRow[]>([])
  const [mes, setMes] = useState(mesAtualISO())
  const [meses, setMeses] = useState<string[]>([])
  const [editorAberto, setEditorAberto] = useState(false)
  const [diarioAberto, setDiarioAberto] = useState(false)
  const [rascunho, setRascunho] = useState<PlanoEntradas | null>(null)

  // ── carregar meses disponíveis ──
  const carregarMeses = useCallback(async () => {
    const { data } = await supabase
      .from('plano_comercial')
      .select('mes')
      .order('mes', { ascending: false })
      .limit(24)
    const lista = ((data as { mes: string }[] | null) ?? []).map((r) => r.mes)
    if (!lista.includes(mesAtualISO())) lista.unshift(mesAtualISO())
    setMeses(lista)
  }, [])

  // ── carregar o plano do mês ──
  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const { data: p, error } = await supabase
        .from('plano_comercial')
        .select('*')
        .eq('mes', mes)
        .maybeSingle()

      if (error) throw error

      if (!p) {
        setPlano(null)
        setDiarios([])
        return
      }

      const planoRow = p as PlanoRow
      setPlano(planoRow)

      const { data: d } = await supabase
        .from('plano_comercial_diario')
        .select('*')
        .eq('plano_id', planoRow.id)
        .order('data', { ascending: true })

      setDiarios((d as DiarioRow[] | null) ?? [])
    } catch (e: any) {
      toast.error('Não foi possível carregar o plano', { description: e?.message })
    } finally {
      setCarregando(false)
    }
  }, [mes])

  useEffect(() => {
    carregarMeses()
  }, [carregarMeses])

  useEffect(() => {
    carregar()
  }, [carregar])

  // ── entradas do plano em memória ──
  const entradas: PlanoEntradas = useMemo(() => {
    if (rascunho) return rascunho
    if (!plano) {
      return {
        investimento: 0,
        cpl: 0,
        ticket: 0,
        margemBrutaPct: 60,
        taxaAgendamento: 50,
        taxaComparecimento: 40,
        taxaFechamento: 20,
        capacidadeAvaliacoes: 110,
        diasUteis: 22,
      }
    }
    return {
      investimento: Number(plano.investimento_previsto),
      cpl: Number(plano.cpl_previsto),
      ticket: Number(plano.ticket_previsto),
      margemBrutaPct: Number(plano.margem_bruta_pct),
      taxaAgendamento: Number(plano.taxa_agendamento),
      taxaComparecimento: Number(plano.taxa_comparecimento),
      taxaFechamento: Number(plano.taxa_fechamento),
      capacidadeAvaliacoes: Number(plano.capacidade_avaliacoes),
      diasUteis: Number(plano.dias_uteis),
    }
  }, [plano, rascunho])

  const planoDeMetas: Cascata | null = useMemo(() => {
    if (!plano) return null
    return {
      investimento: Number(plano.investimento_previsto),
      leads: Number(plano.meta_leads),
      agendamentos: Number(plano.meta_agendamentos),
      comparecimentos: Number(plano.meta_comparecimentos),
      fechamentos: Number(plano.meta_fechamentos),
      faturamento: Number(plano.meta_faturamento),
    }
  }, [plano])

  const cascata = useMemo(
    () => (planoDeMetas ? planoDeMetas : cascataAdiante(entradas)),
    [planoDeMetas, entradas],
  )

  const ind = useMemo(() => indicadores(cascata, entradas), [cascata, entradas])
  const diag = useMemo(() => diagnosticar(cascata, entradas, ind), [cascata, entradas, ind])

  // ── realizado ──
  const realizado: Cascata = useMemo(() => {
    return diarios.reduce<Cascata>(
      (acc, d) => ({
        investimento: acc.investimento + Number(d.investimento),
        leads: acc.leads + Number(d.leads),
        agendamentos: acc.agendamentos + Number(d.agendamentos),
        comparecimentos: acc.comparecimentos + Number(d.comparecimentos),
        fechamentos: acc.fechamentos + Number(d.fechamentos),
        faturamento: acc.faturamento + Number(d.faturamento),
      }),
      {
        investimento: 0,
        leads: 0,
        agendamentos: 0,
        comparecimentos: 0,
        fechamentos: 0,
        faturamento: 0,
      },
    )
  }, [diarios])

  const totalDias = diasNoMes(mes)
  const hoje = new Date()
  const mesmoMes =
    Number(mes.slice(0, 4)) === hoje.getFullYear() &&
    Number(mes.slice(5, 7)) === hoje.getMonth() + 1
  const diaAtual = mesmoMes ? hoje.getDate() : totalDias

  const ritmo = useMemo(
    () => calcularRitmo(cascata, realizado, totalDias, diaAtual, entradas.diasUteis),
    [cascata, realizado, totalDias, diaAtual, entradas.diasUteis],
  )

  const sims = useMemo(
    () => simular(entradas, cascata, ind, planoDeMetas ? 'meta' : 'investimento'),
    [entradas, cascata, ind, planoDeMetas],
  )

  const sens = useMemo(
    () =>
      sensibilidadeCpl(
        entradas,
        cascata,
        planoDeMetas ? 'meta' : 'investimento',
        [10, 15, 20, 25, 30, 40],
      ),
    [entradas, cascata, planoDeMetas],
  )

  // ── salvar plano ──
  const salvarPlano = async () => {
    if (!rascunho && !plano) return
    setSalvando(true)
    try {
      const e = rascunho ?? entradas
      const c = cascataAdiante(e)

      const corpo = {
        mes,
        nome: `Plano ${rotuloMes(mes)}`,
        investimento_previsto: e.investimento,
        cpl_previsto: e.cpl,
        ticket_previsto: e.ticket,
        margem_bruta_pct: e.margemBrutaPct,
        taxa_agendamento: e.taxaAgendamento,
        taxa_comparecimento: e.taxaComparecimento,
        taxa_fechamento: e.taxaFechamento,
        capacidade_avaliacoes: e.capacidadeAvaliacoes,
        dias_uteis: e.diasUteis,
        meta_leads: Math.round(c.leads),
        meta_agendamentos: Math.round(c.agendamentos),
        meta_comparecimentos: Math.round(c.comparecimentos),
        meta_fechamentos: Math.round(c.fechamentos),
        meta_faturamento: Math.round(c.faturamento),
        status: 'ativo',
      }

      if (plano) {
        const { error } = await supabase.from('plano_comercial').update(corpo).eq('id', plano.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('plano_comercial').insert([corpo])
        if (error) throw error
      }

      toast.success('Plano salvo', { description: `Metas de ${rotuloMes(mes)} atualizadas.` })
      setEditorAberto(false)
      setRascunho(null)
      await carregar()
      await carregarMeses()
    } catch (e: any) {
      toast.error('Não foi possível salvar', { description: e?.message })
    } finally {
      setSalvando(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────

  if (carregando) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  // Sem plano ainda: primeira configuração
  if (!plano) {
    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-5">
          <PageHeader
            eyebrow="COMERCIAL"
            title="Sala de Controle Comercial"
            description="O plano do mês, o ritmo diário e onde mexer para chegar no resultado."
            icon={Gauge}
          />
          <div className="app-card rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary/10">
              <Target className="size-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              Nenhum plano para {rotuloMes(mes)}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Comece definindo quanto será investido em tráfego pago e como a clínica converte hoje.
              O sistema monta a cascata inteira e passa a acompanhar o realizado todo dia.
            </p>
            <Button className="mt-5" onClick={() => setEditorAberto(true)}>
              <Sparkles className="mr-2 size-4" />
              Montar o plano
            </Button>
          </div>
          <EditorPlano
            aberto={editorAberto}
            aoFechar={() => setEditorAberto(false)}
            entradas={entradas}
            aoSalvar={(e) => {
              setRascunho(e)
              setTimeout(salvarPlano, 0)
            }}
            salvando={salvando}
            mes={mes}
          />
        </div>
      </TooltipProvider>
    )
  }

  const pendencias = diag.alertas.filter((a) => a.nivel !== 'ok')

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-5 pb-10">
        {/* ───────── cabeçalho ───────── */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeader
            eyebrow="COMERCIAL · TRÁFEGO PAGO"
            title="Sala de Controle Comercial"
            description="Do quanto investimos ao quanto faturamos — e onde mexer hoje para chegar na meta."
            icon={Gauge}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className="h-9 w-[168px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {meses.map((m) => (
                  <SelectItem key={m} value={m}>
                    {rotuloMes(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setEditorAberto(true)}>
              <Pencil className="mr-1.5 size-3.5" />
              Editar plano
            </Button>
            <Button size="sm" onClick={() => setDiarioAberto(true)}>
              <CalendarCheck className="mr-1.5 size-3.5" />
              Lançar o dia
            </Button>
          </div>
        </div>

        {/* ───────── faixa de ritmo ───────── */}
        <RitmoBanner ritmo={ritmo} totalDias={totalDias} diaAtual={diaAtual} />

        {/* ───────── KPIs principais ───────── */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi
            titulo="Faturamento"
            valorAtual={realizado.faturamento}
            valorMeta={cascata.faturamento}
            formato="brl"
            icone={Banknote}
            ajuda="Soma do que foi fechado (contrato assinado) no mês. Compare com a meta para saber se o mês fecha."
          />
          <Kpi
            titulo="Investimento em mídia"
            valorAtual={realizado.investimento}
            valorMeta={cascata.investimento}
            formato="brl"
            icone={Megaphone}
            ajuda="Quanto foi gasto em tráfego pago. Gastar menos que o plano pode significar meta frouxa; gastar mais sem retorno é o alerta vermelho."
          />
          <Kpi
            titulo="Leads"
            valorAtual={realizado.leads}
            valorMeta={cascata.leads}
            formato="num"
            icone={Users}
            ajuda="Contatos que chegaram pelo tráfego pago. É a primeira porta da cascata: se não entra lead, nada depois acontece."
          />
          <Kpi
            titulo="Fechamentos"
            valorAtual={realizado.fechamentos}
            valorMeta={cascata.fechamentos}
            formato="num"
            icone={Handshake}
            ajuda="Tratamentos efetivamente fechados. É o que vira faturamento — o resto da cascata só existe para produzir este número."
          />
        </div>

        {/* ───────── cascata visual ───────── */}
        <CascataVisual
          cascata={cascata}
          realizado={realizado}
          entradas={entradas}
          ind={ind}
          ritmo={ritmo}
        />

        {/* ───────── diagnóstico ───────── */}
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="app-card rounded-xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="size-[18px] text-amber-500" />
                <h3 className="text-[15px] font-bold text-foreground">Onde mexer agora</h3>
                <Ajuda texto="Leitura automática do seu plano. Cada card mostra o problema, o impacto em número e a ação concreta. A ordem é de prioridade: resolver o de cima costuma resolver os de baixo." />
              </div>
              <Badge
                variant={pendencias.length === 0 ? 'default' : 'secondary'}
                className="shrink-0"
              >
                {pendencias.length === 0
                  ? 'tudo certo'
                  : `${pendencias.length} ponto${pendencias.length > 1 ? 's' : ''}`}
              </Badge>
            </div>

            <div className="mb-4 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
              <div className="flex items-start gap-2">
                <Gauge className="mt-0.5 size-4 shrink-0 text-foreground/60" />
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
                    Gargalo do mês
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-foreground">
                    {diag.gargaloTexto}
                  </p>
                </div>
              </div>
            </div>

            {pendencias.length === 0 ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-5 text-center">
                <p className="text-[13.5px] font-semibold text-emerald-800">
                  Plano saudável: cabe na agenda, o CAC está sob controle e o mês fecha no positivo.
                </p>
                <p className="mt-1 text-[12.5px] text-emerald-700">
                  Foque em manter o ritmo e monitorar o comparecimento.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendencias.map((a, i) => (
                  <AlertaCard key={i} alerta={a} />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <IndicadoresCard ind={ind} entradas={entradas} />
            <CapacidadeCard diag={diag} entradas={entradas} cascata={cascata} ind={ind} />
          </div>
        </div>

        {/* ───────── simulador ───────── */}
        <CenarioLab
          entradas={entradas}
          cascata={cascata}
          ind={ind}
          simulacoes={sims}
          sensibilidade={sens}
          modo={planoDeMetas ? 'meta' : 'investimento'}
        />

        {/* ───────── histórico diário ───────── */}
        <HistoricoDiario diarios={diarios} plano={cascata} totalDias={totalDias} mes={mes} />

        {/* ───────── diálogos ───────── */}
        <EditorPlano
          aberto={editorAberto}
          aoFechar={() => {
            setEditorAberto(false)
            setRascunho(null)
          }}
          entradas={entradas}
          aoSalvar={(e) => {
            setRascunho(e)
            setTimeout(salvarPlano, 0)
          }}
          salvando={salvando}
          mes={mes}
        />

        <EditorDiario
          aberto={diarioAberto}
          aoFechar={() => setDiarioAberto(false)}
          planoId={plano.id}
          diarios={diarios}
          aoSalvar={async () => {
            setDiarioAberto(false)
            await carregar()
          }}
          mes={mes}
        />
      </div>
    </TooltipProvider>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Componentes internos
// ─────────────────────────────────────────────────────────────────────────

function RitmoBanner({
  ritmo,
  totalDias,
  diaAtual,
}: {
  ritmo: ReturnType<typeof calcularRitmo>
  totalDias: number
  diaAtual: number
}) {
  const cores = {
    adiantado: {
      bg: 'bg-emerald-50',
      borda: 'border-emerald-200',
      texto: 'text-emerald-900',
      icone: 'text-emerald-600',
    },
    no_ritmo: {
      bg: 'bg-sky-50',
      borda: 'border-sky-200',
      texto: 'text-sky-900',
      icone: 'text-sky-600',
    },
    atrasado: {
      bg: 'bg-amber-50',
      borda: 'border-amber-200',
      texto: 'text-amber-900',
      icone: 'text-amber-600',
    },
    critico: {
      bg: 'bg-destructive/5',
      borda: 'border-destructive/30',
      texto: 'text-destructive',
      icone: 'text-destructive',
    },
  }[ritmo.status]

  const Icone =
    ritmo.status === 'critico'
      ? AlertTriangle
      : ritmo.status === 'adiantado'
        ? TrendingUp
        : Activity

  return (
    <div className={cn('rounded-xl border p-4 sm:p-5', cores.bg, cores.borda)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-white/70">
            <Icone className={cn('size-5', cores.icone)} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">
                Ritmo do mês
              </p>
              <Ajuda texto="Compara o que já foi realizado com o que era esperado até hoje. Se o realizado está muito abaixo do esperado com o mês já avançado, corrigir depois fica caro — por isso o acompanhamento é diário." />
            </div>
            <p className={cn('mt-1 text-[15px] font-bold leading-snug', cores.texto)}>
              {ritmo.statusTexto}
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Dia {diaAtual} de {totalDias} · {pct(ritmo.percentualDoMes)} do mês decorrido
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-5">
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Projeção do mês
            </p>
            <p className="text-[17px] font-bold leading-tight text-foreground">
              {brl(ritmo.projecaoMes.faturamento)}
            </p>
            <p className="text-[11px] text-muted-foreground">no ritmo atual</p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {(
          [
            ['Leads', ritmo.progresso.leads],
            ['Agendamentos', ritmo.progresso.agendamentos],
            ['Comparecimentos', ritmo.progresso.comparecimentos],
            ['Fechamentos', ritmo.progresso.fechamentos],
            ['Faturamento', ritmo.progresso.faturamento],
          ] as [string, number][]
        ).map(([rot, v]) => (
          <div key={rot} className="flex items-center gap-3">
            <span className="w-[104px] shrink-0 text-[11.5px] font-medium text-muted-foreground">
              {rot}
            </span>
            <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/60">
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full transition-all',
                  v >= 95 ? 'bg-emerald-500' : v >= 80 ? 'bg-amber-500' : 'bg-destructive',
                )}
                style={{ width: `${Math.min(100, v)}%` }}
              />
              <div
                className="absolute inset-y-0 left-[90%] w-px bg-foreground/20"
                title="Linha do esperado"
              />
            </div>
            <span
              className={cn(
                'w-[46px] shrink-0 text-right text-[11.5px] font-bold tabular-nums',
                v >= 95 ? 'text-emerald-700' : v >= 80 ? 'text-amber-700' : 'text-destructive',
              )}
            >
              {pct(v)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-[10.5px] text-muted-foreground/80">
        100% = exatamente o esperado para hoje. A marca cinza indica a linha do planejado.
      </p>
    </div>
  )
}

function Kpi({
  titulo,
  valorAtual,
  valorMeta,
  formato,
  icone: Icone,
  ajuda,
}: {
  titulo: string
  valorAtual: number
  valorMeta: number
  formato: 'brl' | 'num'
  icone: React.ElementType
  ajuda: string
}) {
  const f = (v: number) => (formato === 'brl' ? brl(v) : num(v))
  const p = valorMeta > 0 ? (valorAtual / valorMeta) * 100 : 0
  const status = conferir(valorAtual, valorMeta)

  return (
    <div className="app-card rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            {titulo}
          </span>
          <Ajuda texto={ajuda} />
        </div>
        <Icone className="size-[15px] shrink-0 text-muted-foreground/50" />
      </div>
      <p
        className={cn('mt-2 text-[22px] font-bold leading-none tabular-nums', corDoStatus(status))}
      >
        {f(valorAtual)}
      </p>
      <p className="mt-1 text-[11.5px] text-muted-foreground">
        de {f(valorMeta)} · <span className="font-semibold">{pct(p)}</span>
      </p>
      <Progress value={Math.min(100, p)} className="mt-2.5 h-1" />
    </div>
  )
}

function CascataVisual({
  cascata,
  realizado,
  entradas,
  ind,
  ritmo,
}: {
  cascata: Cascata
  realizado: Cascata
  entradas: PlanoEntradas
  ind: ReturnType<typeof indicadores>
  ritmo: ReturnType<typeof calcularRitmo>
}) {
  const etapas = [
    {
      chave: 'investimento' as const,
      rotulo: 'Investimento',
      sub: 'verba de mídia',
      icone: Megaphone,
      valor: cascata.investimento,
      feito: realizado.investimento,
      formato: 'brl' as const,
      mult: `÷ ${brl(entradas.cpl)} de CPL`,
      ajuda:
        'Quanto entra de dinheiro em tráfego pago. É a única variável que você controla diretamente — todas as outras são consequência do que acontece na operação.',
    },
    {
      chave: 'leads' as const,
      rotulo: 'Leads',
      sub: 'contatos que chegaram',
      icone: Users,
      valor: cascata.leads,
      feito: realizado.leads,
      formato: 'num' as const,
      mult: null,
      ajuda:
        'Contatos vindos do anúncio. Se este número está abaixo do plano, o problema é de mídia: criativo, público ou verba. Se está acima mas o resto não cresce, o problema está na frente da cascata.',
    },
    {
      chave: 'agendamentos' as const,
      rotulo: 'Agendamentos',
      sub: 'avaliações marcadas',
      icone: CalendarDays,
      valor: cascata.agendamentos,
      feito: realizado.agendamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaAgendamento)} agend.`,
      ajuda:
        'Quantos leads marcaram avaliação. Depende da velocidade da primeira resposta: lead respondido em minutos agenda muito mais que lead respondido no dia seguinte.',
    },
    {
      chave: 'comparecimentos' as const,
      rotulo: 'Comparecimentos',
      sub: 'pacientes que vieram',
      icone: CalendarCheck,
      valor: cascata.comparecimentos,
      feito: realizado.comparecimentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaComparecimento)} comp.`,
      ajuda:
        'Quantos efetivamente apareceram. É a alavanca mais barata de melhorar: confirmação no dia anterior e lembrete 2h antes sobem esse número sem gastar um real a mais em mídia.',
    },
    {
      chave: 'fechamentos' as const,
      rotulo: 'Fechamentos',
      sub: 'tratamentos assinados',
      icone: Handshake,
      valor: cascata.fechamentos,
      feito: realizado.fechamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaFechamento)} fech.`,
      ajuda:
        'Tratamentos fechados. Depende da apresentação da proposta e da negociação. Subir 1 ponto aqui vale mais que dobrar a verba de mídia.',
    },
    {
      chave: 'faturamento' as const,
      rotulo: 'Faturamento',
      sub: 'resultado do mês',
      icone: Banknote,
      valor: cascata.faturamento,
      feito: realizado.faturamento,
      formato: 'brl' as const,
      mult: `× ${brl(entradas.ticket)} ticket`,
      ajuda:
        'O que a cascata produz. É a meta final — mas não se gerencia ele diretamente, e sim as etapas anteriores.',
    },
  ]

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <Zap className="size-[18px] text-primary" />
        <h3 className="text-[15px] font-bold text-foreground">A cascata do mês</h3>
        <Ajuda texto="A ordem em que o resultado acontece. Cada etapa tem um multiplicador (a taxa de conversão) e um custo. A barra mostra o realizado contra a meta de cada etapa — a primeira barra vermelha de cima para baixo indica onde está o problema." />
      </div>

      <div className="space-y-0">
        {etapas.map((et, i) => {
          const meta = et.valor
          const feito = et.feito
          const p = meta > 0 ? (feito / meta) * 100 : 0
          const st = conferir(feito, meta)
          const Icone = et.icone
          const ultima = i === etapas.length - 1

          return (
            <div key={et.chave}>
              <div
                className={cn(
                  'relative rounded-lg border px-3.5 py-3 transition-colors',
                  ultima
                    ? 'border-primary/25 bg-gradient-to-r from-primary/[0.07] to-transparent'
                    : 'border-border bg-card hover:bg-muted/30',
                )}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-md',
                        ultima ? 'bg-primary/12 text-primary' : 'bg-muted text-foreground/60',
                      )}
                    >
                      <Icone className="size-[15px]" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-bold uppercase tracking-wide text-foreground">
                          {et.rotulo}
                        </span>
                        <Ajuda texto={et.ajuda} />
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">{et.sub}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="w-[96px] sm:w-[132px]">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[13px] font-bold tabular-nums text-foreground">
                          {et.formato === 'brl' ? brl(feito) : num(feito)}
                        </span>
                        <span className="text-[10.5px] tabular-nums text-muted-foreground">
                          /{et.formato === 'brl' ? brl(meta) : num(meta)}
                        </span>
                      </div>
                      <Progress
                        value={Math.min(100, p)}
                        className={cn(
                          'mt-1 h-1',
                          st === 'bom'
                            ? '[&>div]:bg-emerald-500'
                            : st === 'atencao'
                              ? '[&>div]:bg-amber-500'
                              : st === 'ruim'
                                ? '[&>div]:bg-destructive'
                                : '',
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {!ultima && (
                <div className="flex h-7 items-center justify-center gap-2">
                  <ArrowDownRight className="size-3 text-muted-foreground/40" />
                  {et.mult && (
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {et.mult}
                    </span>
                  )}
                  <ArrowDownRight className="size-3 text-muted-foreground/40" />
                </div>
              )}
            </div>
          )
        })}
      </div>

      <Separator className="my-4" />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <MiniInd
          rotulo="CAC"
          valor={brl(ind.cac)}
          ajuda="Custo por fechamento: quanto de mídia foi necessário para assinar um tratamento."
        />
        <MiniInd
          rotulo="Custo / agend."
          valor={brl(ind.custoPorAgendamento)}
          ajuda="Quanto custa cada avaliação marcada — antes mesmo de o paciente aparecer."
        />
        <MiniInd
          rotulo="ROAS"
          valor={`${num(ind.roas, 1)}×`}
          ajuda="Retorno sobre o investimento em mídia: quantos reais de faturamento cada real investido trouxe."
        />
        <MiniInd
          rotulo="Mídia / faturamento"
          valor={pct(ind.midiaSobreFaturamento, 1)}
          ajuda="Percentual do faturamento consumido pela mídia. Quanto menor, mais sobra para a operação."
        />
      </div>
    </div>
  )
}

function MiniInd({ rotulo, valor, ajuda }: { rotulo: string; valor: string; ajuda: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
      <div className="flex items-center gap-1">
        <span className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
          {rotulo}
        </span>
        <Ajuda texto={ajuda} />
      </div>
      <p className="mt-1 text-[15px] font-bold tabular-nums text-foreground">{valor}</p>
    </div>
  )
}

function AlertaCard({ alerta }: { alerta: Alerta }) {
  const c = corDoNivel(alerta.nivel)
  return (
    <div className={cn('rounded-lg border-l-[3px] px-3.5 py-3', c.borda, c.bg)}>
      <div className="flex items-start gap-2">
        <AlertTriangle className={cn('mt-0.5 size-3.5 shrink-0', c.icone)} />
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-foreground">{alerta.titulo}</p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{alerta.texto}</p>
          <div className="mt-1.5 flex items-start gap-1.5">
            <ArrowRight className="mt-[3px] size-3 shrink-0 text-foreground/50" />
            <p className="text-[12px] font-medium leading-relaxed text-foreground">{alerta.acao}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function IndicadoresCard({
  ind,
  entradas,
}: {
  ind: ReturnType<typeof indicadores>
  entradas: PlanoEntradas
}) {
  const itens = [
    {
      rotulo: 'Conversão lead → fechamento',
      valor: pct(ind.conversaoTotal, 2),
      ajuda:
        'A multiplicação das três taxas. Com 50% × 40% × 20%, de cada 100 leads saem 4 tratamentos fechados.',
    },
    {
      rotulo: 'Margem bruta do mês',
      valor: brl(ind.margemBruta),
      ajuda: `Faturamento × ${num(entradas.margemBrutaPct)}% de margem. É o que sobra antes de descontar o custo de entregar o tratamento.`,
    },
    {
      rotulo: 'Lucro depois da mídia',
      valor: brl(ind.lucroDepoisMidia),
      ajuda:
        'Margem bruta menos o investimento em tráfego pago. É o número que diz se o mês realmente valeu a pena.',
    },
    {
      rotulo: 'Leads por dia útil',
      valor: num(ind.leadsPorDia, 1),
      ajuda: `Leads divididos por ${entradas.diasUteis} dias úteis. Ajuda a perceber se o volume diário é compatível com a equipe que atende.`,
    },
    {
      rotulo: 'Fechamentos por dia útil',
      valor: num(ind.fechamentosPorDia, 2),
      ajuda: 'Quantos tratamentos precisam ser assinados por dia útil para bater a meta.',
    },
  ]

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-3.5 flex items-center gap-2">
        <Percent className="size-[17px] text-foreground/60" />
        <h3 className="text-[14px] font-bold text-foreground">Indicadores do plano</h3>
      </div>
      <div className="space-y-2.5">
        {itens.map((i) => (
          <div key={i.rotulo} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-muted-foreground">{i.rotulo}</span>
              <Ajuda texto={i.ajuda} />
            </div>
            <span className="shrink-0 text-[13px] font-bold tabular-nums text-foreground">
              {i.valor}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CapacidadeCard({
  diag,
  entradas,
  cascata,
  ind,
}: {
  diag: ReturnType<typeof diagnosticar>
  entradas: PlanoEntradas
  cascata: Cascata
  ind: ReturnType<typeof indicadores>
}) {
  const ocup = diag.ocupacaoCapacidade
  const st = ocup > 100 ? 'ruim' : ocup > 85 ? 'atencao' : 'bom'
  const corBarra =
    st === 'ruim'
      ? '[&>div]:bg-destructive'
      : st === 'atencao'
        ? '[&>div]:bg-amber-500'
        : '[&>div]:bg-emerald-500'

  const ticketNecessario =
    entradas.capacidadeAvaliacoes > 0 && entradas.taxaFechamento > 0
      ? cascata.faturamento / (entradas.capacidadeAvaliacoes * (entradas.taxaFechamento / 100))
      : 0

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center gap-2">
        <Target className="size-[17px] text-foreground/60" />
        <h3 className="text-[14px] font-bold text-foreground">Capacidade da agenda</h3>
        <Ajuda texto="O teto físico da clínica: quantas avaliações ela consegue atender por mês. Nenhuma verba de mídia resolve um plano que exige mais avaliações do que a agenda suporta." />
      </div>

      <div className="mb-1 flex items-baseline justify-between">
        <span className={cn('text-[19px] font-bold tabular-nums', corDoStatus(st))}>
          {pct(ocup)}
        </span>
        <span className="text-[11.5px] text-muted-foreground">
          {num(cascata.comparecimentos)} de {num(entradas.capacidadeAvaliacoes)} avaliações
        </span>
      </div>
      <Progress value={Math.min(100, ocup)} className={cn('h-1.5', corBarra)} />

      <div className="mt-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
            Ticket p/ caber na agenda
            <Ajuda texto="Se a agenda não comporta mais avaliações, o caminho é fechar tratamentos de maior valor. Este é o ticket médio que faria a meta caber na capacidade atual." />
          </span>
          <span className="text-[12.5px] font-bold tabular-nums text-foreground">
            {brl(ticketNecessario)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
            Ticket atual
            <Ajuda texto="Ticket médio usado no plano. A diferença entre este valor e o de cima mostra quanto o ticket precisa subir para a meta caber." />
          </span>
          <span className="text-[12.5px] font-bold tabular-nums text-foreground">
            {brl(entradas.ticket)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-muted-foreground">Conversão lead → fechamento</span>
          <span className="text-[12.5px] font-bold tabular-nums text-foreground">
            {pct(ind.conversaoTotal, 2)}
          </span>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Editor do plano
// ─────────────────────────────────────────────────────────────────────────

function EditorPlano({
  aberto,
  aoFechar,
  entradas,
  aoSalvar,
  salvando,
  mes,
}: {
  aberto: boolean
  aoFechar: () => void
  entradas: PlanoEntradas
  aoSalvar: (e: PlanoEntradas) => void
  salvando: boolean
  mes: string
}) {
  const [e, setE] = useState<PlanoEntradas>(entradas)

  useEffect(() => {
    if (aberto) setE(entradas)
  }, [aberto, entradas])

  const previa = useMemo(() => cascataAdiante(e), [e])
  const previaInd = useMemo(() => indicadores(previa, e), [previa, e])

  const campo = (k: keyof PlanoEntradas, v: string) =>
    setE((p) => ({ ...p, [k]: Number(v.replace(',', '.')) || 0 }))

  const numField = (
    k: keyof PlanoEntradas,
    rotulo: string,
    ajuda: string,
    sufixo?: string,
    passo = '1',
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={k} className="text-[12px] font-semibold">
          {rotulo}
        </Label>
        <Ajuda texto={ajuda} />
      </div>
      <div className="relative">
        <Input
          id={k}
          type="number"
          step={passo}
          min="0"
          value={e[k] === 0 ? '' : e[k]}
          onChange={(ev) => campo(k, ev.target.value)}
          className="h-9 pr-9 text-[13px] tabular-nums"
        />
        {sufixo && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11.5px] text-muted-foreground">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  )

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Plano de {rotuloMes(mes)}</DialogTitle>
          <DialogDescription>
            Defina o investimento e como a clínica converte. A cascata e todos os indicadores são
            recalculados na hora — nada é salvo até você confirmar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-1">
          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <Megaphone className="size-3.5" />
              Tráfego pago
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {numField(
                'investimento',
                'Investimento mensal',
                'Verba de mídia no mês. É daqui que sai o número de leads: investimento dividido pelo custo do lead.',
                'R$',
                '500',
              )}
              {numField(
                'cpl',
                'Custo por lead',
                'Quanto custa cada contato que chega pelo anúncio. Se subir, você compra menos leads com o mesmo dinheiro.',
                'R$',
              )}
            </div>
          </div>

          <Separator />

          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <Users className="size-3.5" />
              Conversão da clínica
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {numField(
                'taxaAgendamento',
                'Agendamento',
                'De cada 100 leads, quantos marcam avaliação.',
                '%',
              )}
              {numField(
                'taxaComparecimento',
                'Comparecimento',
                'De cada 100 que marcam, quantos aparecem.',
                '%',
              )}
              {numField(
                'taxaFechamento',
                'Fechamento',
                'De cada 100 que aparecem, quantos fecham tratamento.',
                '%',
              )}
            </div>
          </div>

          <Separator />

          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <CircleDollarSign className="size-3.5" />
              Valor e margem
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {numField(
                'ticket',
                'Ticket médio',
                'Valor médio de um tratamento fechado.',
                'R$',
                '100',
              )}
              {numField(
                'margemBrutaPct',
                'Margem bruta',
                'Percentual do tratamento que sobra antes do custo de entregá-lo.',
                '%',
              )}
              {numField(
                'diasUteis',
                'Dias úteis',
                'Dias de atendimento no mês. Usado para calcular a meta diária.',
                null,
              )}
            </div>
          </div>

          <Separator />

          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <Target className="size-3.5" />
              Capacidade
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {numField(
                'capacidadeAvaliacoes',
                'Avaliações por mês',
                'Quantas avaliações a clínica consegue atender. É o teto físico: se o plano exigir mais do que isso, a meta não fecha por conversão.',
                null,
                '5',
              )}
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Ocupação prevista
                </p>
                <p
                  className={cn(
                    'mt-0.5 text-[15px] font-bold tabular-nums',
                    previa.comparecimentos > e.capacidadeAvaliacoes
                      ? 'text-destructive'
                      : 'text-emerald-600',
                  )}
                >
                  {pct(
                    e.capacidadeAvaliacoes > 0
                      ? (previa.comparecimentos / e.capacidadeAvaliacoes) * 100
                      : 0,
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-primary/20 bg-primary/[0.04] p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary">
              <Sparkles className="size-3.5" />
              Prévia da cascata
            </p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {[
                ['Leads', num(previa.leads)],
                ['Agend.', num(previa.agendamentos)],
                ['Comp.', num(previa.comparecimentos)],
                ['Fech.', num(previa.fechamentos, 1)],
                ['Fatur.', brl(previa.faturamento)],
                ['CAC', brl(previaInd.cac)],
              ].map(([r, v]) => (
                <div key={r}>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    {r}
                  </p>
                  <p className="text-[12.5px] font-bold tabular-nums text-foreground">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={() => aoSalvar(e)} disabled={salvando}>
            {salvando ? (
              <>
                <RefreshCw className="mr-2 size-4 animate-spin" />
                Salvando
              </>
            ) : (
              <>
                <Save className="mr-2 size-4" />
                Salvar plano
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
