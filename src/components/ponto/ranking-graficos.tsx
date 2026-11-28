import { useMemo, type ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ThumbsDown, ThumbsUp, TrendingDown, TrendingUp } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { LinhaRanking, RankingSerie } from '@/services/ponto'

/* ------------------------------------------------------------------ cores */

const COR = {
  verde: '#10b981',
  amarelo: '#f59e0b',
  vermelho: '#ef4444',
  falta: '#cbd5e1',
  marca: '#4f46e5',
}

const eixo = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' }

function corDaNota(pct: number | null) {
  if (pct === null) return COR.falta
  if (pct >= 70) return COR.verde
  if (pct >= 40) return COR.amarelo
  return COR.vermelho
}

function primeiroNome(nome: string) {
  const p = nome.trim().split(/\s+/)
  return p.length === 1 ? p[0] : `${p[0]} ${p[p.length - 1][0]}.`
}

function diaCurto(iso: string) {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

/* --------------------------------------------------------------- tooltip */

function Caixa({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border bg-background px-2.5 py-1.5 text-[11px] shadow-lg">
      {children}
    </div>
  )
}

function DicaBarra({ active, payload, sufixo = '%' }: any) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <Caixa>
      <div className="font-semibold">{d.nome || d.momento || d.rotulo}</div>
      {d.setor && <div className="text-muted-foreground">{d.setor}</div>}
      <div className="mt-1 grid gap-0.5">
        <div>
          Nota: <b>{d.pct === null ? '—' : `${d.pct}${sufixo}`}</b>
        </div>
        <div className="text-emerald-700">● {d.verde} verdes</div>
        <div className="text-amber-700">● {d.amarelo} amarelos</div>
        <div className="text-red-600">● {d.vermelho} vermelhos</div>
        <div className="text-muted-foreground">○ {d.nao_bateu} sem batida</div>
      </div>
    </Caixa>
  )
}

/* ----------------------------------------------------- nota por pessoa */

function NotaPorPessoa({ ranking }: { ranking: LinhaRanking[] }) {
  const dados = useMemo(
    () =>
      ranking
        .map((r) => ({
          nome: primeiroNome(r.nome),
          cheio: r.nome,
          setor: r.setor,
          pct: r.pct ?? 0,
          verde: r.verde,
          amarelo: r.amarelo,
          vermelho: r.vermelho,
          nao_bateu: r.nao_bateu,
          amostra_ok: r.amostra_ok,
        }))
        .sort((a, b) => b.pct - a.pct),
    [ranking],
  )

  if (!dados.length) return null

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[13px]">Nota por colaborador</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Quanto mais alta a barra, mais perto da batida perfeita. Cinza = poucos dias no período.
        </p>
      </CardHeader>
      <CardContent className="pt-2">
        <ResponsiveContainer width="100%" height={Math.max(160, dados.length * 34)}>
          <BarChart
            data={dados}
            layout="vertical"
            margin={{ left: 4, right: 34, top: 4, bottom: 4 }}
          >
            <CartesianGrid horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
            <XAxis
              type="number"
              domain={[0, 100]}
              tick={eixo}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <YAxis
              type="category"
              dataKey="nome"
              width={92}
              tick={{ fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<DicaBarra />} cursor={{ fill: 'hsl(var(--muted))' }} />
            <Bar dataKey="pct" radius={[0, 4, 4, 0]} barSize={16}>
              {dados.map((d, i) => (
                <Cell key={i} fill={d.amostra_ok ? corDaNota(d.pct) : COR.falta} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

/* ---------------------------------------------------------- composição */

function Composicao({ serie }: { serie: RankingSerie }) {
  const dados = useMemo(() => {
    const t = serie.dias.reduce(
      (a, d) => ({
        verde: a.verde + d.verde,
        amarelo: a.amarelo + d.amarelo,
        vermelho: a.vermelho + d.vermelho,
        nao_bateu: a.nao_bateu + d.nao_bateu,
      }),
      { verde: 0, amarelo: 0, vermelho: 0, nao_bateu: 0 },
    )
    const total = t.verde + t.amarelo + t.vermelho + t.nao_bateu
    return [
      { nome: 'No ponto', valor: t.verde, cor: COR.verde },
      { nome: 'Aceitável', valor: t.amarelo, cor: COR.amarelo },
      { nome: 'Fora da faixa', valor: t.vermelho, cor: COR.vermelho },
      { nome: 'Sem batida', valor: t.nao_bateu, cor: COR.falta },
    ].map((d) => ({ ...d, pct: total ? Math.round((d.valor / total) * 100) : 0 }))
  }, [serie])

  const total = dados.reduce((a, d) => a + d.valor, 0)
  if (!total) return null

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[13px]">Como estão as batidas</CardTitle>
        <p className="text-[11px] text-muted-foreground">{total} marcações previstas no período.</p>
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={210}>
          <PieChart>
            <Pie
              data={dados}
              dataKey="valor"
              nameKey="nome"
              innerRadius={52}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {dados.map((d, i) => (
                <Cell key={i} fill={d.cor} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }: any) =>
                active && payload?.length ? (
                  <Caixa>
                    <div className="font-semibold">{payload[0].name}</div>
                    <div>
                      {payload[0].value} marcações · {payload[0].payload.pct}%
                    </div>
                  </Caixa>
                ) : null
              }
            />
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              formatter={(v: string) => {
                const d = dados.find((x) => x.nome === v)
                return (
                  <span className="text-[11px] text-muted-foreground">
                    {v} {d ? `${d.pct}%` : ''}
                  </span>
                )
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

/* --------------------------------------------------- momento do dia */

function PorMomento({ serie }: { serie: RankingSerie }) {
  const dados = useMemo(
    () =>
      serie.momentos.map((m) => ({
        momento: m.momento.replace('Entrada ', 'Ent. ').replace('Saída ', 'Saí. '),
        rotulo: m.momento,
        pct_batido: m.pct_batido ?? 0,
        pct: m.pct ?? 0,
        verde: m.verde,
        amarelo: m.amarelo,
        vermelho: m.vermelho,
        nao_bateu: m.nao_bateu,
        setor: null,
      })),
    [serie],
  )
  if (!dados.length) return null

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[13px]">Onde o ponto se perde</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Nota de cada momento, contando só os dias em que houve batida.
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={230}>
          <RadarChart data={dados} outerRadius="72%">
            <PolarGrid stroke="hsl(var(--border))" />
            <PolarAngleAxis dataKey="momento" tick={{ fontSize: 10 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} angle={90} />
            <Radar
              name="Aproveitamento"
              dataKey="pct_batido"
              stroke={COR.marca}
              fill={COR.marca}
              fillOpacity={0.28}
            />
            <Tooltip content={<DicaBarra />} />
          </RadarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------ semana a semana */

function SemanaASemana({ serie }: { serie: RankingSerie }) {
  const dados = useMemo(
    () =>
      serie.semanas.map((s) => ({
        rotulo: `${diaCurto(s.inicio)}–${diaCurto(s.fim)}`,
        pct: s.pct ?? 0,
        verde: s.verde,
        amarelo: s.amarelo,
        vermelho: s.vermelho,
        nao_bateu: s.nao_bateu,
      })),
    [serie],
  )
  const media = useMemo(() => {
    if (!dados.length) return 0
    return Math.round(dados.reduce((a, d) => a + d.pct, 0) / dados.length)
  }, [dados])
  if (!dados.length) return null

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[13px]">Semana a semana</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Média do período: <b>{media}%</b> — a linha tracejada é essa média.
        </p>
      </CardHeader>
      <CardContent className="pt-0">
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={dados} margin={{ left: -18, right: 10, top: 6, bottom: 0 }}>
            <defs>
              <linearGradient id="gradSemana" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COR.marca} stopOpacity={0.35} />
                <stop offset="100%" stopColor={COR.marca} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
            <XAxis dataKey="rotulo" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis
              domain={[0, 100]}
              tick={eixo}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip content={<DicaBarra />} />
            <ReferenceLine y={media} stroke={COR.marca} strokeDasharray="4 3" strokeOpacity={0.6} />
            <Area
              type="monotone"
              dataKey="pct"
              stroke={COR.marca}
              strokeWidth={2.5}
              fill="url(#gradSemana)"
              dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------- mapa de calor */

function MapaDeCalor({ serie }: { serie: RankingSerie }) {
  const { nomes, dias, mapa } = useMemo(() => {
    const nomes = Array.from(new Set(serie.mapa.map((m) => m.nome))).sort()
    const dias = Array.from(new Set(serie.mapa.map((m) => m.data))).sort()
    const mapa = new Map<string, { pct: number | null; total: number }>()
    serie.mapa.forEach((m) => mapa.set(`${m.nome}|${m.data}`, { pct: m.pct, total: m.total }))
    return { nomes, dias, mapa }
  }, [serie])

  if (!nomes.length) return null

  const cor = (pct: number | null) => {
    if (pct === null) return 'hsl(var(--muted))'
    if (pct >= 70) return 'rgba(16,185,129,0.85)'
    if (pct >= 40) return 'rgba(245,158,11,0.85)'
    if (pct > 0) return 'rgba(239,68,68,0.80)'
    return 'rgba(239,68,68,0.35)'
  }

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-[13px]">Mapa de calor — pessoa por dia</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Cada quadrado é um dia. Verde = no ponto, âmbar = aceitável, vermelho = fora, cinza = sem
          batida.
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto pt-2">
        <div className="inline-block min-w-full">
          <div className="flex">
            <div className="w-[104px] shrink-0" />
            {dias.map((d) => (
              <div
                key={d}
                className="flex-1 text-center text-[9px] leading-4 text-muted-foreground"
                style={{ minWidth: 22 }}
              >
                {d.slice(8)}
              </div>
            ))}
          </div>
          {nomes.map((n) => (
            <div key={n} className="flex items-center">
              <div className="w-[104px] shrink-0 truncate pr-2 text-[10px]" title={n}>
                {primeiroNome(n)}
              </div>
              {dias.map((d) => {
                const v = mapa.get(`${n}|${d}`)
                const pct = v?.total ? v.pct : null
                return (
                  <div
                    key={d}
                    className="flex-1 p-[1.5px]"
                    style={{ minWidth: 22 }}
                    title={`${n} · ${diaCurto(d)}: ${pct === null ? 'sem batida' : `${pct}%`}`}
                  >
                    <div className="h-5 w-full rounded-[3px]" style={{ background: cor(pct) }} />
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-[2px]" style={{ background: cor(100) }} /> no ponto
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-[2px]" style={{ background: cor(50) }} /> aceitável
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-[2px]" style={{ background: cor(10) }} /> fora
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-[2px]" style={{ background: cor(null) }} /> sem batida
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

/* --------------------------------------------- o que ajuda / o que afeta */

function AjudaEAfasta({ serie, ranking }: { serie: RankingSerie; ranking: LinhaRanking[] }) {
  const { ajudam, afetam, melhorDia } = useMemo(() => {
    const porBatida = [...serie.momentos].sort((a, b) => (b.pct_batido ?? 0) - (a.pct_batido ?? 0))
    const ajudam = porBatida.slice(0, 2)
    const afetam = [...porBatida].reverse().slice(0, 2)

    const validos = serie.dias.filter((d) => d.total > 0)
    const melhorDia = [...validos].sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))[0]

    return { ajudam, afetam, melhorDia }
  }, [serie])

  const melhores = [...ranking]
    .filter((r) => r.amostra_ok && r.pct !== null)
    .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0))
    .slice(0, 3)
  const piores = [...ranking]
    .filter((r) => r.amostra_ok && r.pct !== null)
    .sort((a, b) => (a.pct ?? 0) - (b.pct ?? 0))
    .slice(0, 3)

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[13px]">O que mais ajuda e o que mais afeta</CardTitle>
        <p className="text-[11px] text-muted-foreground">
          Lido do próprio período, comparando a nota de cada momento do dia.
        </p>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
            <ThumbsUp className="size-3.5" /> O que mais ajuda
          </div>
          <div className="space-y-1.5">
            {ajudam.map((m) => (
              <div key={m.momento} className="flex items-center gap-2">
                <span className="w-[92px] shrink-0 text-[11px]">{m.momento}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${m.pct_batido ?? 0}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-bold tabular-nums">
                  {m.pct_batido ?? 0}%
                </span>
              </div>
            ))}
            {melhores.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <span className="w-[92px] shrink-0 truncate text-[11px]" title={r.nome}>
                  {primeiroNome(r.nome)}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${r.pct ?? 0}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-bold tabular-nums">{r.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-red-600">
            <ThumbsDown className="size-3.5" /> O que mais afeta
          </div>
          <div className="space-y-1.5">
            {afetam.map((m) => (
              <div key={m.momento} className="flex items-center gap-2">
                <span className="w-[92px] shrink-0 text-[11px]">{m.momento}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-red-500"
                    style={{ width: `${m.pct_batido ?? 0}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-bold tabular-nums">
                  {m.pct_batido ?? 0}%
                </span>
              </div>
            ))}
            {piores.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <span className="w-[92px] shrink-0 truncate text-[11px]" title={r.nome}>
                  {primeiroNome(r.nome)}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-red-400"
                    style={{ width: `${r.pct ?? 0}%` }}
                  />
                </div>
                <span className="w-9 text-right text-[11px] font-bold tabular-nums">{r.pct}%</span>
              </div>
            ))}
          </div>
          {melhorDia && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              <TrendingUp className="mr-1 inline size-3 text-emerald-600" />
              Melhor dia: <b>{diaCurto(melhorDia.data)}</b> com {melhorDia.pct}% em{' '}
              {melhorDia.total} marcações.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/* --------------------------------------------------------------- export */

export function RankingGraficos({
  serie,
  ranking,
}: {
  serie: RankingSerie
  ranking: LinhaRanking[]
}) {
  // sem nenhum dia com jornada prevista não há o que desenhar
  if (!serie.dias.length) return null

  const pct =
    serie.dias.length === 0
      ? 0
      : Math.round(
          (serie.dias.reduce((a, d) => a + (d.verde * 2 + d.amarelo), 0) /
            Math.max(1, serie.dias.reduce((a, d) => a + d.total, 0) * 2)) *
            100,
        )
  const totalBatidas = serie.dias.reduce((a, d) => a + d.total, 0)
  const semBatida = serie.dias.reduce((a, d) => a + d.nao_bateu, 0)
  const piorMomento = [...serie.momentos].sort(
    (a, b) => (a.pct_batido ?? 0) - (b.pct_batido ?? 0),
  )[0]

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-gradient-to-br from-indigo-50 to-white p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
            <TrendingUp className="size-3" /> Aproveitamento do período
          </div>
          <div className="mt-1 flex items-end gap-1">
            <span className="text-3xl font-black leading-none tabular-nums text-indigo-900">
              {pct}%
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            verde vale 2, amarelo 1, de {totalBatidas * 2} pontos possíveis
          </p>
        </div>

        <div className="rounded-xl border bg-gradient-to-br from-red-50 to-white p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-red-700">
            <TrendingDown className="size-3" /> Batidas não registradas
          </div>
          <div className="mt-1 flex items-end gap-1">
            <span className="text-3xl font-black leading-none tabular-nums text-red-900">
              {semBatida}
            </span>
            <span className="pb-0.5 text-[11px] text-muted-foreground">de {totalBatidas}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-red-100">
            <div
              className="h-full rounded-full bg-red-500"
              style={{ width: `${totalBatidas ? (semBatida / totalBatidas) * 100 : 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            o maior buraco da série: momento sem marcação conta zero
          </p>
        </div>

        <div className="rounded-xl border bg-gradient-to-br from-amber-50 to-white p-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
            <TrendingDown className="size-3" /> Momento que mais derruba
          </div>
          <div className="mt-1 text-lg font-black leading-tight text-amber-900">
            {piorMomento?.momento ?? '—'}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full rounded-full bg-amber-500"
              style={{ width: `${piorMomento?.pct_batido ?? 0}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {piorMomento?.pct_batido ?? 0}% de aproveitamento nos dias em que houve batida
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <NotaPorPessoa ranking={ranking} />
        <Composicao serie={serie} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PorMomento serie={serie} />
        <SemanaASemana serie={serie} />
      </div>

      <AjudaEAfasta serie={serie} ranking={ranking} />
      <MapaDeCalor serie={serie} />
    </div>
  )
}
