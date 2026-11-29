import { useMemo } from 'react'
import { FlaskConical, Info, Sparkles, TrendingDown, Users } from 'lucide-react'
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
  type Confronto,
  type PlanoEntradas,
  type Simulacao,
  brl,
  brlCurto,
  num,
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
      <TooltipContent side="top" className="max-w-[300px] text-[12px] leading-relaxed">
        {texto}
      </TooltipContent>
    </Tooltip>
  )
}

/**
 * Cada alavanca muda UMA variável e recalcula QUANTOS LEADS A META EXIGE.
 * A leitura é: melhorar isso deixa a meta mais barata de atingir.
 */
export function CenarioLab({
  entradas,
  simulacoes,
  sensibilidade,
  cf,
}: {
  entradas: PlanoEntradas
  simulacoes: Simulacao[]
  sensibilidade: {
    cpl: number
    investimentoNecessario: number
    leadsNecessarios: number
    cobertura: number
  }[]
  cf: Confronto
}) {
  const base = cf.leadsNecessarios

  const dadosSens = useMemo(
    () =>
      sensibilidade.map((s) => ({
        cpl: brl(s.cpl),
        cplNum: s.cpl,
        investimento: Number(s.investimentoNecessario.toFixed(0)),
      })),
    [sensibilidade],
  )

  const melhor = useMemo(() => {
    const ordenado = [...simulacoes]
      .filter((s) => s.leadsNecessarios > 0)
      .sort((a, b) => a.leadsNecessarios - b.leadsNecessarios)
    return ordenado[0]
  }, [simulacoes])

  return (
    <TooltipProvider delayDuration={150}>
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="app-card rounded-xl border border-border bg-card p-5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="size-[17px] text-primary" />
              <h3 className="text-[14px] font-bold text-foreground">
                Se eu mexer aqui, quantos leads preciso?
              </h3>
              <Ajuda texto="Cada linha altera uma única variável e recalcula quantos leads a MESMA meta passa a exigir. A coluna da esquerda mostra a economia de leads — e portanto de verba. Quanto menor, mais fácil fechar o mês." />
            </div>
            <Badge variant="outline" className="shrink-0 text-[10px]">
              meta fixa
            </Badge>
          </div>
          <p className="mb-3.5 text-[11.5px] text-muted-foreground">
            A meta de {brl(entradas.faturamentoDesejado)} não muda. Só o esforço para chegar nela.
          </p>

          <div className="space-y-1.5">
            <div className="grid grid-cols-[1fr_78px_74px] gap-2 px-2 pb-1 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
              <span>Alavanca</span>
              <span className="text-right">Leads</span>
              <span className="text-right">Verba</span>
            </div>

            {simulacoes.map((s) => {
              const economia = base - s.leadsNecessarios
              const neutro = Math.abs(economia) < 0.5
              const positivo = economia > 0
              const destaque = melhor && s.chave === melhor.chave && !neutro
              const economiaVerba = cf.investimentoNecessario - s.investimentoNecessario

              return (
                <div
                  key={s.chave}
                  className={cn(
                    'grid grid-cols-[1fr_78px_74px] items-center gap-2 rounded-md px-2 py-1.5 transition-colors',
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
                      'text-right text-[11.5px] font-bold tabular-nums',
                      neutro
                        ? 'text-muted-foreground'
                        : positivo
                          ? 'text-emerald-600'
                          : 'text-destructive',
                    )}
                  >
                    {neutro ? '—' : `${positivo ? '−' : '+'}${num(Math.abs(economia))}`}
                  </span>

                  <span
                    className={cn(
                      'text-right text-[11px] font-semibold tabular-nums',
                      neutro
                        ? 'text-muted-foreground'
                        : economiaVerba > 0
                          ? 'text-emerald-600'
                          : 'text-destructive',
                    )}
                  >
                    {neutro ? '—' : brlCurto(Math.abs(economiaVerba))}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="mt-2.5 rounded-md bg-muted/40 px-2.5 py-1.5">
            <p className="text-[10.5px] text-muted-foreground">
              <strong className="text-foreground">{num(base)}</strong> leads é o que a meta exige
              hoje. Linhas em verde significam meta mais barata de atingir.
            </p>
          </div>

          {melhor && melhor.leadsNecessarios < base && (
            <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5">
              <p className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-emerald-900">
                <Sparkles className="mt-[1px] size-3.5 shrink-0" />
                <span>
                  <strong>{melhor.rotulo}</strong> é a alavanca de maior impacto: reduz a
                  necessidade para {num(melhor.leadsNecessarios)} leads —{' '}
                  {num(base - melhor.leadsNecessarios)} a menos.
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="app-card rounded-xl border border-border bg-card p-5">
          <div className="mb-1 flex items-center gap-2">
            <TrendingDown className="size-[17px] text-foreground/60" />
            <h3 className="text-[14px] font-bold text-foreground">Quanto custa cada lead</h3>
            <Ajuda texto="Se o custo do lead mudar, quanto de verba a mesma meta passa a exigir. Baratear o lead é a forma mais direta de fazer a meta caber no orçamento." />
          </div>
          <p className="mb-3 text-[11.5px] text-muted-foreground">
            Verba necessária para a meta de {brl(entradas.faturamentoDesejado)}.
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
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <RTooltip
                  cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                  contentStyle={{ fontSize: 11.5, borderRadius: 8, border: '1px solid #e8e0d2' }}
                  formatter={(v: any) => [brl(Number(v)), 'Verba necessária']}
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
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Users className="size-3" />
              Leads necessários
            </span>
            <span className="text-[12px] font-bold tabular-nums text-foreground">
              {num(cf.leadsNecessarios)}
            </span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  )
}
