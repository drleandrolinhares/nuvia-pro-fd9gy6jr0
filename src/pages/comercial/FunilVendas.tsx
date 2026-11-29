import { useState, useEffect } from 'react'
import { format, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase/client'
import { FunilDashboard } from '@/components/comercial/funil/funil-dashboard'
import { FunilConfiguracoes } from '@/components/comercial/funil/funil-configuracoes'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Filter, BarChart3 } from 'lucide-react'
import { GestaoLeadsKanban } from '@/components/comercial/funil/gestao-leads-kanban'
import { SemaforoConversao } from '@/components/comercial/funil/semaforo-conversao'
import { AgendaComercial } from '@/components/comercial/funil/agenda-comercial'
import { VendasConcretizadasLista } from '@/pages/comercial/components/VendasConcretizadasLista'
import { OportunidadesDeVendas } from '@/pages/comercial/components/OportunidadesDeVendas'
import { VendasModal } from '@/pages/comercial/components/VendasModal'
import { Plus } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

/** Abas válidas — usadas para ler ?aba= vindo dos atalhos da home. */
const ABAS_VALIDAS = [
  'kanban',
  'dashboard',
  'configuracoes',
  'semaforo',
  'agenda',
  'vendas_concretizadas',
  'oportunidades',
] as const

type AbaFunil = (typeof ABAS_VALIDAS)[number]

export default function FunilVendas() {
  const { hasPermission } = useAuth()
  const [view, setView] = useState<AbaFunil>('dashboard')

  /**
   * Atalho da home → aba certa (LEANDRO, 29/11/2026).
   * O card "Vendas Concretizadas" da página inicial aponta para
   * /comercial/funil?aba=vendas_concretizadas. Sem isto o Funil sempre
   * abriria no Dashboard e o atalho mentiria sobre o que entrega.
   */
  useEffect(() => {
    const aba = new URLSearchParams(window.location.search).get('aba')
    if (aba && (ABAS_VALIDAS as readonly string[]).includes(aba)) {
      setView(aba as AbaFunil)
    }
  }, [])

  /**
   * LANÇAR no topo (pedido do LEANDRO, 29/11/2026).
   * É o mesmo modal de lançamento que já existe em Vendas: escolhe entre
   * Oportunidade (Follow-up) e Venda Concretizada. Nenhuma regra nova.
   */
  const [lancarAberto, setLancarAberto] = useState(false)
  const [dentistasLancar, setDentistasLancar] = useState<any[]>([])
  const [crcsLancar, setCrcsLancar] = useState<any[]>([])
  const [mesReferencia, setMesReferencia] = useState(format(new Date(), 'yyyy-MM'))
  const [loading, setLoading] = useState(true)
  const [origens, setOrigens] = useState<any[]>([])
  const [etapas, setEtapas] = useState<any[]>([])
  const [temperaturas, setTemperaturas] = useState<any[]>([])
  const [dadosMensais, setDadosMensais] = useState<any[]>([])
  const [avaliacoesMes, setAvaliacoesMes] = useState<any[]>([])
  const [leadsMes, setLeadsMes] = useState<any[]>([])
  const [vendasMes, setVendasMes] = useState<any[]>([])

  const fetchData = async (showLoader = true) => {
    if (showLoader) setLoading(true)
    const { data: origensData } = await supabase.from('funil_origens').select('*').order('ordem')
    setOrigens(origensData || [])

    const { data: etapasData } = await supabase.from('funil_etapas').select('*').order('ordem')
    setEtapas(etapasData || [])

    const { data: tempData } = await supabase.from('funil_temperaturas').select('*').order('ordem')
    setTemperaturas(tempData || [])

    const { data: dadosData } = await supabase
      .from('funil_dados_mensais')
      .select('*')
      .eq('mes_referencia', mesReferencia)

    const [ano, mes] = mesReferencia.split('-')
    const dataInicio = `${mesReferencia}-01`
    const ultimoDia = new Date(Number(ano), Number(mes), 0).getDate()
    const dataFim = `${mesReferencia}-${ultimoDia}`

    const { data: leadsData } = await supabase
      .from('funil_leads')
      .select('*')
      .or(
        `mes_referencia.eq.${mesReferencia},and(data_avaliacao.gte.${dataInicio},data_avaliacao.lte.${dataFim})`,
      )
      .limit(10000)

    const { data: vendasData } = await supabase
      .from('vendas_confirmadas')
      .select(
        'id, paciente_nome, valor_tratamento, oportunidade_id, origem_id, data_original, data_fechamento, criado_em, avaliacoes(origem_id, data_avaliacao, criado_em)',
      )
      .gte('data_fechamento', dataInicio)
      .lte('data_fechamento', dataFim)
      .limit(10000)

    const { data: avaliacoesData } = await supabase
      .from('avaliacoes')
      .select(
        'id, origem_id, valor_orcamento, status, data_avaliacao, criado_em, data_fechamento, pacientes(nome)',
      )
      .or(
        `and(data_avaliacao.gte.${dataInicio},data_avaliacao.lte.${dataFim}),and(data_avaliacao.is.null,criado_em.gte.${dataInicio}T00:00:00,criado_em.lte.${dataFim}T23:59:59)`,
      )
      .limit(10000)

    const validOrigensSet = new Set(
      (origensData || []).filter((o: any) => o.ativo !== false).map((o: any) => o.id),
    )
    const normalizeNome = (nome: any) => {
      if (!nome) return ''
      return String(nome)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ')
    }

    const aggregatedLeads: Record<string, any> = {}

    const uniqueLeads = (leadsData || []).filter((lead: any) => {
      const oId = lead.origem_id
      if (!oId || !validOrigensSet.has(oId)) return false

      if (!lead.nome || String(lead.nome).trim() === '') return false

      const status = (lead.status || '').toLowerCase()
      if (['lixo', 'teste', 'rascunho', 'erro', 'duplicado', 'invalido'].includes(status))
        return false

      const dateStr = lead.data_avaliacao || lead.criado_em || ''
      const itemDate = dateStr.substring(0, 7)
      if (itemDate !== mesReferencia) return false

      return true
    })

    uniqueLeads.forEach((lead: any) => {
      const oId = lead.origem_id

      if (!aggregatedLeads[oId]) {
        aggregatedLeads[oId] = { leads: 0, agendamentos: 0, comparecimentos: 0, faltas: 0 }
      }

      aggregatedLeads[oId].leads++

      const status = (lead.status || '').toLowerCase()

      const isAgendado = [
        'agendado',
        'reagendado',
        'atendido',
        'faltou',
        'venda-fechada',
        'venda_concretizada',
        'avaliacao',
        'fechamento',
      ].includes(status)

      const isCompareceu = [
        'atendido',
        'venda-fechada',
        'venda_concretizada',
        'avaliacao',
        'fechamento',
      ].includes(status)

      const isFaltante = status === 'faltou' || (lead.qtd_faltas || 0) > 0

      if (isAgendado) aggregatedLeads[oId].agendamentos++
      if (isCompareceu) aggregatedLeads[oId].comparecimentos++
      if (isFaltante) aggregatedLeads[oId].faltas++
    })

    const allOrigensIds = [
      ...new Set([
        ...(origensData || []).map((o: any) => o.id),
        ...(dadosData || []).map((d: any) => d.origem_id),
        ...(leadsData || []).map((l: any) => l.origem_id),
        ...(vendasData || [])
          .map((v: any) => v.origem_id || v.avaliacoes?.origem_id)
          .filter(Boolean),
      ]),
    ].filter(Boolean)

    const finalDados = allOrigensIds
      .map((oId: any) => {
        const existing = (dadosData || []).find((d: any) => d.origem_id === oId)

        const vendasOrigem = (vendasData || []).filter((v: any) => {
          const matched = (v.origem_id || v.avaliacoes?.origem_id) === oId
          if (!matched) return false
          return true
        })

        const qtdeVendas = vendasOrigem.length
        const valorVendas = vendasOrigem.reduce(
          (acc: number, curr: any) => acc + Number(curr.valor_tratamento || 0),
          0,
        )

        const aggLeads = aggregatedLeads[oId] || {
          leads: 0,
          agendamentos: 0,
          comparecimentos: 0,
          faltas: 0,
        }

        let leadsRealizado = aggLeads.leads
        let agendamentosRealizado = aggLeads.agendamentos
        let comparecimentosRealizado = aggLeads.comparecimentos
        let faltasRealizado = aggLeads.faltas

        if (existing) {
          return {
            ...existing,
            leads_realizado: leadsRealizado,
            agendamentos_realizado: agendamentosRealizado,
            comparecimentos_realizado: comparecimentosRealizado,
            faltas_realizado: faltasRealizado,
            fechamentos_qtde_realizado: qtdeVendas,
            fechamentos_valor_realizado: valorVendas,
          }
        }

        return {
          origem_id: oId,
          mes_referencia: mesReferencia,
          investimento: 0,
          meta_leads: 0,
          leads_realizado: leadsRealizado,
          meta_agendamentos_qtde: 0,
          meta_agendamentos_perc: 0,
          agendamentos_realizado: agendamentosRealizado,
          meta_comparecimentos_qtde: 0,
          meta_comparecimentos_perc: 0,
          comparecimentos_realizado: comparecimentosRealizado,
          faltas_realizado: faltasRealizado,
          meta_fechamento_valor: 0,
          ticket_medio_esperado: 0,
          fechamentos_qtde_realizado: qtdeVendas,
          fechamentos_valor_realizado: valorVendas,
        }
      })
      .filter((d: any) => {
        const origem = (origensData || []).find((o: any) => o.id === d.origem_id)
        return origem && origem.ativo !== false
      })

    const avaliacoesFiltradas = (avaliacoesData || []).filter((av: any) => {
      const oId = av.origem_id
      if (!oId || !validOrigensSet.has(oId)) return false

      const dateCriacao = av.data_avaliacao || av.criado_em || ''
      const isCriadoNoMes = dateCriacao && dateCriacao.substring(0, 7) === mesReferencia

      if (!isCriadoNoMes) return false

      if (!av.pacientes?.nome || String(av.pacientes.nome).trim() === '') return false

      return true
    })

    const vendasGlobaisFiltradas = (vendasData || []).filter((v: any) => {
      const oId = v.origem_id || v.avaliacoes?.origem_id
      if (!oId || !validOrigensSet.has(oId)) return false
      if (!v.paciente_nome) return false
      return true
    })

    setDadosMensais(finalDados)
    setAvaliacoesMes(avaliacoesFiltradas)
    setLeadsMes(leadsData || [])
    setVendasMes(vendasGlobaisFiltradas)
    if (showLoader) setLoading(false)
  }

  useEffect(() => {
    fetchData(true)

    const channel = supabase
      .channel(`funil-vendas-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'funil_dados_mensais' }, () =>
        fetchData(false),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'funil_leads' }, () =>
        fetchData(false),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'avaliacoes' }, () =>
        fetchData(false),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendas_confirmadas' }, () =>
        fetchData(false),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [mesReferencia])

  const mesesOptions = Array.from({ length: 12 }).map((_, i) => {
    const date = subMonths(new Date(), i)
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy', { locale: ptBR }).toUpperCase(),
    }
  })

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <PageHeader
        title="Funil de vendas"
        description="Captação de leads e conversão por período."
        icon={BarChart3}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="w-full sm:w-[200px]">
              <Select value={mesReferencia} onValueChange={setMesReferencia}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o mês" />
                </SelectTrigger>
                <SelectContent>
                  {mesesOptions.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* LANÇAR fica ao lado do seletor de mês (pedido do LEANDRO,
                29/11/2026). Abre o MESMO modal de lançamento de Vendas:
                Oportunidade (Follow-up) ou Venda Concretizada. */}
            {hasPermission('Criar Oportunidade') && (
              <Button
                className="h-9 bg-amber-500 font-bold uppercase tracking-wider text-amber-950 hover:bg-amber-400"
                onClick={async () => {
                  // Carrega dentistas e CRCs na primeira abertura, para o modal
                  // funcionar igual ao de Vendas.
                  if (dentistasLancar.length === 0) {
                    const [{ data: d }, { data: c }] = await Promise.all([
                      supabase.from('dentistas_avaliadores').select('*').order('nome'),
                      supabase.from('crc_comercial').select('*').order('nome'),
                    ])
                    setDentistasLancar(d ?? [])
                    setCrcsLancar(c ?? [])
                  }
                  setLancarAberto(true)
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Lançar
              </Button>
            )}
          </div>
        }
      />

      <div className="inline-flex flex-wrap items-center gap-2 bg-slate-900/80 p-2 rounded-xl shadow-sm border border-slate-800">
        <button
          onClick={() => {
            setView('dashboard')
            fetchData(true)
          }}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'dashboard'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Dashboard
        </button>
        <button
          onClick={() => setView('kanban')}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'kanban'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Gestão de Leads
        </button>
        <button
          onClick={() => setView('semaforo')}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'semaforo'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Central de Conversão
        </button>
        {/* NOVA ABA (LEANDRO, 29/11/2026): entre Central de Conversão e
            Vendas Concretizadas. Agrupa as oportunidades de todos os
            períodos, abrindo no mês corrente.
            Com permissão PRÓPRIA: ver a aba não é o mesmo que poder editar
            o funil, e antes toda tela nova herdava a permissão do vizinho. */}
        {hasPermission('Acessar Oportunidades de Vendas') && (
          <button
            onClick={() => setView('oportunidades')}
            className={cn(
              'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
              view === 'oportunidades'
                ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
                : 'text-slate-300 hover:text-white hover:bg-slate-800',
            )}
          >
            Oportunidades de Vendas
          </button>
        )}
        <button
          onClick={() => setView('vendas_concretizadas')}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'vendas_concretizadas'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Vendas Concretizadas
        </button>
        <button
          onClick={() => setView('agenda')}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'agenda'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Agenda
        </button>
        <button
          onClick={() => setView('configuracoes')}
          className={cn(
            'px-5 py-2.5 text-sm font-bold transition-all rounded-lg uppercase tracking-wider flex items-center gap-2',
            view === 'configuracoes'
              ? 'bg-amber-500 text-amber-950 shadow-md ring-1 ring-amber-500/50'
              : 'text-slate-300 hover:text-white hover:bg-slate-800',
          )}
        >
          Configurações
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 bg-slate-900/50 rounded-lg border border-slate-800">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      ) : view === 'dashboard' ? (
        <FunilDashboard
          origens={origens}
          dados={dadosMensais}
          mesReferencia={mesReferencia}
          avaliacoes={avaliacoesMes}
          leads={leadsMes}
          vendas={vendasMes}
          etapas={etapas}
          temperaturas={temperaturas}
          onUpdate={() => fetchData(false)}
        />
      ) : view === 'semaforo' ? (
        <SemaforoConversao
          mesReferencia={mesReferencia}
          origens={origens}
          dados={dadosMensais}
          avaliacoes={avaliacoesMes}
          leads={leadsMes}
          vendas={vendasMes}
        />
      ) : view === 'oportunidades' ? (
        <OportunidadesDeVendas mesReferencia={mesReferencia} />
      ) : view === 'vendas_concretizadas' ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-6 shadow-sm overflow-hidden">
          <VendasConcretizadasLista
            periodo={mesReferencia}
            dataInicio={`${mesReferencia}-01`}
            dataFim={`${mesReferencia}-${new Date(Number(mesReferencia.split('-')[0]), Number(mesReferencia.split('-')[1]), 0).getDate()}`}
            onRevertSuccess={() => fetchData(true)}
          />
        </div>
      ) : view === 'agenda' ? (
        <AgendaComercial origens={origens} etapas={etapas} temperaturas={temperaturas} />
      ) : view === 'configuracoes' ? (
        <FunilConfiguracoes
          origens={origens}
          etapas={etapas}
          temperaturas={temperaturas}
          onUpdate={() => fetchData(true)}
        />
      ) : (
        <GestaoLeadsKanban
          origens={origens}
          etapas={etapas}
          temperaturas={temperaturas}
          mesReferencia={mesReferencia}
          vendas={vendasMes}
          onUpdate={(showLoader = true) => fetchData(showLoader)}
          onOpenAgenda={() => setView('agenda')}
        />
      )}

      {/* Modal de lançamento — o MESMO de Vendas, controlado pelo botão LANÇAR
          do topo. Escolhe entre Oportunidade (Follow-up) e Venda Concretizada;
          depois de salvar, recarrega a tela corrente. */}
      <VendasModal
        open={lancarAberto}
        onOpenChange={setLancarAberto}
        dentistas={dentistasLancar}
        crcs={crcsLancar}
        onSuccess={() => {
          setLancarAberto(false)
          fetchData(true)
        }}
      />
    </div>
  )
}
