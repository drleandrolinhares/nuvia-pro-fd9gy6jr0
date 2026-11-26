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
  type Sincronizacao,
} from '@/services/ponto'

/* ========================================================================== */

function KpiCard({
  titulo,
  valor,
  sub,
  icon: Icon,
  alerta,
  cor,
}: {
  titulo: string
  valor: string
  sub?: string
  icon: any
  alerta?: boolean
  cor?: string
}) {
  return (
    <Card className={`border ${alerta ? 'border-red-500/40' : 'border-border'}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
        <CardTitle className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {titulo}
        </CardTitle>
        <Icon className={`size-4 ${alerta ? 'text-red-500' : 'text-muted-foreground'}`} />
      </CardHeader>
      <CardContent className="pb-3">
        <div className={`text-xl font-bold leading-tight ${cor || 'text-foreground'}`}>{valor}</div>
        {sub && <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */

export default function ControlePonto() {
  const { toast } = useToast()
  const { hasPermission } = useAuth()

  const podeAtualizar = hasPermission('Atualizar Controle de Ponto')
  const podeGerenciar = hasPermission('Gerenciar Escalas de Ponto')
  const podeVerDetalhe = hasPermission('Ver Relatorio Individual de Ponto')

  const [aba, setAba] = useState('painel')
  const [mes, setMes] = useState(() => format(new Date(), 'yyyy-MM'))
  const [busca, setBusca] = useState('')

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

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const [cols, js, esc, s, hist, conn] = await Promise.all([
        listarColaboradores(),
        listarJornadas(ini, fim),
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
  }, [ini, fim, toast])

  useEffect(() => {
    void carregar()
  }, [carregar])

  /* ----------------------------------------------------------- atualizar */
  const atualizar = async () => {
    if (!podeAtualizar) return
    setAtualizando(true)
    try {
      const r = await sincronizar(ini, fim)
      toast({
        title: 'Ponto atualizado',
        description: `${r.colaboradores} colaboradores · ${r.marcacoes} marcações · ${r.jornadas} dias calculados`,
      })
      await carregar()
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
        .filter((j) => j.atraso_min > 0 || j.saida_antes_min > 0 || j.marcacoes_impares)
        .map((j) => ({
          jornada: j,
          colaborador: colaboradores.find((c) => c.id === j.colaborador_id),
        }))
        .filter((x) => x.colaborador && (!busca.trim() || contemBusca(x.colaborador.nome, busca)))
        .sort((a, b) => b.jornada.data.localeCompare(a.jornada.data)),
    [jornadas, colaboradores, busca],
  )

  const antecedencias = useMemo(
    () =>
      resumos
        .filter((r) => r.antecedencia_media !== null)
        .sort((a, b) => (a.antecedencia_media as number) - (b.antecedencia_media as number)),
    [resumos],
  )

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
            <Button
              variant="outline"
              onClick={() => document.getElementById('ponto-arquivo')?.click()}
              disabled={!podeAtualizar || atualizando}
            >
              <Upload className="mr-2 size-4" />
              Importar arquivo
            </Button>
            <input
              id="ponto-arquivo"
              type="file"
              accept=".txt,.csv,.afd,.afdt,.acjef,.dat"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void enviarArquivo(f)
                e.target.value = ''
              }}
            />
            <Button onClick={atualizar} disabled={!podeAtualizar || atualizando}>
              <RefreshCw className={`mr-2 size-4 ${atualizando ? 'animate-spin' : ''}`} />
              {atualizando ? 'Atualizando…' : 'Atualizar'}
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
                Falta a chave de API do Genyo para os dados aparecerem
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-amber-800">
                Cole a chave em <b>Conexão</b> (31 caracteres, em Genyo → Configurações → Sistema →
                API de integração). Depois disso o botão <b>Atualizar</b> busca tudo sozinho.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {podeGerenciar && (
                  <Button size="sm" onClick={() => setModalConexao(true)}>
                    <Plug className="mr-2 size-3.5" />
                    Conectar agora
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!podeAtualizar || atualizando}
                  onClick={() => document.getElementById('ponto-arquivo')?.click()}
                >
                  <Upload className="mr-2 size-3.5" />
                  Importar arquivo
                </Button>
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
            />
            <KpiCard
              titulo="Marcação ímpar"
              valor={String(totais.impares)}
              sub="esqueceu entrada ou saída"
              icon={AlertTriangle}
              alerta={totais.impares > 0}
            />
            <KpiCard
              titulo="Devendo horas"
              valor={fmtHorasCurto(Math.abs(totais.devendo))}
              sub={`${totais.devedores} colaborador(es)`}
              icon={TrendingDown}
              alerta={totais.devedores > 0}
            />
            <KpiCard
              titulo="A receber"
              valor={fmtHorasCurto(totais.aReceber)}
              sub={`${totais.credores} colaborador(es)`}
              icon={TrendingUp}
              cor="text-emerald-700"
            />
            <KpiCard
              titulo="Antes das 5 min"
              valor={`${totais.antecedenciaOk}`}
              sub={`de ${totais.antecedenciaOk + totais.antecedenciaFora} dias · ${totais.antecedenciaFora} fora`}
              icon={Timer}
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
            <TabsList className="grid h-auto w-full max-w-4xl grid-cols-5">
              <TabsTrigger value="painel">Painel</TabsTrigger>
              <TabsTrigger value="faltas">Sem marcação</TabsTrigger>
              <TabsTrigger value="irregular">Fora do horário</TabsTrigger>
              <TabsTrigger value="saldo">Saldo de horas</TabsTrigger>
              <TabsTrigger value="escalas">Escalas</TabsTrigger>
            </TabsList>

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
                        </TableRow>
                      ))}
                      {filtrados.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={8}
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
                  <CardTitle className="text-sm">
                    Atrasos, saídas antes e marcações ímpares ({diasIrregulares.length})
                  </CardTitle>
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
