import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'
import {
  Loader2,
  ArrowDownRight,
  ArrowUpRight,
  Package,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Minus,
  X,
} from 'lucide-react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Produto, fetchProdutoMovimentacoes } from '@/services/produtos'
import { supabase } from '@/lib/supabase/client'
import './estoque-dark-header.css'

interface VisualizarProdutoModalProps {
  produto: Produto | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function VisualizarProdutoModal({
  produto,
  open,
  onOpenChange,
}: VisualizarProdutoModalProps) {
  const [entradas, setEntradas] = useState<any[]>([])
  const [saidas, setSaidas] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  /** id da entrada com o detalhamento aberto */
  const [detalheEntrada, setDetalheEntrada] = useState<string | null>(null)

  const fmt2 = (v: number) =>
    Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const [camposExtras, setCamposExtras] = useState<{ nome: string; valor: string }[]>([])

  useEffect(() => {
    if (open && produto) {
      setDetalheEntrada(null)
      loadMovimentacoes()
      loadCamposExtras()
    }
  }, [open, produto])

  const loadCamposExtras = async () => {
    if (!produto) return

    let fieldsConfig: any[] = []
    if (produto.especialidade_id) {
      const { data } = await supabase
        .from('especialidade_campos')
        .select(`
          campo_id,
          campos_personalizados ( nome )
        `)
        .eq('especialidade_id', produto.especialidade_id)
        .eq('ativo', true)

      if (data) fieldsConfig = data
    }

    const { data: valuesData } = await supabase
      .from('produto_campos_valores')
      .select(`
        campo_id,
        valor,
        campos_personalizados ( nome )
      `)
      .eq('produto_id', produto.id)

    const valuesMap = new Map()
    if (valuesData) {
      valuesData.forEach((v) => {
        valuesMap.set(v.campo_id, v.valor)
      })
    }

    const result: { nome: string; valor: string }[] = []

    fieldsConfig.forEach((fc) => {
      result.push({
        nome: fc.campos_personalizados?.nome || 'Campo',
        valor: valuesMap.get(fc.campo_id) || '-',
      })
      valuesMap.delete(fc.campo_id)
    })

    if (valuesData) {
      valuesData.forEach((v) => {
        if (valuesMap.has(v.campo_id)) {
          result.push({
            nome: (v.campos_personalizados as any)?.nome || 'Campo Extra',
            valor: v.valor || '-',
          })
        }
      })
    }

    result.sort((a, b) => {
      const aLower = a.nome.toLowerCase()
      const bLower = b.nome.toLowerCase()

      const getWeight = (nome: string) => {
        if (nome.includes('diâmetro') || nome.includes('diametro') || nome === 'ø') return 1
        if (nome.includes('tamanho')) return 2
        return 3
      }

      const weightA = getWeight(aLower)
      const weightB = getWeight(bLower)

      if (weightA !== weightB) return weightA - weightB
      return a.nome.localeCompare(b.nome)
    })

    setCamposExtras(result)
  }

  const loadMovimentacoes = async () => {
    if (!produto) return
    setLoading(true)
    const { entradas: ent, saidas: sai } = await fetchProdutoMovimentacoes(produto.id)
    setEntradas(ent)
    setSaidas(sai)
    setLoading(false)
  }

  if (!produto) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Package className="w-5 h-5 text-amber-500" />
            Detalhes do Produto
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-slate-500">Nome</p>
              <p className="font-semibold text-slate-900">{produto.nome}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Marca</p>
              <p className="font-semibold text-slate-900">{produto.marca || '-'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Especialidade</p>
              <Badge variant="secondary" className="mt-1">
                {produto.especialidades?.nome || 'Não classificado'}
              </Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Estoque Atual</p>
              <p
                className={`font-bold text-lg ${
                  !produto.alerta_prazo_dias &&
                  produto.quantidade_estoque <= (produto.quantidade_minima || 0)
                    ? 'text-red-600'
                    : 'text-slate-900'
                }`}
              >
                {produto.quantidade_estoque}
              </p>
            </div>
            {!produto.alerta_prazo_dias ? (
              <div>
                <p className="text-sm font-medium text-slate-500">Estoque Mínimo</p>
                <p className="font-semibold text-slate-900">{produto.quantidade_minima || 0}</p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-500">Próxima Revisão</p>
                <p className="font-semibold text-slate-900 text-amber-600">
                  {produto.data_proxima_revisao
                    ? format(parseISO(produto.data_proxima_revisao), 'dd/MM/yyyy')
                    : 'Prazo não definido'}
                </p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-slate-500">Critério de Consumo</p>
              <Badge variant="outline" className="mt-1 font-medium bg-slate-100">
                {produto.referencia_consumo === 'itens_embalagem'
                  ? 'Itens na Embalagem'
                  : 'Qtd Comprada'}
              </Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Sala / Armário</p>
              <p className="font-semibold text-slate-900">
                {produto.sala || '-'} {produto.numero_armario ? `/ ${produto.numero_armario}` : ''}
              </p>
            </div>
            <div className="col-span-2 md:col-span-3 bg-slate-50/80 p-3 rounded-lg border border-slate-100 mt-2 flex flex-col gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">Código de Barras</p>
                <p className="font-mono text-sm text-slate-900 mt-1 break-all">
                  {produto.codigo_barras || '-'}
                </p>
              </div>
              {produto.observacoes && (
                <div className="border-t border-slate-200 pt-2">
                  <p className="text-sm font-medium text-slate-500">Observações</p>
                  <p className="text-sm text-slate-900 mt-1 whitespace-pre-wrap">
                    {produto.observacoes}
                  </p>
                </div>
              )}
            </div>
          </div>

          {camposExtras.length > 0 && (
            <div className="estoque-navy-panel bg-[#1a2a4a] text-white p-5 rounded-xl space-y-4 shadow-sm animate-fade-in">
              <h3 className="font-bold text-[#d4af37] text-sm uppercase tracking-wider border-b border-white/10 pb-2">
                Dados Adicionais
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {camposExtras.map((campo, idx) => (
                  <div key={idx}>
                    <p className="text-xs font-medium text-slate-300">{campo.nome}</p>
                    <p className="font-semibold text-white mt-1">{campo.valor}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-bold text-emerald-700">
                  <ArrowDownRight className="h-4 w-4 text-emerald-600" />
                  Últimas Entradas
                </h3>
                {entradas.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">Nenhuma entrada registrada.</p>
                ) : (
                  entradas.map((ent, idx) => {
                    const unitario =
                      ent.preco_unitario != null
                        ? Number(ent.preco_unitario)
                        : ent.quantidade_comprada > 0 && ent.preco_total != null
                          ? Number(ent.preco_total) / Number(ent.quantidade_comprada)
                          : null
                    // entrada seguinte na lista = compra anterior (mais antiga)
                    const anterior = entradas[idx + 1]
                    const unitAnterior =
                      anterior?.preco_unitario != null
                        ? Number(anterior.preco_unitario)
                        : anterior?.quantidade_comprada > 0 && anterior?.preco_total != null
                          ? Number(anterior.preco_total) / Number(anterior.quantidade_comprada)
                          : null
                    const variacao =
                      unitario != null && unitAnterior != null && unitAnterior > 0
                        ? ((unitario - unitAnterior) / unitAnterior) * 100
                        : null
                    const qtdEmb = ent.quantidade_por_embalagem || ent.quantidade_embalagem || null
                    const unidade = ent.embalagem_descricao || ent.unidade_consumo || null
                    const aberto = detalheEntrada === (ent.id || String(idx))
                    const porUnidadeConsumo =
                      unitario != null && qtdEmb && qtdEmb > 1 ? unitario / qtdEmb : null

                    return (
                      <div key={ent.id || idx}>
                        <button
                          type="button"
                          onClick={() => setDetalheEntrada(aberto ? null : ent.id || String(idx))}
                          className="w-full text-left"
                        >
                          <Card
                            className={`border-l-4 border-l-emerald-500 border-y-emerald-100 border-r-emerald-100 bg-emerald-50/60 transition-shadow hover:shadow-card-hover ${
                              aberto ? 'ring-2 ring-emerald-400/50' : ''
                            }`}
                          >
                            <CardContent className="p-3 text-sm">
                              <div className="mb-1 flex items-start justify-between gap-2">
                                <span className="font-bold text-emerald-700">
                                  +{ent.quantidade_comprada} unidades
                                  {qtdEmb ? (
                                    <span className="ml-1 text-[11px] font-medium text-emerald-700/80">
                                      ({qtdEmb}× {unidade || 'emb.'})
                                    </span>
                                  ) : null}
                                </span>
                                <span className="flex shrink-0 items-center gap-1 text-xs text-emerald-700/70">
                                  {ent.data_entrada
                                    ? format(parseISO(ent.data_entrada), 'dd/MM/yyyy')
                                    : '-'}
                                  <ChevronRight
                                    className={`h-3.5 w-3.5 transition-transform ${aberto ? 'rotate-90' : ''}`}
                                  />
                                </span>
                              </div>
                              <p className="text-xs text-slate-600">
                                {ent.marca_snapshot || ent.marca || 'marca não informada'} ·{' '}
                                {ent.fornecedores?.nome || 'sem fornecedor'}
                              </p>
                              <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                <p className="text-xs text-emerald-800">
                                  Unitário:{' '}
                                  <strong className="tabular-nums">
                                    {unitario != null ? `R$ ${fmt2(unitario)}` : '—'}
                                  </strong>
                                </p>
                                <p className="text-xs text-slate-600">
                                  Total:{' '}
                                  <span className="tabular-nums font-semibold text-slate-800">
                                    R$ {fmt2(ent.preco_total ?? 0)}
                                  </span>
                                </p>
                                {variacao != null && Math.abs(variacao) >= 0.01 && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                                      variacao > 0
                                        ? 'bg-red-100 text-red-700'
                                        : 'bg-emerald-100 text-emerald-700'
                                    }`}
                                    title={`vs. compra de ${anterior?.data_entrada ? format(parseISO(anterior.data_entrada), 'dd/MM/yyyy') : 'antes'}`}
                                  >
                                    {variacao > 0 ? (
                                      <TrendingUp className="h-3 w-3" />
                                    ) : (
                                      <TrendingDown className="h-3 w-3" />
                                    )}
                                    {variacao > 0 ? '+' : ''}
                                    {variacao.toFixed(1)}%
                                  </span>
                                )}
                                {variacao != null && Math.abs(variacao) < 0.01 && (
                                  <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1 py-0.5 text-[10.5px] font-semibold text-slate-600">
                                    <Minus className="h-3 w-3" /> mesmo preço
                                  </span>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </button>

                        {aberto && (
                          <div className="mt-1 rounded-lg border border-emerald-200 bg-white p-3">
                            <div className="mb-2 flex items-center justify-between">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                                Detalhe da compra
                              </p>
                              <button
                                type="button"
                                onClick={() => setDetalheEntrada(null)}
                                className="text-slate-400 hover:text-slate-700"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Produto na compra</dt>
                                <dd className="font-medium text-slate-800">
                                  {ent.produto_nome_snapshot || produto.nome}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Marca</dt>
                                <dd className="font-medium text-slate-800">
                                  {ent.marca_snapshot || 'não informada'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">
                                  Quantidade comprada
                                </dt>
                                <dd className="font-medium tabular-nums text-slate-800">
                                  {ent.quantidade_comprada}
                                  {qtdEmb ? ` × ${qtdEmb} ${unidade || 'un.'}` : ''}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Total de unidades</dt>
                                <dd className="font-medium tabular-nums text-slate-800">
                                  {qtdEmb
                                    ? `${ent.quantidade_comprada * qtdEmb} ${unidade || 'un.'}`
                                    : `${ent.quantidade_comprada} un.`}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Valor unitário</dt>
                                <dd className="font-semibold tabular-nums text-slate-900">
                                  {unitario != null ? `R$ ${fmt2(unitario)}` : '—'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">
                                  Custo por {unidade || 'unidade'}
                                </dt>
                                <dd className="font-medium tabular-nums text-emerald-700">
                                  {porUnidadeConsumo != null
                                    ? `R$ ${fmt2(porUnidadeConsumo)}`
                                    : 'equivale ao unitário'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Fornecedor</dt>
                                <dd className="font-medium text-slate-800">
                                  {ent.fornecedores?.nome || 'não informado'}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[10.5px] text-slate-500">Data / NF</dt>
                                <dd className="font-medium tabular-nums text-slate-800">
                                  {ent.data_entrada
                                    ? format(parseISO(ent.data_entrada), 'dd/MM/yyyy HH:mm')
                                    : '—'}
                                  {ent.numero_nfe ? ` · NF ${ent.numero_nfe}` : ''}
                                </dd>
                              </div>
                              {ent.data_validade && (
                                <div>
                                  <dt className="text-[10.5px] text-slate-500">Validade</dt>
                                  <dd className="font-medium tabular-nums text-slate-800">
                                    {format(parseISO(ent.data_validade), 'dd/MM/yyyy')}
                                  </dd>
                                </div>
                              )}
                              {ent.observacoes && (
                                <div className="col-span-2">
                                  <dt className="text-[10.5px] text-slate-500">Observações</dt>
                                  <dd className="whitespace-pre-wrap text-slate-700">
                                    {ent.observacoes}
                                  </dd>
                                </div>
                              )}
                            </dl>
                            {anterior && (
                              <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                                Comparado com{' '}
                                <strong>{anterior.fornecedores?.nome || 'sem fornecedor'}</strong> ·{' '}
                                {anterior.marca_snapshot || 'marca não informada'} ·{' '}
                                {anterior.data_entrada
                                  ? format(parseISO(anterior.data_entrada), 'dd/MM/yyyy')
                                  : '—'}
                                {unitAnterior != null ? ` · R$ ${fmt2(unitAnterior)}/un.` : ''}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>

              <div className="space-y-3">
                <h3 className="flex items-center gap-2 font-bold text-red-700">
                  <ArrowUpRight className="h-4 w-4 text-red-600" />
                  Últimas Saídas
                </h3>
                {saidas.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">Nenhuma saída registrada.</p>
                ) : (
                  saidas.map((sai, idx) => (
                    <Card
                      key={idx}
                      className="border-l-4 border-l-red-500 border-y-red-100 border-r-red-100 bg-red-50/60"
                    >
                      <CardContent className="p-3 text-sm">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-bold text-red-700">-{sai.quantidade} unidades</span>
                          <span className="text-xs text-red-700/70">
                            {sai.data_saida
                              ? format(parseISO(sai.data_saida), 'dd/MM/yyyy HH:mm')
                              : '-'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge
                            variant="outline"
                            className="h-4 border-red-300 bg-red-100 py-0 text-[10px] text-red-700"
                          >
                            {sai.tipo_saida}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {sai.descricao || 'Sem descrição'}
                        </p>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
