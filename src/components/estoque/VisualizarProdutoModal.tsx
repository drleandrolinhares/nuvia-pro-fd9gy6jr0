import { useState, useEffect } from 'react'
import { format, parseISO } from 'date-fns'
import { Loader2, ArrowDownRight, ArrowUpRight, Package } from 'lucide-react'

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

  const [camposExtras, setCamposExtras] = useState<{ nome: string; valor: string }[]>([])

  useEffect(() => {
    if (open && produto) {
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
                    return (
                      <Card
                        key={idx}
                        className="border-l-4 border-l-emerald-500 border-y-emerald-100 border-r-emerald-100 bg-emerald-50/60"
                      >
                        <CardContent className="p-3 text-sm">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-emerald-700">
                              +{ent.quantidade_comprada} unidades
                            </span>
                            <span className="text-xs text-emerald-700/70">
                              {ent.data_entrada
                                ? format(parseISO(ent.data_entrada), 'dd/MM/yyyy HH:mm')
                                : '-'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            Fornecedor: {ent.fornecedores?.nome || '-'}
                          </p>
                          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                            <p className="text-xs text-emerald-800">
                              Unitário:{' '}
                              <strong className="tabular-nums">
                                {unitario != null
                                  ? `R$ ${unitario.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                  : '—'}
                              </strong>
                            </p>
                            <p className="text-xs text-slate-600">
                              Total:{' '}
                              <span className="tabular-nums font-semibold text-slate-800">
                                R${' '}
                                {(ent.preco_total ?? 0).toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            </p>
                          </div>
                        </CardContent>
                      </Card>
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
