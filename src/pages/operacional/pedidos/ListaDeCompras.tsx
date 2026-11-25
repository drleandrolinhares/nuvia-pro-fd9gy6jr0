import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  ShoppingCart,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  ClipboardList,
  Loader2,
  Check,
  X,
} from 'lucide-react'

interface ItemCompra {
  produto_id: string | null
  nome: string
  marca: string | null
  categoria: string
  qtd_sugerida: number
  em_estoque: number
  minimo: number
  origem: 'critico' | 'pedido'
  pedido_item_id: string | null
  solicitante: string | null
  pedido_em: string | null
}

interface Categoria {
  id: string
  nome: string
  ordem: number
}

const SEM_CATEGORIA = 'Sem categoria'

export default function ListaDeCompras() {
  const { toast } = useToast()
  const [itens, setItens] = useState<ItemCompra[]>([])
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [loading, setLoading] = useState(true)
  const [recalculando, setRecalculando] = useState(false)
  const [busca, setBusca] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [editando, setEditando] = useState<Categoria | null>(null)
  const [nomeEdicao, setNomeEdicao] = useState('')
  const [salvandoCat, setSalvandoCat] = useState(false)

  const loadCategorias = useCallback(async () => {
    const { data } = await supabase
      .from('categorias_compra')
      .select('id, nome, ordem')
      .eq('ativo', true)
      .order('ordem')
    setCategorias((data as Categoria[]) || [])
  }, [])

  const loadItens = useCallback(async () => {
    setRecalculando(true)
    const { data, error } = await (supabase.rpc as any)('fn_lista_compras')
    if (error) {
      toast({ title: 'Erro ao montar a lista', description: error.message, variant: 'destructive' })
    } else {
      setItens((data?.itens as ItemCompra[]) || [])
    }
    setRecalculando(false)
    setLoading(false)
  }, [toast])

  useEffect(() => {
    loadCategorias()
    loadItens()
  }, [loadCategorias, loadItens])

  // a lista se atualiza quando o estoque muda (entra/sai do crítico na hora)
  useEffect(() => {
    const ch = supabase
      .channel(`lista-compras-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produtos' }, () =>
        loadItens(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pedido_itens' }, () =>
        loadItens(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [loadItens])

  // ---------- categorias ----------
  const criarCategoria = async () => {
    const nome = novaCategoria.trim()
    if (!nome) return
    if (categorias.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) {
      toast({ title: 'Essa categoria já existe', variant: 'destructive' })
      return
    }
    setSalvandoCat(true)
    const { error } = await supabase
      .from('categorias_compra')
      .insert({ nome, ordem: categorias.length + 1 })
    setSalvandoCat(false)
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' })
      return
    }
    setNovaCategoria('')
    toast({ title: 'Categoria criada' })
    loadCategorias()
  }

  const renomearCategoria = async () => {
    if (!editando) return
    const nome = nomeEdicao.trim()
    if (!nome) return
    setSalvandoCat(true)
    const antigo = editando.nome
    const { error } = await supabase
      .from('categorias_compra')
      .update({ nome })
      .eq('id', editando.id)
    if (!error && nome !== antigo) {
      // mantém os produtos coerentes com o novo nome
      await supabase.from('produtos').update({ categoria: nome }).eq('categoria', antigo)
    }
    setSalvandoCat(false)
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' })
      return
    }
    setEditando(null)
    toast({ title: 'Categoria atualizada' })
    loadCategorias()
    loadItens()
  }

  const removerCategoria = async (cat: Categoria) => {
    if (
      !confirm(`Remover a categoria "${cat.nome}"? Os produtos dela ficam em "${SEM_CATEGORIA}".`)
    )
      return
    const { error } = await supabase.from('categorias_compra').delete().eq('id', cat.id)
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' })
      return
    }
    await supabase.from('produtos').update({ categoria: null }).eq('categoria', cat.nome)
    toast({ title: 'Categoria removida' })
    loadCategorias()
    loadItens()
  }

  const classificarItem = async (item: ItemCompra, categoria: string) => {
    if (!item.produto_id) {
      toast({
        title: 'Item livre',
        description: 'Vincule este item ao estoque na Central de Pedidos para classificá-lo.',
        variant: 'destructive',
      })
      return
    }
    const { error } = await supabase
      .from('produtos')
      .update({ categoria })
      .eq('id', item.produto_id)
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' })
      return
    }
    setItens((prev) =>
      prev.map((i) => (i.produto_id === item.produto_id ? { ...i, categoria } : i)),
    )
  }

  // ---------- agrupamento ----------
  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return itens
    const norm = (t: unknown) =>
      String(t ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
    return itens.filter((i) => norm(`${i.nome} ${i.marca ?? ''} ${i.categoria}`).includes(norm(q)))
  }, [itens, busca])

  const grupos = useMemo(() => {
    const ordemCat = new Map(categorias.map((c) => [c.nome, c.ordem]))
    const map = new Map<string, ItemCompra[]>()
    filtrados.forEach((i) => {
      const cat = i.categoria || SEM_CATEGORIA
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(i)
    })
    return Array.from(map.entries()).sort((a, b) => {
      const oa = ordemCat.get(a[0]) ?? (a[0] === SEM_CATEGORIA ? 9998 : 500)
      const ob = ordemCat.get(b[0]) ?? (b[0] === SEM_CATEGORIA ? 9998 : 500)
      return oa - ob || a[0].localeCompare(b[0])
    })
  }, [filtrados, categorias])

  const totalCriticos = itens.filter((i) => i.origem === 'critico').length
  const totalPedidos = itens.filter((i) => i.origem === 'pedido').length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="mr-2 size-5 animate-spin" /> Montando a lista…
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-10">
      {/* resumo */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border-2 border-red-500/30 bg-red-500/5 p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-red-700">
            Em estoque crítico
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-red-600">{totalCriticos}</p>
          <p className="text-[11px] text-muted-foreground">entra sozinho na lista</p>
        </div>
        <div className="rounded-xl border-2 border-amber-500/30 bg-amber-500/5 p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
            Direcionados em pedidos
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-amber-600">{totalPedidos}</p>
          <p className="text-[11px] text-muted-foreground">pedidos aguardando compra</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
            Total na lista
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">{itens.length}</p>
          <p className="text-[11px] text-muted-foreground">itens para comprar</p>
        </div>
      </div>

      {/* controles */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Input
            placeholder="Buscar item ou categoria…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="pl-9"
          />
          <ClipboardList className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
        </div>
        <Button variant="outline" onClick={loadItens} disabled={recalculando} className="shrink-0">
          {recalculando ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 size-4" />
          )}
          Atualizar lista
        </Button>
      </div>

      {/* itens por categoria */}
      {grupos.length === 0 ? (
        <div className="rounded-xl border border-border bg-card py-16 text-center">
          <Check className="mx-auto mb-3 size-12 text-emerald-500" />
          <p className="font-medium text-muted-foreground">
            {busca ? 'Nenhum item encontrado para esta busca.' : 'Nenhuma compra pendente.'}
          </p>
        </div>
      ) : (
        grupos.map(([cat, lista]) => (
          <div key={cat} className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-foreground">
                {cat}
                <Badge variant="secondary" className="tabular-nums">
                  {lista.length}
                </Badge>
              </h3>
              {cat === SEM_CATEGORIA && (
                <span className="text-[11px] font-medium text-amber-700">
                  classifique para organizar a compra
                </span>
              )}
            </div>
            <div className="divide-y divide-border">
              {lista.map((item, i) => (
                <div
                  key={`${item.produto_id ?? item.nome}-${i}`}
                  className="flex flex-col gap-3 p-3 hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13.5px] font-semibold text-foreground">
                        {item.nome}
                      </p>
                      {item.origem === 'critico' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
                          <AlertTriangle className="size-3" /> crítico
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          <ShoppingCart className="size-3" /> pedido
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      {item.marca ? `${item.marca} · ` : ''}
                      estoque {item.em_estoque} · mín. {item.minimo}
                      {item.solicitante ? ` · pedido de ${item.solicitante}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-md bg-muted px-2.5 py-1 text-[12px] font-bold tabular-nums text-foreground">
                      comprar {item.qtd_sugerida} un.
                    </span>
                    {/* classificar direto na lista */}
                    <select
                      value={item.categoria}
                      onChange={(e) => classificarItem(item, e.target.value)}
                      disabled={!item.produto_id}
                      className="h-8 max-w-[170px] rounded-md border border-border bg-card px-2 text-[11.5px] font-medium text-foreground disabled:opacity-50"
                    >
                      {categorias.map((c) => (
                        <option key={c.id} value={c.nome}>
                          {c.nome}
                        </option>
                      ))}
                      {!categorias.some((c) => c.nome === item.categoria) && (
                        <option value={item.categoria}>{item.categoria}</option>
                      )}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* gerenciar categorias */}
      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-foreground">
            Categorias de compra
          </h3>
          <p className="text-[11.5px] text-muted-foreground">
            Crie, renomeie ou remova. A categoria escolhida aqui fica gravada no produto.
          </p>
        </div>
        <div className="space-y-2 p-4">
          {categorias.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
            >
              {editando?.id === c.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <Input
                    value={nomeEdicao}
                    onChange={(e) => setNomeEdicao(e.target.value)}
                    className="h-8 max-w-xs"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-emerald-600"
                    onClick={renomearCategoria}
                    disabled={salvandoCat}
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    onClick={() => setEditando(null)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <span className="text-[13px] font-medium text-foreground">{c.nome}</span>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-muted-foreground hover:text-amber-600"
                      onClick={() => {
                        setEditando(c)
                        setNomeEdicao(c.nome)
                      }}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-muted-foreground hover:text-red-600"
                      onClick={() => removerCategoria(c)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}

          <div className="flex items-center gap-2 pt-1">
            <Input
              placeholder="Nova categoria…"
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && criarCategoria()}
              className="h-9 max-w-xs"
            />
            <Button
              size="sm"
              onClick={criarCategoria}
              disabled={salvandoCat || !novaCategoria.trim()}
            >
              <Plus className="mr-1.5 size-4" /> Adicionar
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
