import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  ShoppingCart,
  Loader2,
  Plus,
  Trash2,
  Check,
  TrendingDown,
  TrendingUp,
  History,
  DollarSign,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { supabase } from '@/lib/supabase/client'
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
import { sincronizarCriticosNoFluxo } from '@/lib/estoque-critico'
import {
  listarDirecionamentos,
  criarDirecionamento,
  atualizarDirecionamento,
  listarCotacoes,
  criarCotacao,
  escolherCotacao,
  compararCotacao,
  ultimaCompra,
  type Direcionamento,
  type Cotacao,
} from '@/services/compras-fluxo'

const brl = (v: number | null | undefined) =>
  (v ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const ROTULO_STATUS: Record<string, { t: string; c: string }> = {
  pendente: { t: 'Pendente', c: 'border-slate-400/40 bg-slate-500/10 text-slate-700' },
  cotando: { t: 'Cotando', c: 'border-sky-500/50 bg-sky-500/15 text-sky-800' },
  cotado: { t: 'Cotado', c: 'border-indigo-500/50 bg-indigo-500/15 text-indigo-800' },
  comprado: { t: 'Comprado', c: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700' },
  cancelado: { t: 'Cancelado', c: 'border-red-500/40 bg-red-500/10 text-red-700' },
}

const ROTULO_PRIORIDADE: Record<string, string> = {
  baixa: 'Baixa',
  normal: 'Normal',
  alta: 'Alta',
  urgente: 'Urgente',
}

interface Ultima {
  valor_unitario: number | null
  data: string | null
  fornecedor: string | null
}

export function ComprasFluxoTab() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [itens, setItens] = useState<Direcionamento[]>([])
  const [filtro, setFiltro] = useState('todos')
  const [carregando, setCarregando] = useState(true)
  const [modalCotar, setModalCotar] = useState<Direcionamento | null>(null)
  const [excluir, setExcluir] = useState<Direcionamento | null>(null)
  const [motivoExcluir, setMotivoExcluir] = useState('')
  const [cotacoes, setCotacoes] = useState<Cotacao[]>([])
  const [ultima, setUltima] = useState<Ultima | null>(null)
  const [novoForn, setNovoForn] = useState('')
  const [novoValor, setNovoValor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [modalNovo, setModalNovo] = useState(false)
  const [novoDesc, setNovoDesc] = useState('')
  const [novoQtd, setNovoQtd] = useState(1)
  const [novaPrior, setNovaPrior] = useState('normal')

  /**
   * A regra da casa (LEANDRO, 29/11/2026): estoque crítico TEM de estar no
   * fluxo de compras. Nada de compra nasce só do que alguém lembrou de
   * digitar — o item em alerta entra aqui sozinho.
   */
  const load = async () => {
    setCarregando(true)
    try {
      // 1. Lança no fluxo o que está crítico e ainda não está.
      const r = await sincronizarCriticosNoFluxo({ criadoPor: user?.id ?? null })
      if (r.lancados > 0) {
        toast({
          title: `${r.lancados} ${r.lancados === 1 ? 'item crítico entrou' : 'itens críticos entraram'} no fluxo`,
          description: 'Estoque abaixo do mínimo ou revisão vencida — compra necessária.',
        })
      }
      if (r.erro) {
        console.warn('[compras-fluxo] sincronização falhou:', r.erro)
      }
      // 2. Depois de sincronizar, carrega o fluxo já completo.
      setItens(await listarDirecionamentos(filtro))
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro])

  const abrirCotacao = async (d: Direcionamento) => {
    setModalCotar(d)
    setNovoForn('')
    setNovoValor('')
    try {
      setCotacoes(await listarCotacoes(d.id))
      setUltima(d.produto_id ? await ultimaCompra(d.produto_id) : null)
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const addCotacao = async () => {
    if (!modalCotar || !novoForn.trim() || !novoValor) return
    setSalvando(true)
    try {
      await criarCotacao({
        direcionamento_id: modalCotar.id,
        fornecedor_nome: novoForn.trim(),
        valor_unitario: Number(novoValor.replace(',', '.')),
        criado_por: user?.id ?? null,
      })
      await atualizarDirecionamento(modalCotar.id, { status: 'cotando' })
      setCotacoes(await listarCotacoes(modalCotar.id))
      setNovoForn('')
      setNovoValor('')
      toast({ title: 'Cotação registrada' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const escolher = async (c: Cotacao) => {
    if (!modalCotar) return
    try {
      await escolherCotacao(c.id, modalCotar.id)
      await atualizarDirecionamento(modalCotar.id, { status: 'cotado' })
      setCotacoes(await listarCotacoes(modalCotar.id))
      toast({ title: 'Cotação escolhida' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const marcarComprado = async () => {
    if (!modalCotar) return
    try {
      await atualizarDirecionamento(modalCotar.id, { status: 'comprado' })
      setModalCotar(null)
      await load()
      toast({ title: 'Compra registrada' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const criarNovo = async () => {
    if (!novoDesc.trim()) return
    try {
      await criarDirecionamento({
        descricao: novoDesc.trim(),
        quantidade: novoQtd,
        prioridade: novaPrior,
        criado_por: user?.id ?? null,
      })
      setNovoDesc('')
      setNovoQtd(1)
      setNovaPrior('normal')
      setModalNovo(false)
      await load()
      toast({ title: 'Item adicionado à lista de compra' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const prioridadeOrdem: Record<string, number> = { urgente: 0, alta: 1, normal: 2, baixa: 3 }
  const ordenados = [...itens]
    // cancelados saem da lista principal (ficam só no banco, para conferência)
    .filter((d) => d.status !== 'cancelado')
    .sort(
      (a, b) =>
        (prioridadeOrdem[a.prioridade] ?? 2) - (prioridadeOrdem[b.prioridade] ?? 2) ||
        b.criado_em.localeCompare(a.criado_em),
    )

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <ShoppingCart className="size-4" /> Fluxo de compras
              </CardTitle>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Itens direcionados pela central de pedidos e pelo estoque — cote, compare com a
                última compra e registre a escolha.
              </p>
            </div>
            <div className="flex gap-1.5">
              {['todos', 'pendente', 'cotando', 'cotado', 'comprado'].map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={filtro === s ? 'default' : 'outline'}
                  className="h-7 px-2.5 text-[11px] capitalize"
                  onClick={() => setFiltro(s)}
                >
                  {s}
                </Button>
              ))}
              <Button
                size="sm"
                className="h-7 gap-1 px-2.5 text-[11px]"
                onClick={() => setModalNovo(true)}
              >
                <Plus className="size-3" /> Item
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {carregando ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : ordenados.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted-foreground">
              Nenhum item no fluxo de compras.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-center">Qtd</TableHead>
                  <TableHead>Prioridade</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordenados.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell>
                      <div className="font-medium">{d.descricao}</div>
                      {d.pedido_solicitante && (
                        <div className="text-[11px] text-muted-foreground">
                          pedido de {d.pedido_solicitante}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center tabular-nums">{d.quantidade}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          d.prioridade === 'urgente'
                            ? 'border-red-500/50 bg-red-500/10 text-red-700'
                            : d.prioridade === 'alta'
                              ? 'border-amber-500/50 bg-amber-500/10 text-amber-700'
                              : ''
                        }
                      >
                        {ROTULO_PRIORIDADE[d.prioridade]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={ROTULO_STATUS[d.status]?.c}>
                        {ROTULO_STATUS[d.status]?.t}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={() => abrirCotacao(d)}
                        >
                          Cotar / ver
                        </Button>
                        {d.status !== 'comprado' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-[11px] text-red-600 hover:bg-red-50 hover:text-red-700"
                            title="Excluir da lista (com motivo)"
                            onClick={() => setExcluir(d)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* modal de cotação */}
      <Dialog open={!!modalCotar} onOpenChange={(o) => !o && setModalCotar(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Cotação — {modalCotar?.descricao}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* última compra */}
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="mb-1 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                <History className="size-3" /> última compra
              </p>
              {ultima?.valor_unitario ? (
                <div className="flex items-baseline gap-3">
                  <span className="text-lg font-bold tabular-nums text-foreground">
                    {brl(ultima.valor_unitario)}
                  </span>
                  <span className="text-[11.5px] text-muted-foreground">
                    {ultima.fornecedor ?? '—'} ·{' '}
                    {ultima.data ? format(new Date(ultima.data + 'T12:00:00'), 'dd/mm/yyyy') : '—'}
                  </span>
                </div>
              ) : (
                <p className="text-[12px] text-muted-foreground">
                  Sem compra anterior registrada para este produto.
                </p>
              )}
            </div>

            {/* cotações */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Cotações
              </p>
              {cotacoes.length === 0 ? (
                <p className="rounded-md border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">
                  Nenhuma cotação ainda.
                </p>
              ) : (
                cotacoes.map((c) => {
                  const cmp = compararCotacao(ultima?.valor_unitario ?? null, c.valor_unitario)
                  return (
                    <div
                      key={c.id}
                      className={`rounded-lg border p-2.5 ${
                        c.escolhida ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-border'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[13px] font-bold text-foreground">
                            {c.fornecedor_nome} · {brl(c.valor_unitario)}
                          </p>
                          <p
                            className={`flex items-center gap-1 text-[11.5px] font-medium ${
                              (cmp.pct ?? 0) < 0
                                ? 'text-emerald-600'
                                : (cmp.pct ?? 0) > 0
                                  ? 'text-red-600'
                                  : 'text-muted-foreground'
                            }`}
                          >
                            {(cmp.pct ?? 0) < 0 ? (
                              <TrendingDown className="size-3" />
                            ) : (cmp.pct ?? 0) > 0 ? (
                              <TrendingUp className="size-3" />
                            ) : null}
                            vs última compra: {cmp.rotulo}
                            {cmp.diferenca !== null &&
                              ` (${cmp.diferenca >= 0 ? '+' : ''}${brl(cmp.diferenca * (modalCotar?.quantidade ?? 1))} no total)`}
                          </p>
                        </div>
                        {c.escolhida ? (
                          <Badge className="border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700">
                            escolhida
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px]"
                            onClick={() => escolher(c)}
                          >
                            <Check className="size-3" /> escolher
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* nova cotação */}
            <div className="rounded-lg border border-border p-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Nova cotação
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[11.5px]">Fornecedor *</Label>
                  <Input
                    value={novoForn}
                    onChange={(e) => setNovoForn(e.target.value)}
                    placeholder="Nome"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11.5px]">Valor unitário *</Label>
                  <Input
                    value={novoValor}
                    onChange={(e) => setNovoValor(e.target.value)}
                    placeholder="0,00"
                    inputMode="decimal"
                  />
                </div>
              </div>
              <Button
                size="sm"
                className="w-full gap-1"
                onClick={addCotacao}
                disabled={salvando || !novoForn.trim() || !novoValor}
              >
                <Plus className="size-3.5" /> Registrar cotação
              </Button>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button variant="outline" size="sm" onClick={() => setModalCotar(null)}>
                Fechar
              </Button>
              <Button size="sm" className="gap-1" onClick={marcarComprado}>
                <DollarSign className="size-3.5" /> Marcar como comprado
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* novo item avulso */}
      <Dialog open={modalNovo} onOpenChange={setModalNovo}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Item para compra</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Descrição *</Label>
              <Input
                value={novoDesc}
                onChange={(e) => setNovoDesc(e.target.value)}
                placeholder="Ex.: Anestesia Mepivacaína"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Quantidade</Label>
                <Input
                  type="number"
                  min={1}
                  value={novoQtd}
                  onChange={(e) => setNovoQtd(parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-1">
                <Label>Prioridade</Label>
                <Select value={novaPrior} onValueChange={setNovaPrior}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                    <SelectItem value="urgente">Urgente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button className="w-full" onClick={criarNovo} disabled={!novoDesc.trim()}>
              Adicionar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------- modal de exclusão com motivo ---------- */}
      <Dialog open={!!excluir} onOpenChange={(o) => !o && setExcluir(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Trash2 className="size-4 text-red-600" /> Excluir da lista de compras
            </DialogTitle>
            <DialogDescription>
              <span className="font-semibold text-foreground">{excluir?.descricao}</span> ·{' '}
              {excluir?.quantidade} un. O item sai da lista e o motivo fica registrado com o seu
              nome — para conferência futura.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Lançamento errado',
                'Desistimos da compra',
                'Mudou a técnica — item não será mais usado',
                'Duplicado',
              ].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMotivoExcluir(m)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    motivoExcluir === m
                      ? 'border-red-500/60 bg-red-500/10 text-red-700'
                      : 'border-border text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <Input
              value={motivoExcluir}
              onChange={(e) => setMotivoExcluir(e.target.value)}
              placeholder="Motivo (pode detalhar)"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setExcluir(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={salvando || !motivoExcluir.trim()}
              onClick={async () => {
                if (!excluir) return
                setSalvando(true)
                try {
                  await supabase.rpc('fn_fluxo_cancelar', {
                    p_id: excluir.id,
                    p_motivo: motivoExcluir.trim(),
                  })
                  setExcluir(null)
                  setMotivoExcluir('')
                  await load()
                  toast({ title: 'Item excluído da lista', description: 'Motivo registrado.' })
                } catch (e: any) {
                  toast({
                    title: 'Não foi possível excluir',
                    description: e.message,
                    variant: 'destructive',
                  })
                } finally {
                  setSalvando(false)
                }
              }}
            >
              {salvando && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
