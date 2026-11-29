import { useMemo } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  FlaskConical,
  Info,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts'

import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  type Cascata,
  type PlanoEntradas,
  type Simulacao,
  brl,
  num,
  pct,
} from '@/lib/plano-comercial/motor'

function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-foreground"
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

/**
 * Laboratório de cenários: cada linha muda UMA variável e mostra o efeito
 * isolado. É o que responde "onde eu mexo para melhorar o resultado".
 */
export function CenarioLab({
  entradas,
  cascata,
  ind,
  simulacoes,
  sensibilidade,
  modo,
}: {
  entradas: PlanoEntradas
  cascata: Cascata
  ind: ReturnType<typeof import('@/lib/plano-comercial/motor').indicadores>
  simulacoes: Simulacao[]
  sensibilidade: { cpl: number; investimento: number; cac: number; leads: number }[]
  modo: 'investimento' | 'meta'
}) {
  const dadosSens = useMemo(
    () =>
      sensibilidade.map((s) => ({
        cpl: brl(s.cpl),
        investimento: Number(s.investimento.toFixed(0)),
        cplNum: s.cpl,
      })),
    [sensibilidade],
  )

  const melhor = useMemo(() => {
    const ordenado = [...simulacoes].sort((a, b) => b.deltaLucro - a.deltaLucro)
    return ordenado[0]
  }, [simulacoes])

  return (
    <TooltipProvider delayDuration={150}>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        {/* ── simulador ── */}
        <div className="app-card rounded-xl border border-border bg-card p-5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="size-[17px] text-primary" />
              <h3 className="text-[14px] font-bold text-foreground">
                Se eu mexer aqui, o que acontece?
              </h3>
              <Ajuda texto="Cada linha altera uma única variável e mantém todas as outras. Assim o efeito fica isolado e você sabe exatamente de onde vem o ganho. A coluna que importa é a do lucro, não a do faturamento." />
            </div>
            <Badge variant="outline" className="shrink-0 text-[10px]">
              {modo === 'meta' ? 'mantém o faturamento' : 'mantém o investimento'}
            </Badge>
          </div>
          <p className="mb-3.5 text-[11.5px] text-muted-foreground">
            Mudança isolada, com o resto do plano igual ao que você definiu.
          </p>

          <div className="space-y-1.5">
            <div className="grid grid-cols-[1fr_72px_72px] gap-2 px-2 pb-1 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
              <span>Alavanca</span>
              <span className="text-right">Faturamento</span>
              <span className="text-right">Lucro</span>
            </div>

            {simulacoes.map((s) => {
              const positivo = s.deltaLucro > 0
              const neutro = Math.abs(s.deltaLucro) < 1
              const destaque = melhor && s.chave === melhor.chave && !neutro

              return (
                <div
                  key={s.chave}
                  className={cn(
                    'grid grid-cols-[1fr_72px_72px] items-center gap-2 rounded-md px-2 py-1.5 transition-colors',
                    destaque ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'hover:bg-muted/40',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-[12px] font-medium text-foreground">
                      {s.rotulo}
                    </span>
                    {destaque && (
                      <span className="shrink-0 rounded bg-emerald-600 px-1 py-px text-[8.5px] font-bold uppercase text-white">
                        melhor
                      </span>
                    )}
                  </div>

                  <span
                    className={cn(
                      'text-right text-[11.5px] font-semibold tabular-nums',
                      neutro
                        ? 'text-muted-foreground'
                        : positivo
                          ? 'text-emerald-600'
                          : 'text-destructive',
                    )}
                  >
                    {neutro ? '—' : `${positivo ? '+' : ''}${num(s.deltaFaturamento / 1000, 0)}k`}
                  </span>

                  <span
                    className={cn(
                      'flex items-center justify-end gap-0.5 text-right text-[11.5px] font-bold tabular-nums',
                      neutro
                        ? 'text-muted-foreground'
                        : positivo
                          ? 'text-emerald-600'
                          : 'text-destructive',
                    )}
                  >
                    {!neutro &&
                      (positivo ? (
                        <ArrowUpRight className="size-3" />
                      ) : (
                        <ArrowDownRight className="size-3" />
                      ))}
                    {neutro ? '—' : `${positivo ? '+' : ''}${num(s.deltaLucro / 1000, 0)}k`}
                  </span>
                </div>
              )
            })}
          </div>

          {melhor && melhor.deltaLucro > 1 && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
              <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-emerald-900">
                <Sparkles className="mt-[1px] size-3.5 shrink-0" />
                <span>
                  <strong>{melhor.rotulo}</strong> é a alavanca de maior impacto:{' '}
                  {brl(melhor.deltaLucro)} a mais de lucro, sem necessariamente gastar mais em
                  mídia.
                </span>
              </p>
            </div>
          )}
        </div>

        {/* ── sensibilidade do CPL ── */}
        <div className="app-card rounded-xl border border-border bg-card p-5">
          <div className="mb-1 flex items-center gap-2">
            <TrendingDown className="size-[17px] text-foreground/60" />
            <h3 className="text-[14px] font-bold text-foreground">Quanto custa cada lead</h3>
            <Ajuda texto="Se o custo do lead mudar, quanto você precisa investir para chegar no mesmo resultado. Baratear o lead é uma das formas mais rápidas de ganhar margem sem aumentar verba." />
          </div>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            {modo === 'meta'
              ? 'Investimento necessário para a mesma meta.'
              : 'Investimento para o mesmo volume de leads.'}
          </p>

          <div className="h-[176px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dadosSens} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e0d2" />
                <XAxis
                  dataKey="cpl"
                  tick={{ fontSize: 10, fill: '#5b6b7c' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#5b6b7c' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <RTooltip
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                  contentStyle={{
                    fontSize: 11.5,
                    borderRadius: 8,
                    border: '1px solid #e8e0d2',
                  }}
                  formatter={(v: number) => [brl(v), 'Investimento']}
                  labelFormatter={(l) => `CPL ${l}`}
                />
                <ReferenceLine
                  x={brl(entradas.cpl)}
                  stroke="#c9a227"
                  strokeDasharray="4 3"
                  label={{ value: 'atual', fontSize: 9, fill: '#c9a227', position: 'top' }}
                />
                <Bar dataKey="investimento" radius={[4, 4, 0, 0]}>
                  {dadosSens.map((d) => (
                    <Cell
                      key={d.cplNum}
                      fill={d.cplNum === entradas.cpl ? '#c9a227' : '#0b1a2b'}
                      opacity={d.cplNum === entradas.cpl ? 1 : 0.72}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex items-center justify-between rounded-md bg-muted/40 px-2.5 py-1.5">
            <span className="text-[11px] text-muted-foreground">CAC no CPL atual</span>
            <span className="text-[12px] font-bold tabular-nums text-foreground">
              {brl(ind.cac)}
            </span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
