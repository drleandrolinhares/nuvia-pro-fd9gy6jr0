import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
  ExternalLink,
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
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'
import { addMonths, format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'

import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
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
  ORIGEM_TRAFEGO_PAGO,
  brl,
  calcularRitmo,
  cascataDisponivel,
  cascataNecessaria,
  confrontar,
  diagnosticar,
  indicadores,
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
// Cores por assunto. Só tokens do tema — ver nota em main.css sobre
// `.text-white` e sobre tons sky/violet que não existem no Tailwind daqui.
// ─────────────────────────────────────────────────────────────────────────

const T: Record<string, { borda: string; fundo: string; iconeBg: string }> = {
  meta: {
    borda: 'border-primary/25',
    fundo: 'bg-primary/[0.05]',
    iconeBg: 'bg-primary text-primary-foreground',
  },
  trafego: {
    borda: 'border-info/30',
    fundo: 'bg-info/[0.06]',
    iconeBg: 'bg-info text-info-foreground',
  },
  vendas: { borda: 'border-secondary/55', fundo: 'bg-accent', iconeBg: 'bg-gold-ink text-white' },
  conversao: {
    borda: 'border-primary/20',
    fundo: 'bg-muted/50',
    iconeBg: 'bg-primary text-primary-foreground',
  },
  agenda: {
    borda: 'border-success/30',
    fundo: 'bg-success/[0.06]',
    iconeBg: 'bg-success text-success-foreground',
  },
}

type PlanoRow = {
  id: string
  mes: string
  faturamento_desejado: number
  investimento_previsto: number
  cpl_previsto: number
  ticket_previsto: number
  taxa_agendamento: number
  taxa_comparecimento: number
  taxa_fechamento: number
  dias_uteis: number
  meta_faturamento: number
}

type DiarioRow = {
  id: string
  data: string
  leads: number
  agendamentos: number
  comparecimentos: number
  observacao: string | null
}

// ─────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────

const mesISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`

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

/**
 * Meses que o seletor oferece.
 *
 * Antes só existia o mês corrente, então não havia como planejar dezembro
 * em 29 de novembro. Agora: meses que já têm plano no banco + o mês atual +
 * os 12 meses seguintes, em ordem decrescente.
 */
function montarListaMeses(comPlano: string[]): string[] {
  const set = new Set<string>(comPlano)
  const hoje = new Date()
  for (let i = 0; i <= 12; i++)
    set.add(mesISO(addMonths(new Date(hoje.getFullYear(), hoje.getMonth(), 1), i)))
  return Array.from(set).sort((a, b) => b.localeCompare(a))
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

function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-4 shrink-0 items-center justify-center rounded-full opacity-45 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Como funciona"
        >
          <Info className="size-3" />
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
  /**
   * Vendas concretizadas marcadas com origem da venda "Tráfego Pago".
   * É o elo que faltava (29/11/2026): marcar a venda em Vendas Concretizadas
   * passa a refletir AQUI, sem ninguém digitar de novo. Séries e percentuais
   * ficam no lançamento diário; o dinheiro que entra vem da venda real.
   */
  const [vendasTrafego, setVendasTrafego] = useState<{ qtd: number; valor: number }>({
    qtd: 0,
    valor: 0,
  })
  const [vendas, setVendas] = useState<{ qtd: number; valor: number }>({ qtd: 0, valor: 0 })
  const [origemId, setOrigemId] = useState<string | null>(null)
  const [mes, setMes] = useState(mesISO(new Date()))
  const [meses, setMeses] = useState<string[]>([])
  const [editorAberto, setEditorAberto] = useState(false)
  const [diarioAberto, setDiarioAberto] = useState(false)
  const [schemaPendente, setSchemaPendente] = useState<string | null>(null)

  const carregarMeses = useCallback(async () => {
    const { data } = await supabase
      .from('plano_comercial')
      .select('mes')
      .order('mes', { ascending: false })
      .limit(48)
    setMeses(montarListaMeses(((data as { mes: string }[] | null) ?? []).map((r) => r.mes)))
  }, [])

  /** Id da origem que alimenta esta tela. */
  const carregarOrigem = useCallback(async () => {
    const { data } = await supabase
      .from('funil_origens')
      .select('id')
      .eq('nome', ORIGEM_TRAFEGO_PAGO)
      .maybeSingle()
    setOrigemId((data as { id: string } | null)?.id ?? null)
  }, [])

  /**
   * Vendas do mês com origem Tráfego Pago: é daqui que vêm o faturamento e os
   * fechamentos realizados. Nenhuma venda é alterada — só lida.
   */
  const carregarVendas = useCallback(async (id: string | null, mesRef: string) => {
    if (!id) {
      setVendas({ qtd: 0, valor: 0 })
      return
    }
    const inicio = `${mesRef.slice(0, 7)}-01`
    const fim = `${mesRef.slice(0, 7)}-${String(diasNoMes(mesRef)).padStart(2, '0')}`
    const { data } = await supabase
      .from('vendas_confirmadas')
      .select('id, valor_tratamento, data_fechamento')
      .eq('origem_id', id)
      .gte('data_fechamento', inicio)
      .lte('data_fechamento', fim)

    const lista = (data as { valor_tratamento: number }[] | null) ?? []
    setVendas({
      qtd: lista.length,
      valor: lista.reduce((s, v) => s + Number(v.valor_tratamento ?? 0), 0),
    })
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

      setPlano(p as PlanoRow)
      const { data: d } = await supabase
        .from('plano_comercial_diario')
        .select('*')
        .eq('plano_id', (p as PlanoRow).id)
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
    carregarOrigem()
  }, [carregarMeses, carregarOrigem])

  /**
   * Soma as vendas do mês marcadas com origem da venda "Tráfego Pago".
   * Roda independente do plano existir: mesmo num mês sem bússola montada,
   * o realizado do tráfego continua visível.
   */
  const carregarVendasTrafego = useCallback(async () => {
    try {
      const { data: origem } = await supabase
        .from('origem_venda')
        .select('id')
        .eq('nome', 'Tráfego Pago')
        .maybeSingle()

      const origemId = (origem as { id: string } | null)?.id
      if (!origemId) {
        setVendasTrafego({ qtd: 0, valor: 0 })
        return
      }

      const inicio = `${mes}-01`
      const fim = `${mes}-${String(diasNoMes(mes)).padStart(2, '0')}`

      const { data } = await supabase
        .from('vendas_confirmadas')
        .select('valor_tratamento')
        .eq('origem_venda_id', origemId)
        .gte('data_fechamento', inicio)
        .lte('data_fechamento', fim)

      const linhas = (data as { valor_tratamento: number | string }[] | null) ?? []
      setVendasTrafego({
        qtd: linhas.length,
        valor: linhas.reduce((s, v) => s + Number(v.valor_tratamento ?? 0), 0),
      })
    } catch {
      // Tabela/coluna ausente não pode derrubar a Sala de Controle.
      setVendasTrafego({ qtd: 0, valor: 0 })
    }
  }, [mes])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    carregarVendasTrafego()
  }, [carregarVendasTrafego])

  useEffect(() => {
    carregarVendas(origemId, mes)
  }, [origemId, mes, carregarVendas])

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

  /**
   * Quantos FECHAMENTOS a meta exige com o ticket do plano.
   * Fica no escopo da página porque o cartão do ticket médio, no topo, e a
   * bússola usam esse mesmo número.
   */
  const fechamentos = entradas.ticket > 0 ? cf.faturamentoDesejado / entradas.ticket : 0

  /**
   * Realizado: leads/agendamentos/comparecimentos vêm do lançamento diário;
   * fechamentos e faturamento vêm das vendas concretizadas. O investimento
   * não é medido aqui — quem controla a verba é o dono com a agência.
   */
  const realizado: Cascata = useMemo(() => {
    const base = diarios.reduce(
      (acc, d) => ({
        leads: acc.leads + Number(d.leads ?? 0),
        agendamentos: acc.agendamentos + Number(d.agendamentos ?? 0),
        comparecimentos: acc.comparecimentos + Number(d.comparecimentos ?? 0),
      }),
      { leads: 0, agendamentos: 0, comparecimentos: 0 },
    )
    return {
      investimento: 0,
      leads: base.leads,
      agendamentos: base.agendamentos,
      comparecimentos: base.comparecimentos,
      fechamentos: vendas.qtd,
      faturamento: vendas.valor,
    }
  }, [diarios, vendas])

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

  if (carregando) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    )
  }

  if (schemaPendente) {
    return (
      <TooltipProvider delayDuration={150}>
        <div className="space-y-4">
          <PageHeader eyebrow="COMERCIAL" title="Sala de Controle Comercial" icon={Compass} />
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
                  Rode as migrações no SQL Editor do Supabase e recarregue.
                </p>
                <p className="mt-2 rounded-md bg-muted px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
                  {schemaPendente}
                </p>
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
        <div className="space-y-4">
          <PageHeader
            eyebrow="COMERCIAL"
            title="Sala de Controle Comercial"
            description="A bússola do gestor: quanto faturar, quantos leads isso exige e se a verba paga a conta."
            icon={Compass}
            actions={
              <div className="flex items-center gap-2">
                <Select value={mes} onValueChange={setMes}>
                  <SelectTrigger className="h-9 w-[172px]">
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
                {/* Mesmo botão da tela principal: ao olhar outro mês, um clique
                    volta para o mês corrente. */}
                {mes !== mesISO(hoje) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setMes(mesISO(hoje))}
                    title="Voltar ao mês atual"
                  >
                    <CalendarCheck className="mr-1.5 size-3.5" />
                    Mês atual
                  </Button>
                )}
                <Button size="sm" onClick={() => setEditorAberto(true)}>
                  <Sparkles className="mr-1.5 size-3.5" />
                  Montar a bússola
                </Button>
              </div>
            }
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
              Montar a bússola de {rotuloMes(mes)}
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
      <div className="space-y-3.5 pb-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <PageHeader
            eyebrow="COMERCIAL · BÚSSOLA DO GESTOR"
            title="Sala de Controle Comercial"
            description="Quanto faturar, quantos leads isso exige, quanto investir e o que fazer hoje."
            icon={Compass}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className="h-9 w-[172px]">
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
            {mes !== mesISO(hoje) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMes(mesISO(hoje))}
                title="Voltar ao mês atual"
              >
                <CalendarCheck className="mr-1.5 size-3.5" />
                Mês atual
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setEditorAberto(true)}>
              <Pencil className="mr-1.5 size-3.5" />
              Editar plano
            </Button>
            {/* Realizado do Tráfego Pago, vindo de Vendas Concretizadas.
                Não é campo: é leitura das vendas marcadas com origem
                "Tráfego Pago" no mês selecionado. */}
            <div className="ml-auto flex items-center gap-2 rounded-lg border border-[hsl(var(--info))]/40 bg-[hsl(var(--info))]/10 px-3 py-1.5">
              <Megaphone className="size-3.5 text-[hsl(var(--info))]" />
              <span className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Tráfego pago no mês
              </span>
              <span className="text-[13px] font-extrabold tabular-nums text-foreground">
                {vendasTrafego.qtd} {vendasTrafego.qtd === 1 ? 'venda' : 'vendas'}
              </span>
              <span className="text-[12px] font-bold tabular-nums text-foreground">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                  vendasTrafego.valor,
                )}
              </span>
            </div>
            <Button size="sm" onClick={() => setDiarioAberto(true)}>
              <CalendarCheck className="mr-1.5 size-3.5" />
              Lançar o dia
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/comercial/vendas">
                <ExternalLink className="mr-1.5 size-3.5" />
                Vendas
              </Link>
            </Button>
          </div>
        </div>

        {/* ────────────────────────────────────────────────────────────────
            TICKET MÉDIO EM DESTAQUE (pedido do LEANDRO, 29/11/2026)

            "Preciso que o ticket médio configurado sempre apareça nesta tela;
             se eu mudar, o apresentado muda também; e preciso que as pessoas
             tenham clareza do ticket médio."

            Ler `entradas.ticket`, que vem do plano salvo daquele mês: mudar no
            "Editar plano" e salvar reflete aqui na hora, sem outro lugar para
            atualizar. Fica no topo, antes da bússola, porque é o número que
            multiplica todo o resto.
            ──────────────────────────────────────────────────────────────── */}
        <div className="overflow-hidden rounded-xl border-2 border-gold-ink/40 bg-card shadow-card">
          <div className="grid gap-0 md:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
            <div className="bg-gold-ink px-4 py-3 text-white sobre-escuro">
              <div className="flex items-center gap-1.5">
                <CircleDollarSign className="size-3.5 opacity-85" />
                <span className="text-[9.5px] font-bold uppercase tracking-[0.12em] opacity-85">
                  Ticket médio do plano
                </span>
              </div>
              <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight tabular-nums">
                {brl(entradas.ticket)}
              </p>
              <p className="mt-1 text-[10px] leading-tight opacity-85">cada fechamento vale isto</p>
            </div>

            <div className="grid gap-2 px-4 py-3 sm:grid-cols-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                  Fechamentos p/ a meta
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-foreground">
                  {num(fechamentos)}
                </p>
                <p className="text-[9.5px] leading-tight text-muted-foreground">
                  {brl(cf.faturamentoDesejado)} ÷ {brl(entradas.ticket)}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                  Se o ticket subir 10%
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-success">
                  {num(entradas.ticket > 0 ? cf.faturamentoDesejado / (entradas.ticket * 1.1) : 0)}
                </p>
                <p className="text-[9.5px] leading-tight text-muted-foreground">
                  {num(
                    Math.max(
                      0,
                      fechamentos -
                        (entradas.ticket > 0
                          ? cf.faturamentoDesejado / (entradas.ticket * 1.1)
                          : 0),
                    ),
                  )}{' '}
                  fechamentos a menos
                </p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                  Mesmos {num(fechamentos)} fecham., +10%
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold tabular-nums text-gold-ink">
                  {brl(fechamentos * entradas.ticket * 1.1)}
                </p>
                <p className="text-[9.5px] leading-tight text-muted-foreground">
                  +{brl(fechamentos * entradas.ticket * 0.1)} sem vender mais
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/40 px-4 py-1.5">
            <p className="text-[10px] leading-tight text-muted-foreground">
              O ticket médio multiplica o resultado:{' '}
              <strong className="text-foreground">mesmo número de fechamentos</strong> com ticket
              maior entrega mais dinheiro.
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-[10px]"
              onClick={() => setEditorAberto(true)}
            >
              <Pencil className="mr-1 size-3" />
              Alterar ticket
            </Button>
          </div>
        </div>

        <Bussola
          cf={cf}
          entradas={entradas}
          realizado={realizado}
          vendas={vendas}
          temOrigem={!!origemId}
        />
        <OQuePlanoDiz cf={cf} entradas={entradas} nec={nec} />

        <div className="grid gap-3.5 xl:grid-cols-2">
          <MetaPorPeriodo cf={cf} entradas={entradas} nec={nec} />
          <OndeMexer diag={diag} />
        </div>

        <div className="grid gap-3.5 xl:grid-cols-[1.15fr_1fr]">
          <RitmoBanner
            ritmo={ritmo}
            totalDias={totalDias}
            diaAtual={diaAtual}
            meta={cf.faturamentoDesejado}
          />
          <CaminhoDaMeta nec={nec} realizado={realizado} entradas={entradas} cf={cf} />
        </div>

        <CenarioLab entradas={entradas} simulacoes={sims} sensibilidade={sens} cf={cf} />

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
          vendasTrafego={vendas}
        />
      </div>
    </TooltipProvider>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 1. BÚSSOLA
// ─────────────────────────────────────────────────────────────────────────

function Bussola({
  cf,
  entradas,
  realizado,
  vendas,
  temOrigem,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  realizado: Cascata
  vendas: { qtd: number; valor: number }
  temOrigem: boolean
}) {
  const ok = cf.situacao === 'fecha'
  const aperta = cf.situacao === 'apertado'
  const pctReal =
    cf.faturamentoDesejado > 0
      ? Math.min(100, (realizado.faturamento / cf.faturamentoDesejado) * 100)
      : 0
  /**
   * FECHAMENTOS, não "tratamentos" (correção do LEANDRO, 29/11/2026).
   *
   * A conta é a mesma — meta ÷ ticket —, mas o nome estava errado e escondia
   * o que o número realmente é: quantidade de VENDAS a fazer. Um paciente pode
   * fechar mais de um tratamento, então "tratamentos" não é unidade de venda.
   */
  const fechamentos = entradas.ticket > 0 ? cf.faturamentoDesejado / entradas.ticket : 0

  return (
    <div className="overflow-hidden rounded-xl border border-border shadow-card">
      <div className="grid lg:grid-cols-2">
        <div className="sobre-escuro relative bg-primary px-6 py-5 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-white/15">
              <Target className="size-4" />
            </span>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em]">
              Faturamento desejado
            </span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9.5px] font-bold">
              meta do mês
            </span>
          </div>

          <p className="mt-2.5 text-[40px] font-extrabold leading-none tracking-tight sm:text-[46px]">
            {brl(cf.faturamentoDesejado)}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-wide opacity-70">
                Faturado (vendas reais)
              </p>
              <p className="text-[14px] font-bold tabular-nums">
                {brl(realizado.faturamento)}
                <span className="ml-1.5 text-[10.5px] opacity-75">{pct(pctReal)}</span>
              </p>
            </div>
            <div className="h-7 w-px bg-white/25" />
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-wide opacity-70">
                Ticket médio
              </p>
              <p className="text-[14px] font-bold tabular-nums">{brl(entradas.ticket)}</p>
            </div>
            <div className="h-7 w-px bg-white/25" />
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-wide opacity-70">
                Fechamentos
              </p>
              <p className="text-[14px] font-bold tabular-nums">{num(fechamentos)}</p>
            </div>
          </div>

          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-white" style={{ width: `${pctReal}%` }} />
          </div>

          <p className="mt-2 flex items-center gap-1 text-[9.5px] opacity-75">
            <Link to="/comercial/vendas" className="underline underline-offset-2 hover:opacity-100">
              {temOrigem
                ? `${vendas.qtd} venda(s) com origem ${ORIGEM_TRAFEGO_PAGO} neste mês`
                : 'Origem Tráfego Pago ainda não existe no funil'}
            </Link>
          </p>
        </div>

        <div className="bg-card px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
              <Users className="size-4" />
            </span>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Leads necessários
            </span>
            <span className="rounded-full bg-primary px-2 py-0.5 text-[9.5px] font-bold text-primary-foreground">
              calculado
            </span>
          </div>

          <p className="mt-2.5 text-[40px] font-extrabold leading-none tracking-tight text-foreground sm:text-[46px]">
            {num(cf.leadsNecessarios)}
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            para faturar {brl(cf.faturamentoDesejado)} a {brl(entradas.ticket)} por fechamento e{' '}
            {pct(
              (entradas.taxaAgendamento / 100) *
                (entradas.taxaComparecimento / 100) *
                (entradas.taxaFechamento / 100) *
                100,
              2,
            )}{' '}
            de conversão
          </p>

          <div className="mt-3.5 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                A verba compra
                <Ajuda texto="Investimento mensal dividido pelo custo de cada lead. É o que o seu dinheiro de mídia consegue pagar." />
              </span>
              <span className="text-[13px] font-bold tabular-nums text-foreground">
                {num(cf.leadsPossiveis)} leads
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full',
                  ok ? 'bg-success' : aperta ? 'bg-warning' : 'bg-destructive',
                )}
                style={{ width: `${Math.min(100, cf.percentualCobertura)}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'text-[11.5px] font-semibold',
                  ok ? 'text-success' : aperta ? 'text-warning' : 'text-destructive',
                )}
              >
                {cf.situacao === 'incompleto'
                  ? 'Informe os dados do plano'
                  : cf.faltaLeads > 0
                    ? `Faltam ${num(cf.faltaLeads)} leads`
                    : `Sobra folga de ${num(Math.abs(cf.faltaLeads))} leads`}
              </span>
              <span className="text-[11px] font-bold tabular-nums text-muted-foreground">
                {pct(cf.percentualCobertura)} de cobertura
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-border border-t border-border bg-muted/30 sm:grid-cols-4">
        <Celula
          rotulo="Você investe"
          valor={brl(cf.investimentoDisponivel)}
          nota={`${num(cf.leadsPossiveis)} leads`}
        />
        <Celula
          rotulo="Deveria investir"
          valor={brl(cf.investimentoNecessario)}
          nota={`${num(cf.leadsNecessarios)} × ${brl(entradas.cpl)}`}
        />
        <Celula
          rotulo={cf.faltaInvestimento > 0 ? 'Falta' : 'Sobra'}
          valor={brl(Math.abs(cf.faltaInvestimento))}
          nota={`${num(Math.abs(cf.faltaLeads))} leads`}
          tom={cf.faltaInvestimento > 0 ? 'ruim' : 'bom'}
        />
        <Celula
          rotulo="Faturamento alcançável"
          valor={brl(cf.faturamentoAlcancavel)}
          nota={cf.gapFaturamento > 0 ? `${brl(cf.gapFaturamento)} abaixo` : 'meta coberta'}
          tom={cf.gapFaturamento > 0 ? 'ruim' : 'bom'}
        />
      </div>

      <div
        className={cn(
          'sobre-escuro flex items-center gap-2 px-6 py-2',
          ok ? 'bg-success' : aperta ? 'bg-warning' : 'bg-destructive',
        )}
      >
        {ok ? (
          <CheckCircle2 className="size-3.5 shrink-0 text-white" />
        ) : (
          <AlertTriangle className="size-3.5 shrink-0 text-white" />
        )}
        <p className="text-[11.5px] font-semibold text-white">
          {ok ? 'A conta fecha' : aperta ? 'Aperta, mas fecha' : 'A conta não fecha'} —{' '}
          <span className="font-normal opacity-90">{cf.situacaoTexto}</span>
        </p>
      </div>
    </div>
  )
}

function Celula({
  rotulo,
  valor,
  nota,
  tom,
}: {
  rotulo: string
  valor: string
  nota: string
  tom?: 'bom' | 'ruim'
}) {
  return (
    <div className="px-4 py-2.5">
      <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </p>
      <p
        className={cn(
          'mt-0.5 text-[15px] font-extrabold tabular-nums',
          tom === 'ruim' ? 'text-destructive' : tom === 'bom' ? 'text-success' : 'text-foreground',
        )}
      >
        {valor}
      </p>
      <p className="text-[10px] leading-tight text-muted-foreground">{nota}</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 2. O QUE O PLANO DIZ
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
  const dias = Math.max(1, entradas.diasUteis)

  const metas = [
    {
      tema: 'vendas',
      rotulo: 'Vender por semana',
      valor: brl(cf.vendaSemanal),
      nota: 'mês ÷ 4 semanas',
      icone: CalendarDays,
    },
    {
      tema: 'vendas',
      rotulo: 'Vender por dia útil',
      valor: brl(cf.vendaDiaria),
      nota: `mês ÷ ${dias} dias`,
      icone: CalendarDays,
    },
    {
      tema: 'vendas',
      rotulo: 'Investir por dia',
      valor: brl(cf.investimentoNecessario / dias),
      nota: 'mídia por dia útil',
      icone: Megaphone,
    },
    {
      tema: 'conversao',
      rotulo: 'Conversão total',
      valor: pct(
        (entradas.taxaAgendamento / 100) *
          (entradas.taxaComparecimento / 100) *
          (entradas.taxaFechamento / 100) *
          100,
        1,
      ),
      nota: 'de lead a fechamento',
      icone: TrendingUp,
    },
  ]

  const esforco = [
    {
      tema: 'trafego',
      rotulo: 'Leads',
      valor: num(cf.leadsNecessarios),
      nota: `${num(cf.leadsPossiveis)} é o que a verba compra`,
      icone: Users,
      alarme: cf.faltaLeads > 0.5,
    },
    {
      tema: 'conversao',
      rotulo: 'Fechamentos',
      valor: num(nec.fechamentos),
      nota: `${pct(entradas.taxaFechamento)} de fechamento`,
      icone: Handshake,
    },
    {
      tema: 'agenda',
      rotulo: 'Avaliações',
      valor: num(nec.comparecimentos),
      nota: 'na cadeira, no mês',
      icone: CalendarCheck,
    },
    {
      tema: 'agenda',
      rotulo: 'Avaliações por dia',
      valor: num(nec.comparecimentos / dias, 1),
      nota: `para caber em ${dias} dias`,
      icone: CalendarCheck,
      alarme: nec.comparecimentos / dias > 8,
    },
  ]

  const alertas = [...metas, ...esforco].filter((i: any) => i.alarme).length

  const Cartao = ({ item }: { item: any }) => {
    const t = T[item.tema]
    const Icone = item.icone
    return (
      <div
        className={cn(
          'relative rounded-lg border px-3 py-2.5',
          t.borda,
          t.fundo,
          item.alarme && 'border-destructive/40 bg-destructive/[0.05]',
        )}
      >
        <div className="flex items-center gap-1.5">
          <span className={cn('grid size-5 shrink-0 place-items-center rounded', t.iconeBg)}>
            <Icone className="size-3" />
          </span>
          <span className="text-[9.5px] font-bold uppercase leading-tight tracking-wide text-muted-foreground">
            {item.rotulo}
          </span>
        </div>
        <p
          className={cn(
            'mt-1.5 text-[17px] font-extrabold leading-none tabular-nums',
            item.alarme ? 'text-destructive' : 'text-foreground',
          )}
        >
          {item.valor}
        </p>
        <p className="mt-0.5 text-[9.5px] leading-tight text-muted-foreground">{item.nota}</p>
        {item.alarme && (
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-destructive" />
        )}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border-2 border-primary/20 bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-primary/[0.05] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
            <Zap className="size-3.5" />
          </span>
          <h2 className="text-[13.5px] font-bold text-foreground">O que o plano diz</h2>
          <Ajuda texto="Os quatro números da meta à esquerda; os quatro do esforço à direita. Cada valor aparece uma única vez na tela." />
        </div>
        {alertas > 0 ? (
          <Badge variant="destructive" className="shrink-0 text-[10px]">
            <AlertTriangle className="mr-1 size-2.5" />
            {alertas} em alerta
          </Badge>
        ) : (
          <Badge className="shrink-0 bg-success text-[10px] hover:bg-success">
            <CheckCircle2 className="mr-1 size-2.5" />
            tudo coberto
          </Badge>
        )}
      </div>

      <div className="grid gap-3 p-3 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            <Banknote className="size-3" />A meta
          </p>
          <div className="grid grid-cols-2 gap-2">
            {metas.map((m) => (
              <Cartao key={m.rotulo} item={m} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            <Zap className="size-3" />O esforço para chegar nela
          </p>
          <div className="grid grid-cols-2 gap-2">
            {esforco.map((m) => (
              <Cartao key={m.rotulo} item={m} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 3. META POR PERÍODO
// ─────────────────────────────────────────────────────────────────────────

function MetaPorPeriodo({
  cf,
  entradas,
  nec,
}: {
  cf: ReturnType<typeof confrontar>
  entradas: PlanoEntradas
  nec: Cascata
}) {
  const dias = Math.max(1, entradas.diasUteis)
  const linhas = [
    {
      tema: 'vendas',
      rotulo: 'Faturamento',
      mes: cf.faturamentoDesejado,
      fmt: 'brl',
      icone: Banknote,
    },
    {
      tema: 'trafego',
      rotulo: 'Investimento',
      mes: cf.investimentoNecessario,
      fmt: 'brl',
      icone: Megaphone,
    },
    { tema: 'trafego', rotulo: 'Leads', mes: nec.leads, fmt: 'num', icone: Users },
    {
      tema: 'conversao',
      rotulo: 'Agendamentos',
      mes: nec.agendamentos,
      fmt: 'num',
      icone: CalendarDays,
    },
    {
      tema: 'agenda',
      rotulo: 'Avaliações',
      mes: nec.comparecimentos,
      fmt: 'num',
      icone: CalendarCheck,
    },
    {
      tema: 'conversao',
      rotulo: 'Fechamentos',
      mes: nec.fechamentos,
      fmt: 'num',
      icone: Handshake,
    },
  ] as const

  const fmt = (v: number, f: 'brl' | 'num') => (f === 'brl' ? brl(v) : num(v, v < 10 ? 1 : 0))

  return (
    <div className="app-card overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <CalendarDays className="size-4 text-primary" />
          <h3 className="text-[13px] font-bold text-foreground">Meta por período</h3>
          <Ajuda texto="A mesma meta em dia, semana e mês. A coluna do dia é a régua: ao fim de cada dia é contra ela que a equipe se compara." />
        </div>
        <span className="text-[10.5px] text-muted-foreground">{dias} dias úteis · 4 semanas</span>
      </div>

      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            <th className="px-4 py-1.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
              Indicador
            </th>
            <th className="px-2 py-1.5 text-right text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
              Dia útil
            </th>
            <th className="px-2 py-1.5 text-right text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
              Semana
            </th>
            <th className="px-4 py-1.5 text-right text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
              Mês
            </th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => {
            const t = T[l.tema]
            const Icone = l.icone
            return (
              <tr key={l.rotulo} className="border-b border-border/50 last:border-0">
                <td className="px-4 py-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn('grid size-4 shrink-0 place-items-center rounded', t.iconeBg)}
                    >
                      <Icone className="size-2.5" />
                    </span>
                    <span className="text-[11.5px] font-medium text-foreground">{l.rotulo}</span>
                  </div>
                </td>
                <td className="px-2 py-1.5 text-right text-[11.5px] font-bold tabular-nums text-foreground">
                  {fmt(l.mes / dias, l.fmt)}
                </td>
                <td className="px-2 py-1.5 text-right text-[11.5px] tabular-nums text-muted-foreground">
                  {fmt(l.mes / 4, l.fmt)}
                </td>
                <td className="px-4 py-1.5 text-right text-[11.5px] font-bold tabular-nums text-foreground">
                  {fmt(l.mes, l.fmt)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 4. ONDE MEXER
// ─────────────────────────────────────────────────────────────────────────

function OndeMexer({ diag }: { diag: ReturnType<typeof diagnosticar> }) {
  const pendencias = diag.alertas

  return (
    <div className="app-card rounded-xl border border-border bg-card p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Lightbulb className="size-4 text-gold-ink" />
          <h3 className="text-[13px] font-bold text-foreground">Onde mexer agora</h3>
          <Ajuda texto="Leitura automática do plano. A ordem é de prioridade: resolver o de cima costuma resolver os de baixo." />
        </div>
        <Badge
          variant={pendencias.length === 0 ? 'default' : 'secondary'}
          className="shrink-0 text-[10px]"
        >
          {pendencias.length === 0
            ? 'tudo certo'
            : `${pendencias.length} ponto${pendencias.length > 1 ? 's' : ''}`}
        </Badge>
      </div>

      <div className="mb-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div className="flex items-start gap-1.5">
          <Gauge className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <p className="text-[11.5px] leading-relaxed text-foreground">{diag.gargaloTexto}</p>
        </div>
      </div>

      {pendencias.length === 0 ? (
        <div className="rounded-lg border border-success/30 bg-success/[0.06] px-3 py-4 text-center">
          <CheckCircle2 className="mx-auto mb-1.5 size-5 text-success" />
          <p className="text-[12px] font-semibold text-foreground">
            Nada travando: a verba sustenta a meta e as taxas estão saudáveis.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {pendencias.map((a: Alerta, i: number) => (
            <div
              key={i}
              className={cn(
                'rounded-lg border-l-[3px] px-3 py-2',
                a.nivel === 'critico'
                  ? 'border-l-destructive bg-destructive/[0.05]'
                  : 'border-l-warning bg-warning/[0.06]',
              )}
            >
              <div className="flex items-start gap-1.5">
                <AlertTriangle
                  className={cn(
                    'mt-0.5 size-3 shrink-0',
                    a.nivel === 'critico' ? 'text-destructive' : 'text-warning',
                  )}
                />
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold text-foreground">{a.titulo}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                    {a.texto}
                  </p>
                  <div className="mt-1 flex items-start gap-1">
                    <ArrowRight className="mt-[2px] size-2.5 shrink-0 text-foreground/50" />
                    <p className="text-[11px] font-medium leading-relaxed text-foreground">
                      {a.acao}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 5. RITMO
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
  const cor =
    ritmo.status === 'adiantado'
      ? 'text-success'
      : ritmo.status === 'no_ritmo'
        ? 'text-info'
        : ritmo.status === 'atrasado'
          ? 'text-warning'
          : 'text-destructive'
  const Icone =
    ritmo.status === 'critico'
      ? AlertTriangle
      : ritmo.status === 'adiantado'
        ? TrendingUp
        : Activity
  const falta = meta - ritmo.projecaoMes.faturamento

  return (
    <div className="app-card rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
            <Icone className={cn('size-4', cor)} />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Ritmo do mês
              </p>
              <Ajuda texto="Compara o realizado com o esperado até hoje. O investimento não entra nesta conta: quem controla a verba é o dono com a agência, e não é lançado dia a dia." />
            </div>
            <p className="mt-0.5 text-[13px] font-bold leading-snug text-foreground">
              {ritmo.statusTexto}
            </p>
            <p className="text-[10.5px] text-muted-foreground">
              Dia {diaAtual} de {totalDias} · {pct(ritmo.percentualDoMes)} decorrido
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">
            Projeção
          </p>
          <p className="text-[15px] font-bold leading-tight text-foreground">
            {brl(ritmo.projecaoMes.faturamento)}
          </p>
          <p
            className={cn(
              'text-[10px] font-semibold',
              falta > 0 ? 'text-destructive' : 'text-success',
            )}
          >
            {falta > 0 ? `${brl(falta)} abaixo` : `${brl(Math.abs(falta))} acima`}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        {(
          [
            ['Leads', ritmo.progresso.leads],
            ['Agendamentos', ritmo.progresso.agendamentos],
            ['Comparecimentos', ritmo.progresso.comparecimentos],
            ['Fechamentos', ritmo.progresso.fechamentos],
            ['Faturamento', ritmo.progresso.faturamento],
          ] as [string, number][]
        ).map(([rot, v]) => (
          <div key={rot} className="flex items-center gap-2">
            <span className="w-[96px] shrink-0 text-[10.5px] text-muted-foreground">{rot}</span>
            <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  'h-full rounded-full',
                  v >= 95 ? 'bg-success' : v >= 80 ? 'bg-warning' : 'bg-destructive',
                )}
                style={{ width: `${Math.min(100, v)}%` }}
              />
              <div className="absolute inset-y-0 left-[90%] w-px bg-foreground/25" />
            </div>
            <span
              className={cn(
                'w-[40px] shrink-0 text-right text-[10.5px] font-bold tabular-nums',
                v >= 95 ? 'text-success' : v >= 80 ? 'text-warning' : 'text-destructive',
              )}
            >
              {pct(v)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[9.5px] text-muted-foreground/80">
        100% = exatamente o esperado para hoje. Fechamentos e faturamento vêm das vendas reais.
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// 6. CAMINHO DA META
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
      rotulo: 'Faturamento',
      tema: 'meta',
      meta: cf.faturamentoDesejado,
      feito: realizado.faturamento,
      fmt: 'brl',
      icone: Target,
      mult: null as string | null,
    },
    {
      rotulo: 'Fechamentos',
      tema: 'conversao',
      meta: nec.fechamentos,
      feito: realizado.fechamentos,
      fmt: 'num',
      icone: Handshake,
      mult: `${pct(entradas.taxaFechamento)} de fechamento`,
    },
    {
      rotulo: 'Avaliações',
      tema: 'agenda',
      meta: nec.comparecimentos,
      feito: realizado.comparecimentos,
      fmt: 'num',
      icone: CalendarCheck,
      mult: `${pct(entradas.taxaComparecimento)} de comparecimento`,
    },
    {
      rotulo: 'Agendamentos',
      tema: 'conversao',
      meta: nec.agendamentos,
      feito: realizado.agendamentos,
      fmt: 'num',
      icone: CalendarDays,
      mult: `${pct(entradas.taxaAgendamento)} de agendamento`,
    },
    {
      rotulo: 'Leads',
      tema: 'trafego',
      meta: nec.leads,
      feito: realizado.leads,
      fmt: 'num',
      icone: Users,
      mult: `${brl(entradas.cpl)} por lead`,
    },
    {
      rotulo: 'Investimento',
      tema: 'trafego',
      meta: nec.investimento,
      feito: 0,
      fmt: 'brl',
      icone: Megaphone,
      mult: null,
    },
  ] as const

  const fmt = (v: number, f: 'brl' | 'num') => (f === 'brl' ? brl(v) : num(v))

  return (
    <div className="app-card rounded-xl border border-border bg-card p-4">
      <div className="mb-2.5 flex items-center gap-1.5">
        <Zap className="size-4 text-primary" />
        <h3 className="text-[13px] font-bold text-foreground">O caminho até a meta</h3>
        <Ajuda texto="De cima para baixo: a meta define quantos fechamentos, quantas avaliações, quantos agendamentos, quantos leads e quanto investimento são necessários. O realizado em fechamentos e faturamento vem das vendas concretizadas." />
      </div>

      <div className="space-y-1">
        {etapas.map((et, i) => {
          const p = et.meta > 0 ? (et.feito / et.meta) * 100 : 0
          const t = T[et.tema]
          const Icone = et.icone
          const ultima = i === etapas.length - 1
          return (
            <div key={et.rotulo}>
              <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-2.5 py-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className={cn('grid size-5 shrink-0 place-items-center rounded', t.iconeBg)}
                  >
                    <Icone className="size-2.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wide text-foreground">
                      {et.rotulo}
                    </p>
                    <p className="text-[9.5px] text-muted-foreground">
                      precisa {fmt(et.meta, et.fmt)}
                    </p>
                  </div>
                </div>
                <div className="w-[76px] shrink-0">
                  <p className="text-right text-[11px] font-bold tabular-nums text-foreground">
                    {ultima ? '—' : fmt(et.feito, et.fmt)}
                  </p>
                  {!ultima && (
                    <Progress
                      value={Math.min(100, p)}
                      className={cn(
                        'mt-0.5 h-1',
                        p >= 95
                          ? '[&>div]:bg-success'
                          : p >= 80
                            ? '[&>div]:bg-warning'
                            : p > 0
                              ? '[&>div]:bg-destructive'
                              : '',
                      )}
                    />
                  )}
                </div>
              </div>
              {!ultima && (
                <div className="flex h-4 items-center justify-center">
                  {et.mult && (
                    <span className="rounded-full bg-muted px-1.5 py-px text-[8.5px] font-semibold text-muted-foreground">
                      {et.mult}
                    </span>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-[9.5px] leading-tight text-muted-foreground">
        O investimento aparece só como valor planejado: a verba é controlada pelo dono, com a
        agência.
      </p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────
// EDITOR DO PLANO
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
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <Label htmlFor={k} className="text-[11.5px] font-semibold">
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
          className="h-9 bg-card pr-8 text-[13px] tabular-nums"
        />
        {sufixo && (
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[11px] text-muted-foreground">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  )

  const bloco = (
    tema: keyof typeof T,
    titulo: string,
    subtitulo: string,
    Icone: React.ElementType,
    corpo: React.ReactNode,
    rodape?: React.ReactNode,
  ) => {
    const t = T[tema]
    return (
      <div className={cn('overflow-hidden rounded-xl border', t.borda, t.fundo)}>
        <div className="flex items-center gap-2 px-3.5 py-2.5">
          <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg', t.iconeBg)}>
            <Icone className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-foreground">
              {titulo}
            </p>
            <p className="text-[10.5px] leading-tight text-muted-foreground">{subtitulo}</p>
          </div>
        </div>
        <div className="px-3.5 pb-3">{corpo}</div>
        {rodape && (
          <div className="border-t border-border/60 bg-card/60 px-3.5 py-2.5">{rodape}</div>
        )}
      </div>
    )
  }

  const faltaInv = cf.faltaInvestimento

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-h-[92vh] max-w-[640px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[16px]">
            <Compass className="size-4 text-primary" />
            Bússola de {rotuloMes(mes)}
          </DialogTitle>
          <DialogDescription className="text-[12px]">
            Preencha os blocos. O sistema calcula os leads e mostra, no rodapé de cada um, se a
            conta fecha.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2.5 py-1">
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
                placeholder="Ex.: 300000"
                className="h-11 bg-card pr-9 text-[20px] font-extrabold tabular-nums text-foreground"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[12px] font-semibold text-muted-foreground">
                R$
              </span>
            </div>,
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              Esta meta é <strong className="text-foreground">soberana</strong>: nada no plano a
              altera.
            </p>,
          )}

          {bloco(
            'trafego',
            '2 · Tráfego pago',
            'Quanto investir e quanto custa cada lead',
            Megaphone,
            <div className="grid gap-2.5 sm:grid-cols-2">
              {numField(
                'investimento',
                'Investimento mensal',
                'Verba de mídia do mês. Ela determina quantos leads você compra.',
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
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Deveria investir
                  <Ajuda texto="Leads necessários × custo do lead. É o investimento que a meta exige." />
                </span>
                <span className="text-[15px] font-extrabold tabular-nums text-foreground">
                  {brl(cf.investimentoNecessario)}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground">
                {num(cf.leadsNecessarios)} leads × {brl(e.cpl)} = {brl(cf.investimentoNecessario)}
              </p>
              {cf.situacao !== 'incompleto' &&
                (faltaInv > 0 ? (
                  <div className="flex items-start gap-1.5 rounded-md border border-destructive/30 bg-destructive/[0.06] px-2.5 py-1.5">
                    <AlertTriangle className="mt-[2px] size-3 shrink-0 text-destructive" />
                    <p className="text-[10.5px] font-semibold leading-snug text-destructive">
                      Faltam {brl(faltaInv)} de verba. A verba atual compra {num(cf.leadsPossiveis)}{' '}
                      dos {num(cf.leadsNecessarios)} leads.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-1.5 rounded-md border border-success/30 bg-success/[0.07] px-2.5 py-1.5">
                    <CheckCircle2 className="mt-[2px] size-3 shrink-0 text-success" />
                    <p className="text-[10.5px] font-semibold leading-snug text-success">
                      Verba coberta: sobram {brl(Math.abs(faltaInv))} — a conta fecha.
                    </p>
                  </div>
                ))}
            </div>,
          )}

          {bloco(
            'vendas',
            '3 · Valor e vendas',
            'O ticket médio e a meta quebrada em dia e semana',
            CircleDollarSign,
            <>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {numField(
                  'ticket',
                  'Ticket médio',
                  'Valor médio de um FECHAMENTO (venda). Divide a meta em número de vendas necessárias — é a alavanca do resultado.',
                  'R$',
                  '100',
                )}
                {numField('diasUteis', 'Dias úteis', 'Dias de atendimento no mês.')}
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-secondary/50 bg-card px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    Vendas por dia útil
                  </p>
                  <p className="mt-0.5 text-[15px] font-extrabold tabular-nums text-gold-ink">
                    {brl(vendaDiaria(e))}
                  </p>
                  <p className="text-[9.5px] text-muted-foreground">
                    {brl(e.faturamentoDesejado)} ÷ {num(e.diasUteis)} dias
                  </p>
                </div>
                <div className="rounded-lg border border-secondary/50 bg-card px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    Vendas por semana
                  </p>
                  <p className="mt-0.5 text-[15px] font-extrabold tabular-nums text-gold-ink">
                    {brl(vendaSemanal(e))}
                  </p>
                  <p className="text-[9.5px] text-muted-foreground">
                    {brl(e.faturamentoDesejado)} ÷ 4 semanas
                  </p>
                </div>
              </div>
            </>,
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              A meta por dia é a régua do fechamento: comparar o vendido com{' '}
              <strong className="text-foreground">{brl(vendaDiaria(e))}</strong> diz se a equipe
              está adiantada ou atrasada.
            </p>,
          )}

          {/* ────────────────────────────────────────────────────────────
              O TICKET MÉDIO É A ALAVANCA (pedido do LEANDRO, 29/11/2026)

              O mesmo número de fechamentos entrega resultados muito
              diferentes conforme o ticket. Por isso este bloco existe: ele
              mostra, com os números DO PLANO DELE, quanto cada degrau de
              ticket vale sem vender uma venda a mais.

              A conta é sempre meta ÷ ticket: subir o ticket derruba o número
              de fechamentos, de avaliações e de leads exigidos.
              ──────────────────────────────────────────────────────────── */}
          {bloco(
            'vendas',
            '4 · O ticket médio é a alavanca',
            'Mesmo número de fechamentos, resultados diferentes',
            TrendingUp,
            <>
              <p className="mb-2 text-[11px] leading-relaxed text-muted-foreground">
                A meta dividida pelo ticket diz quantos <strong>fechamentos</strong> são
                necessários. Quanto maior o ticket, menos venda cabe na mesma meta — e cada
                fechamento vale mais.
              </p>

              {/* Duas leituras do MESMO fato:
                  (a) com o ticket maior, a mesma meta exige MENOS fechamentos;
                  (b) com o MESMO número de fechamentos, o ticket maior
                      entrega mais dinheiro — é o exemplo do LEANDRO.
                  Manter a coluna "Resultado" igual à meta nas três linhas não
                  provava nada; por isso ela virou "os mesmos N fechamentos". */}
              <div className="overflow-hidden rounded-lg border border-secondary/60 bg-card">
                <div className="grid grid-cols-3 gap-1.5 border-b border-border/60 bg-muted/40 px-2.5 py-1.5">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    Cenário
                  </p>
                  <p className="text-right text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    Fecham. p/ a meta
                  </p>
                  <p className="text-right text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    Mesmos {num(e.ticket > 0 ? e.faturamentoDesejado / e.ticket : 0)} fecham.
                  </p>
                </div>
                {[
                  { rotulo: 'Ticket do plano', fator: 1 },
                  { rotulo: '+50% no ticket', fator: 1.5 },
                  { rotulo: 'Ticket dobrado', fator: 2 },
                ].map((c, i) => {
                  /**
                   * `e.ticket` é o que está sendo DIGITADO agora; `entradas.ticket`
                   * é o valor salvo que veio do painel. Usar o do painel fazia a
                   * tabela ignorar o que o usuário acabou de digitar — o bug que
                   * o LEANDRO viu em 29/11/2026, com a linha "Ticket atual"
                   * mostrando R$ 8.000 enquanto o campo dizia outro valor.
                   */
                  const ticketBase = e.ticket > 0 ? e.ticket : entradas.ticket
                  const ticketC = ticketBase * c.fator
                  const fechC = ticketC > 0 ? cf.faturamentoDesejado / ticketC : 0
                  return (
                    <div
                      key={c.rotulo}
                      className={
                        i % 2 === 0
                          ? 'grid grid-cols-3 gap-1.5 px-2.5 py-1.5'
                          : 'grid grid-cols-3 gap-1.5 border-t border-border/40 bg-muted/20 px-2.5 py-1.5'
                      }
                    >
                      <p className="min-w-0 text-[10.5px] font-semibold leading-tight text-foreground">
                        {c.rotulo}
                        <span className="ml-1 block font-normal text-muted-foreground">
                          {brl(ticketC)}
                        </span>
                      </p>
                      <p className="text-right text-[11px] font-bold tabular-nums text-foreground">
                        {num(fechC)}
                      </p>
                      <p className="text-right text-[11px] font-bold tabular-nums text-gold-ink">
                        {brl((e.ticket > 0 ? e.faturamentoDesejado / e.ticket : 0) * ticketC)}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="mt-2 rounded-lg border border-destructive/30 bg-destructive/[0.06] px-2.5 py-2">
                <p className="text-[10.5px] font-semibold leading-snug text-foreground">
                  O seu exemplo:{' '}
                  <span className="tabular-nums">10 fechamentos × R$ 1.000 = {brl(10000)}</span> — e{' '}
                  <span className="tabular-nums">10 fechamentos × R$ 2.000 = {brl(20000)}</span>.
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground">
                  O dobro do resultado com o mesmo esforço comercial. O ticket não é detalhe do
                  plano: é o multiplicador dele.
                </p>
              </div>
            </>,
            <p className="text-[10.5px] leading-relaxed text-foreground">
              <strong>Por isso o ticket vem antes de qualquer meta de volume.</strong> Subir 10% no
              ticket equivale a achar 10% mais leads — sem gastar mais em anúncio. Ao mesmo tempo, o
              ticket precisa ser <strong>real</strong>: usar ticket acima do praticado faz o plano
              prometer fechamentos que não acontecem.
            </p>,
          )}

          {bloco(
            'conversao',
            '5 · Conversão',
            'De 100 leads até o fechamento assinado',
            TrendingUp,
            <div className="grid gap-2.5 sm:grid-cols-3">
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
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              Conversão total:{' '}
              <strong className="text-foreground">
                {pct(
                  (e.taxaAgendamento / 100) *
                    (e.taxaComparecimento / 100) *
                    (e.taxaFechamento / 100) *
                    100,
                  2,
                )}
              </strong>
            </p>,
          )}

          {bloco(
            'agenda',
            '6 · Necessidade de agenda',
            'O que a meta exige que a clínica atenda',
            CalendarCheck,
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['Avaliações', num(nec.comparecimentos)],
                ['Agendamentos', num(nec.agendamentos)],
                ['Por dia útil', num(e.diasUteis > 0 ? nec.comparecimentos / e.diasUteis : 0, 1)],
              ].map(([r, v]) => (
                <div key={r} className="rounded-lg border border-success/50 bg-card px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    {r}
                  </p>
                  <p className="mt-0.5 text-[15px] font-extrabold tabular-nums text-foreground">
                    {v}
                  </p>
                </div>
              ))}
            </div>,
            <p className="text-[10.5px] leading-relaxed text-muted-foreground">
              Calculado — não se preenche. Se a clínica não atender esse volume, o gargalo é a
              agenda.
            </p>,
          )}

          <div className="overflow-hidden rounded-xl border-2 border-primary/25">
            <div className="flex items-center gap-1.5 border-b border-primary/20 bg-primary/[0.07] px-3.5 py-2">
              <Sparkles className="size-3.5 text-primary" />
              <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-primary">
                O que o plano diz
              </p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border/50 sm:grid-cols-4">
              {[
                { r: 'Faturamento', v: brl(cf.faturamentoDesejado), a: false },
                { r: 'Leads', v: num(cf.leadsNecessarios), a: cf.faltaLeads > 0.5 },
                { r: 'Investimento', v: brl(cf.investimentoNecessario), a: faltaInv > 0.5 },
                { r: 'CAC', v: brl(ind.cac), a: ind.cacSobreTicket > 50 },
                { r: 'Por dia', v: brl(cf.vendaDiaria), a: false },
                { r: 'Por semana', v: brl(cf.vendaSemanal), a: false },
                { r: 'Fechamentos', v: num(nec.fechamentos), a: false },
                { r: 'Avaliações', v: num(nec.comparecimentos), a: false },
              ].map((i) => (
                <div key={i.r} className="bg-card px-2.5 py-2">
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    {i.r}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-[12px] font-extrabold tabular-nums',
                      i.a ? 'text-destructive' : 'text-foreground',
                    )}
                  >
                    {i.v}
                  </p>
                </div>
              ))}
            </div>
            <div
              className={cn(
                'px-3.5 py-2 text-[11px] font-semibold',
                cf.situacao === 'fecha'
                  ? 'bg-success/15 text-success'
                  : cf.situacao === 'apertado'
                    ? 'bg-warning/15 text-warning'
                    : cf.situacao === 'incompleto'
                      ? 'bg-muted text-muted-foreground'
                      : 'bg-destructive/10 text-destructive',
              )}
            >
              {cf.situacao === 'fecha'
                ? `Fecha com folga de ${num(Math.abs(cf.faltaLeads))} leads.`
                : cf.situacao === 'incompleto'
                  ? 'Preencha meta, ticket e custo do lead para ver o confronto.'
                  : `Faltam ${num(cf.faltaLeads)} leads (${brl(cf.faltaInvestimento)} de mídia).`}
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
