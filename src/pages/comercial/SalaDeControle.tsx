import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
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
  RefreshCw,
  Save,
  Sparkles,
  Target,
  TrendingDown,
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
  cascataDisponivel,
  confrontar,
  diagnosticar,
  indicadores,
  leadsNecessarios,
  leadsPossiveis,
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
  faturamento_desejado: number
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
// Helpers
// ─────────────────────────────────────────────────────────────────────────

function mesAtualISO() {
  const h = new Date()
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-01`
}

function rotuloMes(iso: string) {
  try {
    const [a, m] = iso.split('-')
    const s = format(new Date(Number(a), Number(m) - 1, 1), 'MMMM yyyy', { locale: ptBR })
    return s.charAt(0).toUpperCase() + s.slice(1)
  } catch {
    return iso
  }
}

function diasNoMes(iso: string) {
  const [a, m] = iso.split('-')
  return new Date(Number(a), Number(m), 0).getDate()
}

const PADRAO: PlanoEntradas = {
  faturamentoDesejado: 0,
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

function corDoNivel(n: Alerta['nivel']) {
  if (n === 'critico')
    return { borda: 'border-l-destructive', bg: 'bg-destructive/5', icone: 'text-destructive' }
  if (n === 'atencao')
    return { borda: 'border-l-amber-500', bg: 'bg-amber-50', icone: 'text-amber-600' }
  return { borda: 'border-l-emerald-500', bg: 'bg-emerald-50', icone: 'text-emerald-600' }
}

/** Ícone com explicação. A tinta do tooltip vem do token, nunca de .text-white. */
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
      <TooltipContent side="top" className="max-w-[300px] text-[12px] leading-relaxed">
        {texto}
      </TooltipContent>
    </Tooltip>
  )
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
  // Quando as tabelas ainda não foram criadas no Supabase, a tela precisa
  // DIZER isso — senão parece que o plano está vazio, e o usuário preenche
  // tudo para descobrir no "salvar" que nada existe do outro lado.
  const [schemaPendente, setSchemaPendente] = useState<string | null>(null)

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

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const { data: p, error } = await supabase
        .from('plano_comercial')
        .select('*')
        .eq('mes', mes)
        .maybeSingle()

      if (error) {
        // PGRST205 / 42P01: a tabela não existe neste banco.
        if (
          error.code === 'PGRST205' ||
          error.code === '42P01' ||
          /does not exist|schema cache/i.test(error.message ?? '')
        ) {
          setSchemaPendente(error.message ?? 'Tabela ausente')
          setPlano(null)
          setDiarios([])
          return
        }
        throw error
      }

      setSchemaPendente(null)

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

  const entradas: PlanoEntradas = useMemo(() => {
    if (rascunho) return rascunho
    if (!plano) return PADRAO
    return {
      faturamentoDesejado: Number(plano.faturamento_desejado ?? plano.meta_faturamento ?? 0),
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

  const cf = useMemo(() => confrontar(entradas), [entradas])
  const disp = useMemo(() => cascataDisponivel(entradas), [entradas])
  const ind = useMemo(() => indicadores(disp, entradas), [disp, entradas])
  const diag = useMemo(() => diagnosticar(entradas), [entradas])

  const realizado: Cascata = useMemo(
    () =>
      diarios.reduce<Cascata>(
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
      ),
    [diarios],
  )

  // O "plano" que vira régua de ritmo é a NECESSIDADE da meta: é ela que
  // responde se o mês fecha no faturamento desejado.
  const metaCascata: Cascata = useMemo(
    () => ({
      investimento: entradas.investimento,
      leads: cf.leadsNecessarios,
      agendamentos: cf.leadsNecessarios * (entradas.taxaAgendamento / 100),
      comparecimentos:
        cf.leadsNecessarios *
        (entradas.taxaAgendamento / 100) *
        (entradas.taxaComparecimento / 100),
      fechamentos:
        cf.leadsNecessarios *
        (entradas.taxaAgendamento / 100) *
        (entradas.taxaComparecimento / 100) *
        (entradas.taxaFechamento / 100),
      faturamento: entradas.faturamentoDesejado,
    }),
    [cf.leadsNecessarios, entradas],
  )

  const totalDias = diasNoMes(mes)
  const hoje = new Date()
  const mesmoMes =
    Number(mes.slice(0, 4)) === hoje.getFullYear() &&
    Number(mes.slice(5, 7)) === hoje.getMonth() + 1
  const diaAtual = mesmoMes ? hoje.getDate() : totalDias

  const ritmo = useMemo(
    () => calcularRitmo(metaCascata, realizado, totalDias, diaAtual, entradas.diasUteis),
    [metaCascata, realizado, totalDias, diaAtual, entradas.diasUteis],
  )

  const sims = useMemo(() => simular(entradas), [entradas])
  const sens = useMemo(() => sensibilidadeCpl(entradas), [entradas])

  const salvarPlano = async (e: PlanoEntradas) => {
    setSalvando(true)
    try {
      const corpo = {
        mes,
        nome: `Plano ${rotuloMes(mes)}`,
        faturamento_desejado: e.faturamentoDesejado,
        investimento_previsto: e.investimento,
        cpl_previsto: e.cpl,
        ticket_previsto: e.ticket,
        margem_bruta_pct: e.margemBrutaPct,
        taxa_agendamento: e.taxaAgendamento,
        taxa_comparecimento: e.taxaComparecimento,
        taxa_fechamento: e.taxaFechamento,
        capacidade_avaliacoes: e.capacidadeAvaliacoes,
        dias_uteis: e.diasUteis,
        meta_leads: Math.round(leadsNecessarios(e)),
        meta_agendamentos: Math.round(leadsNecessarios(e) * (e.taxaAgendamento / 100)),
        meta_comparecimentos: Math.round(
          leadsNecessarios(e) * (e.taxaAgendamento / 100) * (e.taxaComparecimento / 100),
        ),
        meta_fechamentos: Math.round(
          leadsNecessarios(e) *
            (e.taxaAgendamento / 100) *
            (e.taxaComparecimento / 100) *
            (e.taxaFechamento / 100),
        ),
        meta_faturamento: e.faturamentoDesejado,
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
        <Skeleton className="h-48 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  // Tabelas ausentes: aviso explícito, com o SQL à mão.
  if (schemaPendente) {
    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-5">
          <PageHeader
            eyebrow="COMERCIAL"
            title="Sala de Controle Comercial"
            description="Quanto você quer faturar, quantos leads isso exige e se a verba de mídia paga essa conta."
            icon={Gauge}
          />
          <div className="app-card rounded-xl border border-destructive/30 bg-card p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-destructive/10">
                <AlertTriangle className="size-5 text-destructive" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-foreground">
                  Falta criar as tabelas no banco
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  A tela está pronta, mas as tabelas <code>plano_comercial</code> e{' '}
                  <code>plano_comercial_diario</code> ainda não existem neste Supabase. Rode as duas
                  migrações no SQL Editor do projeto e recarregue a página.
                </p>
                <p className="mt-2 rounded-md bg-muted px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
                  {schemaPendente}
                </p>
                <div className="mt-3 space-y-1.5 text-[12px] text-muted-foreground">
                  <p className="font-semibold text-foreground">Ordem dos arquivos:</p>
                  <p className="font-mono text-[11px]">
                    1. supabase/migrations/20261119090000_create_plano_comercial.sql
                  </p>
                  <p className="font-mono text-[11px]">
                    2. supabase/migrations/20261129100000_add_faturamento_desejado.sql
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </TooltipProvider>
    )
  }

  if (!plano) {
    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-5">
          <PageHeader
            eyebrow="COMERCIAL"
            title="Sala de Controle Comercial"
            description="Quanto você quer faturar, quantos leads isso exige e se a verba de mídia paga essa conta."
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
              Comece pelo número que importa: quanto você quer faturar. O sistema calcula quantos
              leads são necessários e compara com o que a sua verba de mídia consegue comprar.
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
            aoSalvar={salvarPlano}
            salvando={salvando}
            mes={mes}
          />
        </div>
      </TooltipProvider>
    )
  }

  const pendencias = diag.alertas

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-5 pb-10">
        {/* cabeçalho */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeader
            eyebrow="COMERCIAL · TRÁFEGO PAGO"
            title="Sala de Controle Comercial"
            description="Quanto você quer faturar, quantos leads isso exige e se a verba paga essa conta."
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

        {/* ═══════════ DESTAQUE: META x LEADS ═══════════ */}
        <DestaqueMeta cf={cf} entradas={entradas} diag={diag} realizado={realizado} />

        {/* faixa de ritmo */}
        <RitmoBanner
          ritmo={ritmo}
          totalDias={totalDias}
          diaAtual={diaAtual}
          meta={cf.faturamentoDesejado}
        />

        {/* diagnóstico */}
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
                  A conta fecha: a verba compra os leads que a meta exige.
                </p>
                <p className="mt-1 text-[12.5px] text-emerald-700">
                  Foque em manter o ritmo e vigiar o comparecimento.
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
            <AgendaCard entrar={entradas} cf={cf} />
            <IndicadoresCard ind={ind} entradas={entradas} />
          </div>
        </div>

        {/* cascata */}
        <CascataVisual meta={metaCascata} realizado={realizado} entradas={entradas} ind={ind} />

        {/* simulador */}
        <CenarioLab entradas={entradas} simulacoes={sims} sensibilidade={sens} cf={cf} />

        {/* histórico */}
        <HistoricoDiario diarios={diarios} plano={metaCascata} totalDias={totalDias} mes={mes} />

        <EditorPlano
          aberto={editorAberto}
          aoFechar={() => setEditorAberto(false)}
          entradas={entradas}
          aoSalvar={salvarPlano}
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
// DESTAQUE DO TOPO — faturamento desejado e leads necessários
// ─────────────────────────────────────────────────────────────────────────

function DestaqueMeta({
  cf,
  entradas,
  diag,
  realizado,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  diag: ReturnType<typeof diagnosticar>
  realizado: Cascata
}) {
  const cores = {
    fecha: {
      painel: 'bg-emerald-600',
      chip: 'bg-white/15 text-white',
      texto: 'text-white',
      suave: 'text-emerald-50',
    },
    apertado: {
      painel: 'bg-amber-600',
      chip: 'bg-white/15 text-white',
      texto: 'text-white',
      suave: 'text-amber-50',
    },
    nao_fecha: {
      painel: 'bg-destructive',
      chip: 'bg-white/15 text-white',
      texto: 'text-white',
      suave: 'text-red-50',
    },
    incompleto: {
      painel: 'bg-slate-600',
      chip: 'bg-white/15 text-white',
      texto: 'text-white',
      suave: 'text-slate-100',
    },
  }[cf.situacao]

  const rotuloSituacao = {
    fecha: 'A conta fecha',
    apertado: 'Aperta, mas fecha',
    nao_fecha: 'A conta não fecha',
    incompleto: 'Faltam dados',
  }[cf.situacao]

  const pctRealizado =
    cf.faturamentoDesejado > 0 ? (realizado.faturamento / cf.faturamentoDesejado) * 100 : 0

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="grid lg:grid-cols-[1.05fr_1fr]">
        {/* ── FATURAMENTO DESEJADO — o número maior da tela ── */}
        <div className={cn('relative px-6 py-6 sm:px-7 sm:py-7', cores.painel, cores.texto)}>
          <div className="flex items-center gap-2">
            <Target className="size-4 opacity-80" />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] opacity-90">
              Faturamento desejado
            </span>
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', cores.chip)}>
              meta do mês
            </span>
          </div>

          <p className="mt-2 text-[40px] font-extrabold leading-none tracking-tight sm:text-[52px]">
            {brl(cf.faturamentoDesejado)}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                Já faturado
              </p>
              <p className="text-[15px] font-bold tabular-nums">
                {brl(realizado.faturamento)}
                <span className="ml-1.5 text-[11px] font-semibold opacity-80">
                  ({pct(pctRealizado)})
                </span>
              </p>
            </div>
            <div className="h-8 w-px bg-white/25" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                Ticket médio
              </p>
              <p className="text-[15px] font-bold tabular-nums">{brl(entradas.ticket)}</p>
            </div>
            <div className="h-8 w-px bg-white/25" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-75">
                Tratamentos
              </p>
              <p className="text-[15px] font-bold tabular-nums">
                {num(
                  cf.leadsNecessarios > 0 ? cf.faturamentoDesejado / entradas.ticket || 0 : 0,
                  0,
                )}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all"
                style={{ width: `${Math.min(100, pctRealizado)}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── LEADS NECESSÁRIOS — calculado, não preenchido ── */}
        <div className="px-6 py-6 sm:px-7 sm:py-7">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Leads necessários
            </span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              calculado
            </span>
          </div>

          <p className="mt-2 text-[40px] font-extrabold leading-none tracking-tight text-foreground sm:text-[52px]">
            {num(cf.leadsNecessarios)}
          </p>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            para faturar {brl(cf.faturamentoDesejado)} com {brl(entradas.ticket)} de ticket e{' '}
            {pct(
              (entradas.taxaAgendamento / 100) *
                (entradas.taxaComparecimento / 100) *
                (entradas.taxaFechamento / 100) *
                100,
              2,
            )}{' '}
            de conversão total
          </p>

          <Separator className="my-4" />

          {/* o confronto: verba compra ou não */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
                A verba compra
                <Ajuda texto="Leads possíveis = investimento mensal dividido pelo custo de cada lead. Este número não é preenchido: é o que o seu dinheiro de mídia consegue pagar." />
              </span>
              <span className="text-[14px] font-bold tabular-nums text-foreground">
                {num(cf.leadsPossiveis)} leads
              </span>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-full transition-all',
                  cf.situacao === 'fecha'
                    ? 'bg-emerald-500'
                    : cf.situacao === 'apertado'
                      ? 'bg-amber-500'
                      : 'bg-destructive',
                )}
                style={{ width: `${Math.min(100, cf.percentualCobertura)}%` }}
              />
              <div className="absolute inset-y-0 left-[99%] w-[2px] bg-foreground/25" />
            </div>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className={cn(
                  'text-[12px] font-semibold',
                  cf.situacao === 'fecha'
                    ? 'text-emerald-600'
                    : cf.situacao === 'apertado'
                      ? 'text-amber-600'
                      : 'text-destructive',
                )}
              >
                {cf.situacao === 'fecha'
                  ? `Sobra folga de ${num(Math.abs(cf.faltaLeads))} leads`
                  : cf.faltaLeads > 0
                    ? `Faltam ${num(cf.faltaLeads)} leads`
                    : 'Cobre exatamente'}
              </span>
              <span className="text-[11.5px] font-bold tabular-nums text-muted-foreground">
                {pct(cf.percentualCobertura)} de cobertura
              </span>
            </div>
          </div>

          <div
            className={cn(
              'mt-4 flex items-start gap-2 rounded-lg border px-3 py-2.5',
              cf.situacao === 'fecha'
                ? 'border-emerald-200 bg-emerald-50'
                : cf.situacao === 'apertado'
                  ? 'border-amber-200 bg-amber-50'
                  : cf.situacao === 'incompleto'
                    ? 'border-border bg-muted/50'
                    : 'border-destructive/25 bg-destructive/5',
            )}
          >
            {cf.situacao === 'fecha' ? (
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle
                className={cn(
                  'mt-0.5 size-3.5 shrink-0',
                  cf.situacao === 'apertado' ? 'text-amber-600' : 'text-destructive',
                )}
              />
            )}
            <div>
              <p
                className={cn(
                  'text-[12px] font-bold',
                  cf.situacao === 'fecha'
                    ? 'text-emerald-800'
                    : cf.situacao === 'apertado'
                      ? 'text-amber-800'
                      : cf.situacao === 'incompleto'
                        ? 'text-foreground'
                        : 'text-destructive',
                )}
              >
                {rotuloSituacao}
              </p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                {cf.situacaoTexto}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* rodapé de números de apoio */}
      <div className="grid grid-cols-2 divide-x divide-border border-t border-border sm:grid-cols-4">
        <Apoio
          rotulo="Investimento"
          valor={brl(entradas.investimento)}
          detalhe={`${brl(entradas.cpl)} por lead`}
        />
        <Apoio
          rotulo="Investimento necessário"
          valor={brl(cf.investimentoNecessario)}
          detalhe={
            cf.faltaInvestimento > 0
              ? `faltam ${brl(cf.faltaInvestimento)}`
              : cf.faltaInvestimento < 0
                ? `sobra ${brl(Math.abs(cf.faltaInvestimento))}`
                : 'coberto'
          }
          destaque={cf.faltaInvestimento > 0 ? 'negativo' : 'positivo'}
        />
        <Apoio
          rotulo="Faturamento alcançável"
          valor={brl(cf.faturamentoAlcancavel)}
          detalhe={
            cf.gapFaturamento > 0 ? `${brl(cf.gapFaturamento)} abaixo da meta` : 'meta coberta'
          }
          destaque={cf.gapFaturamento > 0 ? 'negativo' : 'positivo'}
        />
        <Apoio
          rotulo="Avaliações necessárias"
          valor={num(
            cf.leadsNecessarios *
              (entradas.taxaAgendamento / 100) *
              (entradas.taxaComparecimento / 100),
          )}
          detalhe={
            entradas.capacidadeAvaliacoes > 0
              ? `capacidade ${num(entradas.capacidadeAvaliacoes)} · ${pct(diag.ocupacaoCapacidade)}`
              : 'capacidade não informada'
          }
          destaque={diag.ocupacaoCapacidade > 100 ? 'negativo' : undefined}
        />
      </div>
    </div>
  )
}

function Apoio({
  rotulo,
  valor,
  detalhe,
  destaque,
}: {
  rotulo: string
  valor: string
  detalhe: string
  destaque?: 'negativo' | 'positivo'
}) {
  return (
    <div className="px-4 py-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </p>
      <p className="mt-0.5 text-[14px] font-bold tabular-nums text-foreground">{valor}</p>
      <p
        className={cn(
          'mt-0.5 text-[10.5px]',
          destaque === 'negativo'
            ? 'font-semibold text-destructive'
            : destaque === 'positivo'
              ? 'font-semibold text-emerald-600'
              : 'text-muted-foreground',
        )}
      >
        {detalhe}
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// Demais blocos
// ─────────────────────────────────────────────────────────────────────────

function RitmoBanner({
  ritmo,
  totalDias,
  diaAtual,
  meta,
}: {
  ritmo: ReturnType<typeof calcularRitmo>
  totalDias: number
  diaAtual: number
  meta: number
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

  const faltaProjecao = meta - ritmo.projecaoMes.faturamento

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
              <Ajuda texto="Compara o que já foi realizado com o que era esperado até hoje para bater a meta de faturamento. Se o realizado está muito abaixo do esperado com o mês já avançado, corrigir depois fica caro." />
            </div>
            <p className={cn('mt-1 text-[15px] font-bold leading-snug', cores.texto)}>
              {ritmo.statusTexto}
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Dia {diaAtual} de {totalDias} · {pct(ritmo.percentualDoMes)} do mês decorrido
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Projeção do mês
          </p>
          <p className="text-[19px] font-bold leading-tight text-foreground">
            {brl(ritmo.projecaoMes.faturamento)}
          </p>
          <p
            className={cn(
              'text-[11px]',
              faltaProjecao > 0
                ? 'font-semibold text-destructive'
                : 'font-semibold text-emerald-600',
            )}
          >
            {faltaProjecao > 0
              ? `${brl(faltaProjecao)} abaixo da meta`
              : `${brl(Math.abs(faltaProjecao))} acima da meta`}
          </p>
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
              <div className="absolute inset-y-0 left-[90%] w-px bg-foreground/20" />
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

/** Necessidade de agenda — antes chamado de "capacidade", que era o nome errado. */
function AgendaCard({ entrar, cf }: { entrar: PlanoEntradas; cf: ReturnType<typeof confrontar> }) {
  const avaliacoesNecessarias =
    cf.leadsNecessarios * (entrar.taxaAgendamento / 100) * (entrar.taxaComparecimento / 100)
  const cap = entrar.capacidadeAvaliacoes
  const ocupacao = cap > 0 ? (avaliacoesNecessarias / cap) * 100 : 0
  const excede = ocupacao > 100

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center gap-2">
        <CalendarCheck className="size-[17px] text-foreground/60" />
        <h3 className="text-[14px] font-bold text-foreground">Necessidade de agenda</h3>
        <Ajuda texto="Quantas avaliações a meta exige e quanto isso ocupa da agenda real da clínica. Não é a capacidade que manda no plano — é a necessidade. A capacidade só diz se ela cabe." />
      </div>

      <div className="mb-1 flex items-baseline justify-between">
        <span
          className={cn(
            'text-[19px] font-bold tabular-nums',
            excede ? 'text-destructive' : ocupacao > 85 ? 'text-amber-600' : 'text-emerald-600',
          )}
        >
          {num(avaliacoesNecessarias)}
        </span>
        <span className="text-[11.5px] text-muted-foreground">
          avaliações · {pct(ocupacao)} da capacidade
        </span>
      </div>
      <Progress
        value={Math.min(100, ocupacao)}
        className={cn(
          'h-1.5',
          excede
            ? '[&>div]:bg-destructive'
            : ocupacao > 85
              ? '[&>div]:bg-amber-500'
              : '[&>div]:bg-emerald-500',
        )}
      />

      <div className="mt-3.5 space-y-2">
        <Linha rotulo="Avaliações necessárias" valor={num(avaliacoesNecessarias)} />
        <Linha
          rotulo="Capacidade da clínica"
          valor={cap > 0 ? `${num(cap)} avaliações/mês` : 'não informada'}
        />
        <Linha
          rotulo="Falta de agenda"
          valor={
            excede
              ? `${num(avaliacoesNecessarias - cap)} vagas`
              : `${num(cap - avaliacoesNecessarias)} vagas livres`
          }
          negativo={excede}
        />
        <Linha
          rotulo="Agendamentos necessários"
          valor={num(cf.leadsNecessarios * (entrar.taxaAgendamento / 100))}
        />
      </div>
    </div>
  )
}

function Linha({ rotulo, valor, negativo }: { rotulo: string; valor: string; negativo?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[12px] text-muted-foreground">{rotulo}</span>
      <span
        className={cn(
          'text-[12.5px] font-bold tabular-nums',
          negativo ? 'text-destructive' : 'text-foreground',
        )}
      >
        {valor}
      </span>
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
      rotulo: 'CAC (custo por cliente)',
      valor: brl(ind.cac),
      ajuda:
        'Investimento dividido pelos tratamentos que a verba consegue fechar. Não confundir com o custo por lead.',
    },
    {
      rotulo: 'Lucro depois da mídia',
      valor: brl(ind.lucroDepoisMidia),
      ajuda: `Margem bruta de ${brl(ind.margemBruta)} menos o investimento. É o número que diz se o mês realmente valeu.`,
    },
    {
      rotulo: 'ROAS',
      valor: `${num(ind.roas, 1)}×`,
      ajuda: 'Retorno sobre a mídia: quantos reais de faturamento cada real investido devolve.',
    },
    {
      rotulo: 'Mídia / faturamento',
      valor: pct(ind.midiaSobreFaturamento, 1),
      ajuda:
        'Percentual do faturamento consumido pela mídia. Quanto menor, mais sobra para a operação.',
    },
    {
      rotulo: 'Leads por dia útil',
      valor: num(ind.leadsPorDia, 1),
      ajuda: `Leads possíveis divididos por ${entradas.diasUteis} dias úteis. Ajuda a ver se a equipe de atendimento aguenta esse volume.`,
    },
  ]

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-3.5 flex items-center gap-2">
        <CircleDollarSign className="size-[17px] text-foreground/60" />
        <h3 className="text-[14px] font-bold text-foreground">Saúde financeira do plano</h3>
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

function CascataVisual({
  meta,
  realizado,
  entradas,
  ind,
}: {
  meta: Cascata
  realizado: Cascata
  entradas: PlanoEntradas
  ind: ReturnType<typeof indicadores>
}) {
  const etapas = [
    {
      chave: 'investimento' as const,
      rotulo: 'Investimento',
      sub: 'verba de mídia',
      icone: Megaphone,
      meta: entradas.investimento,
      feito: realizado.investimento,
      formato: 'brl' as const,
      mult: `÷ ${brl(entradas.cpl)} de CPL`,
      ajuda:
        'Verba disponível para tráfego pago. Dividida pelo custo do lead, define quantos leads a operação recebe.',
    },
    {
      chave: 'leads' as const,
      rotulo: 'Leads necessários',
      sub: 'o que a meta exige',
      icone: Users,
      meta: meta.leads,
      feito: realizado.leads,
      formato: 'num' as const,
      mult: null,
      ajuda:
        'Calculado a partir do faturamento desejado. Não é preenchido à mão: é a consequência das taxas de conversão e do ticket.',
    },
    {
      chave: 'agendamentos' as const,
      rotulo: 'Agendamentos',
      sub: 'avaliações marcadas',
      icone: CalendarDays,
      meta: meta.agendamentos,
      feito: realizado.agendamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaAgendamento)}`,
      ajuda:
        'Depende da velocidade da primeira resposta: lead respondido em minutos agenda muito mais que lead respondido no dia seguinte.',
    },
    {
      chave: 'comparecimentos' as const,
      rotulo: 'Comparecimentos',
      sub: 'pacientes que vieram',
      icone: CalendarCheck,
      meta: meta.comparecimentos,
      feito: realizado.comparecimentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaComparecimento)}`,
      ajuda:
        'A alavanca mais barata: confirmação no dia anterior e lembrete 2h antes sobem este número sem gastar um real a mais em mídia.',
    },
    {
      chave: 'fechamentos' as const,
      rotulo: 'Fechamentos',
      sub: 'tratamentos assinados',
      icone: Handshake,
      meta: meta.fechamentos,
      feito: realizado.fechamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaFechamento)}`,
      ajuda:
        'Subir 1 ponto aqui reduz os leads necessários mais rápido que qualquer aumento de verba. É onde o roteiro de proposta pesa.',
    },
    {
      chave: 'faturamento' as const,
      rotulo: 'Faturamento desejado',
      sub: 'a meta do mês',
      icone: Banknote,
      meta: meta.faturamento,
      feito: realizado.faturamento,
      formato: 'brl' as const,
      mult: null,
      ajuda:
        'O número soberano do plano. Tudo acima existe para entregá-lo — e é o único que você define por vontade própria.',
    },
  ]

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <Zap className="size-[18px] text-primary" />
        <h3 className="text-[15px] font-bold text-foreground">O caminho até a meta</h3>
        <Ajuda texto="De baixo para cima: a meta define quantos fechamentos, comparecimentos, agendamentos e leads são necessários. A barra compara o realizado com o necessário em cada etapa — a primeira barra vermelha de cima para baixo mostra onde o mês está travando." />
      </div>

      <div className="space-y-0">
        {etapas.map((et, i) => {
          const metaV = et.meta
          const feito = et.feito
          const p = metaV > 0 ? (feito / metaV) * 100 : 0
          const Icone = et.icone
          const ultima = i === etapas.length - 1
          const corBarra =
            p >= 95
              ? '[&>div]:bg-emerald-500'
              : p >= 80
                ? '[&>div]:bg-amber-500'
                : p > 0
                  ? '[&>div]:bg-destructive'
                  : ''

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

                  <div className="w-[104px] shrink-0 sm:w-[150px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-bold tabular-nums text-foreground">
                        {et.formato === 'brl' ? brl(feito) : num(feito)}
                      </span>
                      <span className="text-[10.5px] tabular-nums text-muted-foreground">
                        /{et.formato === 'brl' ? brl(metaV) : num(metaV)}
                      </span>
                    </div>
                    <Progress value={Math.min(100, p)} className={cn('mt-1 h-1', corBarra)} />
                  </div>
                </div>
              </div>

              {!ultima && (
                <div className="flex h-7 items-center justify-center gap-2">
                  <TrendingDown className="size-3 text-muted-foreground/40" />
                  {et.mult && (
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {et.mult}
                    </span>
                  )}
                  <TrendingDown className="size-3 text-muted-foreground/40" />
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
          ajuda="Retorno sobre o investimento em mídia."
        />
        <MiniInd
          rotulo="Mídia / faturamento"
          valor={pct(ind.midiaSobreFaturamento, 1)}
          ajuda="Percentual do faturamento consumido pela mídia."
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

// ─────────────────────────────────────────────────────────────────────────
// Editor do plano — começa pelo faturamento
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

  const cf = useMemo(() => confrontar(e), [e])
  const disp = useMemo(() => cascataDisponivel(e), [e])
  const indPrevia = useMemo(() => indicadores(disp, e), [disp, e])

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
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Plano de {rotuloMes(mes)}</DialogTitle>
          <DialogDescription>
            Comece pelo faturamento desejado. O sistema calcula quantos leads isso exige e compara
            com o que a sua verba de mídia consegue comprar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* META — primeiro e em destaque */}
          <div className="rounded-lg border-2 border-primary/30 bg-primary/[0.04] p-3.5">
            <div className="flex items-center gap-1.5">
              <Target className="size-3.5 text-primary" />
              <p className="text-[11px] font-bold uppercase tracking-wide text-primary">
                Quanto você quer faturar
              </p>
              <Ajuda texto="A meta do mês. Este número é soberano: nada no plano o altera. Todos os outros campos existem para mostrar o que é preciso fazer para chegar nele." />
            </div>
            <div className="relative mt-2">
              <Input
                id="faturamentoDesejado"
                type="number"
                step="1000"
                min="0"
                value={e.faturamentoDesejado === 0 ? '' : e.faturamentoDesejado}
                onChange={(ev) => campo('faturamentoDesejado', ev.target.value)}
                placeholder="300000"
                className="h-12 border-primary/30 pr-10 text-[19px] font-bold tabular-nums"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-semibold text-muted-foreground">
                R$
              </span>
            </div>
          </div>

          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <Megaphone className="size-3.5" />
              Tráfego pago
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {numField(
                'investimento',
                'Investimento mensal',
                'Verba de mídia disponível no mês. É ela que determina quantos leads você consegue comprar.',
                'R$',
                '500',
              )}
              {numField(
                'cpl',
                'Custo por lead',
                'Quanto custa cada contato que chega pelo anúncio.',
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
              {numField('diasUteis', 'Dias úteis', 'Dias de atendimento no mês.', undefined)}
            </div>
          </div>

          <Separator />

          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              <CalendarCheck className="size-3.5" />
              Agenda da clínica
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {numField(
                'capacidadeAvaliacoes',
                'Capacidade de avaliações/mês',
                'Quantas avaliações a clínica consegue atender. É o teto físico: se a meta exigir mais que isso, o gargalo é a cadeira, não a mídia.',
                undefined,
                '5',
              )}
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Avaliações que a meta exige
                </p>
                <p
                  className={cn(
                    'mt-0.5 text-[15px] font-bold tabular-nums',
                    cf.leadsNecessarios > 0 &&
                      e.capacidadeAvaliacoes > 0 &&
                      cf.leadsNecessarios *
                        (e.taxaAgendamento / 100) *
                        (e.taxaComparecimento / 100) >
                        e.capacidadeAvaliacoes
                      ? 'text-destructive'
                      : 'text-emerald-600',
                  )}
                >
                  {num(
                    cf.leadsNecessarios * (e.taxaAgendamento / 100) * (e.taxaComparecimento / 100),
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* PRÉVIA — meta primeiro */}
          <div className="rounded-lg border border-primary/20 bg-primary/[0.04] p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary">
              <Sparkles className="size-3.5" />O que o plano diz
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Faturamento
                </p>
                <p className="text-[13px] font-bold tabular-nums text-foreground">
                  {brl(cf.faturamentoDesejado)}
                </p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Leads necessários
                </p>
                <p className="text-[13px] font-bold tabular-nums text-foreground">
                  {num(cf.leadsNecessarios)}
                </p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Leads que a verba compra
                </p>
                <p
                  className={cn(
                    'text-[13px] font-bold tabular-nums',
                    cf.percentualCobertura >= 100 ? 'text-emerald-600' : 'text-destructive',
                  )}
                >
                  {num(cf.leadsPossiveis)}
                </p>
              </div>
              <div>
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  CAC
                </p>
                <p className="text-[13px] font-bold tabular-nums text-foreground">
                  {brl(indPrevia.cac)}
                </p>
              </div>
            </div>

            <div
              className={cn(
                'mt-2.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold',
                cf.situacao === 'fecha'
                  ? 'bg-emerald-100 text-emerald-800'
                  : cf.situacao === 'apertado'
                    ? 'bg-amber-100 text-amber-800'
                    : cf.situacao === 'incompleto'
                      ? 'bg-muted text-muted-foreground'
                      : 'bg-destructive/10 text-destructive',
              )}
            >
              {cf.situacao === 'fecha'
                ? `Fecha com folga de ${num(Math.abs(cf.faltaLeads))} leads.`
                : cf.situacao === 'incompleto'
                  ? 'Preencha meta, ticket e custo do lead para ver o confronto.'
                  : `Faltam ${num(cf.faltaLeads)} leads (${brl(cf.faltaInvestimento)} de mídia) para a meta.`}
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
