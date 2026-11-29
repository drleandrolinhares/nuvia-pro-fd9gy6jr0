import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Compass,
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
  cascataNecessaria,
  confrontar,
  diagnosticar,
  indicadores,
  leadsNecessarios,
  num,
  pct,
  sensibilidadeCpl,
  simular,
  vendaDiaria,
  vendaSemanal,
} from '@/lib/plano-comercial/motor'
import { CenarioLab } from './components/plano/CenarioLab'
import { EditorDiario } from './components/plano/EditorDiario'
import { HistoricoDiario } from './components/plano/HistoricoDiario'

// ─────────────────────────────────────────────────────────────────────────
// PALETA DOS BLOCOS
// Cada assunto tem uma cor fixa na página inteira. A cor não é enfeite:
// é o que permite ao gestor reconhecer o bloco de longe, em qualquer tela.
// ─────────────────────────────────────────────────────────────────────────

type TemaBloco = {
  nome: string
  borda: string
  fundo: string
  tinta: string
  iconeBg: string
  barra: string
  rodape: string
  chip: string
}

const TEMAS: Record<string, TemaBloco> = {
  meta: {
    nome: 'Meta',
    borda: 'border-[#0b1a2b]',
    fundo: 'bg-[#0b1a2b]',
    tinta: 'text-white',
    iconeBg: 'bg-white/12 text-white',
    barra: 'bg-white/20',
    rodape: 'bg-white/10 text-white',
    chip: 'bg-white/15 text-white',
  },
  // ── Os demais blocos usam a paleta de tokens do sistema.
  // Sky, violet e emerald do Tailwind NÃO estão no legacy-bridge nem no
  // tema: `text-sky-950` não existe no CSS gerado e o navegador cai no
  // preto herdado — foi o que aconteceu no print de 29/11/2026 (letras
  // escuras nas faixas). `--info`, `--warning`, `--accent` e `--success`
  // estão definidos em main.css e são seguros.
  trafego: {
    nome: 'Tráfego pago',
    borda: 'border-info/35',
    fundo: 'bg-info/[0.06]',
    tinta: 'text-foreground',
    iconeBg: 'bg-info text-white',
    barra: 'bg-info/25',
    rodape: 'bg-info/10 text-foreground',
    chip: 'bg-info text-white',
  },
  vendas: {
    nome: 'Valor e vendas',
    borda: 'border-secondary/60',
    fundo: 'bg-accent',
    tinta: 'text-foreground',
    iconeBg: 'bg-gold-ink text-white',
    barra: 'bg-secondary/45',
    rodape: 'bg-secondary/20 text-foreground',
    chip: 'bg-gold-ink text-white',
  },
  conversao: {
    nome: 'Conversão',
    borda: 'border-primary/25',
    fundo: 'bg-primary/[0.04]',
    tinta: 'text-foreground',
    iconeBg: 'bg-primary text-white',
    barra: 'bg-primary/25',
    rodape: 'bg-primary/[0.07] text-foreground',
    chip: 'bg-primary text-white',
  },
  agenda: {
    nome: 'Agenda',
    borda: 'border-success/35',
    fundo: 'bg-success/[0.06]',
    tinta: 'text-foreground',
    iconeBg: 'bg-success text-white',
    barra: 'bg-success/25',
    rodape: 'bg-success/10 text-foreground',
    chip: 'bg-success text-white',
  },
}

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
  taxa_agendamento: number
  taxa_comparecimento: number
  taxa_fechamento: number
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
  diasUteis: 22,
  taxaAgendamento: 50,
  taxaComparecimento: 40,
  taxaFechamento: 20,
}

function corDoNivel(n: Alerta['nivel']) {
  if (n === 'critico')
    return { borda: 'border-l-destructive', bg: 'bg-destructive/5', icone: 'text-destructive' }
  if (n === 'atencao')
    return { borda: 'border-l-amber-500', bg: 'bg-amber-50', icone: 'text-amber-600' }
  return { borda: 'border-l-emerald-500', bg: 'bg-emerald-50', icone: 'text-emerald-600' }
}

function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full text-current opacity-50 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
    if (!plano) return PADRAO
    return {
      faturamentoDesejado: Number(plano.faturamento_desejado ?? plano.meta_faturamento ?? 0),
      investimento: Number(plano.investimento_previsto),
      cpl: Number(plano.cpl_previsto),
      ticket: Number(plano.ticket_previsto),
      diasUteis: Number(plano.dias_uteis) || 22,
      taxaAgendamento: Number(plano.taxa_agendamento),
      taxaComparecimento: Number(plano.taxa_comparecimento),
      taxaFechamento: Number(plano.taxa_fechamento),
    }
  }, [plano])

  const cf = useMemo(() => confrontar(entradas), [entradas])
  const nec = useMemo(() => cascataNecessaria(entradas), [entradas])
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

  const totalDias = diasNoMes(mes)
  const hoje = new Date()
  const mesmoMes =
    Number(mes.slice(0, 4)) === hoje.getFullYear() &&
    Number(mes.slice(5, 7)) === hoje.getMonth() + 1
  const diaAtual = mesmoMes ? hoje.getDate() : totalDias

  const ritmo = useMemo(
    () => calcularRitmo(nec, realizado, totalDias, diaAtual),
    [nec, realizado, totalDias, diaAtual],
  )

  const sims = useMemo(() => simular(entradas), [entradas])
  const sens = useMemo(() => sensibilidadeCpl(entradas), [entradas])

  const salvarPlano = async (e: PlanoEntradas) => {
    setSalvando(true)
    try {
      const n = cascataNecessaria(e)
      const corpo = {
        mes,
        nome: `Plano ${rotuloMes(mes)}`,
        faturamento_desejado: e.faturamentoDesejado,
        investimento_previsto: e.investimento,
        cpl_previsto: e.cpl,
        ticket_previsto: e.ticket,
        dias_uteis: e.diasUteis,
        taxa_agendamento: e.taxaAgendamento,
        taxa_comparecimento: e.taxaComparecimento,
        taxa_fechamento: e.taxaFechamento,
        meta_leads: Math.round(n.leads),
        meta_agendamentos: Math.round(n.agendamentos),
        meta_comparecimentos: Math.round(n.comparecimentos),
        meta_fechamentos: Math.round(n.fechamentos),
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

      toast.success('Plano salvo', { description: `Bússola de ${rotuloMes(mes)} atualizada.` })
      setEditorAberto(false)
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
        <Skeleton className="h-52 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (schemaPendente) {
    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-5">
          <PageHeader
            eyebrow="COMERCIAL"
            title="Sala de Controle Comercial"
            description="A bússola do gestor: quanto faturar, quantos leads isso exige e se a verba paga a conta."
            icon={Compass}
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
            description="A bússola do gestor: quanto faturar, quantos leads isso exige e se a verba paga a conta."
            icon={Compass}
          />
          <div className="app-card rounded-xl border border-border bg-card p-8 text-center">
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary/10">
              <Compass className="size-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              Nenhum plano para {rotuloMes(mes)}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Comece pelo número que importa: quanto você quer faturar. A bússola calcula quantos
              leads isso exige e mostra se a sua verba de mídia paga a conta.
            </p>
            <Button className="mt-5" onClick={() => setEditorAberto(true)}>
              <Sparkles className="mr-2 size-4" />
              Montar a bússola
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

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-5 pb-10">
        {/* cabeçalho */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <PageHeader
            eyebrow="COMERCIAL · BÚSSOLA DO GESTOR"
            title="Sala de Controle Comercial"
            description="Quanto faturar, quantos leads isso exige, quanto investir e o que fazer hoje."
            icon={Compass}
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

        {/* 1. A BÚSSOLA */}
        <Bussola cf={cf} entradas={entradas} realizado={realizado} />

        {/* 2. O QUE O PLANO DIZ — destaque máximo */}
        <OQuePlanoDiz cf={cf} entradas={entradas} nec={nec} />

        {/* 3. ALERTA DA CONTA */}
        <AlertaConta cf={cf} entradas={entradas} />

        {/* 4. RITMO */}
        <RitmoBanner
          ritmo={ritmo}
          totalDias={totalDias}
          diaAtual={diaAtual}
          meta={cf.faturamentoDesejado}
        />

        {/* 5. NECESSIDADES POR PERÍODO */}
        <NecessidadesPeriodo cf={cf} entradas={entradas} nec={nec} />

        {/* 6. CAMINHO + DIAGNÓSTICO */}
        <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
          <CaminhoDaMeta nec={nec} realizado={realizado} entradas={entradas} cf={cf} />
          <OndeMexer diag={diag} />
        </div>

        {/* 7. SIMULADOR */}
        <CenarioLab entradas={entradas} simulacoes={sims} sensibilidade={sens} cf={cf} />

        {/* 8. HISTÓRICO */}
        <HistoricoDiario diarios={diarios} plano={nec} totalDias={totalDias} mes={mes} />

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
// 1. A BÚSSOLA — meta e leads, os dois números soberanos
// ─────────────────────────────────────────────────────────────────────────

function Bussola({
  cf,
  entradas,
  realizado,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  realizado: Cascata
}) {
  const cores = {
    fecha: { painel: 'bg-emerald-700', faixa: 'bg-emerald-600' },
    apertado: { painel: 'bg-amber-700', faixa: 'bg-amber-600' },
    nao_fecha: { painel: 'bg-[#8a1c1c]', faixa: 'bg-destructive' },
    incompleto: { painel: 'bg-slate-700', faixa: 'bg-slate-600' },
  }[cf.situacao]

  const rotulo = {
    fecha: 'A conta fecha',
    apertado: 'Aperta, mas fecha',
    nao_fecha: 'A conta não fecha',
    incompleto: 'Faltam dados',
  }[cf.situacao]

  const pctRealizado =
    cf.faturamentoDesejado > 0 ? (realizado.faturamento / cf.faturamentoDesejado) * 100 : 0
  const tratamentos = entradas.ticket > 0 ? cf.faturamentoDesejado / entradas.ticket : 0

  return (
    <div className="overflow-hidden rounded-xl border border-border shadow-card">
      <div className="grid lg:grid-cols-[1fr_1fr]">
        {/* META */}
        <div
          className={cn('sobre-escuro relative px-6 py-6 text-white sm:px-7 sm:py-7', cores.painel)}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-white/15">
              <Target className="size-4" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em]">
              Faturamento desejado
            </span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
              meta do mês
            </span>
          </div>

          <p className="mt-3 text-[42px] font-extrabold leading-none tracking-tight sm:text-[54px]">
            {brl(cf.faturamentoDesejado)}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
                Já faturado
              </p>
              <p className="text-[15px] font-bold tabular-nums">
                {brl(realizado.faturamento)}
                <span className="ml-1.5 text-[11px] font-semibold opacity-75">
                  {pct(pctRealizado)}
                </span>
              </p>
            </div>
            <div className="h-8 w-px bg-white/25" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
                Ticket médio
              </p>
              <p className="text-[15px] font-bold tabular-nums">{brl(entradas.ticket)}</p>
            </div>
            <div className="h-8 w-px bg-white/25" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">
                Tratamentos
              </p>
              <p className="text-[15px] font-bold tabular-nums">{num(tratamentos)}</p>
            </div>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${Math.min(100, pctRealizado)}%` }}
            />
          </div>
        </div>

        {/* LEADS */}
        <div className="bg-white px-6 py-6 sm:px-7 sm:py-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
              <Users className="size-4" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Leads necessários
            </span>
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
              calculado
            </span>
          </div>

          <p className="mt-3 text-[42px] font-extrabold leading-none tracking-tight text-foreground sm:text-[54px]">
            {num(cf.leadsNecessarios)}
          </p>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
            para faturar {brl(cf.faturamentoDesejado)} a {brl(entradas.ticket)} por tratamento e{' '}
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

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
                A verba compra
                <Ajuda texto="Investimento mensal dividido pelo custo de cada lead. Não é preenchido: é o que o seu dinheiro de mídia consegue pagar." />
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
            </div>

            <div className="flex items-center justify-between gap-2">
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
                {cf.situacao === 'incompleto'
                  ? 'Informe os dados do plano'
                  : cf.faltaLeads > 0
                    ? `Faltam ${num(cf.faltaLeads)} leads`
                    : `Sobra folga de ${num(Math.abs(cf.faltaLeads))} leads`}
              </span>
              <span className="text-[11.5px] font-bold tabular-nums text-muted-foreground">
                {pct(cf.percentualCobertura)} de cobertura
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* faixa de veredito */}
      <div
        className={cn(
          'sobre-escuro flex items-center gap-2 px-6 py-2.5 text-white sm:px-7',
          cores.faixa,
        )}
      >
        {cf.situacao === 'fecha' ? (
          <CheckCircle2 className="size-4 shrink-0" />
        ) : (
          <AlertTriangle className="size-4 shrink-0" />
        )}
        <p className="text-[12.5px] font-semibold">{rotulo}</p>
        <span className="text-[12px] opacity-85">— {cf.situacaoTexto}</span>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 2. O QUE O PLANO DIZ — o painel de leitura rápida
// ─────────────────────────────────────────────────────────────────────────

function OQuePlanoDiz({
  cf,
  entradas,
  nec,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  nec: Cascata
}) {
  const itens = [
    {
      tema: 'meta',
      rotulo: 'Faturamento desejado',
      valor: brl(cf.faturamentoDesejado),
      nota: 'a meta soberana do mês',
      icone: Target,
    },
    {
      tema: 'vendas',
      rotulo: 'Vender por dia útil',
      valor: brl(cf.vendaDiaria),
      nota: `${num(entradas.diasUteis)} dias úteis no mês`,
      icone: CalendarDays,
    },
    {
      tema: 'vendas',
      rotulo: 'Vender por semana',
      valor: brl(cf.vendaSemanal),
      nota: 'o mês dividido em 4 semanas',
      icone: CalendarDays,
    },
    {
      tema: 'trafego',
      rotulo: 'Investir por dia útil',
      valor: brl(entradas.diasUteis > 0 ? cf.investimentoNecessario / entradas.diasUteis : 0),
      nota: `de ${brl(cf.investimentoNecessario)} no mês`,
      icone: Megaphone,
    },
    {
      tema: 'trafego',
      rotulo: 'Investimento necessário',
      valor: brl(cf.investimentoNecessario),
      nota: `${num(cf.leadsNecessarios)} leads × ${brl(entradas.cpl)}`,
      icone: Megaphone,
      alarme: cf.faltaInvestimento > 0,
    },
    {
      tema: 'trafego',
      rotulo: 'Leads necessários',
      valor: num(cf.leadsNecessarios),
      nota: `${num(cf.leadsPossiveis)} é o que a verba compra`,
      icone: Users,
      alarme: cf.faltaLeads > 0,
    },
    {
      tema: 'conversao',
      rotulo: 'Tratamentos necessários',
      valor: num(nec.fechamentos),
      nota: `${pct(entradas.taxaFechamento)} de fechamento`,
      icone: Handshake,
    },
    {
      tema: 'agenda',
      rotulo: 'Avaliações necessárias',
      valor: num(nec.comparecimentos),
      nota: `${num(nec.agendamentos)} agendamentos`,
      icone: CalendarCheck,
    },
  ] as const

  const totalAlarmes = itens.filter((i: any) => i.alarme).length

  return (
    <div className="overflow-hidden rounded-xl border-2 border-primary/25 bg-gradient-to-br from-primary/[0.06] via-primary/[0.02] to-transparent shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 bg-primary/[0.06] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Zap className="size-[17px]" />
          </span>
          <div>
            <h2 className="text-[15px] font-bold leading-tight text-foreground">
              O que o plano diz
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              A leitura completa em oito números — do faturamento até o que a agenda precisa
              receber.
            </p>
          </div>
        </div>
        {totalAlarmes > 0 ? (
          <Badge variant="destructive" className="shrink-0">
            <AlertTriangle className="mr-1 size-3" />
            {totalAlarmes} ponto{totalAlarmes > 1 ? 's' : ''} em alerta
          </Badge>
        ) : (
          <Badge className="shrink-0 bg-emerald-600 hover:bg-emerald-600">
            <CheckCircle2 className="mr-1 size-3" />
            tudo coberto
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
        {itens.map((item, i) => {
          const t = TEMAS[item.tema]
          const Icone = item.icone
          const alarme = 'alarme' in item && item.alarme

          return (
            <div
              key={i}
              className={cn(
                'relative bg-card px-4 py-4 transition-colors',
                alarme && 'bg-destructive/[0.04]',
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded', t.iconeBg)}>
                  <Icone className="size-3.5" />
                </span>
                <span className="text-[10px] font-bold uppercase leading-tight tracking-wide text-muted-foreground">
                  {item.rotulo}
                </span>
              </div>
              <p
                className={cn(
                  'mt-2 text-[21px] font-extrabold leading-none tabular-nums',
                  alarme ? 'text-destructive' : 'text-foreground',
                )}
              >
                {item.valor}
              </p>
              <p className="mt-1 text-[10.5px] leading-tight text-muted-foreground">{item.nota}</p>
              {alarme && (
                <span className="absolute right-3 top-3 size-1.5 rounded-full bg-destructive" />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 3. ALERTA DA CONTA
// ─────────────────────────────────────────────────────────────────────────

function AlertaConta({
  cf,
  entradas,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
}) {
  if (cf.situacao === 'fecha' || cf.situacao === 'incompleto') {
    if (cf.situacao === 'incompleto') return null
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-4">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        <div>
          <p className="text-[13.5px] font-bold text-emerald-900">
            A conta fecha com folga de {num(Math.abs(cf.faltaLeads))} leads
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-emerald-800">
            Você planejou investir {brl(cf.investimentoDisponivel)} e precisa de{' '}
            {brl(cf.investimentoNecessario)}. A folga é de {brl(Math.abs(cf.faltaInvestimento))} —
            pode segurar esse valor ou usar para acelerar o mês.
          </p>
        </div>
      </div>
    )
  }

  const apertado = cf.situacao === 'apertado'

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border-2',
        apertado ? 'border-amber-300' : 'border-destructive/40',
      )}
    >
      <div
        className={cn(
          'sobre-escuro flex flex-wrap items-center gap-2.5 px-5 py-3 text-white',
          apertado ? 'bg-amber-600' : 'bg-destructive',
        )}
      >
        <AlertTriangle className="size-4 shrink-0" />
        <p className="text-[13px] font-bold">
          {apertado ? 'A conta aperta' : 'A conta não fecha'} — falta investimento
        </p>
      </div>

      <div className="grid gap-px bg-border/60 sm:grid-cols-3">
        <div className="bg-card px-5 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            Você investe
          </p>
          <p className="mt-1 text-[19px] font-extrabold tabular-nums text-foreground">
            {brl(cf.investimentoDisponivel)}
          </p>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            compra {num(cf.leadsPossiveis)} leads
          </p>
        </div>

        <div className="bg-card px-5 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            Deveria investir
          </p>
          <p className="mt-1 text-[19px] font-extrabold tabular-nums text-foreground">
            {brl(cf.investimentoNecessario)}
          </p>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            {num(cf.leadsNecessarios)} leads × {brl(entradas.cpl)}
          </p>
        </div>

        <div className={cn('px-5 py-4', apertado ? 'bg-amber-50' : 'bg-destructive/[0.06]')}>
          <p
            className={cn(
              'text-[10px] font-bold uppercase tracking-wide',
              apertado ? 'text-amber-800' : 'text-destructive',
            )}
          >
            Falta
          </p>
          <p
            className={cn(
              'mt-1 text-[19px] font-extrabold tabular-nums',
              apertado ? 'text-amber-700' : 'text-destructive',
            )}
          >
            {brl(cf.faltaInvestimento)}
          </p>
          <p
            className={cn(
              'mt-0.5 text-[10.5px] font-semibold',
              apertado ? 'text-amber-800' : 'text-destructive',
            )}
          >
            = {num(cf.faltaLeads)} leads a menos
          </p>
        </div>
      </div>

      <div className="bg-card px-5 py-3">
        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Do jeito que está, o mês fecha em{' '}
          <strong className="text-foreground">{brl(cf.faturamentoAlcancavel)}</strong> —{' '}
          <strong className={apertado ? 'text-amber-700' : 'text-destructive'}>
            {brl(cf.gapFaturamento)} abaixo
          </strong>{' '}
          da meta. Três saídas: subir a verba, baixar o custo do lead ou revisar a meta.
        </p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 4. RITMO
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
              <Ajuda texto="Compara o realizado com o esperado até hoje para bater a meta. Se o realizado está muito abaixo com o mês já avançado, corrigir depois fica caro." />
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
              'text-[11px] font-semibold',
              faltaProjecao > 0 ? 'text-destructive' : 'text-emerald-600',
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

// ─────────────────────────────────────────────────────────────────────────
// 5. NECESSIDADES POR PERÍODO
// ─────────────────────────────────────────────────────────────────────────

function NecessidadesPeriodo({
  cf,
  entradas,
  nec,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  nec: Cascata
}) {
  const semanas = 4
  const dias = Math.max(1, entradas.diasUteis)

  const linhas = [
    {
      tema: 'vendas',
      rotulo: 'Faturamento',
      mes: cf.faturamentoDesejado,
      semana: cf.vendaSemanal,
      dia: cf.vendaDiaria,
      formato: 'brl',
      icone: Banknote,
    },
    {
      tema: 'trafego',
      rotulo: 'Investimento em mídia',
      mes: cf.investimentoNecessario,
      semana: cf.investimentoNecessario / semanas,
      dia: cf.investimentoNecessario / dias,
      formato: 'brl',
      icone: Megaphone,
    },
    {
      tema: 'trafego',
      rotulo: 'Leads',
      mes: nec.leads,
      semana: nec.leads / semanas,
      dia: nec.leads / dias,
      formato: 'num',
      icone: Users,
    },
    {
      tema: 'conversao',
      rotulo: 'Agendamentos',
      mes: nec.agendamentos,
      semana: nec.agendamentos / semanas,
      dia: nec.agendamentos / dias,
      formato: 'num',
      icone: CalendarDays,
    },
    {
      tema: 'agenda',
      rotulo: 'Avaliações (comparecimentos)',
      mes: nec.comparecimentos,
      semana: nec.comparecimentos / semanas,
      dia: nec.comparecimentos / dias,
      formato: 'num',
      icone: CalendarCheck,
    },
    {
      tema: 'conversao',
      rotulo: 'Tratamentos fechados',
      mes: nec.fechamentos,
      semana: nec.fechamentos / semanas,
      dia: nec.fechamentos / dias,
      formato: 'num',
      icone: Handshake,
    },
  ] as const

  const fmt = (v: number, f: 'brl' | 'num') => (f === 'brl' ? brl(v) : num(v, v < 10 ? 1 : 0))

  return (
    <div className="app-card overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-[17px] text-primary" />
          <h3 className="text-[14px] font-bold text-foreground">Meta por período</h3>
          <Ajuda texto="A mesma meta quebrada em dia, semana e mês. Serve para a equipe saber, ao fim de cada dia, se está no caminho — sem precisar calcular nada." />
        </div>
        <span className="text-[11px] text-muted-foreground">
          {dias} dias úteis · {semanas} semanas
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="px-5 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Indicador
              </th>
              <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Por dia útil
              </th>
              <th className="px-3 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Por semana
              </th>
              <th className="px-5 py-2 text-right text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                No mês
              </th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => {
              const t = TEMAS[l.tema]
              const Icone = l.icone
              return (
                <tr key={l.rotulo} className="border-b border-border/60 last:border-0">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn('grid size-5 shrink-0 place-items-center rounded', t.iconeBg)}
                      >
                        <Icone className="size-3" />
                      </span>
                      <span className="text-[12.5px] font-medium text-foreground">{l.rotulo}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right text-[12.5px] font-bold tabular-nums text-foreground">
                    {fmt(l.dia, l.formato)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-[12.5px] tabular-nums text-muted-foreground">
                    {fmt(l.semana, l.formato)}
                  </td>
                  <td className="px-5 py-2.5 text-right text-[12.5px] font-bold tabular-nums text-foreground">
                    {fmt(l.mes, l.formato)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-border bg-muted/30 px-5 py-2.5">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          A coluna <strong className="text-foreground">por dia útil</strong> é a régua da operação:
          no fim de cada dia, é contra ela que a equipe se compara.
        </p>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 6a. CAMINHO DA META
// ─────────────────────────────────────────────────────────────────────────

function CaminhoDaMeta({
  nec,
  realizado,
  entradas,
  cf,
}: {
  nec: Cascata
  realizado: Cascata
  entradas: PlanoEntradas
  cf: ReturnType<typeof confrontar>
}) {
  const etapas = [
    {
      rotulo: 'Faturamento desejado',
      tema: 'meta',
      meta: cf.faturamentoDesejado,
      feito: realizado.faturamento,
      formato: 'brl' as const,
      mult: null as string | null,
      icone: Target,
    },
    {
      rotulo: 'Tratamentos',
      tema: 'conversao',
      meta: nec.fechamentos,
      feito: realizado.fechamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaFechamento)} de fechamento`,
      icone: Handshake,
    },
    {
      rotulo: 'Avaliações',
      tema: 'agenda',
      meta: nec.comparecimentos,
      feito: realizado.comparecimentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaComparecimento)} de comparecimento`,
      icone: CalendarCheck,
    },
    {
      rotulo: 'Agendamentos',
      tema: 'conversao',
      meta: nec.agendamentos,
      feito: realizado.agendamentos,
      formato: 'num' as const,
      mult: `× ${pct(entradas.taxaAgendamento)} de agendamento`,
      icone: CalendarDays,
    },
    {
      rotulo: 'Leads',
      tema: 'trafego',
      meta: nec.leads,
      feito: realizado.leads,
      formato: 'num' as const,
      mult: `÷ ${brl(entradas.cpl)} de custo por lead`,
      icone: Users,
    },
    {
      rotulo: 'Investimento',
      tema: 'trafego',
      meta: nec.investimento,
      feito: realizado.investimento,
      formato: 'brl' as const,
      mult: null,
      icone: Megaphone,
    },
  ] as const

  const fmt = (v: number, f: 'brl' | 'num') => (f === 'brl' ? brl(v) : num(v))

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-1 flex items-center gap-2">
        <Zap className="size-[17px] text-primary" />
        <h3 className="text-[14px] font-bold text-foreground">O caminho até a meta</h3>
        <Ajuda texto="Lido de cima para baixo: a meta define quantos tratamentos, quantas avaliações, quantos agendamentos, quantos leads e quanto investimento são necessários. A barra compara o realizado com o necessário." />
      </div>
      <p className="mb-4 text-[11.5px] text-muted-foreground">
        Da meta para o investimento — cada etapa com a taxa que a liga à anterior.
      </p>

      <div className="space-y-0">
        {etapas.map((et, i) => {
          const p = et.meta > 0 ? (et.feito / et.meta) * 100 : 0
          const t = TEMAS[et.tema]
          const Icone = et.icone
          const ultima = i === etapas.length - 1

          return (
            <div key={et.rotulo}>
              <div className="rounded-lg border border-border bg-card px-3 py-2.5 transition-colors hover:bg-muted/30">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn('grid size-7 shrink-0 place-items-center rounded', t.iconeBg)}
                    >
                      <Icone className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-bold uppercase tracking-wide text-foreground">
                        {et.rotulo}
                      </p>
                      <p className="text-[10.5px] text-muted-foreground">
                        necessário:{' '}
                        <strong className="text-foreground">{fmt(et.meta, et.formato)}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="w-[86px] shrink-0">
                    <p className="text-right text-[12px] font-bold tabular-nums text-foreground">
                      {fmt(et.feito, et.formato)}
                    </p>
                    <Progress
                      value={Math.min(100, p)}
                      className={cn(
                        'mt-1 h-1',
                        p >= 95
                          ? '[&>div]:bg-emerald-500'
                          : p >= 80
                            ? '[&>div]:bg-amber-500'
                            : p > 0
                              ? '[&>div]:bg-destructive'
                              : '',
                      )}
                    />
                  </div>
                </div>
              </div>

              {!ultima && (
                <div className="flex h-6 items-center justify-center">
                  {et.mult && (
                    <span className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
                      {et.mult}
                    </span>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 6b. ONDE MEXER
// ─────────────────────────────────────────────────────────────────────────

function OndeMexer({ diag }: { diag: ReturnType<typeof diagnosticar> }) {
  const pendencias = diag.alertas

  return (
    <div className="app-card rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="size-[18px] text-amber-500" />
          <h3 className="text-[15px] font-bold text-foreground">Onde mexer agora</h3>
          <Ajuda texto="Leitura automática do plano. A ordem é de prioridade: resolver o de cima costuma resolver os de baixo." />
        </div>
        <Badge variant={pendencias.length === 0 ? 'default' : 'secondary'} className="shrink-0">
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
            <p className="mt-1 text-[13px] leading-relaxed text-foreground">{diag.gargaloTexto}</p>
          </div>
        </div>
      </div>

      {pendencias.length === 0 ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-5 text-center">
          <CheckCircle2 className="mx-auto mb-2 size-6 text-emerald-600" />
          <p className="text-[13px] font-semibold text-emerald-800">
            Nada travando: a verba sustenta a meta e as taxas estão saudáveis.
          </p>
          <p className="mt-1 text-[12px] text-emerald-700">
            Mantenha o ritmo e vigie o comparecimento.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {pendencias.map((a, i) => {
            const c = corDoNivel(a.nivel)
            return (
              <div key={i} className={cn('rounded-lg border-l-[3px] px-3.5 py-3', c.borda, c.bg)}>
                <div className="flex items-start gap-2">
                  <AlertTriangle className={cn('mt-0.5 size-3.5 shrink-0', c.icone)} />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-foreground">{a.titulo}</p>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                      {a.texto}
                    </p>
                    <div className="mt-1.5 flex items-start gap-1.5">
                      <ArrowRight className="mt-[3px] size-3 shrink-0 text-foreground/50" />
                      <p className="text-[12px] font-medium leading-relaxed text-foreground">
                        {a.acao}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// EDITOR DO PLANO — blocos coloridos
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
  const nec = useMemo(() => cascataNecessaria(e), [e])
  const ind = useMemo(() => indicadores(cascataDisponivel(e), e), [e])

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
          className="h-9 bg-white pr-9 text-[13px] tabular-nums"
        />
        {sufixo && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11.5px] text-muted-foreground">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  )

  /* card de bloco colorido, reaproveitado em todas as seções */
  const bloco = (
    tema: keyof typeof TEMAS,
    titulo: string,
    subtitulo: string,
    Icone: React.ElementType,
    corpo: React.ReactNode,
    rodape?: React.ReactNode,
  ) => {
    const t = TEMAS[tema]
    return (
      <div className={cn('overflow-hidden rounded-xl border', t.borda, t.fundo)}>
        <div className="flex items-center gap-2.5 px-4 py-3">
          <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', t.iconeBg)}>
            <Icone className="size-4" />
          </span>
          <div className="min-w-0">
            <p className={cn('text-[11px] font-bold uppercase tracking-[0.1em]', t.tinta)}>
              {titulo}
            </p>
            <p className={cn('text-[11px] opacity-70', t.tinta)}>{subtitulo}</p>
          </div>
        </div>
        <div className="px-4 pb-4">{corpo}</div>
        {rodape && (
          <div className={cn('border-t px-4 py-3', t.rodape, 'border-current/10')}>{rodape}</div>
        )}
      </div>
    )
  }

  const faltaInv = cf.faltaInvestimento

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Compass className="size-[18px] text-primary" />
            Bússola de {rotuloMes(mes)}
          </DialogTitle>
          <DialogDescription>
            Preencha os quatro blocos. O sistema calcula os leads e mostra, em cada rodapé, se a
            conta fecha.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-1">
          {/* 1. META */}
          {bloco(
            'meta',
            '1 · A meta',
            'Quanto você quer faturar — o número que manda em tudo',
            Target,
            <div className="relative">
              <Input
                id="faturamentoDesejado"
                type="number"
                step="1000"
                min="0"
                value={e.faturamentoDesejado === 0 ? '' : e.faturamentoDesejado}
                onChange={(ev) => campo('faturamentoDesejado', ev.target.value)}
                placeholder="300000"
                className="h-12 border-[#0b1a2b]/25 bg-white pr-10 text-[22px] font-extrabold tabular-nums text-foreground"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] font-semibold text-muted-foreground">
                R$
              </span>
            </div>,
            <p className="text-[11.5px] leading-relaxed">
              Esta meta é <strong>soberana</strong>: nada no plano a altera. Todos os outros campos
              existem para mostrar o que é preciso fazer para chegar nela.
            </p>,
          )}

          {/* 2. TRÁFEGO PAGO */}
          {bloco(
            'trafego',
            '2 · Tráfego pago',
            'Quanto investir e quanto custa cada lead',
            Megaphone,
            <div className="grid gap-3 sm:grid-cols-2">
              {numField(
                'investimento',
                'Investimento mensal',
                'Verba de mídia disponível no mês. É ela que determina quantos leads você compra.',
                'R$',
                '500',
              )}
              {numField(
                'cpl',
                'Custo por lead',
                'Quanto custa cada contato vindo do anúncio.',
                'R$',
              )}
            </div>,
            /* ── RODAPÉ: a conta do investimento pelo custo do lead ── */
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide">
                  Deveria investir
                  <Ajuda texto="Leads necessários × custo do lead. É o investimento que a meta realmente exige — não o que você imaginou gastar." />
                </span>
                <span className="text-[16px] font-extrabold tabular-nums">
                  {brl(cf.investimentoNecessario)}
                </span>
              </div>
              <p className="text-[10.5px] opacity-80">
                {num(cf.leadsNecessarios)} leads × {brl(e.cpl)} de custo ={' '}
                {brl(cf.investimentoNecessario)}
              </p>

              {cf.situacao !== 'incompleto' &&
                (faltaInv > 0 ? (
                  <div className="flex items-start gap-1.5 rounded-md bg-white/70 px-2.5 py-1.5">
                    <AlertTriangle className="mt-[2px] size-3 shrink-0 text-destructive" />
                    <p className="text-[11px] font-semibold leading-snug text-destructive">
                      Faltam {brl(faltaInv)} de verba — a meta não fecha com{' '}
                      {brl(cf.investimentoDisponivel)}. A verba atual compra só{' '}
                      {num(cf.leadsPossiveis)} dos {num(cf.leadsNecessarios)} leads.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-1.5 rounded-md bg-white/70 px-2.5 py-1.5">
                    <CheckCircle2 className="mt-[2px] size-3 shrink-0 text-emerald-600" />
                    <p className="text-[11px] font-semibold leading-snug text-emerald-700">
                      Verba coberta: sobram {brl(Math.abs(faltaInv))} — a conta fecha com folga.
                    </p>
                  </div>
                ))}
            </div>,
          )}

          {/* 3. VALOR E VENDAS */}
          {bloco(
            'vendas',
            '3 · Valor e vendas',
            'O ticket médio e a meta quebrada em dia e semana',
            CircleDollarSign,
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {numField(
                  'ticket',
                  'Ticket médio',
                  'Valor médio de um tratamento fechado. Divide a meta para saber quantos tratamentos são necessários.',
                  'R$',
                  '100',
                )}
                {numField(
                  'diasUteis',
                  'Dias úteis',
                  'Dias de atendimento no mês. Divide a meta para saber quanto vender por dia.',
                )}
              </div>

              {/* calculados: não são campos, são leituras */}
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-amber-200 bg-white px-3 py-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    Vendas por dia útil
                  </p>
                  <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-amber-900">
                    {brl(vendaDiaria(e))}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {brl(e.faturamentoDesejado)} ÷ {num(e.diasUteis)} dias
                  </p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-white px-3 py-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    Vendas por semana
                  </p>
                  <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-amber-900">
                    {brl(vendaSemanal(e))}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {brl(e.faturamentoDesejado)} ÷ 4 semanas
                  </p>
                </div>
              </div>
            </>,
            <p className="text-[11px] leading-relaxed">
              A meta por dia é a régua do fechamento diário: ao fim de cada dia, comparar o vendido
              com {brl(vendaDiaria(e))} diz se a equipe está adiantada ou atrasada.
            </p>,
          )}

          {/* 4. CONVERSÃO */}
          {bloco(
            'conversao',
            '4 · Conversão',
            'De 100 leads até o tratamento assinado',
            TrendingUp,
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
                'De cada 100 que aparecem, quantos fecham.',
                '%',
              )}
            </div>,
            <p className="text-[11px] leading-relaxed">
              Conversão total:{' '}
              <strong>
                {pct(
                  (e.taxaAgendamento / 100) *
                    (e.taxaComparecimento / 100) *
                    (e.taxaFechamento / 100) *
                    100,
                  2,
                )}
              </strong>{' '}
              — de cada 100 leads,{' '}
              {num(
                (e.taxaAgendamento / 100) *
                  (e.taxaComparecimento / 100) *
                  (e.taxaFechamento / 100) *
                  100,
                2,
              )}{' '}
              fecham tratamento.
            </p>,
          )}

          {/* 5. NECESSIDADE DE AGENDA */}
          {bloco(
            'agenda',
            '5 · Necessidade de agenda',
            'O que a meta exige que a clínica atenda',
            CalendarCheck,
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Avaliações
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-emerald-900">
                  {num(nec.comparecimentos)}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Agendamentos
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-emerald-900">
                  {num(nec.agendamentos)}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2.5">
                <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Por dia útil
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-emerald-900">
                  {num(e.diasUteis > 0 ? nec.comparecimentos / e.diasUteis : 0, 1)}
                </p>
              </div>
            </div>,
            <p className="text-[11px] leading-relaxed">
              Calculado — não se preenche. Se a clínica não conseguir atender esse volume, o gargalo
              é a agenda, não a mídia.
            </p>,
          )}

          {/* O QUE O PLANO DIZ — destaque */}
          <div className="overflow-hidden rounded-xl border-2 border-primary/30 bg-primary/[0.05]">
            <div className="flex items-center gap-2 border-b border-primary/20 bg-primary/[0.08] px-4 py-2.5">
              <Sparkles className="size-4 text-primary" />
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-primary">
                O que o plano diz
              </p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
              {[
                { r: 'Faturamento', v: brl(cf.faturamentoDesejado), alerta: false },
                { r: 'Leads', v: num(cf.leadsNecessarios), alerta: cf.faltaLeads > 0 },
                { r: 'Investimento', v: brl(cf.investimentoNecessario), alerta: faltaInv > 0 },
                { r: 'CAC', v: brl(ind.cac), alerta: ind.cacSobreTicket > 50 },
                { r: 'Por dia', v: brl(cf.vendaDiaria), alerta: false },
                { r: 'Por semana', v: brl(cf.vendaSemanal), alerta: false },
                { r: 'Tratamentos', v: num(nec.fechamentos), alerta: false },
                { r: 'Avaliações', v: num(nec.comparecimentos), alerta: false },
              ].map((i) => (
                <div key={i.r} className="bg-card px-3 py-2.5">
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    {i.r}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-[13px] font-extrabold tabular-nums',
                      i.alerta ? 'text-destructive' : 'text-foreground',
                    )}
                  >
                    {i.v}
                  </p>
                </div>
              ))}
            </div>
            <div
              className={cn(
                'px-4 py-2.5 text-[11.5px] font-semibold',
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
