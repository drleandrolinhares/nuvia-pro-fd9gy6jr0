import { useMemo } from 'react'
import { CalendarDays, Info, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { type Cascata, brl, num } from '@/lib/plano-comercial/motor'

type Diario = {
  id: string
  data: string
  investimento: number
  leads: number
  agendamentos: number
  comparecimentos: number
  fechamentos: number
  faturamento: number
  observacao: string | null
}

function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-foreground"
          aria-label="Como ler"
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
 * Histórico diário: acumulado do faturamento contra a linha do planejado.
 * É a curva que mostra se o mês fecha ou não.
 */
export function HistoricoDiario({
  diarios,
  plano,
  totalDias,
  mes,
}: {
  diarios: Diario[]
  plano: Cascata
  totalDias: number
  mes: string
}) {
  const dados = useMemo(() => {
    const porDia = new Map<string, Diario>()
    diarios.forEach((d) => porDia.set(d.data, d))

    let acumReal = 0
    const linhas: {
      dia: string
      diaNum: number
      realizado: number | null
      planejado: number
    }[] = []

    for (let i = 1; i <= totalDias; i++) {
      const iso = `${mes.slice(0, 7)}-${String(i).padStart(2, '0')}`
      const reg = porDia.get(iso)
      if (reg) acumReal += Number(reg.faturamento)

      linhas.push({
        dia: String(i),
        diaNum: i,
        realizado: reg ? acumReal : null,
        planejado: (plano.faturamento / totalDias) * i,
      })
    }
    return linhas
  }, [diarios, plano.faturamento, totalDias, mes])

  const temDados = diarios.length > 0

  const totalReal = diarios.reduce((s, d) => s + Number(d.faturamento), 0)
  const totalLeads = diarios.reduce((s, d) => s + Number(d.leads), 0)
  const totalInv = diarios.reduce((s, d) => s + Number(d.investimento), 0)
  const cplMedio = totalLeads > 0 ? totalInv / totalLeads : 0

  const ultimos = useMemo(
    () => [...diarios].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 7),
    [diarios],
  )

  return (
    <TooltipProvider delayDuration={150}>
      <div className="app-card rounded-xl border border-border bg-card p-5">
        <div className="mb-1 flex items-center gap-2">
          <TrendingUp className="size-[17px] text-primary" />
          <h3 className="text-[14px] font-bold text-foreground">Como o mês está andando</h3>
          <Ajuda texto="A linha escura é o que você já faturou, acumulado. A tracejada é o caminho planejado para o mês. Enquanto a escura estiver acima da tracejada, o mês fecha. Abaixo, precisa de ação." />
        </div>
        <p className="mb-4 text-[11.5px] text-muted-foreground">
          Acumulado do mês contra o caminho planejado.
        </p>

        {!temDados ? (
          <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-9 text-center">
            <CalendarDays className="mx-auto mb-2.5 size-7 text-muted-foreground/40" />
            <p className="text-[13px] font-semibold text-foreground">Nenhum dia lançado ainda</p>
            <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">
              Use o botão <strong>Lançar o dia</strong> no topo. Um lançamento por dia é o que
              permite enxergar o desvio antes do fim do mês.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Resumo rotulo="Faturado" valor={brl(totalReal)} />
              <Resumo rotulo="Leads" valor={num(totalLeads)} />
              <Resumo rotulo="Investido" valor={brl(totalInv)} />
              <Resumo
                rotulo="CPL médio"
                valor={cplMedio > 0 ? brl(cplMedio) : '—'}
                ajuda="Investimento total dividido pelos leads. Compare com o CPL que você colocou no plano."
              />
            </div>

            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dados} margin={{ top: 4, right: 6, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradReal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0b1a2b" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#0b1a2b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8e0d2" />
                  <XAxis
                    dataKey="dia"
                    tick={{ fontSize: 9.5, fill: '#5b6b7c' }}
                    axisLine={false}
                    tickLine={false}
                    interval={Math.max(0, Math.floor(totalDias / 8) - 1)}
                  />
                  <YAxis
                    tick={{ fontSize: 9.5, fill: '#5b6b7c' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                  />
                  <RTooltip
                    contentStyle={{ fontSize: 11.5, borderRadius: 8, border: '1px solid #e8e0d2' }}
                    formatter={(v: any, nome: any) => [
                      v == null ? '—' : brl(v),
                      nome === 'realizado' ? 'Realizado' : 'Planejado',
                    ]}
                    labelFormatter={(l) => `Dia ${l}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="planejado"
                    stroke="#c9a227"
                    strokeWidth={1.6}
                    strokeDasharray="5 4"
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="realizado"
                    stroke="#0b1a2b"
                    strokeWidth={2.2}
                    fill="url(#gradReal)"
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                Últimos lançamentos
              </p>
              <div className="space-y-1">
                {ultimos.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="w-[62px] shrink-0 text-[11.5px] font-semibold tabular-nums text-foreground">
                        {format(new Date(`${d.data}T12:00:00`), 'dd MMM', { locale: ptBR })}
                      </span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {d.observacao || `${num(d.leads)} leads · ${num(d.comparecimentos)} comp.`}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {num(d.fechamentos)} fech.
                      </span>
                      <span
                        className={cn(
                          'w-[74px] text-right text-[11.5px] font-bold tabular-nums',
                          Number(d.faturamento) > 0 ? 'text-emerald-600' : 'text-muted-foreground',
                        )}
                      >
                        {Number(d.faturamento) > 0 ? brl(Number(d.faturamento)) : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </TooltipProvider>
  )
}

function Resumo({ rotulo, valor, ajuda }: { rotulo: string; valor: string; ajuda?: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2">
      <div className="flex items-center gap-1">
        <span className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
          {rotulo}
        </span>
        {ajuda && <Ajuda texto={ajuda} />}
      </div>
      <p className="mt-0.5 text-[13px] font-bold tabular-nums text-foreground">{valor}</p>
    </div>
  )
}
