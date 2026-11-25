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
  }

  const confirmar = async () => {
    if (!modalItem || !acao || !user) return
    setSalvando(true)
    try {
      if (acao === 'estoque') {
        if (!recebedor.trim()) throw new Error('Informe para quem será entregue.')
        if (!modalItem.produto_id)
          throw new Error(
            'Este item é livre (sem vínculo com o estoque) — não dá para baixar. Direcione para compra.',
          )
        // baixa no estoque + documenta a entrega
        const { data: saida, error } = await supabase
          .from('saida_produtos')
          .insert({
            produto_id: modalItem.produto_id,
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
          produto_id: modalItem.produto_id,
          quantidade: modalItem.quantidade,
          valor_unitario: Number(modalItem.produto?.custo_unitario ?? 0),
          entregue_por: user.id,
          entregue_por_nome: (user as any)?.user_metadata?.name || user?.email,
          recebedor_nome: recebedor.trim(),
          recebedor_setor: (modalPedido as any)?.usuario?.setor_clinica ?? null,
          observacoes: `Pedido #${modalPedido?.id?.substring(0, 8)}`,
        })
        await supabase
          .from('pedido_itens')
          .update({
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
          produto_id: modalItem.produto_id ?? null,
          descricao: modalItem.descricao_item || modalItem.produto?.nome || 'item',
          quantidade: modalItem.quantidade,
          prioridade,
          sugerido_para: sugeridoPara || null,
          criado_por: user.id,
          observacoes: `Pedido de ${modalPedido?.usuario?.nome ?? 'funcionário'}`,
        })
        await supabase
          .from('pedido_itens')
          .update({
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

            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={acao === 'estoque' ? 'default' : 'outline'}
                className="h-auto py-3 flex-col gap-1"
                disabled={!modalItem?.produto_id}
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
