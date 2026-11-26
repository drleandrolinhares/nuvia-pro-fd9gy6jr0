import { useEffect, useMemo, useState } from 'react'
import { Loader2, ShieldAlert, Search, RefreshCw, MessageSquareText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  buscarDadosInadimplencia,
  ErroSessaoInad,
  BASE_INADIMPLENCIA,
  tokenInadimplencia,
} from '@/lib/inadimplencia-api'
import { CobrancaInadimplencia } from '@/components/inadimplencia/CobrancaInadimplencia'

/**
 * Painel de INADIMPLÊNCIA dentro do NUVIA PRO.
 *
 * Migrado do projeto separado (Skip 73551) em 26/11/2026. O que mudou:
 *  - não tem mais login próprio: usa a sessão do NUVIA PRO;
 *  - não tem mais "Agenda" separada: abre em modal aqui dentro;
 *  - aparece no menu FINANCEIRO > INADIMPLÊNCIA, conforme a permissão
 *    "Ver Inadimplencia".
 *
 * Os DADOS continuam vindo do backend do projeto 73551, porque as automações
 * diárias publicam lá e não podem ser alteradas. Isso é transparente para
 * quem usa: uma tela, um login, um endereço.
 */

type Item = { d: number; v: number }
type Paciente = {
  nome: string
  n: number
  total: number
  recente: number
  antigo: number
  aVencer: number
  abertos: number
  valorAVencer: number
  itens: Item[]
}

const brl = (n: number) =>
  (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const num = (n: number) => (Number(n) || 0).toLocaleString('pt-BR')

/** AAAA-MM-DD (inteiro tipo 20261125) -> DD/MM/AAAA */
const dt = (aammdd: number) => {
  const s = String(aammdd || '').padStart(8, '0')
  if (s.length !== 8) return '—'
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`
}

/** dias de atraso a partir da data do vencimento (inteiro AAAA-MM-DD) */
const diasAtraso = (aammdd: number) => {
  const s = String(aammdd || '').padStart(8, '0')
  if (s.length !== 8) return 0
  const venc = new Date(
    Date.UTC(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8))),
  )
  const hoje = new Date()
  const hojeUTC = new Date(Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()))
  return Math.max(0, Math.round((hojeUTC.getTime() - venc.getTime()) / 86400000))
}

export default function Inadimplencia() {
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'sem-permissao' | 'erro'>(
    'carregando',
  )
  const [dados, setDados] = useState<any>(null)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState(0)
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<{ col: string; asc: boolean }>({ col: '', asc: false })
  const [cobranca, setCobranca] = useState<Paciente | null>(null)
  const [atualizando, setAtualizando] = useState(false)

  const carregar = async () => {
    setEstado('carregando')
    setErro('')
    try {
      const d = await buscarDadosInadimplencia()
      setDados(d.payload)
      setEstado('pronto')
    } catch (e: any) {
      if (e instanceof ErroSessaoInad || e?.expirada) {
        setErro('Sua sessão expirou. Recarregue a página e entre novamente.')
      } else {
        setErro(e?.message || 'Falha ao carregar.')
      }
      setEstado(String(e?.message || '').includes('permissão') ? 'sem-permissao' : 'erro')
    }
  }

  useEffect(() => {
    carregar()
    lerCarimbo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**
   * Carimbo do dia: a coleta roda sozinha de segunda a sexta às 7h e marca
   * o dia no backend. Quando o dia já está marcado — pela rotina ou por
   * alguém que clicou antes — o botão nasce bloqueado.
   *
   * Por que na tela e não só no clique: o Leandro precisa VER que já foi
   * atualizado, com quem e quando, antes de tentar. Cada coleta lê todos os
   * sistemas conectados e consome créditos.
   */
  const [carimbo, setCarimbo] = useState<{
    atualizado: boolean
    por?: string
    quando?: string
    status?: string
  } | null>(null)

  const lerCarimbo = async () => {
    try {
      const r = await fetch(BASE_INADIMPLENCIA + '/backend/v1/inadimplencia/atualizacao-do-dia')
      if (r.ok) setCarimbo(await r.json())
    } catch {
      /* sem rede: segue sem carimbo */
    }
  }

  /** Reprocessa o painel no backend, respeitando a trava de uma por dia. */
  const atualizarAgora = async () => {
    if (carimbo?.atualizado) return
    setAtualizando(true)
    setErro('')
    try {
      const tk = await tokenInadimplencia()
      const r = await fetch(BASE_INADIMPLENCIA + '/backend/v1/inadimplencia/atualizar', {
        method: 'POST',
        headers: { 'X-Fiscal-Token': tk, 'Content-Type': 'application/json' },
      })

      // 409 = o dia já foi usado (pela rotina automática ou por outra pessoa)
      if (r.status === 409) {
        let msg = 'A atualização de hoje já foi feita.'
        try {
          const j = await r.json()
          if (j.mensagem) msg = j.mensagem
        } catch {
          /* corpo não-JSON */
        }
        setErro(msg)
        await lerCarimbo()
        return
      }

      if (!r.ok) throw new Error('O servidor não conseguiu atualizar agora.')
      await lerCarimbo()
      await carregar()
    } catch (e: any) {
      setErro(e?.message || 'Falha ao atualizar.')
    } finally {
      setAtualizando(false)
    }
  }

  const todos: Paciente[] = useMemo(() => dados?.pacientes || [], [dados])

  const abas = useMemo(
    () => [
      {
        nome: 'Mais recentes · 1 boleto',
        icone: '🕐',
        desc: 'Pacientes com UM único boleto vencido, do vencimento mais recente para o mais antigo. Cobrança direta, sem negociação de parcelas.',
        data: [...todos].filter((p) => p.n === 1).sort((a, b) => b.recente - a.recente),
      },
      {
        nome: '1 boleto · maior valor',
        icone: '💵',
        desc: 'Pacientes com UM único boleto vencido, do maior para o menor valor.',
        data: [...todos].filter((p) => p.n === 1).sort((a, b) => b.total - a.total),
      },
      {
        nome: 'Até 3 boletos',
        icone: '3️⃣',
        desc: 'Pacientes com 1 a 3 boletos vencidos, pelo vencimento mais recente.',
        data: [...todos]
          .filter((p) => p.n <= 3)
          .sort((a, b) => b.recente - a.recente || b.total - a.total),
      },
      {
        nome: 'Todos vencidos',
        icone: '🔴',
        desc: 'Sem nenhuma parcela futura: 100% dos títulos já venceram. Os casos mais graves.',
        data: [...todos].filter((p) => p.aVencer === 0),
      },
      {
        nome: 'Maior nº de boletos',
        icone: '📚',
        desc: 'Pela QUANTIDADE de boletos vencidos — muitos títulos indicam tratamento interrompido.',
        data: [...todos].sort((a, b) => b.n - a.n || b.total - a.total),
      },
      {
        nome: 'Maior valor',
        icone: '💰',
        desc: 'Pela soma em reais dos boletos vencidos.',
        data: [...todos].sort((a, b) => b.total - a.total || b.n - a.n),
      },
    ],
    [todos],
  )

  const atual = abas[aba] || abas[0]

  // busca GLOBAL: procura em todos os pacientes, não só na aba aberta
  const buscando = busca.trim().length > 0
  const base = useMemo(() => {
    if (!buscando) return atual?.data || []
    const q = busca.trim().toLowerCase()
    return todos.filter((p) => p.nome.toLowerCase().includes(q))
  }, [buscando, busca, atual, todos])

  const linhas = useMemo(() => {
    if (!ordem.col) return base
    const s = ordem.asc ? 1 : -1
    return [...base].sort((a: any, b: any) => {
      const va = a[ordem.col]
      const vb = b[ordem.col]
      return typeof va === 'number' ? (va - vb) * s : String(va).localeCompare(String(vb)) * s
    })
  }, [base, ordem])

  if (estado === 'carregando') {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" /> carregando a inadimplência…
      </div>
    )
  }

  if (estado === 'sem-permissao' || estado === 'erro') {
    return (
      <div className="mx-auto max-w-lg p-8">
        <Card className="p-6">
          <p className="flex items-center gap-2 text-base font-bold text-foreground">
            <ShieldAlert className="size-5 text-amber-600" />
            {estado === 'sem-permissao' ? 'Acesso não liberado' : 'Não foi possível abrir o painel'}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{erro}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {estado === 'sem-permissao'
              ? 'Peça ao administrador para marcar "Ver Inadimplência" nas suas permissões.'
              : 'Tente novamente em instantes.'}
          </p>
          <Button className="mt-4" onClick={carregar}>
            tentar de novo
          </Button>
        </Card>
      </div>
    )
  }

  const k = dados.kpis
  const AGING: [string, number, number][] = dados.aging || []
  const FAIXAS: [string, number][] = dados.faixas || []
  const comp = dados.comparacao
  const maxAging = Math.max(1, ...AGING.map((a) => a[2]))
  const totFaixas = FAIXAS.reduce((s, f) => s + f[1], 0) || 1
  const coresFaixa = ['#06a4c4', '#2bb3a3', '#e08b00', '#e4632a', '#d32b2b']
  const totBol = linhas.reduce((s, p) => s + p.n, 0)
  const totVal = linhas.reduce((s, p) => s + p.total, 0)

  return (
    <div className="space-y-4">
      {/* cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Inadimplência</h1>
          <p className="text-[12.5px] text-muted-foreground">
            Instituto Odontológico Souza Filho · Vitali Odontologia
          </p>
          <p className="mt-1 max-w-2xl text-[12px] leading-snug text-muted-foreground">
            Quem deve, quanto deve e há quanto tempo. Cada linha é um paciente com boleto vencido —
            valor, vencimento e dias de atraso, pronto para a régua de cobrança. A última coluna
            registra o contato.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-lg border border-border bg-card px-3 py-2 text-[12px] text-muted-foreground">
            Posição em <b className="text-foreground">{dados.posicao}</b>
            <div className="text-[11px]">
              {num(k.pacientes)} pacientes · {num(k.boletos)} boletos · {num(k.aVencerN)} a vencer
            </div>
          </div>
          {/* Botão com a trava de uma atualização por dia. Quando a coleta
              automática das 7h já rodou, ele nasce bloqueado e mostra o
              carimbo de quem/quando. */}
          <div className="flex flex-col items-end gap-1">
            <Button
              variant={carimbo?.atualizado ? 'outline' : 'outline'}
              size="sm"
              onClick={atualizarAgora}
              disabled={atualizando || !!carimbo?.atualizado}
              title={
                carimbo?.atualizado
                  ? 'A atualização de hoje já foi feita — cada coleta consome créditos'
                  : 'Busca os dados agora nas fontes conectadas'
              }
            >
              {carimbo?.atualizado ? (
                <ShieldAlert className="mr-1.5 size-3.5" />
              ) : (
                <RefreshCw className={`mr-1.5 size-3.5 ${atualizando ? 'animate-spin' : ''}`} />
              )}
              {atualizando ? 'Atualizando…' : carimbo?.atualizado ? 'Atualizado hoje' : 'Atualizar'}
            </Button>
            {carimbo?.atualizado && (
              <p className="text-[11px] leading-tight text-muted-foreground">
                {carimbo.por || 'automático'}
                {carimbo.quando
                  ? ' · ' +
                    carimbo.quando.slice(0, 10).split('-').reverse().join('/') +
                    ' às ' +
                    carimbo.quando.slice(11, 16)
                  : ''}
                <span className="ml-1 opacity-70">· uma atualização por dia</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {erro && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
          {erro}
        </div>
      )}

      {/* comparação com o dia anterior */}
      {comp ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="border-red-500/30 bg-red-50/60 p-3 dark:bg-red-950/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-red-700">
              Puxaram para cima
            </p>
            {(comp.subiu || []).slice(0, 6).map((x: any, i: number) => (
              <div key={i} className="flex justify-between py-0.5 text-[12px]">
                <span className="truncate">{x.nome}</span>
                <span className="shrink-0 font-semibold text-red-700">
                  +{brl(x.delta ?? x.variacao ?? 0)}
                </span>
              </div>
            ))}
            {(!comp.subiu || comp.subiu.length === 0) && (
              <p className="text-[12px] text-muted-foreground">Ninguém subiu.</p>
            )}
          </Card>
          <Card className="border-emerald-500/30 bg-emerald-50/60 p-3 dark:bg-emerald-950/20">
            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
              Contribuíram para reduzir
            </p>
            {(comp.caiu || []).slice(0, 6).map((x: any, i: number) => (
              <div key={i} className="flex justify-between py-0.5 text-[12px]">
                <span className="truncate">{x.nome}</span>
                <span className="shrink-0 font-semibold text-emerald-700">
                  −{brl(Math.abs(x.delta ?? x.variacao ?? 0))}
                </span>
              </div>
            ))}
            {(!comp.caiu || comp.caiu.length === 0) && (
              <p className="text-[12px] text-muted-foreground">Ninguém reduziu.</p>
            )}
          </Card>
        </div>
      ) : (
        <Card className="p-3 text-[12.5px] text-muted-foreground">
          <b className="text-foreground">Primeiro dia de acompanhamento.</b> A partir de amanhã esta
          área mostra a variação em relação ao dia anterior.
        </Card>
      )}

      {/* KPIs */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          {
            r: 'Pacientes em atraso',
            v: num(k.pacientes),
            n: 'com 1+ boleto vencido',
            c: 'text-[#1e6fd9]',
          },
          {
            r: 'Boletos vencidos',
            v: num(k.boletos),
            n: 'títulos sem pagamento',
            c: 'text-[#06a4c4]',
          },
          { r: 'Valor vencido', v: brl(k.valor), n: 'nominal, sem juros', c: 'text-red-600' },
          { r: 'Ticket médio', v: brl(k.ticket), n: 'por boleto vencido', c: 'text-[#e08b00]' },
          {
            r: 'Maior atraso',
            v: `${num(k.maiorAtraso)} d`,
            n: 'boleto mais antigo',
            c: 'text-[#e4632a]',
          },
          {
            r: 'Acima de 90 dias',
            v: brl(k.acima90),
            n: `${Math.round((k.acima90 / (k.valor || 1)) * 100)}% · ${num(k.boletos90)} boletos`,
            c: 'text-[#7b3fbf]',
          },
        ].map((x) => (
          <Card key={x.r} className="p-3">
            <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
              {x.r}
            </p>
            <p className={`mt-0.5 text-lg font-bold tabular-nums ${x.c}`}>{x.v}</p>
            <p className="text-[10.5px] leading-tight text-muted-foreground">{x.n}</p>
          </Card>
        ))}
      </div>

      {/* gráficos */}
      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Há quanto tempo estão atrasados
          </p>
          <div className="mt-3 space-y-2">
            {AGING.map((a, i) => (
              <div key={a[0]} className="grid grid-cols-[84px_1fr_100px] items-center gap-2">
                <span className="text-[11.5px] font-semibold text-muted-foreground">{a[0]}</span>
                <div className="h-4 overflow-hidden rounded bg-muted">
                  <div
                    className="h-full rounded"
                    style={{
                      width: `${(a[2] / maxAging) * 100}%`,
                      background: coresFaixa[i % coresFaixa.length],
                    }}
                  />
                </div>
                <span className="text-right text-[11.5px] font-bold tabular-nums">{brl(a[2])}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            Quantos boletos cada paciente acumula
          </p>
          <div className="mt-3 space-y-2">
            {FAIXAS.map((f, i) => (
              <div key={f[0]} className="flex items-center gap-2 text-[12px]">
                <span
                  className="size-2.5 shrink-0 rounded"
                  style={{ background: coresFaixa[i % coresFaixa.length] }}
                />
                <span className="min-w-0 flex-1 truncate">{f[0]}</span>
                <span className="font-bold tabular-nums">{f[1]}</span>
                <span className="w-10 text-right text-[11px] text-muted-foreground">
                  {Math.round((f[1] / totFaixas) * 100)}%
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* abas + busca */}
      <div className="flex flex-wrap gap-1.5">
        {abas.map((a, i) => (
          <button
            key={a.nome}
            onClick={() => {
              setAba(i)
              setOrdem({ col: '', asc: false })
            }}
            className={`rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              i === aba
                ? 'bg-[#16233a] text-white'
                : 'border border-border bg-card text-muted-foreground hover:bg-muted'
            }`}
          >
            <span className="mr-1">{a.icone}</span>
            {i + 1}. {a.nome}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <p className="min-w-[220px] flex-1 text-[11.5px] leading-snug text-muted-foreground">
            {buscando ? (
              <>
                Buscando <b className="text-foreground">“{busca.trim()}”</b> em todos os{' '}
                {num(todos.length)} pacientes, independente da aba.
              </>
            ) : (
              atual?.desc
            )}
          </p>
          <Badge variant="outline" className="text-[10.5px]">
            {num(linhas.length)} pacientes
          </Badge>
          <Badge variant="outline" className="text-[10.5px]">
            {num(totBol)} boletos
          </Badge>
          <Badge variant="outline" className="text-[10.5px] text-red-700">
            {brl(totVal)}
          </Badge>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar em todos os pacientes…"
              className="h-8 w-[230px] pl-8 text-[12px]"
            />
          </div>
        </div>

        <div className="max-h-[540px] overflow-auto">
          <table className="w-full border-collapse text-[12.5px]">
            <thead>
              <tr>
                {[
                  ['', ''],
                  ['nome', 'Paciente'],
                  ['n', 'Boletos'],
                  ['total', 'Valor vencido'],
                  ['recente', 'Venceu em'],
                  ['antigo', '1º vencimento'],
                  ['dias', 'Atraso máx.'],
                  ['aVencer', 'A vencer'],
                  ['cobranca', 'Cobrança'],
                ].map(([col, label]) => (
                  <th
                    key={label || 'rk'}
                    onClick={() => {
                      if (!col || col === 'cobranca') return
                      setOrdem({ col, asc: ordem.col === col ? !ordem.asc : col === 'nome' })
                    }}
                    className={`sticky top-0 z-10 whitespace-nowrap border-b border-border bg-muted/60 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground ${
                      ['n', 'total', 'recente', 'antigo', 'dias', 'aVencer'].includes(col)
                        ? 'text-right'
                        : 'text-left'
                    } ${col ? 'cursor-pointer' : ''}`}
                  >
                    {label}
                    {ordem.col === col && col ? (ordem.asc ? ' ▲' : ' ▼') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linhas.map((p, i) => {
                const dMax = p.dias ?? diasAtraso(p.antigo)
                return (
                  <tr
                    key={p.nome + i}
                    className="cursor-pointer border-b border-border/50 hover:bg-muted/40"
                  >
                    <td className="px-3 py-1.5 text-[10.5px] text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-1.5 font-medium">
                      {p.nome}
                      {p.aVencer === 0 && (
                        <Badge
                          variant="outline"
                          className="ml-1.5 border-red-500/30 bg-red-500/10 text-[9.5px] text-red-700"
                        >
                          todos vencidos
                        </Badge>
                      )}
                      {dMax > 365 && (
                        <Badge
                          variant="outline"
                          className="ml-1.5 border-amber-500/30 bg-amber-500/10 text-[9.5px] text-amber-700"
                        >
                          +1 ano
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-1.5 text-right font-bold text-[#0b3a78]">{p.n}</td>
                    <td className="px-3 py-1.5 text-right font-bold">{brl(p.total)}</td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">
                      {dt(p.recente)}
                    </td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">{dt(p.antigo)}</td>
                    <td className="px-3 py-1.5 text-right">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                          dMax > 365
                            ? 'bg-red-500/15 text-red-700'
                            : dMax > 90
                              ? 'bg-amber-500/15 text-amber-700'
                              : 'bg-emerald-500/15 text-emerald-700'
                        }`}
                      >
                        {num(dMax)}d
                      </span>
                    </td>
                    <td
                      className={`px-3 py-1.5 text-right ${
                        p.aVencer ? 'font-semibold text-emerald-700' : 'text-muted-foreground'
                      }`}
                    >
                      {p.aVencer || '—'}
                    </td>
                    <td className="px-3 py-1 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 text-[11px]"
                        onClick={() => setCobranca(p)}
                      >
                        <MessageSquareText className="size-3" /> Cobrar
                      </Button>
                    </td>
                  </tr>
                )
              })}
              {linhas.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                    Nenhum paciente encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t border-border bg-muted/30 px-3 py-2 text-[11.5px] text-muted-foreground">
          <span>
            {num(linhas.length)} de {num(atual?.data?.length || 0)} pacientes
          </span>
          <span>Fonte: Clinicorp · atualizado automaticamente todo dia às 7h</span>
        </div>
      </Card>

      {cobranca && (
        <CobrancaInadimplencia
          paciente={cobranca}
          onFechar={() => setCobranca(null)}
          onMudou={carregar}
        />
      )}
    </div>
  )
}
