import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, Info, RefreshCw, Save } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { brl, num } from '@/lib/plano-comercial/motor'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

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

type Rascunho = {
  investimento: string
  leads: string
  agendamentos: string
  comparecimentos: string
  fechamentos: string
  faturamento: string
  observacao: string
}

const VAZIO: Rascunho = {
  investimento: '',
  leads: '',
  agendamentos: '',
  comparecimentos: '',
  fechamentos: '',
  faturamento: '',
  observacao: '',
}

function hojeISO() {
  const h = new Date()
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
}

function Ajuda({ texto }: { texto: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-[15px] shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-foreground"
          aria-label="Como preencher"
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
 * Lançamento do dia. Grava uma linha por data — relançar o mesmo dia
 * atualiza em vez de duplicar.
 */
export function EditorDiario({
  aberto,
  aoFechar,
  planoId,
  diarios,
  aoSalvar,
  mes,
}: {
  aberto: boolean
  aoFechar: () => void
  planoId: string
  diarios: Diario[]
  aoSalvar: () => Promise<void> | void
  mes: string
}) {
  const [data, setData] = useState(hojeISO())
  const [r, setR] = useState<Rascunho>(VAZIO)
  const [salvando, setSalvando] = useState(false)

  // Ao abrir, carrega o que já existe naquele dia
  useEffect(() => {
    if (!aberto) return
    setData(hojeISO())
  }, [aberto])

  useEffect(() => {
    if (!aberto) return
    const existente = diarios.find((d) => d.data === data)
    if (existente) {
      setR({
        investimento: String(existente.investimento || ''),
        leads: String(existente.leads || ''),
        agendamentos: String(existente.agendamentos || ''),
        comparecimentos: String(existente.comparecimentos || ''),
        fechamentos: String(existente.fechamentos || ''),
        faturamento: String(existente.faturamento || ''),
        observacao: existente.observacao ?? '',
      })
    } else {
      setR(VAZIO)
    }
  }, [aberto, data, diarios])

  const n = (v: string) => Number(String(v).replace(',', '.')) || 0

  const totais = useMemo(
    () => ({
      investimento: n(r.investimento),
      leads: n(r.leads),
      agendamentos: n(r.agendamentos),
      comparecimentos: n(r.comparecimentos),
      fechamentos: n(r.fechamentos),
      faturamento: n(r.faturamento),
    }),
    [r],
  )

  const cplDia = totais.leads > 0 ? totais.investimento / totais.leads : 0
  const jaExiste = diarios.some((d) => d.data === data)

  const salvar = async () => {
    setSalvando(true)
    try {
      const { data: existente } = await supabase
        .from('plano_comercial_diario')
        .select('id')
        .eq('plano_id', planoId)
        .eq('data', data)
        .maybeSingle()

      const corpo = {
        plano_id: planoId,
        data,
        investimento: totais.investimento,
        leads: Math.round(totais.leads),
        agendamentos: Math.round(totais.agendamentos),
        comparecimentos: Math.round(totais.comparecimentos),
        fechamentos: Math.round(totais.fechamentos),
        faturamento: totais.faturamento,
        observacao: r.observacao || null,
      }

      if (existente) {
        const { error } = await supabase
          .from('plano_comercial_diario')
          .update(corpo)
          .eq('id', (existente as { id: string }).id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('plano_comercial_diario').insert([corpo])
        if (error) throw error
      }

      toast.success(jaExiste ? 'Dia atualizado' : 'Dia lançado', {
        description: format(new Date(`${data}T12:00:00`), "dd 'de' MMMM", { locale: ptBR }),
      })
      await aoSalvar()
      setR(VAZIO)
    } catch (e: any) {
      toast.error('Não foi possível salvar o dia', { description: e?.message })
    } finally {
      setSalvando(false)
    }
  }

  const campo = (k: keyof Rascunho, rotulo: string, ajuda: string, sufixo?: string) => (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={`d-${k}`} className="text-[12px] font-semibold">
          {rotulo}
        </Label>
        <Ajuda texto={ajuda} />
      </div>
      <div className="relative">
        <Input
          id={`d-${k}`}
          inputMode="decimal"
          value={r[k]}
          onChange={(e) => setR((p) => ({ ...p, [k]: e.target.value }))}
          placeholder="0"
          className="h-9 pr-8 text-[13px] tabular-nums"
        />
        {sufixo && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-muted-foreground">
            {sufixo}
          </span>
        )}
      </div>
    </div>
  )

  return (
    <TooltipProvider delayDuration={150}>
      <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
        <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarCheck className="size-[18px] text-primary" />
              Lançar o dia
            </DialogTitle>
            <DialogDescription>
              O que aconteceu de verdade. Lançar hoje leva um minuto e é o que permite ver o desvio
              enquanto ainda dá para corrigir.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="data-dia" className="text-[12px] font-semibold">
                Data
              </Label>
              <Input
                id="data-dia"
                type="date"
                value={data}
                min={`${mes.slice(0, 7)}-01`}
                max={`${mes.slice(0, 7)}-31`}
                onChange={(e) => setData(e.target.value)}
                className="h-9 text-[13px]"
              />
              {jaExiste && (
                <p className="text-[11px] font-medium text-amber-600">
                  Este dia já tem lançamento — salvar vai atualizar, não duplicar.
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {campo(
                'investimento',
                'Investimento',
                'Quanto foi gasto em anúncio neste dia (Meta Ads, Google etc).',
                'R$',
              )}
              {campo('leads', 'Leads', 'Contatos que chegaram pelo anúncio neste dia.', null)}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {campo(
                'agendamentos',
                'Agendamentos',
                'Avaliações marcadas neste dia (mesmo que a consulta seja em outro dia).',
                null,
              )}
              {campo(
                'comparecimentos',
                'Comparecimentos',
                'Pacientes que apareceram para avaliação neste dia.',
                null,
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {campo('fechamentos', 'Fechamentos', 'Tratamentos fechados neste dia.', null)}
              {campo(
                'faturamento',
                'Faturamento',
                'Valor total dos tratamentos fechados neste dia.',
                'R$',
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="d-obs" className="text-[12px] font-semibold">
                  Observação (opcional)
                </Label>
                <Ajuda texto="O que explica o dia? 'Anúncio pausado', 'feriado', 'campanha nova'. Contexto é o que transforma número em decisão depois." />
              </div>
              <Textarea
                id="d-obs"
                value={r.observacao}
                onChange={(e) => setR((p) => ({ ...p, observacao: e.target.value }))}
                placeholder="Ex.: anúncio pausado pela manhã, retomado à tarde"
                rows={2}
                className="text-[13px]"
              />
            </div>

            <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    CPL do dia
                  </p>
                  <p
                    className={cn(
                      'text-[13px] font-bold tabular-nums',
                      cplDia > 0 ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {cplDia > 0 ? brl(cplDia) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    Ticket do dia
                  </p>
                  <p className="text-[13px] font-bold tabular-nums text-foreground">
                    {totais.fechamentos > 0 ? brl(totais.faturamento / totais.fechamentos) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                    Comp. de agend.
                  </p>
                  <p className="text-[13px] font-bold tabular-nums text-foreground">
                    {totais.agendamentos > 0
                      ? `${num((totais.comparecimentos / totais.agendamentos) * 100)}%`
                      : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={aoFechar} disabled={salvando}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? (
                <>
                  <RefreshCw className="mr-2 size-4 animate-spin" />
                  Salvando
                </>
              ) : (
                <>
                  <Save className="mr-2 size-4" />
                  {jaExiste ? 'Atualizar dia' : 'Salvar dia'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}
