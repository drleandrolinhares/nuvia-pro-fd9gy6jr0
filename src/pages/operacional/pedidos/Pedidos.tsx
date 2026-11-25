import { useState, useEffect, useCallback } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Package, ShoppingCart, X } from 'lucide-react'
import { PageHeader } from '@/components/page-header'
import { useAuth } from '@/hooks/use-auth'
import { supabase } from '@/lib/supabase/client'
import NovosPedidos from './NovosPedidos'
import PedidosRecebidos from './PedidosRecebidos'
import RelatoriosPedidos from './RelatoriosPedidos'
import ListaDeCompras from './ListaDeCompras'
import { PedidosConfigTab } from '@/components/pedidos/PedidosConfigTab'

export default function Pedidos() {
  const { permissions, profile } = useAuth()
  const canManage =
    permissions.includes('operacional_pedidos_gerenciar') || profile?.role === 'admin'
  const [tab, setTab] = useState('novos')
  const [listaAberta, setListaAberta] = useState(false)
  const [totalLista, setTotalLista] = useState(0)

  // contador da lista de compras (pedidos + estoque crítico), ao vivo
  const contarLista = useCallback(async () => {
    const { data } = await (supabase.rpc as any)('fn_lista_compras')
    setTotalLista(Number(data?.total ?? 0))
  }, [])

  useEffect(() => {
    contarLista()
    const ch = supabase
      .channel(`lista-badge-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produtos' }, () =>
        contarLista(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedido_itens' }, () =>
        contarLista(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [contarLista])

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 h-[calc(100vh-4rem)] flex flex-col">
      <PageHeader
        title="Pedidos"
        description="Requisição de insumos para o almoxarifado — envio livre, entrega na sexta."
        icon={Package}
        className="shrink-0"
        actions={
          <div className="pb-1.5 pr-1.5">
            <div className="relative inline-flex">
              <button
                onClick={() => setListaAberta((v) => !v)}
                className={[
                  'inline-flex h-11 items-center gap-2.5 rounded-lg px-5 text-[13px] font-bold uppercase tracking-wider',
                  'bg-[#16233a] text-[#f0cf6a] shadow-md ring-1 ring-inset ring-[#d4af37]/30',
                  'transition-all hover:bg-[#1e2f4c] hover:shadow-lg',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] focus-visible:ring-offset-2',
                  listaAberta ? 'bg-[#0e1626] hover:bg-[#16233a]' : '',
                ].join(' ')}
              >
                <ShoppingCart className="size-[18px]" />
                Lista de Compras
                {listaAberta ? (
                  <X className="size-4 opacity-80" />
                ) : (
                  <span className="rounded bg-[#d4af37]/20 px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums text-[#f0cf6a]">
                    {totalLista}
                  </span>
                )}
              </button>
              {/* badge suspenso, padrão WhatsApp/Gmail */}
              {totalLista > 0 && (
                <span className="pointer-events-none absolute -right-2 -top-2 z-10 inline-flex min-w-[22px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-white shadow-lg">
                  {totalLista > 99 ? '99+' : totalLista}
                </span>
              )}
            </div>
          </div>
        }
      />

      <div className="shrink-0 rounded-lg border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        <strong className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-foreground">
          <Package className="size-4 text-muted-foreground" /> Regras importantes
        </strong>
        <ul className="list-disc pl-6 space-y-1 font-medium text-sm">
          <li>
            Os pedidos podem ser lançados <strong className="text-amber-600">a qualquer dia</strong>{' '}
            — o gestor de estoque recebe na hora e se programa.
          </li>
          <li>
            As entregas acontecem <strong className="text-amber-600">sempre na sexta-feira</strong>.
          </li>
          <li>
            Rascunhos podem ser editados durante a semana, com{' '}
            <strong className="text-amber-600">carimbo de data e hora</strong> em cada alteração.
          </li>
        </ul>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="bg-slate-900 border border-slate-800 w-full justify-start rounded-lg shrink-0 flex-wrap h-auto">
          <TabsTrigger
            value="novos"
            className="data-[state=active]:bg-amber-500 data-[state=active]:text-white font-bold uppercase tracking-wider text-xs py-2"
          >
            Novos Pedidos
          </TabsTrigger>
          {canManage && (
            <TabsTrigger
              value="recebidos"
              className="data-[state=active]:bg-amber-500 data-[state=active]:text-white font-bold uppercase tracking-wider text-xs py-2"
            >
              Pedidos Recebidos
            </TabsTrigger>
          )}
          {canManage && (
            <TabsTrigger
              value="relatorios"
              className="data-[state=active]:bg-amber-500 data-[state=active]:text-white font-bold uppercase tracking-wider text-xs py-2"
            >
              Relatórios
            </TabsTrigger>
          )}
          {canManage && (
            <TabsTrigger
              value="config"
              className="data-[state=active]:bg-amber-500 data-[state=active]:text-white font-bold uppercase tracking-wider text-xs py-2"
            >
              Configuração
            </TabsTrigger>
          )}
        </TabsList>

        <div
          className={`flex-1 overflow-y-auto mt-4 custom-scrollbar ${listaAberta ? 'hidden' : ''}`}
        >
          <TabsContent value="novos" className="m-0 h-full">
            <NovosPedidos />
          </TabsContent>
          {canManage && (
            <TabsContent value="recebidos" className="m-0 h-full">
              <PedidosRecebidos />
            </TabsContent>
          )}
          {canManage && (
            <TabsContent value="relatorios" className="m-0 h-full">
              <RelatoriosPedidos />
            </TabsContent>
          )}
          {canManage && (
            <TabsContent value="config" className="m-0 h-full">
              <PedidosConfigTab />
            </TabsContent>
          )}
        </div>

        {listaAberta && (
          <div className="flex-1 overflow-y-auto mt-4 custom-scrollbar">
            <ListaDeCompras />
          </div>
        )}
      </Tabs>
    </div>
  )
}
