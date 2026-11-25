import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  startOfDay,
  endOfDay,
  subDays,
  startOfMonth,
  endOfMonth,
  format,
  subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PageHeader } from '@/components/page-header'
import { Landmark } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { supabase } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/use-toast'
import { VendasFiltros } from './components/VendasFiltros'
import { VendasTabela } from './components/VendasTabela'
import { VendasModal } from './components/VendasModal'
import { VendasRankingDentistas } from './components/VendasRankingDentistas'
import { VendasConcretizadasLista } from './components/VendasConcretizadasLista'
import { DetalhesVendaTab } from './components/DetalhesVendaTab'
import { Avaliacao, VendasFiltersState } from './types'
import { useAuth } from '@/hooks/use-auth'

import { VendasResumoDash } from './components/VendasResumoDash'
import { VendasCabecalhoDash } from './components/VendasCabecalhoDash'
import { VendasDuplicidades } from './components/VendasDuplicidades'
import { AtualizarClinicorp } from './components/AtualizarClinicorp'

export default function Vendas() {
  const { toast } = useToast()
  const { profile, hasPermission } = useAuth()
  const canEdit = hasPermission('Acessar Gestão de Vendas')
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([])
  const [loading, setLoading] = useState(true)
  const [dentistas, setDentistas] = useState<any[]>([])
  const [crcs, setCrcs] = useState<any[]>([])

  const [filters, setFilters] = useState<VendasFiltersState>({
    periodo: 'mes_atual',
    dataInicio: '',
    dataFim: '',
    status: 'todos',
    temperatura: 'todas',
    dentista: 'todos',
    crc: 'todos',
    tratamento: 'todos',
    valorRange: [0, 100000],
    search: '',
  })

  const [debouncedValorRange, setDebouncedValorRange] = useState(filters.valorRange)
  const [page, setPage] = useState(1)
  const itemsPerPage = 10
  const [totalCount, setTotalCount] = useState(0)
  const [sortColumn, setSortColumn] = useState('data_avaliacao')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValorRange(filters.valorRange), 500)
    return () => clearTimeout(handler)
  }, [filters.valorRange])

  useEffect(() => {
    Promise.all([
      supabase.from('dentistas_avaliadores').select('id, nome').eq('status', 'ativo'),
      supabase.from('crc_comercial').select('id, nome').eq('status', 'ativo'),
    ]).then(([d, c]) => {
      if (d.data) setDentistas(d.data)
      if (c.data) setCrcs(c.data)
    })
  }, [])

  const fetchAvaliacoes = useCallback(async () => {
    setLoading(true)
    try {
      let query = supabase.from('avaliacoes').select(
        `
        id, paciente_id, data_avaliacao, data_fechamento, valor_orcamento, status, temperatura_lead, 
        proxima_data_contato, tipo_tratamento, valor_entrada, dentista_avaliador_id, crc_comercial_id, 
        origem_id, destino_fiscal,
        pacientes!inner (id, nome), dentistas_avaliadores (id, nome), crc_comercial (id, nome),
        orcamentos (valor)
      `,
        { count: 'exact' },
      )

      // busca sem acento: compara com a coluna normalizada pacientes.nome_busca
      if (filters.search) {
        const normalizado = filters.search
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
        query = query.like('pacientes.nome_busca', `%${normalizado}%`)
      }
      if (filters.status !== 'todos') {
        query = query.eq('status', filters.status)
      } else {
        query = query
          .neq('status', 'venda_concretizada')
          .neq('status', 'venda-fechada')
          .neq('status', 'Fechada em Comercial')
          .neq('status', 'Fechada em Avaliação')
          .neq('status', 'perdido')
          .neq('status', 'cancelado')
          .neq('status', 'erro')
          .neq('status', 'rascunho')
      }

      if (filters.temperatura !== 'todas') query = query.eq('temperatura_lead', filters.temperatura)
      if (filters.dentista !== 'todos') query = query.eq('dentista_avaliador_id', filters.dentista)
      if (filters.crc !== 'todos') query = query.eq('crc_comercial_id', filters.crc)
      if (filters.tratamento !== 'todos') query = query.eq('tipo_tratamento', filters.tratamento)

      let sd: Date | undefined
      let ed: Date | undefined
      const today = new Date()

      switch (filters.periodo) {
        case 'hoje':
          sd = startOfDay(today)
          ed = endOfDay(today)
          break
        case 'ontem':
          sd = startOfDay(subDays(today, 1))
          ed = endOfDay(subDays(today, 1))
          break
        case 'ultimos_7':
          sd = startOfDay(subDays(today, 7))
          ed = endOfDay(today)
          break
        case 'ultimos_15':
          sd = startOfDay(subDays(today, 15))
          ed = endOfDay(today)
          break
        case 'mes_atual':
          sd = startOfMonth(today)
          ed = endOfMonth(today)
          break
        case 'personalizado':
          if (filters.dataInicio) {
            const [y, m, d] = filters.dataInicio.split('-').map(Number)
            sd = startOfDay(new Date(y, m - 1, d))
          }
          if (filters.dataFim) {
            const [y, m, d] = filters.dataFim.split('-').map(Number)
            ed = endOfDay(new Date(y, m - 1, d))
          }
          break
        default:
          if (filters.periodo && filters.periodo.match(/^\d{4}-\d{2}$/)) {
            const [y, m] = filters.periodo.split('-').map(Number)
            const parsedDate = new Date(y, m - 1, 1)
            sd = startOfMonth(parsedDate)
            ed = endOfMonth(parsedDate)
          }
          break
      }

      // BUSCA GLOBAL POR PACIENTE: quando há nome digitado, o período deixa de
      // limitar o resultado. Sem isso, achar "em que mês o Ramon foi avaliado"
      // exigia trocar o filtro mês a mês. O período continua valendo para tudo
      // que não é busca por nome.
      const buscandoNome = filters.search.trim().length >= 2
      if (!buscandoNome) {
        if (sd) query = query.gte('data_avaliacao', format(sd, 'yyyy-MM-dd'))
        if (ed) query = query.lte('data_avaliacao', format(ed, 'yyyy-MM-dd'))
      }

      if (debouncedValorRange[0] > 0 || debouncedValorRange[1] < 100000) {
        query = query
          .gte('valor_orcamento', debouncedValorRange[0])
          .lte('valor_orcamento', debouncedValorRange[1])
      }

      const from = (page - 1) * itemsPerPage
      const to = from + itemsPerPage - 1
      query = query.range(from, to)

      if (sortColumn && sortColumn !== 'pacientes.nome') {
        query = query.order(sortColumn, { ascending: sortDirection === 'asc' })
      }

      const { data, error, count } = await query
      if (error) throw error

      setAvaliacoes(data as any)
      setTotalCount(count || 0)
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [filters, debouncedValorRange, page, sortColumn, sortDirection, itemsPerPage, toast])

  useEffect(() => {
    fetchAvaliacoes()

    const channel = supabase
      .channel(`vendas-page-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'avaliacoes' }, () => {
        fetchAvaliacoes()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendas_confirmadas' }, () => {
        fetchAvaliacoes()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchAvaliacoes])

  const handleSort = (col: string) => {
    if (sortColumn === col) setSortDirection((p) => (p === 'asc' ? 'desc' : 'asc'))
    else {
      setSortColumn(col)
      setSortDirection('asc')
    }
  }

  const monthOptions = useMemo(() => {
    const options = []
    const now = new Date()
    for (let i = 0; i < 12; i++) {
      const date = subMonths(now, i)
      options.push({
        value: format(date, 'yyyy-MM'),
        label: format(date, 'MMMM/yyyy', { locale: ptBR }).replace(/^\w/, (c) => c.toUpperCase()),
      })
    }
    return options
  }, [])

  /** Mesma faixa que os widgets e as tabelas usam, em yyyy-MM-dd. */
  const faixaDash = useMemo(() => {
    const hoje = new Date()
    let sd: Date | undefined
    let ed: Date | undefined
    switch (filters.periodo) {
      case 'hoje':
        sd = startOfDay(hoje)
        ed = endOfDay(hoje)
        break
      case 'ontem':
        sd = startOfDay(subDays(hoje, 1))
        ed = endOfDay(subDays(hoje, 1))
        break
      case 'ultimos_7':
        sd = startOfDay(subDays(hoje, 7))
        ed = endOfDay(hoje)
        break
      case 'ultimos_15':
        sd = startOfDay(subDays(hoje, 15))
        ed = endOfDay(hoje)
        break
      case 'mes_atual':
        sd = startOfMonth(hoje)
        ed = endOfMonth(hoje)
        break
      case 'todos':
        sd = new Date(2000, 0, 1)
        ed = hoje
        break
      case 'personalizado':
        if (filters.dataInicio) {
          const [y, m, d] = filters.dataInicio.split('-').map(Number)
          sd = startOfDay(new Date(y, m - 1, d))
        }
        if (filters.dataFim) {
          const [y, m, d] = filters.dataFim.split('-').map(Number)
          ed = endOfDay(new Date(y, m - 1, d))
        }
        break
      default:
        if (filters.periodo && filters.periodo.match(/^\d{4}-\d{2}$/)) {
          const [y, m] = filters.periodo.split('-').map(Number)
          const p = new Date(y, m - 1, 1)
          sd = startOfMonth(p)
          ed = endOfMonth(p)
        }
        break
    }
    return {
      ini: format(sd ?? startOfMonth(hoje), 'yyyy-MM-dd'),
      fim: format(ed ?? hoje, 'yyyy-MM-dd'),
    }
  }, [filters.periodo, filters.dataInicio, filters.dataFim])

  const handleSuccess = useCallback(() => {
    fetchAvaliacoes()
    setRefreshKey((prev) => prev + 1)
  }, [fetchAvaliacoes])

  const updateGlobalFilter = (key: keyof VendasFiltersState, value: any) => {
    setFilters((prev) => {
      const updated = { ...prev, [key]: value }
      if (key === 'dataInicio' && value && !prev.dataFim) {
        updated.dataFim = value
      }
      return updated
    })
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Gestão de vendas"
        description="Acompanhe negociações, vendas concretizadas e o ranking de avaliadores."
        icon={Landmark}
        actions={
          <div className="flex items-center gap-2">
            {canEdit && <AtualizarClinicorp onSuccess={handleSuccess} />}
            {canEdit && <VendasModal dentistas={dentistas} crcs={crcs} onSuccess={handleSuccess} />}
          </div>
        }
      />

      {filters.search.trim().length >= 2 && (
        <div className="rounded-lg border border-info/40 bg-info/8 px-3 py-2 text-[12px] leading-relaxed text-muted-foreground">
          Buscando <strong className="text-foreground">"{filters.search}"</strong> em todo o
          histórico — o período não está filtrando enquanto há nome na busca. Use
          <strong className="text-foreground"> Limpar</strong> para voltar ao mês.
        </div>
      )}

      <VendasCabecalhoDash ini={faixaDash.ini} fim={faixaDash.fim} refreshKey={refreshKey} />

      <VendasDuplicidades ini={faixaDash.ini} fim={faixaDash.fim} refreshKey={refreshKey} />

      <div className="flex flex-wrap items-center gap-4 mb-4 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border">
        <div className="flex items-center gap-3">
          <label className="font-semibold text-slate-700 dark:text-slate-300 text-sm uppercase tracking-wider">
            Período Geral:
          </label>
          <div className="w-[180px]">
            <Select value={filters.periodo} onValueChange={(v) => updateGlobalFilter('periodo', v)}>
              <SelectTrigger className="bg-white dark:bg-slate-950">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tempos</SelectItem>
                <SelectItem value="hoje">Hoje</SelectItem>
                <SelectItem value="ontem">Ontem</SelectItem>
                <SelectItem value="ultimos_7">Últimos 7 dias</SelectItem>
                <SelectItem value="ultimos_15">Últimos 15 dias</SelectItem>
                <SelectItem value="mes_atual">Mês Atual</SelectItem>
                <SelectItem value="personalizado">Personalizado</SelectItem>
                {monthOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {filters.periodo === 'personalizado' && (
          <div className="flex items-center gap-2 bg-white dark:bg-slate-950 p-1.5 rounded-md border shadow-sm">
            <input
              type="date"
              value={filters.dataInicio}
              onChange={(e) => updateGlobalFilter('dataInicio', e.target.value)}
              className="border-0 bg-transparent text-sm focus:ring-0 px-2 outline-none"
              title="Data Inicial (opcional)"
            />
            <span className="text-muted-foreground text-sm font-medium px-2">até</span>
            <input
              type="date"
              value={filters.dataFim}
              onChange={(e) => updateGlobalFilter('dataFim', e.target.value)}
              className="border-0 bg-transparent text-sm focus:ring-0 px-2 outline-none"
              title="Data Final"
            />
          </div>
        )}
      </div>

      <Tabs defaultValue="oportunidades" className="space-y-4" onValueChange={() => setPage(1)}>
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-4 h-auto gap-2 bg-slate-200/50 p-1 rounded-lg max-w-[1000px]">
          <TabsTrigger
            value="oportunidades"
            className="data-[state=active]:bg-amber-500 data-[state=active]:text-white text-slate-600 font-bold uppercase tracking-wider text-xs rounded-md transition-all py-2"
          >
            Oportunidades em Aberto
          </TabsTrigger>
          <TabsTrigger
            value="concretizadas"
            className="data-[state=active]:bg-amber-500 data-[state=active]:text-white text-slate-600 font-bold uppercase tracking-wider text-xs rounded-md transition-all py-2"
          >
            Vendas Aprovadas
          </TabsTrigger>
          <TabsTrigger
            value="ranking"
            className="data-[state=active]:bg-amber-500 data-[state=active]:text-white text-slate-600 font-bold uppercase tracking-wider text-xs rounded-md transition-all py-2"
          >
            Ranking de Avaliadores
          </TabsTrigger>
          <TabsTrigger
            value="detalhes"
            className="data-[state=active]:bg-amber-500 data-[state=active]:text-white text-slate-600 font-bold uppercase tracking-wider text-xs rounded-md transition-all py-2"
          >
            Detalhes da Venda
          </TabsTrigger>
        </TabsList>

        <TabsContent value="oportunidades" className="space-y-4 outline-none">
          <VendasResumoDash
            modo="oportunidades"
            ini={faixaDash.ini}
            fim={faixaDash.fim}
            refreshKey={refreshKey}
          />
          <Card>
            <CardHeader>
              <CardTitle>Oportunidades em Aberto</CardTitle>
              <CardDescription>
                Acompanhamento de avaliações e negociações em andamento.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <VendasFiltros
                filters={filters}
                setFilters={setFilters}
                setPage={setPage}
                dentistas={dentistas}
                crcs={crcs}
              />
              <VendasTabela
                avaliacoes={avaliacoes}
                loading={loading}
                sortColumn={sortColumn}
                sortDirection={sortDirection}
                onSort={handleSort}
                page={page}
                totalCount={totalCount}
                itemsPerPage={itemsPerPage}
                setPage={setPage}
                dentistas={dentistas}
                crcs={crcs}
                onSuccess={handleSuccess}
                isAdmin={profile?.role === 'admin'}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="concretizadas" className="space-y-4 outline-none">
          <VendasResumoDash
            modo="vendas"
            ini={faixaDash.ini}
            fim={faixaDash.fim}
            refreshKey={refreshKey}
          />
          <VendasConcretizadasLista
            onRevertSuccess={handleSuccess}
            periodo={filters.periodo}
            dataInicio={filters.dataInicio}
            dataFim={filters.dataFim}
            refreshKey={refreshKey}
          />
        </TabsContent>

        <TabsContent value="ranking" className="space-y-4 outline-none">
          <VendasRankingDentistas
            periodo={filters.periodo}
            dataInicio={filters.dataInicio}
            dataFim={filters.dataFim}
          />
        </TabsContent>

        <TabsContent value="detalhes" className="space-y-4 outline-none">
          <DetalhesVendaTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
