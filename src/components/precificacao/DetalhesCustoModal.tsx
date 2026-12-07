import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Plus,
  Trash2,
  ListPlus,
  AlertCircle,
  Layers,
  Check,
  Pencil,
  X,
  ArrowDown,
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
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
  /** Grupos a que este sub-item pertence (pode ser mais de um). */
  grupos?: string[]
}

export type CustoFixo = {
  id: string
  descricao: string
  valor: number
  ordem: number
  detalhes?: CustoFixoDetalhe[]
  /** Grupos editáveis do detalhamento. Vazio = derivar do título. */
  grupos?: string[] | null
}

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

/**
 * Grupos iniciais de um custo: a lista salva; se não houver, o próprio título.
 * "Salários Funcionários | Condução | Alimentação" declara três grupos, e o
 * `:` de "Taxas: Licença | ..." não faz parte do nome do grupo.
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
  onConfirm: (custoId: string, detalhes: CustoFixoDetalhe[], grupos: string[]) => void
}

export function DetalhesCustoModal({ custo, isOpen, onClose, onConfirm }: DetalhesModalProps) {
  const [detalhes, setDetalhes] = useState<CustoFixoDetalhe[]>([])
  /** Lista de grupos do custo — agora editável (add/renomear/remover). */
  const [grupos, setGrupos] = useState<string[]>([])
  /** Grupo pré-selecionado para a próxima linha adicionada. */
  const [grupoNovo, setGrupoNovo] = useState<string>('')
  /** Nome em edição: id do grupo sendo renomeado + texto. */
  const [editando, setEditando] = useState<{ original: string; texto: string } | null>(null)
  const [novoGrupo, setNovoGrupo] = useState('')
  const [adicionandoGrupo, setAdicionandoGrupo] = useState(false)
  /** Linha recém-adicionada: recebe rolagem e realce. */
  const [novaLinhaId, setNovaLinhaId] = useState<string | null>(null)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const linhasRef = useRef<Record<string, HTMLTableRowElement | null>>({})
  const descRef = useRef<Record<string, HTMLInputElement | null>>({})
  const grupoInputRef = useRef<HTMLInputElement | null>(null)

  const { toast } = useToast()

  useEffect(() => {
    if (custo) {
      setDetalhes((custo.detalhes || []).map((d) => ({ ...d, grupos: d.grupos ?? [] })))
      const salvos = (custo.grupos ?? []).filter(Boolean)
      setGrupos(salvos.length > 0 ? salvos : extrairGrupos(custo.descricao))
      setGrupoNovo('')
      setEditando(null)
      setNovoGrupo('')
      setAdicionandoGrupo(false)
      setNovaLinhaId(null)
    }
  }, [custo])

  const temGrupos = grupos.length > 0

  /* ---------------------------------------------------------------- */
  /* GRUPOS: adicionar, renomear, remover                              */
  /* ---------------------------------------------------------------- */

  const adicionarGrupo = () => {
    const nome = novoGrupo.trim()
    if (!nome) return
    if (grupos.some((g) => g.toLowerCase() === nome.toLowerCase())) {
      toast({ title: 'Esse grupo já existe', variant: 'destructive' })
      return
    }
    setGrupos((prev) => [...prev, nome])
    setNovoGrupo('')
    setAdicionandoGrupo(false)
    setGrupoNovo(nome)
  }

  const confirmarRenome = () => {
    if (!editando) return
    const novo = editando.texto.trim()
    const antigo = editando.original
    if (!novo || novo === antigo) {
      setEditando(null)
      return
    }
    if (grupos.some((g) => g !== antigo && g.toLowerCase() === novo.toLowerCase())) {
      toast({ title: 'Já existe um grupo com esse nome', variant: 'destructive' })
      return
    }
    // renomeia no custo...
    setGrupos((prev) => prev.map((g) => (g === antigo ? novo : g)))
    // ...e em todas as linhas que apontavam para ele
    setDetalhes((prev) =>
      prev.map((d) => ({
        ...d,
        grupos: (d.grupos ?? []).map((g) => (g === antigo ? novo : g)),
      })),
    )
    setGrupoNovo((g) => (g === antigo ? novo : g))
    setEditando(null)
  }

  const removerGrupo = (nome: string) => {
    setGrupos((prev) => prev.filter((g) => g !== nome))
    setDetalhes((prev) =>
      prev.map((d) => ({ ...d, grupos: (d.grupos ?? []).filter((g) => g !== nome) })),
    )
    if (grupoNovo === nome) setGrupoNovo('')
    toast({
      title: 'Grupo removido',
      description: `"${nome}" saiu do custo e das linhas que o usavam.`,
    })
  }

  /* ---------------------------------------------------------------- */
  /* LINHAS                                                            */
  /* ---------------------------------------------------------------- */

  const handleAddRow = () => {
    const nova: CustoFixoDetalhe = {
      id: generateUUID(),
      custo_fixo_id: custo?.id || '',
      descricao: '',
      valor: 0,
      ordem: detalhes.length * 10,
      grupos: grupoNovo ? [grupoNovo] : [],
    }
    setDetalhes((prev) => [...prev, nova])
    setNovaLinhaId(nova.id)

    /*
     * A linha nasce no FIM da tabela e, num modal com muitas linhas, ela
     * caía fora da área visível — o Leandro clicou "Adicionar" várias vezes
     * sem ver que cada clique criava outra linha. Aqui ela é trazida para a
     * vista e recebe destaque por alguns segundos.
     */
    requestAnimationFrame(() => {
      const tr = linhasRef.current[nova.id]
      if (tr) tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      descRef.current[nova.id]?.focus({ preventScroll: true })
    })
    window.setTimeout(() => setNovaLinhaId((id) => (id === nova.id ? null : id)), 2200)
  }

  const handleRemoveRow = (id: string) => {
    setDetalhes((prev) => prev.filter((d) => d.id !== id))
    delete linhasRef.current[id]
  }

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

  /** Soma por grupo — cada linha entra em cada grupo que marcou. */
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
    onConfirm(custo!.id, detalhes, grupos)
  }

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="sm:max-w-[760px] p-0 overflow-hidden shadow-pop">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-muted/60">
          <DialogTitle className="text-foreground text-lg flex items-start gap-2">
            <ListPlus className="w-5 h-5 text-gold-ink shrink-0 mt-0.5" />
            <span className="min-w-0">
              Detalhamento:{' '}
              <span className="text-gold-ink font-semibold">{custo?.descricao || 'Custo'}</span>
            </span>
          </DialogTitle>
        </DialogHeader>

        <div
          ref={scrollRef}
          className="p-6 space-y-4 max-h-[64vh] overflow-y-auto custom-scrollbar"
        >
          {/* ---------- gerenciar grupos ---------- */}
          <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-gold-ink" />
                <p className="text-sm font-medium text-foreground">Grupos do detalhamento</p>
              </div>
              {!adicionandoGrupo && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAdicionandoGrupo(true)
                    window.setTimeout(() => grupoInputRef.current?.focus(), 50)
                  }}
                  className="gap-1.5 h-8"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Grupo
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {grupos.length === 0 && (
                <p className="text-[12.5px] text-muted-foreground">
                  Nenhum grupo ainda. Crie o primeiro para classificar as linhas.
                </p>
              )}
              {grupos.map((g) => {
                const emEdicao = editando?.original === g
                if (emEdicao) {
                  return (
                    <span
                      key={g}
                      className="inline-flex items-center gap-1 rounded-full border border-gold-ink bg-gold-ink/10 pl-2 pr-1 py-0.5"
                    >
                      <input
                        autoFocus
                        value={editando.texto}
                        onChange={(e) => setEditando({ original: g, texto: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') confirmarRenome()
                          if (e.key === 'Escape') setEditando(null)
                        }}
                        onBlur={confirmarRenome}
                        className="w-[120px] bg-transparent text-[12px] font-medium text-foreground outline-none"
                        aria-label={`Novo nome do grupo ${g}`}
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={confirmarRenome}
                        className="rounded-full p-0.5 text-gold-ink hover:bg-gold-ink/20"
                        title="Salvar nome"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </span>
                  )
                }
                const selecionado = grupoNovo === g
                return (
                  <span
                    key={g}
                    className={cn(
                      'group/chip inline-flex items-center gap-1 rounded-full border pl-2.5 pr-1 py-0.5 text-[12px] font-medium transition-colors',
                      selecionado
                        ? 'border-gold-ink bg-gold-ink text-white'
                        : 'border-border bg-muted text-foreground',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setGrupoNovo((atual) => (atual === g ? '' : g))}
                      className="inline-flex items-center gap-1"
                      title={
                        selecionado
                          ? 'A próxima linha entra neste grupo — clique para desmarcar'
                          : 'Usar este grupo na próxima linha'
                      }
                    >
                      {selecionado && <Check className="w-3 h-3" />}
                      {g}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditando({ original: g, texto: g })}
                      className={cn(
                        'rounded-full p-0.5 transition-colors',
                        selecionado
                          ? 'text-white/80 hover:bg-white/20 hover:text-white'
                          : 'text-muted-foreground hover:bg-foreground/10 hover:text-foreground',
                      )}
                      title="Renomear grupo"
                      aria-label={`Renomear grupo ${g}`}
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removerGrupo(g)}
                      className={cn(
                        'rounded-full p-0.5 transition-colors',
                        selecionado
                          ? 'text-white/80 hover:bg-white/20 hover:text-white'
                          : 'text-muted-foreground hover:text-destructive hover:bg-destructive/10',
                      )}
                      title="Remover grupo"
                      aria-label={`Remover grupo ${g}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )
              })}

              {adicionandoGrupo && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold-ink bg-gold-ink/10 pl-2 pr-1 py-0.5">
                  <input
                    ref={grupoInputRef}
                    value={novoGrupo}
                    onChange={(e) => setNovoGrupo(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') adicionarGrupo()
                      if (e.key === 'Escape') {
                        setAdicionandoGrupo(false)
                        setNovoGrupo('')
                      }
                    }}
                    onBlur={() => {
                      if (novoGrupo.trim()) adicionarGrupo()
                      else setAdicionandoGrupo(false)
                    }}
                    placeholder="Nome do grupo"
                    className="w-[130px] bg-transparent text-[12px] font-medium text-foreground placeholder:text-muted-foreground outline-none"
                    aria-label="Nome do novo grupo"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={adicionarGrupo}
                    className="rounded-full p-0.5 text-gold-ink hover:bg-gold-ink/20"
                    title="Criar grupo"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setAdicionandoGrupo(false)
                      setNovoGrupo('')
                    }}
                    className="rounded-full p-0.5 text-muted-foreground hover:text-destructive"
                    title="Cancelar"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            {temGrupos && (
              <p className="text-[11.5px] text-muted-foreground">
                Clique num grupo para marcá-lo como padrão da próxima linha. O lápis renomeia e o ✕
                remove (as linhas que o usavam ficam sem ele).
              </p>
            )}
          </div>

          {/* ---------- barra de ações ---------- */}
          <div className="flex flex-wrap justify-between items-center gap-3 rounded-lg border border-border bg-muted/60 p-3">
            <p className="text-sm text-foreground">
              Adicione os sub-itens. O valor total será calculado automaticamente.
            </p>
            <Button size="sm" onClick={handleAddRow} className="gap-1.5 shrink-0">
              <Plus className="w-4 h-4" />
              Adicionar
            </Button>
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

          {/* ---------- tabela: UMA linha por sub-item ---------- */}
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
                  {/*
                    A LISTA É CORRIDA: cada sub-item aparece UMA vez, com o seu
                    próprio valor. Antes, quando a lista era agrupada, um item
                    que pertencia a dois grupos era renderizado duas vezes com
                    a mesma `key` — o React reaproveitava o componente e os dois
                    campos passavam a compartilhar o mesmo estado: ao marcar o
                    segundo grupo, a linha "herdava" o valor da outra.
                  */}
                  {detalhes.map((d, i) => (
                    <tr
                      key={d.id}
                      ref={(el) => {
                        linhasRef.current[d.id] = el
                      }}
                      className={cn(
                        'transition-colors',
                        novaLinhaId === d.id
                          ? 'bg-gold-ink/10 ring-1 ring-inset ring-gold-ink/40'
                          : 'hover:bg-muted/50',
                      )}
                    >
                      <td className="p-2 px-4">
                        <Input
                          ref={(el) => {
                            descRef.current[d.id] = el
                          }}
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
                  ))}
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

          {detalhes.length > 3 && (
            <button
              type="button"
              onClick={() => {
                const ultimo = detalhes[detalhes.length - 1]
                linhasRef.current[ultimo?.id]?.scrollIntoView({
                  block: 'nearest',
                  behavior: 'smooth',
                })
              }}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-gold-ink hover:underline"
            >
              <ArrowDown className="w-3.5 h-3.5" />
              Ir para a última linha
            </button>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/60 sm:justify-between">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <div className="flex items-center gap-3">
            <span className="tabular text-sm font-semibold text-foreground">
              {total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
            <Button onClick={confirmar} className="font-medium px-6">
              Confirmar e Salvar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
