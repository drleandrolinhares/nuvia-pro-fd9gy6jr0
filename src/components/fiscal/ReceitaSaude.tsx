/**
 * Aba "Receita Saúde": os recibos de pessoa física emitidos no Carnê-Leão,
 * com o nome do paciente resolvido pelo CPF na base do Clinicorp.
 *
 * Por que existe: as NFS-e das duas PJ saem da prefeitura, mas a receita de
 * pessoa física NÃO passa por lá — ela é documentada no Receita Saúde. Sem
 * esta aba, o painel fiscal mostrava só R$ 17.000,00 de nota por CPF e
 * acusava o resto da receita de PF como se fosse venda sem nota.
 *
 * Os dados vêm no mesmo payload autenticado de /backend/v1/fiscal (campo
 * `recibos`), então não há nada de paciente no bundle.
 */
import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileCheck2, Search } from 'lucide-react'

const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

type Item = { d: string; v: number; r: string }
type Paciente = { nome: string; cpf: string; n: number; valor: number; itens: Item[] }

export type ReceitaSaude = {
  ano: number
  recibos_ativos: number
  valor_total: number
  pacientes: number
  cancelados: number
  valor_cancelado: number
  com_nome: number
  pacientes_lista: Paciente[]
}

export default function ReceitaSaude({ dados }: { dados: ReceitaSaude | null }) {
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<string>('')

  const lista = dados?.pacientes_lista || []

  const filtrada = useMemo(() => {
    const t = busca.trim().toLowerCase()
    if (!t) return lista
    return lista.filter(
      (p) => p.nome.toLowerCase().includes(t) || p.cpf.includes(t.replace(/\D/g, '')),
    )
  }, [busca, lista])

  if (!dados) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhum recibo do Receita Saúde publicado ainda.
        </CardContent>
      </Card>
    )
  }

  const semNome = lista.filter((p) => p.nome.startsWith('CPF ')).length
  const totalFiltrado = filtrada.reduce((s, p) => s + p.valor, 0)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileCheck2 className="h-4 w-4 text-emerald-600" />
            Receita Saúde · recibos de pessoa física emitidos em {dados.ano}
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Fonte: Livro Caixa do Carnê-Leão (e-CAC). O livro não traz nome — cada CPF foi procurado
            na base do Clinicorp para recuperar o paciente. Somente recibos com situação
            <b> ATIVO</b> entram na conta.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi
              rotulo="Recibos ativos"
              valor={dados.recibos_ativos.toLocaleString('pt-BR')}
              nota="documentos válidos"
            />
            <Kpi
              rotulo="Valor total"
              valor={brl(dados.valor_total)}
              nota={`${dados.pacientes} pacientes`}
              destaque
            />
            <Kpi
              rotulo="Pacientes identificados"
              valor={`${dados.com_nome} de ${dados.pacientes}`}
              nota={semNome ? `${semNome} sem nome no Clinicorp` : 'todos identificados'}
            />
            <Kpi
              rotulo="Cancelados"
              valor={dados.cancelados.toLocaleString('pt-BR')}
              nota={`${brl(dados.valor_cancelado)} excluídos`}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <CardTitle className="text-sm">Recibos por paciente</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Clique na linha para ver cada recibo, com data, valor e número.
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome ou CPF…"
                className="w-64 rounded-md border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-foreground/40"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted/60">
                <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 text-left font-semibold">#</th>
                  <th className="px-3 py-2 text-left font-semibold">Paciente</th>
                  <th className="px-3 py-2 text-left font-semibold">CPF</th>
                  <th className="px-3 py-2 text-right font-semibold">Recibos</th>
                  <th className="px-3 py-2 text-right font-semibold">Valor</th>
                </tr>
              </thead>
              <tbody>
                {filtrada.map((p, i) => {
                  const semNomeAqui = p.nome.startsWith('CPF ')
                  const exp = aberto === p.cpf
                  return (
                    <>
                      <tr
                        key={p.cpf}
                        onClick={() => setAberto(exp ? '' : p.cpf)}
                        className="cursor-pointer border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="px-3 py-2 text-[11px] text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-2 font-medium">
                          {p.nome}
                          {semNomeAqui && (
                            <Badge variant="outline" className="ml-2 text-[10px] font-normal">
                              não está no Clinicorp
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                          {p.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}
                        </td>
                        <td className="px-3 py-2 text-right">{p.n}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {brl(p.valor)}
                        </td>
                      </tr>
                      {exp && (
                        <tr key={p.cpf + '-det'} className="bg-muted/20">
                          <td />
                          <td colSpan={4} className="px-3 py-3">
                            <div className="rounded-md border bg-background">
                              <table className="w-full text-xs">
                                <thead>
                                  <tr className="text-[10px] uppercase text-muted-foreground">
                                    <th className="px-3 py-1.5 text-left font-semibold">Data</th>
                                    <th className="px-3 py-1.5 text-left font-semibold">
                                      Nº do recibo
                                    </th>
                                    <th className="px-3 py-1.5 text-right font-semibold">Valor</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {p.itens.map((it, k) => (
                                    <tr key={k} className="border-t">
                                      <td className="px-3 py-1.5">{it.d}</td>
                                      <td className="px-3 py-1.5 font-mono">{it.r}</td>
                                      <td className="px-3 py-1.5 text-right tabular-nums">
                                        {brl(it.v)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
                {filtrada.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-muted-foreground">
                      Nenhum paciente encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="sticky bottom-0 bg-muted/60">
                <tr className="text-xs font-semibold">
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2">
                    {filtrada.length} paciente{filtrada.length === 1 ? '' : 's'}
                  </td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2 text-right">{filtrada.reduce((s, p) => s + p.n, 0)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{brl(totalFiltrado)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Por que esta aba existe</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            As NFS-e das duas pessoas jurídicas são emitidas no portal da Prefeitura de Linhares. A
            receita de <b>pessoa física</b> não passa por lá: ela é documentada no{' '}
            <b>Receita Saúde</b>, dentro do Carnê-Leão do e-CAC.
          </p>
          <p>
            Antes desta aba, o painel comparava a venda de PF no Clinicorp com a única NFS-e de CPF
            existente e classificava todo o resto como “sem nota” — um falso positivo, porque aquele
            valor estava declarado e tributado no Carnê-Leão.
          </p>
          <p>
            <b>Limite conhecido:</b> o Livro Caixa identifica o pagador apenas pelo CPF. Um paciente
            pode não estar na base do Clinicorp (recibo emitido para quem nunca foi cadastrado), e
            nesse caso a linha aparece com o CPF no lugar do nome.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function Kpi({
  rotulo,
  valor,
  nota,
  destaque,
}: {
  rotulo: string
  valor: string
  nota: string
  destaque?: boolean
}) {
  return (
    <div className="rounded-lg border bg-card px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {rotulo}
      </div>
      <div
        className={`mt-0.5 text-lg font-bold tabular-nums ${destaque ? 'text-emerald-700' : ''}`}
      >
        {valor}
      </div>
      <div className="text-[11px] text-muted-foreground">{nota}</div>
    </div>
  )
}
