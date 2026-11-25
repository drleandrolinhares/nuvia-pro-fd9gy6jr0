import { useState, useEffect } from 'react'
import { getPedidosRecebidos, getCycleString, PedidoMaterial } from '@/services/pedidos'
import { registrarEntrega } from '@/services/entregas-estoque'
import { criarDirecionamento } from '@/services/compras-fluxo'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  PackageOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  XCircle,
  ShoppingCart,
  PackageCheck,
  Loader2,
  User,
} from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ArrowLeftRight, BarChart3 } from 'lucide-react'
import { pedidosEdicoesService } from '@/services/pedidos-edicoes'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Search } from 'lucide-react'

interface ItemCentral {
  id: string
  descricao_item?: string | null
  produto_id?: string | null
  produto?: { nome: string; marca: string; variacao: string; quantidade_estoque?: number } | null
  quantidade: number
  status?: string
  destino?: 'estoque' | 'compra' | null
}

export default function PedidosRecebidos() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [cicloAtual] = useState(getCycleString())
  const [pedidos, setPedidos] = useState<PedidoMaterial[]>([])
  const [modalItem, setModalItem] = useState<ItemCentral | null>(null)
  const [modalPedido, setModalPedido] = useState<PedidoMaterial | null>(null)
  const [acao, setAcao] = useState<'estoque' | 'compra' | null>(null)
  const [recebedor, setRecebedor] = useState('')
  // conversão do item livre -> produto cadastrado
  const [produtosEstoque, setProdutosEstoque] = useState<any[]>([])
  const [produtoVinculo, setProdutoVinculo] = useState<any | null>(null)
  const [openProduto, setOpenProduto] = useState(false)
  const [prioridade, setPrioridade] = useState('normal')
  const [sugeridoPara, setSugeridoPara] = useState('')
  const [salvando, setSalvando] = useState(false)

  const load = async () => {
    try {
      const data = await getPedidosRecebidos(cicloAtual)
      setPedidos(data)
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  useEffect(() => {
    load()
  }, [])

  const abrirClassificacao = (pedido: PedidoMaterial, item: ItemCentral) => {
    setModalPedido(pedido)
    setModalItem(item)
    setAcao(null)
    setRecebedor('')
    setPrioridade('normal')
    setSugeridoPara('')
    setProdutoVinculo(null)
  }

  // catálogo do estoque para a conversão (uma vez)
  useEffect(() => {
    supabase
      .from('produtos')
      .select('id, nome, marca, quantidade_estoque, quantidade_minima, custo_unitario')
      .order('nome')
      .then(({ data }: any) => {
        if (data) setProdutosEstoque(data)
      })
  }, [])

  const confirmar = async () => {
    if (!modalItem || !acao || !user) return
    setSalvando(true)
    try {
      // o vínculo escolhido vale para os dois caminhos: o pedido passa a usar
      // o nome oficial do estoque e a conversão fica gravada no pedido
      const produtoId = produtoVinculo?.id ?? modalItem.produto_id ?? null
      const nomeOficial =
        produtoVinculo?.nome ?? modalItem.produto?.nome ?? modalItem.descricao_item
      const custoUnit = Number(
        produtoVinculo?.custo_unitario ?? modalItem.produto?.custo_unitario ?? 0,
      )

      if (acao === 'estoque') {
        if (!produtoId) throw new Error('Vincule o item ao produto cadastrado antes de entregar.')
        if (!recebedor.trim()) throw new Error('Informe para quem será entregue.')
        // baixa no estoque + documenta a entrega
        const { data: saida, error } = await supabase
          .from('saida_produtos')
          .insert({
            produto_id: produtoId,
            quantidade: modalItem.quantidade,
            tipo_saida: 'definitiva',
            descricao: `Pedido de material — ${modalPedido?.usuario?.nome ?? 'funcionário'}`,
            usuario_id: user.id,
          })
          .select('id')
          .single()
        if (error) throw error
        await registrarEntrega({
          saida_id: (saida as any)?.id ?? null,
          produto_id: produtoId,
          quantidade: modalItem.quantidade,
          valor_unitario: custoUnit,
          entregue_por: user.id,
          entregue_por_nome: (user as any)?.user_metadata?.name || user?.email,
          recebedor_nome: recebedor.trim(),
          recebedor_setor: (modalPedido as any)?.usuario?.setor_clinica ?? null,
          observacoes: `Pedido #${modalPedido?.id?.substring(0, 8)} · "${modalItem.descricao_item}" → ${nomeOficial}`,
        })
        await supabase
          .from('pedido_itens')
          .update({
            produto_id: produtoId,
            status: 'entregue',
            destino: 'estoque',
            resolvido_por: user.id,
            resolvido_em: new Date().toISOString(),
          })
          .eq('id', modalItem.id)
      } else {
        // direciona para compra
        await criarDirecionamento({
          pedido_item_id: modalItem.id,
          produto_id: produtoId,
          descricao: nomeOficial || 'item',
          quantidade: modalItem.quantidade,
          prioridade,
          sugerido_para: sugeridoPara || null,
          criado_por: user.id,
          observacoes: `Pedido de ${modalPedido?.usuario?.nome ?? 'funcionário'} · pedido como "${modalItem.descricao_item}"`,
        })
        await supabase
          .from('pedido_itens')
          .update({
            produto_id: produtoId,
            status: 'em_falta',
            destino: 'compra',
            resolvido_por: user.id,
            resolvido_em: new Date().toISOString(),
          })
          .eq('id', modalItem.id)
      }
      toast({ title: acao === 'estoque' ? 'Entrega registrada' : 'Direcionado para compra' })
      setModalItem(null)
      await load()
    } catch (e: any) {
      toast({ title: 'Não foi possível', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-4 pb-10">
      <div className="flex justify-between items-center bg-card border border-border p-4 rounded-xl">
        <h2 className="text-lg font-bold text-foreground">
          Ciclo:{' '}
          <span className="text-amber-600">
            {format(new Date(cicloAtual + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
          </span>
        </h2>
        <div className="text-sm text-muted-foreground">
          Classifique cada item: entrega do estoque ou direcionamento para compra.
        </div>
      </div>

      {pedidos.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <PackageOpen className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">Nenhum pedido recebido neste ciclo.</p>
        </div>
      ) : (
        pedidos.map((p) => (
          <Collapsible
            key={p.id}
            className="bg-card border border-border rounded-xl overflow-hidden group"
          >
            <CollapsibleTrigger className="w-full flex items-center justify-between p-4 hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-4">
                <div
                  className={`p-2 rounded-full ${
                    p.status === 'entregue'
                      ? 'bg-emerald-500/20 text-emerald-600'
                      : 'bg-sky-500/20 text-sky-600'
                  }`}
                >
                  {p.status === 'entregue' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Clock className="w-5 h-5" />
                  )}
                </div>
                <div className="text-left">
                  <div className="font-bold text-foreground flex items-center gap-2">
                    <User className="size-3.5 text-muted-foreground" />
                    {p.usuario?.nome || 'Desconhecido'}
                    {(p.usuario as any)?.setor_clinica && (
                      <span className="text-[11px] font-medium text-muted-foreground">
                        · {(p.usuario as any).setor_clinica}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Enviado em: {format(new Date(p.data_envio!), "dd/MM 'às' HH:mm")}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span
                  className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-full border ${
                    p.status === 'entregue'
                      ? 'border-emerald-500/30 text-emerald-600 bg-emerald-500/10'
                      : 'border-sky-500/30 text-sky-700 bg-sky-500/10'
                  }`}
                >
                  {p.status}
                </span>
                <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="border-t border-border bg-muted/20 p-4">
              <div className="space-y-4">
                <div className="text-sm font-medium text-foreground uppercase tracking-wider mb-2">
                  Itens ({p.itens?.length})
                </div>
                <ul className="space-y-2">
                  {p.itens?.map((it: any) => {
                    const entregue = it.status === 'entregue'
                    const emCompra = it.destino === 'compra'
                    return (
                      <li
                        key={it.id}
                        className={`flex justify-between items-center bg-card p-2.5 rounded border ${
                          entregue
                            ? 'border-emerald-500/30'
                            : emCompra
                              ? 'border-amber-500/30'
                              : 'border-border'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-sm text-foreground font-medium">
                            {it.descricao_item || it.produto?.nome || 'Item não especificado'}
                          </span>
                          {it.descricao_item &&
                            it.produto?.nome &&
                            it.descricao_item !== it.produto.nome && (
                              <span className="ml-1.5 text-[10.5px] text-sky-700">
                                (→ {it.produto.nome})
                              </span>
                            )}
                          {entregue && (
                            <span className="ml-2 text-[10.5px] font-bold text-emerald-600 uppercase">
                              entregue
                            </span>
                          )}
                          {emCompra && (
                            <span className="ml-2 text-[10.5px] font-bold text-amber-600 uppercase">
                              para compra
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold bg-muted px-2 py-1 rounded text-foreground">
                            {it.quantidade} UN
                          </span>
                          {p.status === 'enviado' && !entregue && !emCompra && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px]"
                              onClick={() => abrirClassificacao(p, it)}
                            >
                              Classificar
                            </Button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
                {p.observacoes && (
                  <div className="text-sm text-muted-foreground bg-card p-3 rounded border border-border italic">
                    "{p.observacoes}"
                  </div>
                )}
                {p.status === 'entregue' && p.data_entrega && (
                  <div className="text-xs text-muted-foreground text-right mt-4 border-t border-border pt-4">
                    Entregue em: {format(new Date(p.data_entrega), 'dd/MM/yyyy HH:mm')}
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ))
      )}

      {/* modal de classificação */}
      <Dialog open={!!modalItem} onOpenChange={(o) => !o && setModalItem(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Classificar item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-[13px] font-bold text-foreground">
                {modalItem?.descricao_item || modalItem?.produto?.nome}
              </p>
              <p className="text-[11.5px] text-muted-foreground">
                {modalItem?.quantidade} un. · pedido de {modalPedido?.usuario?.nome}
                {(modalPedido as any)?.usuario?.setor_clinica
                  ? ` · ${(modalPedido as any).usuario.setor_clinica}`
                  : ''}
              </p>
              {modalItem?.produto ? (
                <p className="mt-1 text-[11.5px] text-emerald-700">
                  Vinculado ao estoque: {modalItem.produto.quantidade_estoque ?? '?'} em estoque
                </p>
              ) : (
                <p className="mt-1 text-[11.5px] text-amber-700">
                  Item livre — sem vínculo com o estoque (só compra)
                </p>
              )}
            </div>

            {/* 1º passo: CONVERSÃO DE PRODUTO (item livre -> cadastrado) */}
            {!modalItem?.produto_id && !produtoVinculo && (
              <Button
                variant="outline"
                className="w-full h-auto py-3 flex-col gap-1 border-sky-500/50 bg-sky-500/5 hover:bg-sky-500/10"
                onClick={() => setOpenProduto(true)}
              >
                <ArrowLeftRight className="size-4 text-sky-700" />
                <span className="text-[11.5px] font-semibold text-sky-800">
                  Conversão de produto
                </span>
                <span className="text-[10px] text-muted-foreground">
                  trocar o texto do pedido pelo nome oficial do estoque
                </span>
              </Button>
            )}

            {/* trocar a conversão */}
            {(produtoVinculo || modalItem?.produto_id) && (
              <Popover open={openProduto} onOpenChange={setOpenProduto}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-[11.5px] text-muted-foreground"
                  >
                    <ArrowLeftRight className="size-3 mr-1" /> trocar conversão
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[420px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Buscar por nome ou marca…" />
                    <CommandList>
                      <CommandEmpty>Nada encontrado.</CommandEmpty>
                      <CommandGroup>
                        {produtosEstoque.map((p: any) => (
                          <CommandItem
                            key={p.id}
                            value={`${p.nome} ${p.marca ?? ''}`}
                            onSelect={() => {
                              setProdutoVinculo(p)
                              setOpenProduto(false)
                            }}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-medium">{p.nome}</div>
                              <div className="text-[10.5px] text-muted-foreground">
                                {p.marca ?? '—'} · {p.quantidade_estoque ?? 0} em estoque
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}

            {/* mini dash do estoque do produto vinculado */}
            {(produtoVinculo || modalItem?.produto_id) && (
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  <BarChart3 className="size-3" /> estoque do produto vinculado
                </p>
                {(() => {
                  const p =
                    produtoVinculo ?? produtosEstoque.find((x) => x.id === modalItem?.produto_id)
                  if (!p)
                    return (
                      <p className="text-[12px] text-muted-foreground">Produto não encontrado.</p>
                    )
                  const q = p.quantidade_estoque ?? 0
                  const m = p.quantidade_minima ?? 0
                  const suficiente = q >= modalItem!.quantidade
                  return (
                    <div>
                      <p className="text-[13px] font-bold text-foreground">
                        {p.nome}
                        {p.marca ? ` · ${p.marca}` : ''}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-md bg-card p-2">
                          <p className="text-[9.5px] uppercase tracking-wide text-muted-foreground">
                            Atual
                          </p>
                          <p
                            className={`text-lg font-bold tabular-nums ${q > m ? '' : 'text-red-600'}`}
                          >
                            {q}
                          </p>
                        </div>
                        <div className="rounded-md bg-card p-2">
                          <p className="text-[9.5px] uppercase tracking-wide text-muted-foreground">
                            Mínimo
                          </p>
                          <p className="text-lg font-bold tabular-nums text-muted-foreground">
                            {m}
                          </p>
                        </div>
                        <div className="rounded-md bg-card p-2">
                          <p className="text-[9.5px] uppercase tracking-wide text-muted-foreground">
                            Pedido
                          </p>
                          <p className="text-lg font-bold tabular-nums text-amber-700">
                            {modalItem!.quantidade}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`mt-2 text-[11.5px] font-semibold ${
                          suficiente ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {suficiente
                          ? '✓ Tem quantidade suficiente para este pedido'
                          : `✗ Estoque insuficiente — faltam ${modalItem!.quantidade - q} un. (direcione para compra)`}
                      </p>
                    </div>
                  )
                })()}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={acao === 'estoque' ? 'default' : 'outline'}
                className="h-auto py-3 flex-col gap-1"
                disabled={!modalItem?.produto_id && !produtoVinculo}
                onClick={() => setAcao('estoque')}
              >
                <PackageCheck className="size-4" />
                <span className="text-[11.5px]">Tem no estoque</span>
              </Button>
              <Button
                variant={acao === 'compra' ? 'default' : 'outline'}
                className="h-auto py-3 flex-col gap-1"
                onClick={() => setAcao('compra')}
              >
                <ShoppingCart className="size-4" />
                <span className="text-[11.5px]">Direcionar p/ compra</span>
              </Button>
            </div>

            {acao === 'estoque' && (
              <div className="space-y-1">
                <Label className="text-[12px]">Entregar para quem *</Label>
                <Input
                  value={recebedor}
                  onChange={(e) => setRecebedor(e.target.value)}
                  placeholder="Nome de quem vai receber"
                />
              </div>
            )}

            {acao === 'compra' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[12px]">Prioridade</Label>
                  <Select value={prioridade} onValueChange={setPrioridade}>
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
                <div className="space-y-1">
                  <Label className="text-[12px]">Sugerir compra para</Label>
                  <Input
                    type="date"
                    value={sugeridoPara}
                    onChange={(e) => setSugeridoPara(e.target.value)}
                  />
                </div>
              </div>
            )}

            <Button
              className="w-full"
              disabled={!acao || salvando || (acao === 'estoque' && !recebedor.trim())}
              onClick={confirmar}
            >
              {salvando ? <Loader2 className="size-4 animate-spin" /> : 'Confirmar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
