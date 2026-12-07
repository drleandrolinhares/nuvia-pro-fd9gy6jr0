import { useState, useEffect, useMemo } from 'react'
import { Plus, Trash2, ListPlus, AlertCircle, Layers, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { CurrencyInput } from './CurrencyInput'

export type CustoFixoDetalhe = {
  id: string
  custo_fixo_id: string
  descricao: string
  valor: number
  ordem: number
  /** Grupos do título a que este sub-item pertence (pode ser mais de um). */
  grupos?: string[]
}

export type CustoFixo = {
  id: string
  descricao: string
  valor: number
  ordem: number
  detalhes?: CustoFixoDetalhe[]
}

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/**
 * Os grupos do detalhamento saem do PRÓPRIO TÍTULO do custo fixo.
 *
 * "Salários Funcionários | Condução | Alimentação | Cesta Básica" declara
 * quatro grupos. Antes o sub-item era só uma linha solta e nada dizia a que
 * parte do custo ele pertencia — o Leandro pedia justamente isso: ao criar
 * a linha, poder dizer em qual grupo ela entra.
 *
 * O separador é o `|` e também o `:` que aparece em "Taxas: Licença | ...".
 */
export function extrairGrupos(descricao: string): string[] {
  if (!descricao) return []
  return descricao
    .split('|')
    .map((g) => g.trim())
    .filter(Boolean)
    .map((g) => g.replace(/^.*:\s*/, '').trim())
    .filter(Boolean)
}

interface DetalhesModalProps {
  custo: CustoFixo | null
  isOpen: boolean
  onClose: () => void
  onConfirm: (custoId: string, detalhes: CustoFixoDetalhe[]) => void
}

export function DetalhesCustoModal({ custo, isOpen, onClose, onConfirm }: DetalhesModalProps) {
  const [detalhes, setDetalhes] = useState<CustoFixoDetalhe[]>([])
  /** Grupo que a PRÓXIMA linha adicionada vai receber (pré-seleção). */
  const [grupoNovo, setGrupoNovo] = useState<string>('')
  const [agrupado, setAgrupado] = useState(true)
  const { toast } = useToast()

  const grupos = useMemo(() => extrairGrupos(custo?.descricao || ''), [custo?.descricao])
  const temGrupos = grupos.length > 1

  useEffect(() => {
    if (custo) {
      setDetalhes((custo.detalhes || []).map((d) => ({ ...d, grupos: d.grupos ?? [] })))
      setGrupoNovo('')
    }
  }, [custo])

  /**
   * Ao adicionar, se o custo tem mais de um grupo e nada foi escolhido, a
   * linha nasce SEM grupo e o cabeçalho pede a classificação — em vez de
   * jogar a linha num grupo adivinhado.
   */
  const handleAddRow = () => {
    const gruposDaLinha = grupoNovo ? [grupoNovo] : []
    setDetalhes((prev) => [
      ...prev,
      {
        id: generateUUID(),
        custo_fixo_id: custo?.id || '',
        descricao: '',
        valor: 0,
        ordem: prev.length * 10,
        grupos: gruposDaLinha,
      },
    ])
  }

  const handleRemoveRow = (id: string) => setDetalhes((prev) => prev.filter((d) => d.id !== id))
  const updateDetalhe = (id: string, field: keyof CustoFixoDetalhe, value: any) =>
    setDetalhes((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)))

  /** Liga/desliga um grupo na linha: um sub-item pode servir a vários. */
  const toggleGrupo = (id: string, grupo: string) =>
    setDetalhes((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d
        const atuais = d.grupos ?? []
        return {
          ...d,
          grupos: atuais.includes(grupo) ? atuais.filter((g) => g !== grupo) : [...atuais, grupo],
        }
      }),
    )

  const total = detalhes.reduce((acc, curr) => acc + (curr.valor || 0), 0)
  const semGrupo = temGrupos ? detalhes.filter((d) => (d.grupos ?? []).length === 0).length : 0

  /** Soma por grupo — o mesmo sub-item conta em cada grupo a que pertence. */
  const totaisPorGrupo = useMemo(() => {
    const map = new Map<string, { total: number; itens: number }>()
    grupos.forEach((g) => map.set(g, { total: 0, itens: 0 }))
    detalhes.forEach((d) => {
      ;(d.grupos ?? []).forEach((g) => {
        const atual = map.get(g) ?? { total: 0, itens: 0 }
        map.set(g, { total: atual.total + (d.valor || 0), itens: atual.itens + 1 })
      })
    })
    return map
  }, [detalhes, grupos])

  const confirmar = () => {
    if (semGrupo > 0) {
      toast({
        title: `${semGrupo} ${semGrupo === 1 ? 'item está' : 'itens estão'} sem grupo`,
        description:
          'Escolha ao menos um grupo em cada linha, senão a soma por grupo fica incompleta.',
        variant: 'destructive',
      })
      return
    }
    onConfirm(custo!.id, detalhes)
  }

  /** Ordem de exibição: agrupado por grupo (com o não classificado no fim). */
  const linhasExibidas = useMemo(() => {
    if (!agrupado || !temGrupos) return detalhes.map((d) => ({ grupo: '', d }))
    const out: { grupo: string; d: CustoFixoDetalhe }[] = []
    grupos.forEach((g) => {
      detalhes.filter((d) => (d.grupos ?? []).includes(g)).forEach((d) => out.push({ grupo: g, d }))
    })
    detalhes.filter((d) => (d.grupos ?? []).length === 0).forEach((d) => out.push({ grupo: '', d }))
    return out
  }, [detalhes, grupos, agrupado, temGrupos])

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-[720px] p-0 overflow-hidden shadow-pop">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-muted/60">
          <DialogTitle className="text-foreground text-lg flex items-start gap-2">
            <ListPlus className="w-5 h-5 text-gold-ink shrink-0 mt-0.5" />
            <span className="min-w-0">
              Detalhamento:{' '}
              <span className="text-gold-ink font-semibold">{custo?.descricao || 'Custo'}</span>
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="p-6 space-y-4 max-h-[64vh] overflow-y-auto custom-scrollbar">
          {/* ---------- escolha do grupo da próxima linha ---------- */}
          {temGrupos && (
            <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-gold-ink" />
                <p className="text-sm font-medium text-foreground">
                  A nova linha entra em qual grupo?
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {grupos.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrupoNovo((atual) => (atual === g ? '' : g))}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors',
                      grupoNovo === g
                        ? 'border-gold-ink bg-gold-ink text-white'
                        : 'border-border bg-muted text-foreground hover:border-gold-ink/60 hover:text-gold-ink',
                    )}
                  >
                    {grupoNovo === g && <Check className="w-3 h-3" />}
                    {g}
                  </button>
                ))}
              </div>
              <p className="text-[11.5px] text-muted-foreground">
                Opcional aqui — se não escolher, a linha nasce sem grupo e o alerta aparece no
                rodapé.
              </p>
            </div>
          )}

          <div className="flex flex-wrap justify-between items-center gap-3 rounded-lg border border-border bg-muted/60 p-3">
            <p className="text-sm text-foreground">
              Adicione os sub-itens. O valor total será calculado automaticamente.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              {temGrupos && detalhes.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAgrupado((v) => !v)}
                  className="gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {agrupado ? 'Ver lista corrida' : 'Ver por grupo'}
                </Button>
              )}
              <Button size="sm" onClick={handleAddRow} className="gap-1.5">
                <Plus className="w-4 h-4" />
                Adicionar
              </Button>
            </div>
          </div>

          {/* ---------- totais por grupo ---------- */}
          {temGrupos && detalhes.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {grupos.map((g) => {
                const t = totaisPorGrupo.get(g) ?? { total: 0, itens: 0 }
                return (
                  <div
                    key={g}
                    className="rounded-lg border border-border bg-card px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-foreground truncate" title={g}>
                        {g}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {t.itens} {t.itens === 1 ? 'item' : 'itens'}
                      </p>
                    </div>
                    <span className="tabular text-sm font-semibold text-gold-ink whitespace-nowrap">
                      {t.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {/* ---------- tabela ---------- */}
          <div className="border border-border rounded-lg overflow-hidden bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3 font-medium">Descrição do Sub-item</th>
                    {temGrupos && <th className="px-4 py-3 font-medium min-w-[210px]">Grupo</th>}
                    <th className="px-4 py-3 font-medium min-w-[150px]">Valor</th>
                    <th className="px-4 py-3 font-medium w-[60px] text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {linhasExibidas.map(({ grupo, d }, i) => {
                    const primeiraDoGrupo =
                      agrupado && temGrupos && (i === 0 || linhasExibidas[i - 1].grupo !== grupo)
                    return (
                      <tr key={d.id} className="hover:bg-muted/50 transition-colors">
                        <td className="p-2 px-4">
                          {primeiraDoGrupo && grupo && (
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-gold-ink mb-1 flex items-center gap-1">
                              <Layers className="w-3 h-3" />
                              {grupo}
                            </p>
                          )}
                          <Input
                            value={d.descricao}
                            onChange={(e) => updateDetalhe(d.id, 'descricao', e.target.value)}
                            className="h-9"
                            placeholder={`Ex: Item ${i + 1}...`}
                          />
                        </td>
                        {temGrupos && (
                          <td className="p-2 px-4">
                            <div className="flex flex-wrap gap-1">
                              {grupos.map((g) => {
                                const on = (d.grupos ?? []).includes(g)
                                return (
                                  <button
                                    key={g}
                                    type="button"
                                    onClick={() => toggleGrupo(d.id, g)}
                                    title={g}
                                    className={cn(
                                      'rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors',
                                      on
                                        ? 'border-gold-ink bg-gold-ink text-white'
                                        : 'border-border bg-muted text-muted-foreground hover:border-gold-ink/60 hover:text-gold-ink',
                                    )}
                                  >
                                    {g}
                                  </button>
                                )
                              })}
                            </div>
                          </td>
                        )}
                        <td className="p-2 px-4">
                          <CurrencyInput
                            value={d.valor}
                            onChange={(val) => updateDetalhe(d.id, 'valor', val)}
                          />
                        </td>
                        <td className="p-2 px-4 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveRow(d.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Remover este sub-item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                  {detalhes.length === 0 && (
                    <tr>
                      <td
                        colSpan={temGrupos ? 4 : 3}
                        className="p-8 text-center text-muted-foreground bg-muted/40"
                      >
                        Nenhum item detalhado. Clique em &quot;Adicionar&quot; para começar.
                      </td>
                    </tr>
                  )}
                </tbody>
                {detalhes.length > 0 && (
                  <tfoot className="bg-muted border-t border-border">
                    <tr>
                      <td
                        colSpan={temGrupos ? 2 : 1}
                        className="px-4 py-3 text-right font-medium text-muted-foreground uppercase text-xs tracking-wider"
                      >
                        Valor Total Detalhado:
                      </td>
                      <td className="px-4 py-3 font-bold text-gold-ink text-base tabular">
                        {total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {semGrupo > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-[12.5px] text-foreground">
                <strong>{semGrupo}</strong>{' '}
                {semGrupo === 1 ? 'linha ainda está' : 'linhas ainda estão'} sem grupo. Marque ao
                menos um grupo em cada linha.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/60 sm:justify-between">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={confirmar} className="font-medium px-6">
            Confirmar e Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
