import React, { useState, useEffect, useMemo } from 'react'
import { PageHeader } from '@/components/page-header'
import {
  Search,
  ScanLine,
  AlertTriangle,
  Edit,
  Eye,
  EyeOff,
  Package,
  PackageOpen,
  CircleDollarSign,
  TrendingUp,
  Boxes,
  Loader2,
  Trash2,
  ChevronDown,
  ChevronRight,
  Settings,
  Ban,
  RotateCcw,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  fetchProdutos,
  Produto,
  deleteProduto,
  inativarProduto,
  reativarProduto,
} from '@/services/produtos'
import { FornecedoresTab } from '@/components/estoque/FornecedoresTab'
import { ComprasTab } from '@/components/estoque/ComprasTab'
import { ConsumoTab } from '@/components/estoque/ConsumoTab'
import { ComprasFluxoTab } from '@/components/estoque/ComprasFluxoTab'
import { useToast } from '@/hooks/use-toast'
import { EntradaProdutoModal } from '@/components/estoque/EntradaProdutoModal'
import { SaidaProdutoModal } from '@/components/estoque/SaidaProdutoModal'
import { VisualizarProdutoModal } from '@/components/estoque/VisualizarProdutoModal'
import { EditarProdutoModal } from '@/components/estoque/EditarProdutoModal'
import { AjusteQuantidadeModal } from '@/components/estoque/AjusteQuantidadeModal'
import { EstoqueEmailsCard } from '@/components/estoque/EstoqueEmailsCard'
import { useAuth } from '@/hooks/use-auth'
import { TopImpactoModal } from '@/components/estoque/TopImpactoModal'
import { PackagePlus, PackageMinus, PackageCheck } from 'lucide-react'
import { useCache } from '@/hooks/use-cache'
import { supabase } from '@/lib/supabase/client'
import { SyncIndicator } from '@/components/ui/sync-indicator'
import { useSearchParams } from 'react-router-dom'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import '@/components/estoque/estoque-dark-header.css'
import { estaCritico, usaControlePorPrazo, rotuloCritico } from '@/lib/estoque-regras'
import { contemBusca } from '@/lib/busca'

export default function Estoque() {
  const { user, profile, isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '')
  const [barcode, setBarcode] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const [showCriticalOnly, setShowCriticalOnly] = useState(false)
  /** aba da prateleira: ativos (padrão) x inativados */
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const [produtoInativar, setProdutoInativar] = useState<Produto | null>(null)
  const [motivoInativacao, setMotivoInativacao] = useState('')
  const [isInativando, setIsInativando] = useState(false)

  /**
   * AÇÕES EM MASSA (Leandro, 03/12/2026)
   *
   * "tenho 20 itens para inativar pelo mesmo motivo... complicado fazer um a
   *  um. queria selecionar todos e ajustar de uma vez só. APENAS PARA ADMIN."
   *
   * Seleção por `id` (não por índice): sobrevive a busca, filtro, expandir
   * grupo e recarregar a lista. `selecionados` guarda só o que está marcado
   * ENTRE OS VISÍVEIS; ao trocar de aba (ativos ↔ inativados) a seleção é
   * limpa, porque inativar e reativar são ações opostas.
   */
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())
  const [confirmarMassa, setConfirmarMassa] = useState(false)
  const [motivoMassa, setMotivoMassa] = useState('')
  const [processandoMassa, setProcessandoMassa] = useState(false)

  const [produtos, setProdutos] = useState<Produto[]>([])
  const [loading, setLoading] = useState(true)
  const [modalEntradaOpen, setModalEntradaOpen] = useState(false)
  const [modalSaidaOpen, setModalSaidaOpen] = useState(false)
  const [modalAjusteOpen, setModalAjusteOpen] = useState(false)
  const [modalTopImpactoOpen, setModalTopImpactoOpen] = useState(false)
  const [produtoVisualizar, setProdutoVisualizar] = useState<Produto | null>(null)
  const [produtoEditar, setProdutoEditar] = useState<Produto | null>(null)
  const [produtoExcluir, setProdutoExcluir] = useState<Produto | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [canManage, setCanManage] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [canLaunch, setCanLaunch] = useState(false)
  const [canAjustar, setCanAjustar] = useState(false)
  const [activeTab, setActiveTab] = useState('produtos')
  const [camposDinamicos, setCamposDinamicos] = useState<
    Record<string, { tamanho: string; diametro: string }>
  >({})
  const { toast } = useToast()
  const { dataVersion, invalidateCache } = useCache()

  useEffect(() => {
    const checkPermission = async () => {
      const { data: gerenciar } = await supabase.rpc('has_permission', {
        permission_name: 'Gerenciar Estoque',
      })
      const { data: editar } = await supabase.rpc('has_permission', {
        permission_name: 'Editar Estoque',
      })
      const { data: lancar } = await supabase.rpc('has_permission', {
        permission_name: 'Lançar Estoque',
      })
      const { data: ajustar } = await supabase.rpc('has_permission', {
        permission_name: 'Ajustar Quantidade Estoque',
      })
      const isGerenciar = !!gerenciar
      setCanManage(isGerenciar)
      setCanEdit(isGerenciar || !!editar)
      setCanLaunch(isGerenciar || !!lancar)
      // ajuste de balanço é permissão própria: o administrador liga e desliga
      // por pessoa, sem dar "Gerenciar Estoque" inteiro.
      setCanAjustar(!!ajustar)
    }
    checkPermission()
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const loadData = async () => {
    setLoading(true)
    const { data, error } = await fetchProdutos()
    if (error) {
      toast({
        title: 'Erro ao carregar estoque',
        description: error.message,
        variant: 'destructive',
      })
    } else if (data) {
      setProdutos(data)

      const ids = data.map((p) => p.id)
      if (ids.length > 0) {
        const { data: campos } = await supabase
          .from('produto_campos_valores')
          .select(`
            produto_id,
            valor,
            campos_personalizados!inner(nome)
          `)
          .in('produto_id', ids)

        if (campos) {
          const map: Record<string, { tamanho: string; diametro: string }> = {}
          campos.forEach((c) => {
            const pid = c.produto_id
            const nomeCampo = (c.campos_personalizados as any)?.nome?.toLowerCase() || ''
            if (!map[pid]) map[pid] = { tamanho: '-', diametro: '-' }

            if (nomeCampo.includes('tamanho')) {
              map[pid].tamanho = c.valor || '-'
            } else if (
              nomeCampo.includes('diâmetro') ||
              nomeCampo.includes('diametro') ||
              nomeCampo === 'ø'
            ) {
              map[pid].diametro = c.valor || '-'
            }
          })
          setCamposDinamicos(map)
        }
      }
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [toast, dataVersion])

  useEffect(() => {
    const channel = supabase
      .channel('estoque-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'produtos' }, () =>
        invalidateCache(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'compras' }, () =>
        invalidateCache(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'compra_itens' }, () =>
        invalidateCache(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'entrada_produtos' }, () =>
        invalidateCache(),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'saida_produtos' }, () =>
        invalidateCache(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [invalidateCache])

  const handleDelete = async () => {
    if (!produtoExcluir) return

    setIsDeleting(true)
    const { error } = await deleteProduto(produtoExcluir.id)

    if (error) {
      const isFkError = error.message?.includes('foreign key constraint') || error.code === '23503'
      toast({
        title: 'Não é possível excluir',
        description: isFkError
          ? 'Este produto já possui movimentações (entradas/saídas/compras) e não pode ser excluído para preservar o histórico do sistema.'
          : error.message,
        variant: 'destructive',
      })
    } else {
      toast({
        title: 'Produto excluído',
        description: 'O produto foi removido com sucesso.',
      })
      invalidateCache()
    }

    setIsDeleting(false)
    setProdutoExcluir(null)
  }

  /**
   * INATIVAR (03/12/2026) — a saída para o item que já teve movimentação.
   *
   * O que o Leandro pediu: "igual quando eu demito um funcionário, ele fica
   * inativo". O item sai do estoque crítico e das listas do dia a dia, mas o
   * histórico de entradas/saídas/compras continua lá — nada de apagar lastro.
   */
  const handleInativar = async () => {
    if (!produtoInativar) return
    setIsInativando(true)
    const { error } = await inativarProduto(produtoInativar.id, motivoInativacao, user?.id)
    setIsInativando(false)

    if (error) {
      toast({
        title: 'Não foi possível inativar',
        description: error.message,
        variant: 'destructive',
      })
      return
    }

    toast({
      title: 'Produto inativado',
      description: `${produtoInativar.nome} saiu do estoque crítico. Você encontra na aba Inativados.`,
    })
    setProdutoInativar(null)
    setMotivoInativacao('')
    invalidateCache()
  }

  const handleReativar = async (p: Produto) => {
    const { error } = await reativarProduto(p.id)
    if (error) {
      toast({
        title: 'Não foi possível reativar',
        description: error.message,
        variant: 'destructive',
      })
      return
    }
    toast({ title: 'Produto reativado', description: `${p.nome} voltou para a lista de ativos.` })
    invalidateCache()
  }

  /* ---------------- SELEÇÃO EM MASSA ---------------- */

  /** todos os produtos visíveis na aba atual (para "marcar todos") */
  const idsVisiveis = useMemo(() => filteredData.map((p) => p.id), [filteredData])

  const todosVisiveisMarcados =
    idsVisiveis.length > 0 && idsVisiveis.every((id) => selecionados.has(id))

  const alternarSelecao = (id: string) => {
    setSelecionados((prev) => {
      const novo = new Set(prev)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })
  }

  /** marcar/desmarcar todos os que estão na tela AGORA (respeita busca e filtro) */
  const alternarTodos = () => {
    setSelecionados((prev) => {
      const novo = new Set(prev)
      if (todosVisiveisMarcados) idsVisiveis.forEach((id) => novo.delete(id))
      else idsVisiveis.forEach((id) => novo.add(id))
      return novo
    })
  }

  /** marca todas as variações de um grupo (a linha "pai" do nome) */
  const alternarGrupo = (ids: string[]) => {
    setSelecionados((prev) => {
      const novo = new Set(prev)
      const todos = ids.every((id) => novo.has(id))
      if (todos) ids.forEach((id) => novo.delete(id))
      else ids.forEach((id) => novo.add(id))
      return novo
    })
  }

  const limparSelecao = () => setSelecionados(new Set())

  /**
   * Executa inativar (ou reativar) em TODOS os selecionados.
   *
   * Em lote para não fazer 20 requisições: `in` com a lista de ids. Confere o
   * erro de cada chamada — o Supabase devolve `{ error }` em vez de lançar, e
   * sem essa checagem a tela diria "pronto" com o banco intacto.
   */
  const executarMassa = async () => {
    const ids = [...selecionados]
    if (ids.length === 0) return
    setProcessandoMassa(true)

    try {
      let error: any = null
      if (mostrarInativos) {
        // reativar em lote
        const r = await supabase
          .from('produtos')
          .update({
            ativo: true,
            inativado_em: null,
            inativado_por: null,
            motivo_inativacao: null,
          })
          .in('id', ids)
        error = r.error
      } else {
        const r = await supabase
          .from('produtos')
          .update({
            ativo: false,
            inativado_em: new Date().toISOString(),
            inativado_por: user?.id ?? null,
            motivo_inativacao: motivoMassa.trim() || null,
          })
          .in('id', ids)
        error = r.error
      }

      if (error) {
        toast({
          title: 'Não foi possível concluir',
          description: error.message,
          variant: 'destructive',
        })
        return
      }

      toast({
        title: mostrarInativos
          ? `${ids.length} produto(s) reativado(s)`
          : `${ids.length} produto(s) inativado(s)`,
        description: mostrarInativos
          ? 'Voltaram para a lista de ativos.'
          : 'Saíram do estoque crítico. Estão na aba Inativados.',
      })
      limparSelecao()
      setConfirmarMassa(false)
      setMotivoMassa('')
      invalidateCache()
    } finally {
      setProcessandoMassa(false)
    }
  }

  const produtosDashboard = useMemo(() => {
    return produtos.map((p) => {
      const finalizedPurchases =
        p.compra_itens?.filter((ci) => ci.compras?.status === 'Finalizada') || []
      finalizedPurchases.sort(
        (a, b) =>
          new Date(b.compras?.data || 0).getTime() - new Date(a.compras?.data || 0).getTime(),
      )

      const latestCusto =
        finalizedPurchases.length > 0 ? finalizedPurchases[0].valor_unitario : p.custo_unitario
      return { ...p, custo_unitario: latestCusto }
    })
  }, [produtos])

  const { capitalInvestido, unidadesTotais, maiorCapital, maiorVolume } = useMemo(() => {
    let cap = 0
    let uni = 0
    const espCap: Record<string, number> = {}
    const espVol: Record<string, number> = {}

    produtosDashboard.forEach((p) => {
      const valor = p.custo_unitario * p.quantidade_estoque
      cap += valor
      uni += p.quantidade_estoque

      const especialidade = p.especialidades?.nome || 'Não Classificado'
      espCap[especialidade] = (espCap[especialidade] || 0) + valor
      espVol[especialidade] = (espVol[especialidade] || 0) + p.quantidade_estoque
    })

    const mCap = Object.entries(espCap).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0]
    const mVol = Object.entries(espVol).sort((a, b) => b[1] - a[1])[0] || ['N/A', 0]

    return {
      capitalInvestido: cap,
      unidadesTotais: uni,
      maiorCapital: mCap,
      maiorVolume: mVol,
    }
  }, [produtosDashboard])

  /** separa as duas prateleiras uma única vez */
  const produtosAtivos = useMemo(
    () => produtosDashboard.filter((p) => p.ativo !== false),
    [produtosDashboard],
  )
  const produtosInativos = useMemo(
    () => produtosDashboard.filter((p) => p.ativo === false),
    [produtosDashboard],
  )

  const filteredData = useMemo(() => {
    // a aba manda: ativos ou inativados
    const base = mostrarInativos ? produtosInativos : produtosAtivos
    return base.filter((item) => {
      const tamanho = camposDinamicos[item.id]?.tamanho || ''
      const diametro = camposDinamicos[item.id]?.diametro || ''

      // busca sem acento: "algodao" acha "ALGODÃO", "ácido" acha "ACIDO"
      const matchesSearch =
        searchTerm === '' ||
        contemBusca([item.nome, item.marca, item.variacao, tamanho, diametro].join(' '), searchTerm)

      const isCritico = estaCritico(item)
      const matchesStatus = showCriticalOnly && searchTerm === '' ? isCritico : true

      return matchesSearch && matchesStatus
    })
  }, [
    produtosAtivos,
    produtosInativos,
    mostrarInativos,
    searchTerm,
    showCriticalOnly,
    camposDinamicos,
  ])

  const groupedData = useMemo(() => {
    const groups: Record<string, Produto[]> = {}
    filteredData.forEach((p) => {
      const normalizedNome = p.nome ? p.nome.trim().toUpperCase() : 'SEM NOME'
      if (!groups[normalizedNome]) {
        groups[normalizedNome] = []
      }
      groups[normalizedNome].push(p)
    })

    return Object.entries(groups)
      .map(([nome, items]) => {
        const sortedItems = [...items].sort((a, b) => {
          const parseNumeric = (val: string | undefined) => {
            if (!val || val === '-') return 0
            const match = val.replace(',', '.').match(/-?\d+(\.\d+)?/)
            return match ? parseFloat(match[0]) : 0
          }

          const diamA = parseNumeric(camposDinamicos[a.id]?.diametro)
          const diamB = parseNumeric(camposDinamicos[b.id]?.diametro)

          if (diamA !== diamB) {
            return diamA - diamB
          }

          const tamA = parseNumeric(camposDinamicos[a.id]?.tamanho)
          const tamB = parseNumeric(camposDinamicos[b.id]?.tamanho)

          return tamA - tamB
        })

        const quantidadeTotal = items.reduce((acc, item) => acc + item.quantidade_estoque, 0)
        const isCritico = items.some((item) => estaCritico(item))
        return {
          nome,
          items: sortedItems,
          quantidadeTotal,
          isCritico,
        }
      })
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }, [filteredData, camposDinamicos])

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  const toggleGroup = (nome: string) => {
    const newSet = new Set(expandedGroups)
    if (newSet.has(nome)) {
      newSet.delete(nome)
    } else {
      newSet.add(nome)
    }
    setExpandedGroups(newSet)
  }

  return (
    <div className="space-y-6 animate-fade-in-up pb-8">
      <PageHeader
        title="Gestão de estoque"
        description="Materiais, insumos e movimentações da clínica."
        icon={Package}
        actions={
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <div className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-muted-foreground lg:flex">
              <span className="tabular text-[11.5px] font-semibold">
                {format(currentTime, 'HH:mm:ss')}
              </span>
            </div>
            <SyncIndicator isSyncing={loading} />
            {canLaunch && activeTab === 'produtos' && (
              <>
                <Button onClick={() => setModalEntradaOpen(true)}>
                  <PackagePlus className="size-4" />
                  Entrada
                </Button>
                <Button variant="outline" onClick={() => setModalSaidaOpen(true)}>
                  <PackageMinus className="size-4" />
                  Saída
                </Button>
              </>
            )}
            {/*
              Ajuste de balanço é INDEPENDENTE de entradas e saídas: quem recebe
              só esta permissão precisa ver o botão. Antes ele estava dentro do
              bloco de "Lançar Estoque" e ficava invisível para quem tinha
              apenas a permissão de ajuste — anulava a própria permissão.
            */}
            {canAjustar && activeTab === 'produtos' && (
              <Button
                variant="outline"
                onClick={() => setModalAjusteOpen(true)}
                className="gap-1.5 border-amber-500/60 bg-amber-50 text-amber-800 hover:bg-amber-100"
                title="Corrigir a quantidade atual (balanço), sem passar por Entrada ou Saída — requer a permissão “Ajustar quantidade em estoque”"
              >
                <PackageCheck className="size-4" />
                Ajustar quantidade
              </Button>
            )}
          </div>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="flex flex-wrap max-w-fit justify-start">
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="consumo">Consumo</TabsTrigger>
          {canManage && (
            <>
              <TabsTrigger value="fornecedores">Fornecedores</TabsTrigger>
              <TabsTrigger value="compras">Compras</TabsTrigger>
              <TabsTrigger value="fluxo-compras">Fluxo de compras</TabsTrigger>
              <TabsTrigger value="configuracoes" className="gap-1.5">
                <Settings className="size-3.5" /> Configurações
              </TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="consumo" className="mt-0 border-none p-0 outline-none">
          <ConsumoTab />
        </TabsContent>

        <TabsContent value="produtos" className="space-y-6 mt-0 border-none p-0 outline-none">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-bold text-slate-600 uppercase">
                  Capital Investido
                </CardTitle>
                <CircleDollarSign className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-slate-900">
                      R$ {capitalInvestido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 font-medium">Total em insumos</p>
                  </>
                )}
              </CardContent>
            </Card>
            <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-bold text-slate-600 uppercase">
                  Unidades em Estoque Total
                </CardTitle>
                <Package className="h-4 w-4 text-slate-900" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-slate-900">
                      {unidadesTotais.toLocaleString('pt-BR')}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      Total de itens armazenados
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
            <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-bold text-slate-600 uppercase text-ellipsis overflow-hidden whitespace-nowrap">
                  Esp. com Maior Capital
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
                ) : (
                  <>
                    <div className="text-xl font-bold text-slate-900">{maiorCapital[0]}</div>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      R${' '}
                      {(maiorCapital[1] as number).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}{' '}
                      investidos
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
            <Card className="border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-bold text-slate-600 uppercase text-ellipsis overflow-hidden whitespace-nowrap">
                  Esp. com Maior Volume
                </CardTitle>
                <Boxes className="h-4 w-4 text-slate-900" />
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
                ) : (
                  <>
                    <div className="text-xl font-bold text-slate-900">{maiorVolume[0]}</div>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      {(maiorVolume[1] as number).toLocaleString('pt-BR')} unidades disponíveis
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200 shadow-sm bg-white">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
                <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto flex-1">
                  <div className="space-y-1 w-full md:max-w-xs">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Leitor de Código de Barras
                    </label>
                    <div className="relative">
                      <ScanLine className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Escanear código..."
                        className="pl-9 border-slate-300 focus-visible:ring-slate-900"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1 w-full md:max-w-md">
                    <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      Busca de Produtos
                    </label>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        type="text"
                        placeholder="Buscar por nome, marca, variação..."
                        className="pl-9 border-slate-300 focus-visible:ring-slate-900"
                        value={searchTerm}
                        onChange={(e) => {
                          const val = e.target.value
                          setSearchTerm(val)
                          if (val) {
                            searchParams.set('q', val)
                          } else {
                            searchParams.delete('q')
                          }
                          setSearchParams(searchParams, { replace: true })
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto mt-4 md:mt-0">
                  <Button
                    onClick={() => setModalTopImpactoOpen(true)}
                    variant="outline"
                    className="font-bold tracking-wide transition-all w-full sm:w-auto border-amber-500 text-amber-600 hover:bg-amber-50 hover:text-amber-700"
                  >
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Top 10 Impacto
                  </Button>
                  <Button
                    onClick={() => setShowCriticalOnly(!showCriticalOnly)}
                    className={`font-bold tracking-wide transition-all w-full sm:w-auto ${
                      showCriticalOnly
                        ? 'bg-amber-600 hover:bg-amber-700 text-white ring-2 ring-amber-500 ring-offset-2'
                        : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                    }`}
                  >
                    <AlertTriangle className="mr-2 h-4 w-4" />
                    {showCriticalOnly ? 'Mostrar Todos' : 'Estoque Crítico'}
                  </Button>
                </div>
              </div>

              {/* ATIVOS x INATIVADOS (Leandro, 03/12/2026)
                  Produto descontinuado não pode ser excluído quando já teve
                  movimentação, mas precisa sair do estoque crítico. Esta é a
                  "prateleira dos inativos", como o funcionário demitido. */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarInativos(false)
                      // inativar e reativar são ações opostas: a seleção não passa de uma aba para a outra
                      setSelecionados(new Set())
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                      !mostrarInativos
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Produtos ativos
                    <span className="ml-1.5 rounded bg-slate-200 px-1 text-[10px] tabular-nums text-slate-600">
                      {produtosAtivos.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarInativos(true)
                      setSelecionados(new Set())
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                      mostrarInativos
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Inativados
                    <span className="ml-1.5 rounded bg-slate-200 px-1 text-[10px] tabular-nums text-slate-600">
                      {produtosInativos.length}
                    </span>
                  </button>
                </div>

                {mostrarInativos && (
                  <p className="text-[11.5px] text-muted-foreground">
                    Itens descontinuados. Não entram no estoque crítico nem no fluxo de compras — o
                    histórico de movimentações continua preservado.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* BARRA DE AÇÕES EM MASSA — só aparece com algo marcado (admin).
              Fica grudada no rodapé da tela para não sumir ao rolar: com 20
              itens marcados, o botão tem de estar sempre à mão. */}
          {isAdmin && selecionados.size > 0 && (
            <div className="sticky bottom-0 z-20 mb-2 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-slate-900 px-4 py-3 shadow-lg">
              <span className="text-sm font-bold text-white">
                {selecionados.size} selecionado{selecionados.size > 1 ? 's' : ''}
              </span>
              <button
                type="button"
                onClick={limparSelecao}
                className="text-xs font-semibold text-slate-300 underline-offset-2 hover:text-white hover:underline"
              >
                Limpar seleção
              </button>

              {!mostrarInativos && (
                <input
                  value={motivoMassa}
                  onChange={(e) => setMotivoMassa(e.target.value)}
                  placeholder="Motivo (aplicado a todos)"
                  className="h-8 min-w-[220px] flex-1 rounded-md border border-slate-700 bg-slate-800 px-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                />
              )}

              <Button
                onClick={() => setConfirmarMassa(true)}
                disabled={processandoMassa}
                className={
                  mostrarInativos
                    ? 'gap-2 bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'gap-2 bg-orange-500 text-white hover:bg-orange-600'
                }
              >
                {processandoMassa ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mostrarInativos ? (
                  <RotateCcw className="h-4 w-4" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                {mostrarInativos ? 'Reativar' : 'Inativar'} {selecionados.size}
              </Button>
            </div>
          )}

          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="estoque-thead-navy bg-slate-900">
                  <TableRow className="hover:bg-slate-900 border-slate-800">
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap">
                      Produtos/Detalhes
                    </TableHead>
                    {isAdmin && (
                      <TableHead className="w-10 pl-3">
                        <input
                          type="checkbox"
                          checked={todosVisiveisMarcados}
                          onChange={alternarTodos}
                          title={
                            todosVisiveisMarcados
                              ? 'Desmarcar todos os visíveis'
                              : `Marcar todos os ${idsVisiveis.length} visíveis`
                          }
                          className="h-4 w-4 cursor-pointer accent-amber-500"
                        />
                      </TableHead>
                    )}
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap">
                      Diâmetro
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap">
                      Tamanho
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap text-right">
                      Estoque
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap text-right">
                      Custo
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap">
                      Sala
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap text-center">
                      Validade
                    </TableHead>
                    <TableHead className="font-bold text-slate-50 uppercase tracking-wider text-xs whitespace-nowrap text-center">
                      Ações
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell
                        colSpan={isAdmin ? 9 : 8}
                        className="text-center py-12 text-slate-500"
                      >
                        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
                        <p>Carregando produtos...</p>
                      </TableCell>
                    </TableRow>
                  ) : groupedData.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={isAdmin ? 9 : 8}
                        className="text-center py-8 text-slate-500"
                      >
                        Nenhum produto encontrado.
                      </TableCell>
                    </TableRow>
                  ) : (
                    groupedData.map((group) => {
                      const isExpanded = expandedGroups.has(group.nome) || searchTerm.trim() !== ''
                      return (
                        <React.Fragment key={group.nome}>
                          <TableRow
                            className="hover:bg-slate-50 border-slate-100 transition-colors cursor-pointer bg-slate-50/50"
                            onClick={() => toggleGroup(group.nome)}
                          >
                            {isAdmin && (
                              <TableCell className="w-10 pl-3" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={group.items.every((it) => selecionados.has(it.id))}
                                  ref={(el) => {
                                    // meio-marcado: só parte das variações do grupo
                                    if (el) {
                                      const marcadas = group.items.filter((it) =>
                                        selecionados.has(it.id),
                                      ).length
                                      el.indeterminate =
                                        marcadas > 0 && marcadas < group.items.length
                                    }
                                  }}
                                  onChange={() => alternarGrupo(group.items.map((it) => it.id))}
                                  title={`Selecionar as ${group.items.length} variação(ões) de ${group.nome}`}
                                  className="h-4 w-4 cursor-pointer accent-amber-500"
                                />
                              </TableCell>
                            )}
                            <TableCell className="font-bold text-slate-900">
                              <div className="flex items-center gap-2">
                                {isExpanded ? (
                                  <ChevronDown className="h-4 w-4 text-slate-500" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-slate-500" />
                                )}
                                {group.nome}
                              </div>
                            </TableCell>
                            <TableCell className="text-slate-500 text-sm">
                              {group.items.length} variação(ões)
                            </TableCell>
                            <TableCell className="text-slate-400 text-sm">-</TableCell>
                            <TableCell className="text-right">
                              <div className="flex flex-col items-end">
                                <span
                                  className={`font-bold text-lg ${group.isCritico ? 'text-red-600' : 'text-slate-900'}`}
                                >
                                  {group.quantidadeTotal}
                                </span>
                                {group.isCritico && (
                                  <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider bg-red-100 px-1 rounded mt-1">
                                    Alerta
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-slate-400 text-right">-</TableCell>
                            <TableCell className="text-slate-400 text-sm">-</TableCell>
                            <TableCell className="text-slate-400 text-center">-</TableCell>
                            <TableCell className="text-center text-slate-400">-</TableCell>
                          </TableRow>
                          {isExpanded &&
                            group.items.map((item) => {
                              const hasPrazo = usaControlePorPrazo(item)
                              const isCritico = estaCritico(item)
                              const isCriticoPorPrazo = hasPrazo && isCritico
                              return (
                                <TableRow
                                  key={item.id}
                                  className={`hover:bg-slate-50 border-slate-100 transition-colors ${
                                    selecionados.has(item.id) ? 'bg-amber-50/60' : 'bg-white'
                                  }`}
                                >
                                  {isAdmin && (
                                    <TableCell
                                      className="w-10 pl-3"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={selecionados.has(item.id)}
                                        onChange={() => alternarSelecao(item.id)}
                                        title={`Selecionar ${item.nome} ${item.marca ?? ''}`}
                                        className="h-4 w-4 cursor-pointer accent-amber-500"
                                      />
                                    </TableCell>
                                  )}
                                  <TableCell className="pl-8">
                                    <div className="flex flex-col border-l-2 border-slate-200 pl-3">
                                      <span className="font-medium text-slate-700">
                                        {item.marca || 'Sem marca'}
                                      </span>
                                      {item.variacao && (
                                        <span className="text-xs text-slate-500">
                                          {item.variacao}
                                        </span>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-slate-600 text-sm font-medium">
                                    {camposDinamicos[item.id]?.diametro || '-'}
                                  </TableCell>
                                  <TableCell className="text-slate-600 text-sm font-medium">
                                    {camposDinamicos[item.id]?.tamanho || '-'}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex flex-col items-end">
                                      <span
                                        className={`font-bold ${isCritico ? 'text-red-600' : 'text-slate-900'}`}
                                      >
                                        {item.quantidade_estoque}
                                      </span>
                                      {isCritico && (
                                        <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider bg-red-100 px-1 rounded mt-1">
                                          {isCriticoPorPrazo ? 'Prazo' : 'Mínimo'}
                                        </span>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right font-medium text-slate-900">
                                    R${' '}
                                    {item.custo_unitario.toLocaleString('pt-BR', {
                                      minimumFractionDigits: 2,
                                    })}
                                  </TableCell>
                                  <TableCell className="text-slate-600 text-sm">
                                    {item.salas?.nome || item.sala || '-'}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    {item.validade ? (
                                      <Badge
                                        variant="outline"
                                        className="font-mono text-xs border-slate-200 text-slate-600"
                                      >
                                        {format(parseISO(item.validade), 'dd/MM/yyyy')}
                                      </Badge>
                                    ) : (
                                      '-'
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center justify-center gap-2">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setProdutoVisualizar(item)}
                                        className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-200"
                                      >
                                        <Eye className="h-4 w-4" />
                                        <span className="sr-only">Visualizar</span>
                                      </Button>
                                      {canEdit && (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setProdutoEditar(item)}
                                          className="h-8 w-8 text-slate-500 hover:text-amber-600 hover:bg-amber-100"
                                        >
                                          <Edit className="h-4 w-4" />
                                          <span className="sr-only">Editar</span>
                                        </Button>
                                      )}
                                      {canManage && !mostrarInativos && (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => {
                                            setProdutoInativar(item)
                                            setMotivoInativacao('')
                                          }}
                                          title="Inativar: some do estoque crítico e das listas, mantém o histórico"
                                          className="h-8 w-8 text-slate-500 hover:text-orange-600 hover:bg-orange-100"
                                        >
                                          <Ban className="h-4 w-4" />
                                          <span className="sr-only">Inativar</span>
                                        </Button>
                                      )}
                                      {canManage && mostrarInativos && (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => handleReativar(item)}
                                          title="Reativar: volta para a lista de ativos"
                                          className="h-8 w-8 text-slate-500 hover:text-emerald-600 hover:bg-emerald-100"
                                        >
                                          <RotateCcw className="h-4 w-4" />
                                          <span className="sr-only">Reativar</span>
                                        </Button>
                                      )}
                                      {canManage && !mostrarInativos && (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setProdutoExcluir(item)}
                                          title="Excluir de vez (só para item sem movimentação)"
                                          className="h-8 w-8 text-slate-500 hover:text-red-600 hover:bg-red-100"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                          <span className="sr-only">Excluir</span>
                                        </Button>
                                      )}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                        </React.Fragment>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
          <EntradaProdutoModal
            open={modalEntradaOpen}
            onOpenChange={setModalEntradaOpen}
            produtos={produtos}
            onSuccess={invalidateCache}
          />
          <SaidaProdutoModal
            open={modalSaidaOpen}
            onOpenChange={setModalSaidaOpen}
            produtos={produtos}
            onSuccess={invalidateCache}
            camposDinamicos={camposDinamicos}
          />
          <AjusteQuantidadeModal
            open={modalAjusteOpen}
            onOpenChange={setModalAjusteOpen}
            produtos={produtos}
            onSuccess={invalidateCache}
          />
          <VisualizarProdutoModal
            open={!!produtoVisualizar}
            onOpenChange={(open) => !open && setProdutoVisualizar(null)}
            produto={produtoVisualizar}
          />
          <EditarProdutoModal
            open={!!produtoEditar}
            onOpenChange={(open) => !open && setProdutoEditar(null)}
            produto={produtoEditar}
            onSuccess={invalidateCache}
          />
          <TopImpactoModal
            open={modalTopImpactoOpen}
            onOpenChange={setModalTopImpactoOpen}
            produtos={produtosDashboard}
          />
          {/* CONFIRMAÇÃO DA AÇÃO EM MASSA — diz o número exato e o motivo
              antes de mexer em vários itens de uma vez. */}
          <AlertDialog
            open={confirmarMassa}
            onOpenChange={(open) => !open && !processandoMassa && setConfirmarMassa(false)}
          >
            <AlertDialogContent className="sm:max-w-[460px]">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  {mostrarInativos ? (
                    <RotateCcw className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <Ban className="h-5 w-5 text-orange-600" />
                  )}
                  {mostrarInativos ? 'Reativar' : 'Inativar'} {selecionados.size} produto
                  {selecionados.size > 1 ? 's' : ''}
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-3">
                    <p>
                      {mostrarInativos
                        ? 'Os itens voltam para a lista de ativos e passam a contar no estoque crítico novamente.'
                        : 'Os itens saem das listas do estoque e do estoque crítico. O histórico de entradas, saídas e compras continua guardado, e você pode reativar depois na aba Inativados.'}
                    </p>
                    {!mostrarInativos && (
                      <div className="rounded-md bg-slate-50 p-2 text-[11.5px]">
                        <span className="font-bold uppercase tracking-wide text-slate-500">
                          Motivo
                        </span>
                        <p className="text-slate-800">
                          {motivoMassa.trim() || '— (não informado)'}
                        </p>
                      </div>
                    )}
                    <div className="max-h-32 overflow-y-auto rounded-md border border-slate-200 p-2">
                      <ul className="space-y-0.5 text-[11.5px] text-slate-700">
                        {[...selecionados].slice(0, 40).map((id) => {
                          const p = produtos.find((x) => x.id === id)
                          return (
                            <li key={id} className="truncate">
                              • {p?.nome}
                              {p?.marca ? ` — ${p.marca}` : ''}
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={processandoMassa}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => {
                    e.preventDefault()
                    executarMassa()
                  }}
                  disabled={processandoMassa}
                  className={
                    mostrarInativos
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-600'
                      : 'bg-orange-600 text-white hover:bg-orange-700 focus:ring-orange-600'
                  }
                >
                  {processandoMassa ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : mostrarInativos ? (
                    <RotateCcw className="h-4 w-4 mr-2" />
                  ) : (
                    <Ban className="h-4 w-4 mr-2" />
                  )}
                  Confirmar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* INATIVAR — o caminho normal para item descontinuado.
              Fica separado do Excluir: excluir é para item que nunca teve uso
              (apaga mesmo); inativar preserva todo o histórico. */}
          <AlertDialog
            open={!!produtoInativar}
            onOpenChange={(open) => !open && !isInativando && setProdutoInativar(null)}
          >
            <AlertDialogContent className="sm:max-w-[460px]">
              <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                  <Ban className="h-5 w-5 text-orange-600" />
                  Inativar produto
                </AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-3">
                    <p>
                      <strong className="text-slate-900">{produtoInativar?.nome}</strong> sai das
                      listas do estoque e do estoque crítico. O histórico de entradas, saídas e
                      compras continua guardado, e você pode reativar quando quiser.
                    </p>
                    <div className="space-y-1">
                      <label
                        htmlFor="motivo-inativacao"
                        className="text-[11px] font-bold uppercase tracking-wide text-slate-600"
                      >
                        Motivo (opcional)
                      </label>
                      <Input
                        id="motivo-inativacao"
                        value={motivoInativacao}
                        onChange={(e) => setMotivoInativacao(e.target.value)}
                        placeholder="Ex.: mudei de marca, técnica descontinuada…"
                        className="h-9"
                      />
                    </div>
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isInativando}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => {
                    e.preventDefault()
                    handleInativar()
                  }}
                  disabled={isInativando}
                  className="bg-orange-600 hover:bg-orange-700 text-white focus:ring-orange-600"
                >
                  {isInativando ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Ban className="h-4 w-4 mr-2" />
                  )}
                  Inativar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog
            open={!!produtoExcluir}
            onOpenChange={(open) => !open && !isDeleting && setProdutoExcluir(null)}
          >
            <AlertDialogContent className="sm:max-w-[425px]">
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir Produto</AlertDialogTitle>
                <AlertDialogDescription>
                  Tem certeza que deseja excluir o produto{' '}
                  <strong className="text-slate-900">{produtoExcluir?.nome}</strong>? Esta ação
                  removerá o item permanentemente e não poderá ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(e) => {
                    e.preventDefault()
                    handleDelete()
                  }}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700 text-white focus:ring-red-600"
                >
                  {isDeleting ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-2" />
                  )}
                  Excluir
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </TabsContent>

        {/* Destinatários dos e-mails do estoque — mesma mecânica de Pedidos */}
        {canManage && (
          <TabsContent value="fornecedores" className="mt-0 border-none p-0 outline-none">
            <FornecedoresTab />
          </TabsContent>
        )}

        {canManage && (
          <TabsContent value="configuracoes" className="mt-0 border-none p-0 outline-none">
            <div className="max-w-3xl">
              <EstoqueEmailsCard />
            </div>
          </TabsContent>
        )}

        {canManage && (
          <TabsContent value="compras" className="mt-0 border-none p-0 outline-none">
            <ComprasTab />
          </TabsContent>
        )}

        {canManage && (
          <TabsContent value="fluxo-compras" className="mt-0 border-none p-0 outline-none">
            <ComprasFluxoTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
