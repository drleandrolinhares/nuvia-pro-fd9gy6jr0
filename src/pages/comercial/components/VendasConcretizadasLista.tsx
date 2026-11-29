import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Edit2, Trash2, Loader2, Search, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Cartão de total. Tinta branca garantida por `.sobre-escuro` (main.css). */
function DashVenda({
  rotulo,
  qtd,
  valor,
  cor,
  textoClaro,
  avaliacoes,
}: {
  rotulo: string
  qtd: number
  valor: number
  cor: string
  textoClaro?: boolean
  /**
   * Nº de avaliações do MESMO período. Sem ele o card mede só dinheiro, e
   * dinheiro alto pode ser só volume de avaliação — não performance
   * (pedido do LEANDRO, 29/11/2026).
   */
  avaliacoes?: number
}) {
  const brl = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)
  return (
    /* Formato dos cards de funil (referência do LEANDRO, 29/11/2026):
       caixa arredondada, rótulo pequeno em cima, número grande e o valor
       embaixo, com respiro interno maior. As CORES são as mesmas de antes —
       o pedido foi de formato e de contraste, não de paleta. */
    <div
      className={[
        cor,
        'rounded-xl px-3.5 py-3 shadow-card',
        textoClaro ? 'sobre-escuro text-white' : 'text-foreground',
      ].join(' ')}
    >
      <p className="text-[9.5px] font-bold uppercase leading-tight tracking-[0.07em] opacity-90">
        {rotulo}
      </p>
      <p className="mt-1.5 flex items-baseline gap-1 leading-none">
        <span className="text-[26px] font-extrabold tabular-nums">{qtd}</span>
        <span className="text-[10px] font-semibold opacity-85">
          {qtd === 1 ? 'venda' : 'vendas'}
        </span>
      </p>
      <p className="mt-1 text-[12px] font-semibold tabular-nums opacity-95">{brl(valor)}</p>

      {/* Ticket médio · avaliações · conversão — a tríade que mede o
          AVALIADOR e não só o caixa. Com 10 avaliações e 5 vendas, ele
          converte 50%; com 40 avaliações e as mesmas 5, converte 12,5%.
          O mesmo dinheiro, performance muito diferente. */}
      {typeof avaliacoes === 'number' && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-white/25 pt-1.5 text-[10px] tabular-nums opacity-95">
          <span>
            <span className="opacity-80">ticket </span>
            <span className="font-bold">{brl(qtd > 0 ? valor / qtd : 0)}</span>
          </span>
          <span>
            <span className="opacity-80">{avaliacoes} aval.</span>
          </span>
          <span>
            <span className="font-bold">
              {avaliacoes > 0
                ? `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(
                    (qtd / avaliacoes) * 100,
                  )}%`
                : '—'}
            </span>
            <span className="opacity-80"> conv.</span>
          </span>
        </div>
      )}
    </div>
  )
}
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

import { startOfDay, endOfDay, subDays, startOfMonth, endOfMonth, parseISO, format } from 'date-fns'

export function VendasConcretizadasLista({
  onRevertSuccess,
  periodo,
  dataInicio,
  dataFim,
  refreshKey,
}: {
  onRevertSuccess: () => void
  periodo: string
  dataInicio: string
  dataFim: string
  refreshKey?: number
}) {
  const { toast } = useToast()
  const [vendas, setVendas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [dentistas, setDentistas] = useState<any[]>([])
  const [crcs, setCrcs] = useState<any[]>([])
  const [origens, setOrigens] = useState<any[]>([])
  /**
   * Vocabulário da ORIGEM DA VENDA — separado do de indicação.
   * A tabela `origem_venda` é criada pela migration 20261129130000. Se ela
   * ainda não existir, a consulta falha em silêncio e o select fica só com
   * "Nenhum": nada quebra e o LEANDRO segue conseguindo editar as outras
   * informações da venda.
   */
  const [origensVenda, setOrigensVenda] = useState<any[]>([])
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [selectedVenda, setSelectedVenda] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm), 500)
    return () => clearTimeout(handler)
  }, [searchTerm])

  const fetchVendas = async () => {
    setLoading(true)
    let query = supabase
      .from('vendas_confirmadas')
      .select('*, dentistas_avaliadores(nome), crc_comercial(nome)')

    if (debouncedSearch) {
      query = query.ilike('paciente_nome', `%${debouncedSearch}%`)
    }

    let sd, ed
    const today = new Date()
    switch (periodo) {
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
        if (dataInicio) {
          const [y, m, d] = dataInicio.split('-').map(Number)
          sd = startOfDay(new Date(y, m - 1, d))
        }
        if (dataFim) {
          const [y, m, d] = dataFim.split('-').map(Number)
          ed = endOfDay(new Date(y, m - 1, d))
        }
        break
      default:
        if (periodo && periodo.match(/^\d{4}-\d{2}$/)) {
          const [y, m] = periodo.split('-').map(Number)
          const parsedDate = new Date(y, m - 1, 1)
          sd = startOfMonth(parsedDate)
          ed = endOfMonth(parsedDate)
        }
        break
    }
    if (sd) query = query.gte('data_fechamento', format(sd, 'yyyy-MM-dd'))
    if (ed) query = query.lte('data_fechamento', format(ed, 'yyyy-MM-dd'))

    const { data } = await query.order('data_fechamento', { ascending: false })
    if (data) setVendas(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchVendas()
    contarAvaliacoes()

    const channel = supabase
      .channel(`vendas-concretizadas-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendas_confirmadas' }, () => {
        fetchVendas()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [periodo, dataInicio, dataFim, refreshKey, debouncedSearch])

  useEffect(() => {
    Promise.resolve(supabase.from('dentistas_avaliadores').select('id, nome').eq('status', 'ativo'))
      .then(({ data, error }: any) => {
        if (error) {
          console.error('Erro ao carregar dentistas avaliadores:', error)
          toast({
            title: 'Aviso',
            description:
              'Não foi possível carregar os avaliadores do servidor. Usando dados em cache.',
          })
          return
        }
        setDentistas(data || [])
      })
      .catch((err) => {
        console.error('Exceção ao consultar dentistas avaliadores:', err)
        toast({
          title: 'Aviso',
          description:
            'Não foi possível carregar os avaliadores do servidor. Usando dados em cache.',
        })
      })

    Promise.resolve(supabase.from('crc_comercial').select('id, nome').eq('status', 'ativo'))
      .then(({ data, error }: any) => {
        if (error) {
          console.error('Erro ao carregar CRC comercial:', error)
          return
        }
        setCrcs(data || [])
      })
      .catch((err) => {
        console.error('Exceção ao consultar CRC comercial:', err)
      })

    supabase
      .from('funil_origens')
      .select('id, nome')
      .eq('ativo', true)
      .order('ordem')
      .then(({ data }) => setOrigens(data || []))

    // Origem da VENDA (canal pago). Tabela pode não existir ainda — o
    // `catch` e a ausência de erro visível deixam o resto da tela intacto.
    supabase
      .from('origem_venda')
      .select('id, nome')
      .eq('ativo', true)
      .order('ordem')
      .then(({ data, error }) => {
        if (!error) setOrigensVenda(data || [])
      })
  }, [])

  const handleEdit = (venda: any) => {
    setSelectedVenda({
      id: venda.id,
      oportunidade_id: venda.oportunidade_id,
      paciente_nome: venda.paciente_nome || '',
      original_nome: venda.paciente_nome || '',
      data_original: venda.data_original ? venda.data_original.substring(0, 10) : '',
      data_fechamento: venda.data_fechamento ? venda.data_fechamento.substring(0, 10) : '',
      valor_tratamento: venda.valor_tratamento || 0,
      valor_entrada: venda.valor_entrada || 0,
      dentista_avaliador: venda.dentista_avaliador || 'nenhum',
      crc: venda.crc || 'nenhum',
      forma_pagamento: venda.forma_pagamento || 'Pix',
      destino_pagamento: venda.destino_pagamento || 'SICOOB PF 16004-0',
      destino_fiscal: venda.destino_fiscal || 'PESSOA FISICA',
      origem_id: venda.origem_id || 'nenhum',
      origem_venda_id: venda.origem_venda_id || 'nenhum',
    })
    setEditModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        'Deseja realmente excluir esta venda? Essa ação é irreversível e atualizará relatórios.',
      )
    )
      return
    try {
      const { error } = await supabase.from('vendas_confirmadas').delete().eq('id', id)
      if (error) throw error
      toast({ title: 'Sucesso', description: 'Venda excluída com sucesso!' })
      fetchVendas()
      onRevertSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const saveEdit = async () => {
    setSaving(true)
    try {
      const dentista =
        selectedVenda.dentista_avaliador !== 'nenhum' ? selectedVenda.dentista_avaliador : null
      const crc = selectedVenda.crc !== 'nenhum' ? selectedVenda.crc : null
      const origem = selectedVenda.origem_id !== 'nenhum' ? selectedVenda.origem_id : null
      // Origem da VENDA (canal pago) — campo à parte de "Origem da Indicação".
      const origemVenda =
        selectedVenda.origem_venda_id && selectedVenda.origem_venda_id !== 'nenhum'
          ? selectedVenda.origem_venda_id
          : null

      const oldName = selectedVenda.original_nome
      const newName = selectedVenda.paciente_nome

      const { error } = await supabase
        .from('vendas_confirmadas')
        .update({
          paciente_nome: newName,
          data_original: selectedVenda.data_original || null,
          data_fechamento: selectedVenda.data_fechamento,
          valor_tratamento: Number(selectedVenda.valor_tratamento),
          valor_entrada: Number(selectedVenda.valor_entrada),
          percentual_entrada:
            Number(selectedVenda.valor_tratamento) > 0
              ? (Number(selectedVenda.valor_entrada) / Number(selectedVenda.valor_tratamento)) * 100
              : 0,
          dentista_avaliador: dentista,
          crc: crc,
          forma_pagamento: selectedVenda.forma_pagamento,
          destino_pagamento: selectedVenda.destino_pagamento,
          destino_fiscal: selectedVenda.destino_fiscal,
          origem_id: origem,
          origem_venda_id: origemVenda,
        })
        .eq('id', selectedVenda.id)

      if (error) throw error

      const promises = []

      if (oldName && oldName !== newName) {
        promises.push(
          supabase.from('pacientes').update({ nome: newName }).eq('nome', oldName),
          supabase
            .from('vendas_diarias')
            .update({ paciente_nome: newName })
            .eq('paciente_nome', oldName),
          supabase.from('funil_leads').update({ nome: newName }).eq('nome', oldName),
        )
      }

      if (origem) {
        promises.push(
          supabase.from('funil_leads').update({ origem_id: origem }).ilike('nome', newName),
        )
        if (selectedVenda.oportunidade_id) {
          promises.push(
            supabase
              .from('avaliacoes')
              .update({ origem_id: origem })
              .eq('id', selectedVenda.oportunidade_id),
          )
        } else {
          promises.push(
            supabase
              .from('pacientes')
              .select('id')
              .ilike('nome', newName)
              .maybeSingle()
              .then(({ data }) => {
                if (data?.id) {
                  return supabase
                    .from('avaliacoes')
                    .update({ origem_id: origem })
                    .eq('paciente_id', data.id)
                }
              }),
          )
        }
      }

      if (promises.length > 0) {
        await Promise.all(promises)
      }

      toast({ title: 'Sucesso', description: 'Venda atualizada com sucesso!' })
      setEditModalOpen(false)
      fetchVendas()
      onRevertSuccess()
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  /**
   * Totais por avaliador.
   *
   * A tabela já traz `dentistas_avaliadores(nome)` do join, e o filtro de
   * período do componente é o mesmo que alimenta o Dashboard — por isso a
   * soma aqui bate com os outros números do sistema, sem consulta extra.
   */
  const totalVendas = vendas.reduce((s, v) => s + Number(v.valor_tratamento ?? 0), 0)

  /**
   * Avaliações por avaliador no MESMO período dos cards.
   * Vem de `avaliacoes` e NÃO de `vendas_confirmadas`: é a base inteira de
   * avaliações (inclusive as que não fecharam). Sem esse denominador não
   * existe conversão — só volume.
   */
  const [avaliacoesPorAvaliador, setAvaliacoesPorAvaliador] = useState<
    Record<string, { total: number; porId: Record<string, number> }>
  >({ total: 0, porId: {} })

  const contarAvaliacoes = async () => {
    let sd: Date, ed: Date
    const today = new Date()
    switch (periodo) {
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
      case 'personalizado': {
        sd = dataInicio ? parseISO(dataInicio) : startOfMonth(today)
        ed = dataFim ? endOfDay(parseISO(dataFim)) : endOfMonth(today)
        break
      }
      default: {
        if (periodo && periodo.match(/^\d{4}-\d{2}$/)) {
          const [y, m] = periodo.split('-').map(Number)
          sd = startOfMonth(new Date(y, m - 1, 1))
          ed = endOfMonth(new Date(y, m - 1, 1))
        } else {
          sd = startOfMonth(today)
          ed = endOfMonth(today)
        }
      }
    }

    const di = format(sd, 'yyyy-MM-dd')
    const df = format(ed, 'yyyy-MM-dd')

    const { data } = await supabase
      .from('avaliacoes')
      .select('id, dentista_avaliador_id, data_avaliacao, criado_em')
      .or(`data_avaliacao.gte.${di},and(data_avaliacao.is.null,criado_em.gte.${di})`)
      .or(`data_avaliacao.lte.${df},and(data_avaliacao.is.null,criado_em.lte.${df})`)
      .limit(10000)

    const porId: Record<string, number> = {}
    for (const a of (data ?? []) as any[]) {
      const k = a.dentista_avaliador_id ?? 'sem'
      porId[k] = (porId[k] ?? 0) + 1
    }
    setAvaliacoesPorAvaliador({ total: (data ?? []).length, porId })
  }

  const porNome = (nome: string) => {
    const doNome = vendas.filter((v) => {
      const n =
        v.dentistas_avaliadores?.nome ??
        dentistas.find((d) => d.id === v.dentista_avaliador)?.nome ??
        ''
      return n.trim().toUpperCase() === nome.trim().toUpperCase()
    })
    return {
      qtd: doNome.length,
      valor: doNome.reduce((s, v) => s + Number(v.valor_tratamento ?? 0), 0),
    }
  }
  const formatDate = (d: string) => {
    if (!d) return '-'
    const [y, m, day] = d.substring(0, 10).split('-')
    return `${day}/${m}/${y}`
  }

  return (
    <div className="space-y-4">
      {/* Ponte com a Sala de Controle: é daqui que saem o faturamento e os
          fechamentos realizados dela, quando a origem é Tráfego Pago.
          Só navegação — nenhuma regra de venda ou comissão é tocada. */}
      {/* ── DASH DE VENDAS POR AVALIADOR ─────────────────────────────
          Mesma fonte e mesmo filtro de período da tabela abaixo, para que
          os totais batam com o Dashboard e com todo o resto do sistema.
          Calculado no cliente a partir de `vendas`, que já é exatamente o
          resultado filtrado que a tabela exibe. */}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <DashVenda
          rotulo="Vendas totais"
          qtd={vendas.length}
          valor={totalVendas}
          cor="bg-primary"
          textoClaro
          avaliacoes={avaliacoesPorAvaliador.total}
        />
        <DashVenda
          rotulo="Dr. Leandro de Souza"
          qtd={porNome('Dr. Leandro Linhares').qtd}
          valor={porNome('Dr. Leandro Linhares').valor}
          cor="bg-info"
          textoClaro
          avaliacoes={
            avaliacoesPorAvaliador.porId[
              dentistas.find((d) => /leandro linhares/i.test(d.nome || ''))?.id ?? '__'
            ] ?? 0
          }
        />
        <DashVenda
          rotulo="Dra. Stephani Bitti"
          qtd={porNome('STEPHANI BITTI SALAZAR').qtd}
          valor={porNome('STEPHANI BITTI SALAZAR').valor}
          cor="bg-[hsl(var(--gold-ink))]"
          textoClaro
          avaliacoes={
            avaliacoesPorAvaliador.porId[
              dentistas.find((d) => /stephani/i.test(d.nome || ''))?.id ?? '__'
            ] ?? 0
          }
        />
        <DashVenda
          rotulo="Vendas diretas"
          qtd={porNome('CONVERSÃO DIRETA').qtd}
          valor={porNome('CONVERSÃO DIRETA').valor}
          cor="bg-success"
          textoClaro
          avaliacoes={
            avaliacoesPorAvaliador.porId[
              dentistas.find((d) => /convers(ã|a)o direta/i.test(d.nome || ''))?.id ?? '__'
            ] ?? 0
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Vendas com origem da venda <strong className="text-foreground">Tráfego Pago</strong>{' '}
          alimentam automaticamente o realizado da Sala de Controle Comercial.
        </p>
        <Link
          to="/comercial/sala-de-controle"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[11.5px] font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ExternalLink className="size-3" />
          Sala de Controle
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-4 bg-muted/20 p-4 rounded-lg border">
        <div className="w-full sm:w-[300px]">
          <Label className="mb-2 block text-slate-700 dark:text-slate-300">Buscar Paciente</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Nome do paciente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <div className="rounded-md border bg-white dark:bg-slate-900 overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-100 dark:bg-slate-800">
            <TableRow>
              <TableHead>Paciente</TableHead>
              <TableHead>Avaliação</TableHead>
              <TableHead>Fechamento</TableHead>
              <TableHead>Valor Total</TableHead>
              <TableHead>Entrada</TableHead>
              <TableHead>% Ent.</TableHead>
              <TableHead>Avaliador</TableHead>
              <TableHead>CRC</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">
                  Carregando...
                </TableCell>
              </TableRow>
            ) : vendas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  Nenhuma venda encontrada.
                </TableCell>
              </TableRow>
            ) : (
              vendas.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-medium">{v.paciente_nome}</TableCell>
                  <TableCell>{formatDate(v.data_original)}</TableCell>
                  <TableCell>{formatDate(v.data_fechamento)}</TableCell>
                  <TableCell>{formatCurrency(v.valor_tratamento)}</TableCell>
                  <TableCell>{formatCurrency(v.valor_entrada)}</TableCell>
                  <TableCell>
                    {v.valor_tratamento > 0
                      ? ((v.valor_entrada / v.valor_tratamento) * 100).toFixed(2)
                      : '0.00'}
                    %
                  </TableCell>
                  <TableCell>{v.dentistas_avaliadores?.nome || '-'}</TableCell>
                  <TableCell>{v.crc_comercial?.nome || '-'}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEdit(v)}
                      title="Editar Venda"
                    >
                      <Edit2 className="w-4 h-4 text-blue-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(v.id)}
                      title="Excluir Venda"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Venda Concretizada</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label>Paciente</Label>
                <Input
                  value={selectedVenda?.paciente_nome || ''}
                  onChange={(e) =>
                    setSelectedVenda({ ...selectedVenda, paciente_nome: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>Data Avaliação</Label>
                <Input
                  type="date"
                  value={selectedVenda?.data_original || ''}
                  onChange={(e) =>
                    setSelectedVenda({ ...selectedVenda, data_original: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>Data Fechamento</Label>
                <Input
                  type="date"
                  value={selectedVenda?.data_fechamento || ''}
                  onChange={(e) =>
                    setSelectedVenda({ ...selectedVenda, data_fechamento: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Valor Total</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={selectedVenda?.valor_tratamento || ''}
                  onChange={(e) =>
                    setSelectedVenda({ ...selectedVenda, valor_tratamento: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label>Valor Entrada</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={selectedVenda?.valor_entrada || ''}
                  onChange={(e) =>
                    setSelectedVenda({ ...selectedVenda, valor_entrada: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Dentista Avaliador</Label>
                <Select
                  value={selectedVenda?.dentista_avaliador}
                  onValueChange={(v) =>
                    setSelectedVenda({ ...selectedVenda, dentista_avaliador: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum</SelectItem>
                    {dentistas.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>CRC Comercial</Label>
                <Select
                  value={selectedVenda?.crc}
                  onValueChange={(v) => setSelectedVenda({ ...selectedVenda, crc: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum</SelectItem>
                    {crcs.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label>F. Pagamento</Label>
                <Select
                  value={selectedVenda?.forma_pagamento}
                  onValueChange={(v) => setSelectedVenda({ ...selectedVenda, forma_pagamento: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pix">Pix</SelectItem>
                    <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                    <SelectItem value="Crédito">Crédito</SelectItem>
                    <SelectItem value="Débito">Débito</SelectItem>
                    <SelectItem value="Cheque">Cheque</SelectItem>
                    <SelectItem value="Transferência">Transferência</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Destino Pgto</Label>
                <Select
                  value={selectedVenda?.destino_pagamento}
                  onValueChange={(v) =>
                    setSelectedVenda({ ...selectedVenda, destino_pagamento: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SICOOB PF 16004-0">SICOOB PF 16004-0</SelectItem>
                    <SelectItem value="SANTANDER PJ VO">SANTANDER PJ VO</SelectItem>
                    <SelectItem value="SICOOB PJ SFO">SICOOB PJ SFO</SelectItem>
                    <SelectItem value="EM MÃOS">EM MÃOS</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Destino Fiscal</Label>
                <Select
                  value={selectedVenda?.destino_fiscal}
                  onValueChange={(v) => setSelectedVenda({ ...selectedVenda, destino_fiscal: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PESSOA FISICA">PF</SelectItem>
                    <SelectItem value="VITALI ODONTOLOGIA">VITALI</SelectItem>
                    <SelectItem value="SOUZA FILHO ODONTOLOGIA">SFO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Origem da Indicação</Label>
              <Select
                value={selectedVenda?.origem_id}
                onValueChange={(v) => setSelectedVenda({ ...selectedVenda, origem_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Nenhum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Nenhum</SelectItem>
                  {origens.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* ORIGEM DA VENDA — campo próprio (29/11/2026).
                Não se mistura com "Origem da Indicação": aquela diz como o
                paciente chegou; esta diz qual canal PAGO produziu a venda.
                Marcar "Tráfego Pago" aqui é o que faz a venda aparecer na
                Sala de Controle Comercial. */}
            <div className="grid gap-2">
              <Label>Origem da Venda</Label>
              <Select
                value={selectedVenda?.origem_venda_id || 'nenhum'}
                onValueChange={(v) => setSelectedVenda({ ...selectedVenda, origem_venda_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Nenhum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Nenhum</SelectItem>
                  {origensVenda.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10.5px] leading-tight text-muted-foreground">
                Só a origem <strong className="text-foreground">Tráfego Pago</strong> lança a venda
                na Sala de Controle. As vendas antigas ficam sem marcação até serem revisadas.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={saveEdit} disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
