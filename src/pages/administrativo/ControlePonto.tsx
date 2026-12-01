import { useCallback, useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Fingerprint,
  Loader2,
  Plug,
  RefreshCw,
  Search,
  Upload,
  Settings2,
  Timer,
  TrendingDown,
  TrendingUp,
  UserX,
} from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { contemBusca } from '@/lib/busca'
import { normalizarLinhaDia } from '@/lib/ponto-momentos'
import { RankingGraficos } from '@/components/ponto/ranking-graficos'
import {
  COR_STATUS,
  ROTULO_STATUS,
  estadoConexao,
  fmtData,
  fmtHoras,
  fmtHorasCurto,
  importarArquivo,
  limitesDoMes,
  listarColaboradores,
  listarEscalas,
  listarJornadas,
  listarSincronizacoes,
  opcoesDeMes,
  resumirPorColaborador,
  salvarCredencial,
  salvarEscala,
  sincronizar,
  testarConexao,
  ultimaSincronizacao,
  type Colaborador,
  type Escala,
  type Jornada,
  type LinhaDia,
  type LinhaRanking,
  type Momento,
  type RelatorioDia,
  type Sincronizacao,
  UNIDADES,
  definirAtivo,
  lerUnidade,
  guardarUnidade,
  rankingDoPeriodo,
  semanaDe,
  serieDoPeriodo,
  type RankingSerie,
  type Unidade,
  relatorioDoDia,
} from '@/services/ponto'

/* ========================================================================== */

function KpiCard({
  titulo,
  valor,
  sub,
  icon: Icon,
  alerta,
  cor,
  onClick,
  dica,
}: {
  titulo: string
  valor: string
  sub?: string
  icon: any
  alerta?: boolean
  cor?: string
  onClick?: () => void
  dica?: string
}) {
  const clicavel = typeof onClick === 'function'
  return (
    <Card
      role={clicavel ? 'button' : undefined}
      tabIndex={clicavel ? 0 : undefined}
      title={dica}
      onClick={onClick}
      onKeyDown={(e) => {
        if (clicavel && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onClick?.()
        }
      }}
      className={`border transition ${alerta ? 'border-red-500/40' : 'border-border'} ${
        clicavel
          ? 'cursor-pointer hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40'
          : ''
      }`}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
        <CardTitle className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {titulo}
        </CardTitle>
        <Icon className={`size-4 ${alerta ? 'text-red-500' : 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent className="pb-3">
        <div className={`text-xl font-bold leading-tight ${cor || 'text-foreground'}`}>{valor}</div>
        {sub && <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{sub}</p>}
        {clicavel && (
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
            Ver lista →
          </p>
        )}
      </CardContent>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */

const FAROL_ESTILO: Record<string, { bg: string; texto: string; rotulo: string; ponto: string }> = {
  verde: {
    bg: 'bg-emerald-100 border-emerald-400 text-emerald-900',
    texto: 'text-emerald-700',
    rotulo: 'No previsto',
    ponto: 'bg-emerald-500',
  },
  amarelo: {
    bg: 'bg-amber-100 border-amber-400 text-amber-900',
    texto: 'text-amber-700',
    rotulo: 'Ressalva',
    ponto: 'bg-amber-500',
  },
  vermelho: {
    bg: 'bg-red-100 border-red-400 text-red-900',
    texto: 'text-red-700',
    rotulo: 'Fora',
    ponto: 'bg-red-500',
  },
  nao_bateu: {
    bg: 'bg-muted border-border text-muted-foreground',
    texto: 'text-muted-foreground',
    rotulo: 'Não bateu',
    ponto: 'bg-muted-foreground/40',
  },
}

/** Celula de um dos 4 momentos, com semaforo. */
function CelulaMomento({ m }: { m: Momento }) {
  const e = FAROL_ESTILO[m.farol] || FAROL_ESTILO.nao_bateu
  return (
    <div className={`rounded-md border px-2 py-1.5 ${e.bg}`}>
      <div className="flex items-center gap-1.5">
        <span className={`size-2 shrink-0 rounded-full ${e.ponto}`} />
        <span className="text-[13px] font-bold tabular-nums">{m.marca || '—'}</span>
      </div>
      <div className="mt-0.5 text-[10px] leading-tight opacity-90 tabular-nums">
        prev. {m.previsto}
      </div>
      <div className="text-[10px] font-semibold leading-tight">
        {m.dif === null ? e.rotulo : `${m.dif > 0 ? '+' : ''}${m.dif} min`}
      </div>
    </div>
  )
}

export default function ControlePonto() {
  const { toast } = useToast()
  const { hasPermission } = useAuth()

  const podeAtualizar = hasPermission('Atualizar Controle de Ponto')
  const podeGerenciar = hasPermission('Gerenciar Escalas de Ponto')
  const podeVerDetalhe = hasPermission('Ver Relatorio Individual de Ponto')

  const [aba, setAba] = useState('painel')
  const [mes, setMes] = useState(() => format(new Date(), 'yyyy-MM'))
  const [busca, setBusca] = useState('')
  // unidade de controle: NUVIA (clinica) ou VITALI LAB (laboratorio interno)
  const [unidade, setUnidade] = useState<Unidade>(() => lerUnidade())
  const [mostrarInativos, setMostrarInativos] = useState(false)
  // ranking: semana (seg-dom) ou mes corrente
  const [periodoRanking, setPeriodoRanking] = useState<'semana' | 'mes'>('semana')
  const [ranking, setRanking] = useState<LinhaRanking[]>([])
  const [serie, setSerie] = useState<RankingSerie>({
    dias: [],
    momentos: [],
    semanas: [],
    mapa: [],
  })
  const [carregandoRanking, setCarregandoRanking] = useState(false)
  // recorte dos cards: qual lista a aba "Fora do horário" deve mostrar
  const [filtroIrregular, setFiltroIrregular] = useState<'todos' | 'impar' | 'antecedencia'>(
    'todos',
  )
  // relatório de um dia específico
  const [dataDia, setDataDia] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [dia, setDia] = useState<RelatorioDia | null>(null)
  const [carregandoDia, setCarregandoDia] = useState(false)
  /** true enquanto o dia está sendo atualizado por estar com dado velho */
  const [diaVelho, setDiaVelho] = useState(false)

  const [carregando, setCarregando] = useState(true)
  const [atualizando, setAtualizando] = useState(false)
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([])
  const [jornadas, setJornadas] = useState<Jornada[]>([])
  const [escalas, setEscalas] = useState<Escala[]>([])
  const [sinc, setSinc] = useState<Sincronizacao | null>(null)
  const [historico, setHistorico] = useState<Sincronizacao[]>([])
  const [conexao, setConexao] = useState<Awaited<ReturnType<typeof estadoConexao>> | null>(null)

  const [modalConexao, setModalConexao] = useState(false)
  const [modalEscala, setModalEscala] = useState<Partial<Escala> | null>(null)
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [salvandoConexao, setSalvandoConexao] = useState(false)
  const [detalhe, setDetalhe] = useState<{ colaborador: Colaborador; linhas: Jornada[] } | null>(
    null,
  )

  const { ini, fim } = useMemo(() => limitesDoMes(mes), [mes])

  /**
   * Período que o botão ATUALIZAR vai varrer, em texto curto.
   * É o mês escolhido; se hoje estiver fora dele, entra junto — a análise
   * diária olha o dia de hoje e antes o botão não o trazia.
   */
  const periodoVarredura = useMemo(() => {
    const fmt = (d: string) => {
      const [, m, dia] = d.split('-')
      return `${dia}/${m}`
    }
    const hoje = new Date().toISOString().slice(0, 10)
    const fora = hoje < ini || hoje > fim
    return `${fmt(ini)}–${fmt(fim)}${fora ? ` + hoje` : ''}`
  }, [ini, fim])

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      /**
       * O mês selecionado manda, MAS o dia de hoje entra sempre.
       * Em 01/12/2026 com o mês em nov/2026, "hoje" ficava fora da janela e
       * sumia da análise diária — mesmo depois de atualizar.
       */
      const hojeISO = new Date().toISOString().slice(0, 10)
      const deLeitura = ini <= hojeISO && fim >= hojeISO ? ini : ini
      const ateLeitura = fim >= hojeISO ? fim : hojeISO

      const [cols, js, esc, s, hist, conn] = await Promise.all([
        listarColaboradores(unidade, mostrarInativos),
        listarJornadas(deLeitura, ateLeitura),
        listarEscalas(),
        ultimaSincronizacao(),
        listarSincronizacoes(8),
        estadoConexao(),
      ])
      setColaboradores(cols)
      setJornadas(js)
      setEscalas(esc)
      setSinc(s)
      setHistorico(hist)
      setConexao(conn)
    } catch (e: any) {
      toast({
        title: 'Não foi possível carregar o ponto',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }, [ini, fim, unidade, mostrarInativos, toast])

  useEffect(() => {
    void carregar()
  }, [carregar])

  // troca de unidade: guarda a escolha e recarrega
  const trocarUnidade = (u: Unidade) => {
    setUnidade(u)
    guardarUnidade(u)
    setDia(null)
  }

  /* ----------------------------------------------------------- atualizar */
  const atualizar = async () => {
    if (!podeAtualizar) return
    setAtualizando(true)
    try {
      /**
       * ESCOPO DA VARREDURA (LEANDRO, 01/12/2026)
       * "sugiro limitar a varredura aomes... não faz sentido varrer o ano
       * inteiro, acreditando que toda vez que salvamos o histórico fica
       * guardado no sistema".
       *
       * A varredura JÁ era do mês (o backend manda de 01 a 30/11). O que
       * confundia era o rótulo "270 dias calculados" — isso é a conta de
       * 9 pessoas × 30 dias, não 270 dias varridos.
       *
       * O furo real: hoje é 01/12 e o mês na tela é nov/2026, então o botão
       * atualizava novembro e NÃO trazia o dia de hoje — justamente o que ele
       * olha na análise diária. Agora o período do mês é sempre estendido até
       * hoje quando hoje está fora dele.
       */
      const hoje = new Date().toISOString().slice(0, 10)
      const fmtBR = (d: string) => d.split('-').reverse().join('/')

      // 1) o mês escolhido — janela de no máximo 31 dias
      const r = await sincronizar(ini, fim)

      // 2) o dia de hoje, SEPARADO, só se estiver fora desse mês. Assim a
      // janela nunca cresce e a análise diária nunca fica sem o dia atual.
      const hojeForaDoMes = hoje < ini || hoje > fim
      const rHoje = hojeForaDoMes ? await sincronizar(hoje, hoje).catch(() => null) : null

      toast({
        title: 'Ponto atualizado',
        description:
          `${fmtBR(ini)} a ${fmtBR(fim)} · ${r.colaboradores} colaboradores · ` +
          `${r.marcacoes} marcações` +
          (rHoje ? ` · + hoje (${fmtBR(hoje)})` : ''),
      })
      await carregar()
      if (aba === 'dia') await carregarDia(dataDia)
    } catch (e: any) {
      toast({
        title: 'A atualização falhou',
        description: e?.message || 'Tente novamente',
        variant: 'destructive',
      })
    } finally {
      setAtualizando(false)
    }
  }

  /* --------------------------------------------------------- importar arquivo */
  const enviarArquivo = async (arquivo: File) => {
    setAtualizando(true)
    try {
      const r = await importarArquivo(arquivo)
      toast({
        title: 'Arquivo importado',
        description: `${r.formato} · ${r.periodo.ini} a ${r.periodo.fim} · ${r.colaboradores} colaboradores · ${r.marcacoes} marcações`,
      })
      await carregar()
    } catch (e: any) {
      toast({
        title: 'Não consegui ler o arquivo',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setAtualizando(false)
    }
  }

  /* ------------------------------------------------------- relatório do dia */
  const carregarDia = useCallback(
    async (d: string) => {
      setCarregandoDia(true)
      try {
        const r = await relatorioDoDia(d, unidade)
        // O banco devolve `previstos` preenchido e `momentos` vazio; montar
        // aqui é o que faz a tabela aparecer (ver src/lib/ponto-momentos.ts).
        if (r?.linhas) {
          const escalaPadrao = escalas.find((e) => e.padrao) || escalas[0]
          const opts = {
            tolerancia_min: escalaPadrao?.tolerancia_min ?? 10,
            antecedencia_min: escalaPadrao?.antecedencia_esperada_min ?? 5,
          }
          setDia({ ...r, linhas: r.linhas.map((l) => normalizarLinhaDia(l, opts)) })
        } else {
          setDia(r)
        }

        /**
         * Se o dia é HOJE e a última sincronização é antiga, avisamos na tela
         * e atualizamos sozinhos. Foi o caso da entrada da tarde da Jandy:
         * o Genyo tinha o registro e a página mostrava leitura anterior.
         */
        if (d === new Date().toISOString().slice(0, 10) && podeAtualizar) {
          const carimbo = r?.sincronizado_em ? new Date(r.sincronizado_em).getTime() : 0
          const minutos = carimbo ? (Date.now() - carimbo) / 60000 : Infinity
          if (minutos > 30) {
            setDiaVelho(true)
            await sincronizar(d, d).catch(() => null)
            await carregar()
            await carregarDia(d)
            setDiaVelho(false)
          } else {
            setDiaVelho(false)
          }
        } else {
          setDiaVelho(false)
        }
      } catch (e: any) {
        toast({
          title: 'Não consegui montar o dia',
          description: e?.message,
          variant: 'destructive',
        })
      } finally {
        setCarregandoDia(false)
      }
    },
    // `escalas` entra na lista porque a tolerância usada no semáforo vem dela
    [toast, unidade, escalas],
  )

  useEffect(() => {
    if (aba === 'dia') void carregarDia(dataDia)
  }, [aba, dataDia, carregarDia])

  /* ------------------------------------------------------------- ranking */
  useEffect(() => {
    if (aba !== 'ranking') return
    let cancelado = false
    setCarregandoRanking(true)
    const periodo = periodoRanking === 'semana' ? semanaDe(dataDia) : { ini, fim }
    Promise.all([
      rankingDoPeriodo(periodo.ini, periodo.fim, unidade),
      serieDoPeriodo(periodo.ini, periodo.fim, unidade),
    ])
      .then(([r, s]) => {
        if (cancelado) return
        setRanking(r)
        setSerie(s)
      })
      .catch((e: any) => {
        if (!cancelado)
          toast({
            title: 'Não consegui montar o ranking',
            description: e?.message,
            variant: 'destructive',
          })
      })
      .finally(() => {
        if (!cancelado) setCarregandoRanking(false)
      })
    return () => {
      cancelado = true
    }
  }, [aba, periodoRanking, dataDia, ini, fim, unidade, toast])

  /* ----------------------------------------------------------- agregados */
  const resumos = useMemo(
    () => resumirPorColaborador(colaboradores, jornadas),
    [colaboradores, jornadas],
  )

  const filtrados = useMemo(() => {
    if (!busca.trim()) return resumos
    return resumos.filter(
      (r) =>
        contemBusca(r.colaborador.nome, busca) || contemBusca(r.colaborador.setor || '', busca),
    )
  }, [resumos, busca])

  const totais = useMemo(() => {
    const devedores = resumos.filter((r) => r.saldo_min < -1)
    const credores = resumos.filter((r) => r.saldo_min > 1)
    return {
      faltas: resumos.reduce((s, r) => s + r.faltas, 0),
      impares: resumos.reduce((s, r) => s + r.marcacoes_impares, 0),
      atrasos: resumos.reduce((s, r) => s + r.atraso_qtd, 0),
      devedores: devedores.length,
      devendo: devedores.reduce((s, r) => s + r.saldo_min, 0),
      credores: credores.length,
      aReceber: credores.reduce((s, r) => s + r.saldo_min, 0),
      antecedenciaOk: resumos.reduce((s, r) => s + r.antecedencia_ok, 0),
      antecedenciaFora: resumos.reduce((s, r) => s + r.antecedencia_fora, 0),
    }
  }, [resumos])

  const diasSemMarcacao = useMemo(
    () =>
      jornadas
        .filter((j) => j.status === 'sem_marcacao')
        .map((j) => ({
          jornada: j,
          colaborador: colaboradores.find((c) => c.id === j.colaborador_id),
        }))
        .filter((x) => x.colaborador && (!busca.trim() || contemBusca(x.colaborador.nome, busca)))
        .sort((a, b) => b.jornada.data.localeCompare(a.jornada.data)),
    [jornadas, colaboradores, busca],
  )

  const diasIrregulares = useMemo(
    () =>
      jornadas
        .filter((j) => {
          // "Fora do horário" = atrasou, saiu antes ou esqueceu uma batida.
          const foraDoHorario =
            j.atraso_min > 0 ||
            j.saida_antes_min > 0 ||
            j.marcacoes_impares ||
            (j.antecedencia_min !== null && (j.antecedencia_min as number) < 5)
          if (filtroIrregular === 'impar') return j.marcacoes_impares
          if (filtroIrregular === 'antecedencia')
            return j.tem_marcacao && j.antecedencia_min !== null && j.antecedencia_min < 5
          return foraDoHorario
        })
        .map((j) => ({
          jornada: j,
          colaborador: colaboradores.find((c) => c.id === j.colaborador_id),
        }))
        .filter((x) => x.colaborador && (!busca.trim() || contemBusca(x.colaborador.nome, busca)))
        .sort((a, b) => b.jornada.data.localeCompare(a.jornada.data)),
    [jornadas, colaboradores, busca, filtroIrregular],
  )

  const antecedencias = useMemo(
    () =>
      resumos
        .filter((r) => r.antecedencia_media !== null)
        .sort((a, b) => (a.antecedencia_media as number) - (b.antecedencia_media as number)),
    [resumos],
  )

  /* ------------------------------------------------- ativar / inativar */
  const alternarAtivo = async (id: string, ativo: boolean) => {
    try {
      await definirAtivo(id, ativo)
      toast({
        title: ativo ? 'Colaborador reativado' : 'Colaborador inativado',
        description: ativo
          ? 'Volta a aparecer e a ser buscado no Genyo.'
          : 'Sai da página e deixa de ser buscado no Genyo.',
      })
      await carregar()
    } catch (e: any) {
      toast({ title: 'Não consegui alterar', description: e?.message, variant: 'destructive' })
    }
  }

  /* -------------------------------------------------------- salvar conexão */
  const gravarConexao = async () => {
    if (!senha.trim()) {
      toast({ title: 'Cole a chave de API do Genyo', variant: 'destructive' })
      return
    }
    setSalvandoConexao(true)
    try {
      await salvarCredencial('api-key', senha.trim())
      toast({ title: 'Chave salva', description: 'Clique em Atualizar para buscar os dados.' })
      setModalConexao(false)
      setSenha('')
      await carregar()
    } catch (e: any) {
      toast({ title: 'Falha ao salvar', description: e?.message, variant: 'destructive' })
    } finally {
      setSalvandoConexao(false)
    }
  }

  const testar = async () => {
    try {
      const r = await testarConexao()
      toast({
        title: r.ok ? 'Conexão funcionando' : 'Conexão falhou',
        description: r.ok ? `Login OK · página de pontos ${r.paginaPontos}` : r.erro,
        variant: r.ok ? 'default' : 'destructive',
      })
      await carregar()
    } catch (e: any) {
      toast({ title: 'Teste falhou', description: e?.message, variant: 'destructive' })
    }
  }

  /* --------------------------------------------------------- salvar escala */
  const gravarEscala = async () => {
    if (!modalEscala?.nome?.trim()) {
      toast({ title: 'Informe o nome da escala', variant: 'destructive' })
      return
    }
    try {
      await salvarEscala(modalEscala)
      toast({ title: 'Escala salva' })
      setModalEscala(null)
      await carregar()
    } catch (e: any) {
      toast({ title: 'Falha ao salvar escala', description: e?.message, variant: 'destructive' })
    }
  }

  /* ------------------------------------------------------------------ UI */
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      {/* seletor de unidade: um Genyo, dois controles */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2">
        <span className="px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Unidade
        </span>
        {UNIDADES.map((u) => {
          const ativo = unidade === u.id
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => trocarUnidade(u.id)}
              title={u.desc}
              className={`rounded-lg border px-3 py-1.5 text-left transition ${
                ativo
                  ? 'border-foreground/30 bg-secondary/15 shadow-sm'
                  : 'border-border hover:border-foreground/20 hover:bg-muted/60'
              }`}
            >
              <span
                className={`block text-[12.5px] font-bold leading-tight ${
                  ativo ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {u.nome}
              </span>
              <span className="block text-[10.5px] leading-tight text-muted-foreground">
                {u.desc}
              </span>
            </button>
          )
        })}
        <span className="mx-1 h-6 w-px bg-border" />
        <button
          type="button"
          onClick={() => setMostrarInativos((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold transition ${
            mostrarInativos
              ? 'border-amber-400 bg-amber-50 text-amber-900'
              : 'border-border text-muted-foreground hover:bg-muted/60'
          }`}
          title="Inativos saem da página e deixam de ser buscados no Genyo"
        >
          {mostrarInativos ? 'Vendo inativos' : 'Só ativos'}
        </button>
      </div>

      <PageHeader
        title="Controle de Ponto"
        description="Quem bateu, quem faltou, quem está devendo horas e quem chega antes do horário."
        icon={Fingerprint}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className="w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opcoesDeMes().map((o) => (
                  <SelectItem key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Antes o botão só dizia "Atualizar" e não havia como saber o que
                ele ia varrer. Agora o período aparece no próprio botão. */}
            <Button
              onClick={atualizar}
              disabled={!podeAtualizar || atualizando}
              title="Busca no Genyo só o período mostrado (mais o dia de hoje, se for fora dele)"
            >
              <RefreshCw className={`mr-2 size-4 ${atualizando ? 'animate-spin' : ''}`} />
              {atualizando ? 'Atualizando…' : `Atualizar ${periodoVarredura}`}
            </Button>
          </div>
        }
      />

      {/* faixa de estado */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-card px-4 py-2.5 text-[12px]">
        <span className="flex items-center gap-1.5">
          <span
            className={`inline-block size-2 rounded-full ${conexao?.ativo && conexao?.ultimoTesteOk ? 'bg-emerald-500' : conexao?.configurada ? 'bg-amber-500' : 'bg-red-500'}`}
          />
          {conexao?.configurada
            ? conexao.ativo && conexao.ultimoTesteOk
              ? 'Genyo conectado'
              : 'Conexão configurada, sem confirmação'
            : 'Genyo não conectado'}
        </span>
        {sinc && (
          <span className="text-muted-foreground">
            Última atualização: {new Date(sinc.iniciado_em).toLocaleString('pt-BR')} ·{' '}
            {sinc.marcacoes_lidas} marcações
            {sinc.status !== 'ok' && ` · ${sinc.status}`}
          </span>
        )}
        {conexao?.ultimoErro && <span className="text-red-600">Erro: {conexao.ultimoErro}</span>}
      </div>

      {!carregando && !conexao?.configurada && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <Plug className="mt-0.5 size-5 shrink-0 text-amber-700" />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-amber-900">
                O Genyo ainda não está conectado
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-amber-800">
                A leitura é automática: a chave de API fica guardada e o botão <b>Atualizar</b>{' '}
                busca tudo sozinho, sem você enviar nada.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {podeGerenciar && (
                  <Button size="sm" onClick={() => setModalConexao(true)}>
                    <Plug className="mr-2 size-3.5" />
                    Conectar agora
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {carregando ? (
        <div className="flex items-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Carregando…
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <KpiCard
              titulo="Não bateram ponto"
              valor={String(totais.faltas)}
              sub="dias úteis sem marcação"
              icon={UserX}
              alerta={totais.faltas > 0}
              onClick={() => setAba('faltas')}
              dica="Abrir a lista de dias sem marcação"
            />
            <KpiCard
              titulo="Marcação ímpar"
              valor={String(totais.impares)}
              sub="esqueceu entrada ou saída"
              icon={AlertTriangle}
              alerta={totais.impares > 0}
              onClick={() => {
                setFiltroIrregular('impar')
                setAba('irregular')
              }}
              dica="Abrir a lista de marcações ímpares"
            />
            <KpiCard
              titulo="Devendo horas"
              valor={fmtHorasCurto(Math.abs(totais.devendo))}
              sub={`${totais.devedores} colaborador(es)`}
              icon={TrendingDown}
              alerta={totais.devedores > 0}
              onClick={() => setAba('saldo')}
              dica="Abrir o saldo de horas por colaborador"
            />
            <KpiCard
              titulo="A receber"
              valor={fmtHorasCurto(totais.aReceber)}
              sub={`${totais.credores} colaborador(es)`}
              icon={TrendingUp}
              cor="text-emerald-700"
              onClick={() => setAba('saldo')}
              dica="Abrir o saldo de horas por colaborador"
            />
            <KpiCard
              titulo="Antes das 5 min"
              valor={`${totais.antecedenciaOk}`}
              sub={`de ${totais.antecedenciaOk + totais.antecedenciaFora} dias · ${totais.antecedenciaFora} fora`}
              icon={Timer}
              onClick={() => {
                setFiltroIrregular('antecedencia')
                setAba('irregular')
              }}
              dica="Abrir a lista de quem chegou fora da antecedência de 5 min"
            />
          </div>

          <div className="flex items-center gap-2">
            <Search className="size-4 text-muted-foreground" />
            <Input
              placeholder="Buscar colaborador ou setor"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="max-w-sm"
            />
          </div>

          <Tabs value={aba} onValueChange={setAba}>
            <TabsList className="grid h-auto w-full max-w-6xl grid-cols-7">
              <TabsTrigger value="painel">Painel</TabsTrigger>
              <TabsTrigger value="dia">Como foi o dia</TabsTrigger>
              <TabsTrigger value="faltas">Sem marcação</TabsTrigger>
              <TabsTrigger value="irregular">Fora do horário</TabsTrigger>
              <TabsTrigger value="saldo">Saldo de horas</TabsTrigger>
              <TabsTrigger value="escalas">Escalas</TabsTrigger>
              <TabsTrigger value="ranking">Ranking</TabsTrigger>
            </TabsList>

            {/* ---------------------------------------------- como foi o dia */}
            <TabsContent value="dia" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <CardTitle className="text-sm">Como foi o dia</CardTitle>
                      <p className="mt-0.5 text-[12px] text-muted-foreground">
                        Quem bateu, quem não bateu, quem atrasou e quem chegou antes do horário.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <div>
                        <Label className="text-[11px] text-muted-foreground">Escolher o dia</Label>
                        <Input
                          type="date"
                          className="h-9 w-[160px]"
                          value={dataDia}
                          max={format(new Date(), 'yyyy-MM-dd')}
                          onChange={(e) => setDataDia(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {(
                          [
                            ['Ontem', 1],
                            ['Seg', null],
                            ['Ter', null],
                            ['Qua', null],
                            ['Qui', null],
                            ['Sex', null],
                          ] as [string, number | null][]
                        ).map(([rotulo, atras], i) => {
                          if (i === 0) {
                            return (
                              <Button
                                key="ontem"
                                size="sm"
                                variant="outline"
                                className="h-8 px-2 text-[11px]"
                                onClick={() => {
                                  const d = new Date()
                                  d.setDate(d.getDate() - 1)
                                  setDataDia(format(d, 'yyyy-MM-dd'))
                                }}
                              >
                                Ontem
                              </Button>
                            )
                          }
                          // Seg..Sex: a data mais recente (nao futura) daquele dia da semana.
                          const alvo = 1 + (i - 1) // seg=1 ... sex=5
                          return (
                            <Button
                              key={rotulo}
                              size="sm"
                              variant="outline"
                              className="h-8 px-2 text-[11px]"
                              onClick={() => {
                                const d = new Date()
                                const volta = (d.getDay() - alvo + 7) % 7
                                // volta = 0 significa hoje; o dia ainda corre, entao
                                // a referencia util e a semana passada.
                                d.setDate(d.getDate() - (volta === 0 ? 7 : volta))
                                setDataDia(format(d, 'yyyy-MM-dd'))
                              }}
                            >
                              {rotulo}
                            </Button>
                          )
                        })}
                      </div>
                      <Button
                        size="sm"
                        onClick={() => void carregarDia(dataDia)}
                        disabled={carregandoDia}
                      >
                        {carregandoDia ? (
                          <Loader2 className="mr-2 size-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="mr-2 size-3.5" />
                        )}
                        Carregar
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {carregandoDia ? (
                    <div className="flex items-center gap-2 py-10 text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Montando o dia…
                    </div>
                  ) : !dia ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">
                      Escolha uma data e clique em Carregar.
                    </p>
                  ) : (
                    <>
                      {/* uma nota por momento: a cor da entrada nao apaga a da saida */}
                      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {(dia.por_momento || []).map((m) => {
                          const total = m.total || 1
                          const pct = (n: number) => Math.round((n / total) * 100)
                          return (
                            <div key={m.i} className="rounded-lg border border-border p-3">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                {m.nome}
                              </p>
                              <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="bg-emerald-500"
                                  style={{ width: `${pct(m.verde)}%` }}
                                  title={`${m.verde} no previsto`}
                                />
                                <div
                                  className="bg-amber-500"
                                  style={{ width: `${pct(m.amarelo)}%` }}
                                  title={`${m.amarelo} com ressalva`}
                                />
                                <div
                                  className="bg-red-500"
                                  style={{ width: `${pct(m.vermelho)}%` }}
                                  title={`${m.vermelho} fora`}
                                />
                              </div>
                              <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-semibold tabular-nums">
                                <span className="text-emerald-700">{m.verde} ok</span>
                                <span className="text-amber-700">{m.amarelo} ressalva</span>
                                <span className="text-red-600">{m.vermelho} fora</span>
                                {m.nao_bateu > 0 && (
                                  <span className="text-muted-foreground">
                                    {m.nao_bateu} sem batida
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12px]">
                        <span>
                          <b>{dia.resumo.bateram}</b> bateram de <b>{dia.resumo.esperados}</b>{' '}
                          esperados
                        </span>
                        {dia.resumo.nao_bateram > 0 && (
                          <span className="font-semibold text-red-600">
                            {dia.resumo.nao_bateram} não bateram
                          </span>
                        )}
                        {dia.resumo.folga > 0 && (
                          <span className="text-muted-foreground">
                            {dia.resumo.folga} de folga/feriado
                          </span>
                        )}
                        {dia.resumo.sem_jornada > 0 && (
                          <span className="text-amber-700">
                            {dia.resumo.sem_jornada} sem jornada no Genyo
                          </span>
                        )}
                      </div>

                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="min-w-[190px]">Colaborador</TableHead>
                              <TableHead className="min-w-[92px]">Entrada manhã</TableHead>
                              <TableHead className="min-w-[92px]">Saída manhã</TableHead>
                              <TableHead className="min-w-[92px]">Entrada tarde</TableHead>
                              <TableHead className="min-w-[92px]">Saída tarde</TableHead>
                              <TableHead className="text-right">Trabalhado</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {[...dia.linhas]
                              .sort((a, b) => {
                                // foco na entrada da manha: pior cor primeiro
                                const peso = (x: LinhaDia) => {
                                  const f = (x.momentos || []).find((m) => m.i === 1)?.farol
                                  return f === 'vermelho'
                                    ? 0
                                    : f === 'amarelo'
                                      ? 1
                                      : f === 'verde'
                                        ? 2
                                        : 3
                                }
                                const d = peso(a) - peso(b)
                                return d !== 0 ? d : a.colaborador.localeCompare(b.colaborador)
                              })
                              .map((l) => {
                                const ms = l.momentos || []
                                return (
                                  <TableRow key={l.colaborador}>
                                    <TableCell>
                                      <div className="font-medium leading-tight">
                                        {l.colaborador}
                                      </div>
                                      {l.setor && (
                                        <div className="text-[11px] text-muted-foreground">
                                          {l.setor}
                                        </div>
                                      )}
                                      {l.sem_jornada && (
                                        <span className="text-[10px] font-semibold text-amber-700">
                                          sem jornada cadastrada
                                        </span>
                                      )}
                                      {l.status === 'folga' && (
                                        <span className="text-[10px] font-semibold text-muted-foreground">
                                          folga / feriado
                                        </span>
                                      )}
                                    </TableCell>
                                    {/* Antes o teste era `ms.length === 4`. Como o
                                        banco devolvia `momentos: []` mesmo com
                                        os 4 horários em `previstos`, a tabela
                                        inteira era trocada pela frase de erro.
                                        Agora só cai no aviso quando de fato não
                                        existe previsão nenhuma. */}
                                    {ms.length > 0 ? (
                                      <>
                                        {ms.map((m) => (
                                          <TableCell key={m.i} className="p-1.5 align-top">
                                            <CelulaMomento m={m} />
                                          </TableCell>
                                        ))}
                                        {ms.length < 4 &&
                                          Array.from({ length: 4 - ms.length }).map((_, k) => (
                                            <TableCell
                                              key={`vazio-${k}`}
                                              className="p-1.5 align-top"
                                            >
                                              <span className="text-[11px] text-muted-foreground">
                                                —
                                              </span>
                                            </TableCell>
                                          ))}
                                      </>
                                    ) : (
                                      <TableCell
                                        colSpan={4}
                                        className="text-[12px] text-muted-foreground"
                                      >
                                        {l.status === 'folga'
                                          ? 'Folga — não há jornada a cumprir.'
                                          : 'Sem horário previsto no Genyo para este dia.'}
                                      </TableCell>
                                    )}
                                    <TableCell className="text-right align-top tabular-nums">
                                      {fmtHoras(l.minutos_trabalhados)}
                                    </TableCell>
                                  </TableRow>
                                )
                              })}
                          </TableBody>
                        </Table>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Como ler o semáforo — horários previstos vêm do Genyo
                        </p>
                        <ul className="mt-1.5 space-y-1 text-[11.5px] leading-snug">
                          <li>
                            <span className="mr-1 inline-block size-2 rounded-full bg-emerald-500 align-middle" />
                            <b>Verde</b> — entrada até 5 min antes (1 min de tolerância para mais ou
                            para menos), e saída no horário exato.
                          </li>
                          <li>
                            <span className="mr-1 inline-block size-2 rounded-full bg-amber-500 align-middle" />
                            <b>Amarelo</b> — entrada até 4 min antes; saída de 2 a 10 min depois.
                          </li>
                          <li>
                            <span className="mr-1 inline-block size-2 rounded-full bg-red-500 align-middle" />
                            <b>Vermelho</b> — entrada mais de 6 min antes ou qualquer atraso; saída
                            mais de 10 min depois ou antes do horário.
                          </li>
                          <li className="text-muted-foreground">
                            Cada um dos 4 momentos tem a sua própria cor — um erro na saída não
                            apaga o verde da entrada. Folga e feriado não entram na conta.
                          </li>
                        </ul>
                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                          Referência: {fmtData(dia.data)} · cada pessoa recebe a jornada cadastrada
                          no Genyo, que é a oficial.
                        </p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ---------------------------------------------------- painel */}
            <TabsContent value="painel" className="mt-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Situação por colaborador</CardTitle>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Colaborador</TableHead>
                        <TableHead className="text-right">Dias</TableHead>
                        <TableHead className="text-right">Faltas</TableHead>
                        <TableHead className="text-right">Horas</TableHead>
                        <TableHead className="text-right">Saldo</TableHead>
                        <TableHead className="text-right">Atrasos</TableHead>
                        <TableHead className="text-right">Antes 5min</TableHead>
                        <TableHead className="text-right">Ímpar</TableHead>
                        {podeGerenciar && <TableHead className="text-right">Situação</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtrados.map((r) => (
                        <TableRow
                          key={r.colaborador.id}
                          className={podeVerDetalhe ? 'cursor-pointer hover:bg-muted/50' : ''}
                          onClick={() =>
                            podeVerDetalhe &&
                            setDetalhe({
                              colaborador: r.colaborador,
                              linhas: jornadas
                                .filter((j) => j.colaborador_id === r.colaborador.id)
                                .sort((a, b) => b.data.localeCompare(a.data)),
                            })
                          }
                        >
                          <TableCell className="font-medium">
                            {r.colaborador.nome}
                            {r.colaborador.setor && (
                              <span className="ml-2 text-[11px] text-muted-foreground">
                                {r.colaborador.setor}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{r.dias_bateu}</TableCell>
                          <TableCell
                            className={`text-right tabular-nums ${r.faltas > 0 ? 'font-semibold text-red-600' : ''}`}
                          >
                            {r.faltas}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {fmtHoras(r.minutos_trabalhados)}
                          </TableCell>
                          <TableCell
                            className={`text-right tabular-nums ${r.saldo_min < -1 ? 'font-semibold text-red-600' : r.saldo_min > 1 ? 'text-emerald-700' : ''}`}
                          >
                            {fmtHoras(r.saldo_min)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {r.atraso_qtd > 0 ? `${r.atraso_qtd} · ${r.atraso_medio}min` : '—'}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <span
                              className={
                                r.antecedencia_fora > r.antecedencia_ok ? 'text-amber-700' : ''
                              }
                            >
                              {r.antecedencia_ok}/{r.antecedencia_ok + r.antecedencia_fora}
                            </span>
                          </TableCell>
                          <TableCell
                            className={`text-right tabular-nums ${r.marcacoes_impares > 0 ? 'text-red-600' : ''}`}
                          >
                            {r.marcacoes_impares || '—'}
                          </TableCell>
                          {podeGerenciar && (
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px]"
                                onClick={(ev) => {
                                  ev.stopPropagation()
                                  void alternarAtivo(r.colaborador.id, !r.colaborador.ativo)
                                }}
                              >
                                {r.colaborador.ativo ? 'Inativar' : 'Reativar'}
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                      {filtrados.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={podeGerenciar ? 9 : 8}
                            className="py-10 text-center text-muted-foreground"
                          >
                            Nenhum dado no período. Clique em <b>Atualizar</b> para buscar do Genyo.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ---------------------------------------------------- faltas */}
            <TabsContent value="faltas" className="mt-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">
                    Dias úteis sem nenhuma marcação ({diasSemMarcacao.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="max-h-[520px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Colaborador</TableHead>
                        <TableHead>Previsto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {diasSemMarcacao.map((x) => (
                        <TableRow key={x.jornada.id}>
                          <TableCell className="tabular-nums">{fmtData(x.jornada.data)}</TableCell>
                          <TableCell>{x.colaborador!.nome}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {x.jornada.entrada_prevista}–{x.jornada.saida_prevista}
                          </TableCell>
                        </TableRow>
                      ))}
                      {diasSemMarcacao.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">
                            Ninguém deixou de bater ponto no período.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ------------------------------------------------ irregular */}
            <TabsContent value="irregular" className="mt-4">
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-sm">
                      {filtroIrregular === 'impar'
                        ? `Marcações ímpares (${diasIrregulares.length})`
                        : filtroIrregular === 'antecedencia'
                          ? `Chegaram fora da antecedência de 5 min (${diasIrregulares.length})`
                          : `Atrasos, saídas antes e marcações ímpares (${diasIrregulares.length})`}
                    </CardTitle>
                    {filtroIrregular !== 'todos' && (
                      <Button size="sm" variant="ghost" onClick={() => setFiltroIrregular('todos')}>
                        Ver todos os desvios
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="max-h-[520px] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Colaborador</TableHead>
                        <TableHead>Marcações</TableHead>
                        <TableHead>Previsto</TableHead>
                        <TableHead className="text-right">Desvio</TableHead>
                        <TableHead>Situação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {diasIrregulares.map((x) => {
                        const j = x.jornada
                        const desvio = j.atraso_min || j.saida_antes_min
                        return (
                          <TableRow key={j.id}>
                            <TableCell className="tabular-nums">{fmtData(j.data)}</TableCell>
                            <TableCell>{x.colaborador!.nome}</TableCell>
                            <TableCell className="tabular-nums text-[12px]">
                              {j.marcacoes?.length ? j.marcacoes.join(' · ') : '—'}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {j.entrada_prevista}–{j.saida_prevista}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {desvio > 0 ? `${desvio}min` : '—'}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={COR_STATUS[j.status] || ''}>
                                {ROTULO_STATUS[j.status] || j.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                      {diasIrregulares.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                            Nenhum desvio de horário no período.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ---------------------------------------------------- saldo */}
            <TabsContent value="saldo" className="mt-4 space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <TrendingDown className="size-4 text-red-600" /> Devendo horas (
                      {totais.devedores})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Colaborador</TableHead>
                          <TableHead className="text-right">Saldo</TableHead>
                          <TableHead className="text-right">Faltas</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {resumos
                          .filter((r) => r.saldo_min < -1)
                          .sort((a, b) => a.saldo_min - b.saldo_min)
                          .map((r) => (
                            <TableRow key={r.colaborador.id}>
                              <TableCell>{r.colaborador.nome}</TableCell>
                              <TableCell className="text-right font-semibold tabular-nums text-red-600">
                                {fmtHoras(r.saldo_min)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">{r.faltas}</TableCell>
                            </TableRow>
                          ))}
                        {totais.devedores === 0 && (
                          <TableRow>
                            <TableCell
                              colSpan={3}
                              className="py-6 text-center text-muted-foreground"
                            >
                              Ninguém devendo horas.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <TrendingUp className="size-4 text-emerald-600" /> A receber (
                      {totais.credores})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Colaborador</TableHead>
                          <TableHead className="text-right">Saldo</TableHead>
                          <TableHead className="text-right">Extras</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {resumos
                          .filter((r) => r.saldo_min > 1)
                          .sort((a, b) => b.saldo_min - a.saldo_min)
                          .map((r) => (
                            <TableRow key={r.colaborador.id}>
                              <TableCell>{r.colaborador.nome}</TableCell>
                              <TableCell className="text-right font-semibold tabular-nums text-emerald-700">
                                {fmtHoras(r.saldo_min)}
                              </TableCell>
                              <TableCell className="text-right tabular-nums">
                                {fmtHoras(r.extra_min)}
                              </TableCell>
                            </TableRow>
                          ))}
                        {totais.credores === 0 && (
                          <TableRow>
                            <TableCell
                              colSpan={3}
                              className="py-6 text-center text-muted-foreground"
                            >
                              Ninguém com horas a receber.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Timer className="size-4" /> Regra dos 5 minutos antes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-[12px] text-muted-foreground">
                    Antecedência média na chegada, em minutos. Positivo = chegou antes do horário.
                  </p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Colaborador</TableHead>
                        <TableHead className="text-right">Antecedência média</TableHead>
                        <TableHead className="text-right">Dias no indicado</TableHead>
                        <TableHead className="text-right">Dias fora</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {antecedencias.map((r) => {
                        const med = r.antecedencia_media as number
                        const noIndicado = med >= 5
                        return (
                          <TableRow key={r.colaborador.id}>
                            <TableCell>{r.colaborador.nome}</TableCell>
                            <TableCell
                              className={`text-right font-semibold tabular-nums ${noIndicado ? 'text-emerald-700' : med < 0 ? 'text-red-600' : 'text-amber-700'}`}
                            >
                              {med > 0 ? `+${med}` : med} min
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {r.antecedencia_ok}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {r.antecedencia_fora}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                      {antecedencias.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                            Sem marcações para avaliar.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* -------------------------------------------------- escalas */}
            <TabsContent value="escalas" className="mt-4 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Escalas de jornada</CardTitle>
                  {podeGerenciar && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setModalEscala({
                          nome: '',
                          hora_entrada: '08:00',
                          hora_saida: '17:00',
                          intervalo_min: 60,
                          dias_semana: [1, 2, 3, 4, 5],
                          tolerancia_min: 10,
                          antecedencia_esperada_min: 5,
                          carga_diaria_min: 480,
                          ativo: true,
                        })
                      }
                    >
                      <Settings2 className="mr-2 size-4" />
                      Nova escala
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Escala</TableHead>
                        <TableHead>Horário</TableHead>
                        <TableHead className="text-right">Intervalo</TableHead>
                        <TableHead className="text-right">Tolerância</TableHead>
                        <TableHead className="text-right">Antes do horário</TableHead>
                        <TableHead>Dias</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {escalas.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="font-medium">
                            {e.nome}
                            {e.padrao && (
                              <Badge variant="outline" className="ml-2 border-border text-[10px]">
                                padrão
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {e.hora_entrada.slice(0, 5)}–{e.hora_saida.slice(0, 5)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {e.intervalo_min}min
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {e.tolerancia_min}min
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {e.antecedencia_esperada_min}min
                          </TableCell>
                          <TableCell className="text-[12px] text-muted-foreground">
                            {(e.dias_semana || [])
                              .map((d) => ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d])
                              .join(', ')}
                          </TableCell>
                          <TableCell className="text-right">
                            {podeGerenciar && (
                              <Button size="sm" variant="ghost" onClick={() => setModalEscala(e)}>
                                Editar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Histórico de atualizações</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Quando</TableHead>
                        <TableHead>Período</TableHead>
                        <TableHead className="text-right">Marcações</TableHead>
                        <TableHead>Resultado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {historico.map((h) => (
                        <TableRow key={h.id}>
                          <TableCell className="tabular-nums text-[12px]">
                            {new Date(h.iniciado_em).toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell className="text-[12px] text-muted-foreground">
                            {h.periodo_ini ? fmtData(h.periodo_ini) : '—'} a{' '}
                            {h.periodo_fim ? fmtData(h.periodo_fim) : '—'}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {h.marcacoes_lidas}
                          </TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1.5 text-[12px]">
                              {h.status === 'ok' ? (
                                <>
                                  <CheckCircle2 className="size-3.5 text-emerald-600" /> concluído
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="size-3.5 text-red-500" /> {h.status}
                                  {h.mensagem && (
                                    <span className="text-muted-foreground">· {h.mensagem}</span>
                                  )}
                                </>
                              )}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                      {historico.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="py-6 text-center text-muted-foreground">
                            Nenhuma atualização registrada.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* -------------------------------------------------- ranking */}
            <TabsContent value="ranking" className="mt-4 space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Ranking de pontualidade</h3>
                  <p className="text-[12px] text-muted-foreground">
                    Verde vale 2, amarelo vale 1. Vermelho e falta não pontuam. Só entram dias que
                    valiam ponto.
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {(['semana', 'mes'] as const).map((p) => (
                    <Button
                      key={p}
                      size="sm"
                      variant={periodoRanking === p ? 'default' : 'outline'}
                      onClick={() => setPeriodoRanking(p)}
                    >
                      {p === 'semana' ? 'Semana' : 'Mês'}
                    </Button>
                  ))}
                </div>
              </div>

              {periodoRanking === 'semana' && (
                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-2"
                    onClick={() => {
                      const d = new Date(dataDia + 'T12:00:00')
                      d.setDate(d.getDate() - 7)
                      setDataDia(format(d, 'yyyy-MM-dd'))
                    }}
                  >
                    ← Anterior
                  </Button>
                  <span className="px-2 text-[12px] font-semibold">{semanaDe(dataDia).rotulo}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-2"
                    onClick={() => {
                      const d = new Date(dataDia + 'T12:00:00')
                      d.setDate(d.getDate() + 7)
                      const hoje = new Date()
                      if (d <= hoje) setDataDia(format(d, 'yyyy-MM-dd'))
                    }}
                  >
                    Próxima →
                  </Button>
                  {(() => {
                    const s = semanaDe(dataDia)
                    const atual = semanaDe(format(new Date(), 'yyyy-MM-dd'))
                    return s.ini !== atual.ini ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 px-2"
                        onClick={() => setDataDia(format(new Date(), 'yyyy-MM-dd'))}
                      >
                        Esta semana
                      </Button>
                    ) : null
                  })()}
                </div>
              )}

              {!carregandoRanking && ranking.length > 0 && (
                <RankingGraficos serie={serie} ranking={ranking} />
              )}

              <Card>
                <CardContent className="pt-4">
                  {carregandoRanking ? (
                    <div className="flex items-center gap-2 py-10 text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Calculando…
                    </div>
                  ) : ranking.length === 0 ? (
                    <p className="py-10 text-center text-[13px] text-muted-foreground">
                      Sem dados no período. Clique em Atualizar para buscar do Genyo.
                    </p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12 text-center">#</TableHead>
                          <TableHead>Colaborador</TableHead>
                          <TableHead className="w-[190px]">Aproveitamento</TableHead>
                          <TableHead className="text-right">Verde</TableHead>
                          <TableHead className="text-right">Amarelo</TableHead>
                          <TableHead className="text-right">Vermelho</TableHead>
                          <TableHead className="text-right">Faltas</TableHead>
                          <TableHead className="text-right">Dias</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {ranking.map((r, i) => {
                          const cor =
                            r.pct === null
                              ? 'bg-muted-foreground/30'
                              : r.pct >= 70
                                ? 'bg-emerald-500'
                                : r.pct >= 40
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                          return (
                            <TableRow key={r.id}>
                              <TableCell className="text-center">
                                {r.amostra_ok ? (
                                  <span
                                    className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${
                                      i === 0
                                        ? 'bg-amber-400 text-amber-950'
                                        : i === 1
                                          ? 'bg-slate-300 text-slate-900'
                                          : i === 2
                                            ? 'bg-orange-300 text-orange-950'
                                            : 'bg-muted text-muted-foreground'
                                    }`}
                                  >
                                    {i + 1}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground">—</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="font-medium leading-tight">{r.nome}</div>
                                {r.setor && (
                                  <div className="text-[11px] text-muted-foreground">{r.setor}</div>
                                )}
                                {!r.amostra_ok && (
                                  <span className="text-[10px] font-semibold text-amber-700">
                                    poucos dias no período — fora da disputa
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                    <div
                                      className={`h-full ${cor}`}
                                      style={{ width: `${r.pct ?? 0}%` }}
                                    />
                                  </div>
                                  <span className="w-10 text-right text-[12px] font-bold tabular-nums">
                                    {r.pct === null ? '—' : `${r.pct}%`}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-emerald-700">
                                {r.verde}
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-amber-700">
                                {r.amarelo}
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-red-600">
                                {r.vermelho}
                              </TableCell>
                              <TableCell
                                className={`text-right tabular-nums ${r.faltas > 0 ? 'font-semibold text-red-600' : ''}`}
                              >
                                {r.faltas}
                              </TableCell>
                              <TableCell className="text-right tabular-nums text-muted-foreground">
                                {r.dias_considerados}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* ---------------------------------------------------- modal conexão */}
      <Dialog open={modalConexao} onOpenChange={setModalConexao}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conexão com o Genyo (API oficial)</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              A chave fica guardada no banco e nunca volta para a tela. É ela que permite o botão{' '}
              <b>Atualizar</b> buscar tudo sozinho, sem ninguém digitar nada.
            </p>
            <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              No Genyo: <b>Configurações → Sistema</b>, ao final da página, em{' '}
              <b>API de integração</b>. Copie a chave de 32 caracteres.
            </p>
            <div>
              <Label className="text-[12px]">Chave de API do Genyo</Label>
              <Input
                value={senha}
                onChange={(e) => setSenha(e.target.value.trim())}
                placeholder="cole a chave de 32 caracteres"
                autoComplete="off"
              />
            </div>
            {conexao?.configurada && (
              <p className="text-[11px] text-muted-foreground">
                Já existe uma chave salva. Preencha de novo só se quiser trocar.
              </p>
            )}
            {conexao?.ultimoErro && (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                {conexao.ultimoErro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={testar}>
              Testar
            </Button>
            <Button onClick={gravarConexao} disabled={salvandoConexao}>
              {salvandoConexao ? 'Salvando…' : 'Salvar conexão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ----------------------------------------------------- modal escala */}
      <Dialog open={!!modalEscala} onOpenChange={(v) => !v && setModalEscala(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{modalEscala?.id ? 'Editar escala' : 'Nova escala'}</DialogTitle>
          </DialogHeader>
          {modalEscala && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label className="text-[12px]">Nome</Label>
                <Input
                  value={modalEscala.nome || ''}
                  onChange={(e) => setModalEscala({ ...modalEscala, nome: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-[12px]">Entrada</Label>
                <Input
                  type="time"
                  value={(modalEscala.hora_entrada || '08:00').slice(0, 5)}
                  onChange={(e) => setModalEscala({ ...modalEscala, hora_entrada: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-[12px]">Saída</Label>
                <Input
                  type="time"
                  value={(modalEscala.hora_saida || '17:00').slice(0, 5)}
                  onChange={(e) => setModalEscala({ ...modalEscala, hora_saida: e.target.value })}
                />
              </div>
              <div>
                <Label className="text-[12px]">Intervalo (min)</Label>
                <Input
                  type="number"
                  value={modalEscala.intervalo_min ?? 60}
                  onChange={(e) =>
                    setModalEscala({ ...modalEscala, intervalo_min: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <Label className="text-[12px]">Carga diária (min)</Label>
                <Input
                  type="number"
                  value={modalEscala.carga_diaria_min ?? 480}
                  onChange={(e) =>
                    setModalEscala({ ...modalEscala, carga_diaria_min: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <Label className="text-[12px]">Tolerância (min)</Label>
                <Input
                  type="number"
                  value={modalEscala.tolerancia_min ?? 10}
                  onChange={(e) =>
                    setModalEscala({ ...modalEscala, tolerancia_min: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <Label className="text-[12px]">Chegar antes (min)</Label>
                <Input
                  type="number"
                  value={modalEscala.antecedencia_esperada_min ?? 5}
                  onChange={(e) =>
                    setModalEscala({
                      ...modalEscala,
                      antecedencia_esperada_min: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="col-span-2">
                <Label className="text-[12px]">Dias de trabalho</Label>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d, i) => {
                    const ativo = (modalEscala.dias_semana || []).includes(i)
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          const atual = modalEscala.dias_semana || []
                          setModalEscala({
                            ...modalEscala,
                            dias_semana: ativo
                              ? atual.filter((x) => x !== i)
                              : [...atual, i].sort(),
                          })
                        }}
                        className={`rounded-md border px-2.5 py-1 text-[12px] ${ativo ? 'border-foreground bg-foreground text-background' : 'border-border bg-card text-foreground'}`}
                      >
                        {d}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalEscala(null)}>
              Cancelar
            </Button>
            <Button onClick={gravarEscala}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------------------------------------------------- modal detalhe */}
      <Dialog open={!!detalhe} onOpenChange={(v) => !v && setDetalhe(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{detalhe?.colaborador.nome}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Marcações</TableHead>
                  <TableHead>Previsto</TableHead>
                  <TableHead className="text-right">Trabalhado</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead>Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detalhe?.linhas.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell className="tabular-nums">{fmtData(j.data)}</TableCell>
                    <TableCell className="tabular-nums text-[12px]">
                      {j.marcacoes?.length ? j.marcacoes.join(' · ') : '—'}
                    </TableCell>
                    <TableCell className="text-[12px] text-muted-foreground">
                      {j.entrada_prevista ? `${j.entrada_prevista}–${j.saida_prevista}` : '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtHoras(j.minutos_trabalhados)}
                    </TableCell>
                    <TableCell
                      className={`text-right tabular-nums ${j.saldo_min < 0 ? 'text-red-600' : j.saldo_min > 0 ? 'text-emerald-700' : ''}`}
                    >
                      {fmtHoras(j.saldo_min)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={COR_STATUS[j.status] || ''}>
                        {ROTULO_STATUS[j.status] || j.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
