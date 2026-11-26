/**
 * Lista dos tomadores SEM NENHUM documento fiscal em 2026: nao tem NFS-e e nao
 * tem recibo do Receita Saude. E a fila de trabalho real da regularizacao.
 *
 * Nao entra aqui quem tem recibo parcial — esse caso ja aparece na coluna
 * "Recibo PF" do Por cenario, porque falta apenas complemento.
 */
import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Download, Search } from 'lucide-react'
import { getKpiLacuna, getCobertura, type SemDocumento } from '@/lib/kpiLacuna'

const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const CEN: Record<string, string> = {
  SEM_NOTA: '1. Sem nota',
  NOTA_A_MENOR: '2. Nota a menor',
  NOTA_A_MAIOR: '3. Nota a maior',
  NOTA_DE_VENDA_ANTERIOR: '4. Venda anterior',
  NOTA_SEM_VENDA: '5. Sem venda',
  OK: '6. Correto',
}

export default function SemDocumento({ lista }: { lista: SemDocumento[] }) {
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState<'valor' | 'nome'>('valor')
  const kpi = getKpiLacuna()

  const filtrada = useMemo(() => {
    const t = busca.trim().toLowerCase()
    let base = lista
    if (t) {
      const doc = t.replace(/\D/g, '')
      base = lista.filter((x) => x.nome.toLowerCase().includes(t) || (!!doc && x.doc.includes(doc)))
    }
    return [...base].sort((a, b) =>
      ordem === 'valor' ? b.falta - a.falta : a.nome.localeCompare(b.nome, 'pt-BR'),
    )
  }, [lista, busca, ordem])

  const total = filtrada.reduce((s, x) => s + x.falta, 0)

  function baixarCsv() {
    const linhas = [
      ['Tomador', 'CPF/CNPJ', 'Cenario', 'Venda 2026', 'Nota emitida', 'Falta documentar'],
      ...filtrada.map((x) => [
        x.nome,
        x.doc,
        CEN[x.classe] || x.classe,
        x.venda.toFixed(2).replace('.', ','),
        x.nota.toFixed(2).replace('.', ','),
        x.falta.toFixed(2).replace('.', ','),
      ]),
    ]
    const csv = linhas
      .map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'tomadores-sem-documento-fiscal-2026.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!lista.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhum tomador sem documento publicado ainda.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="border-red-200 bg-red-50/50">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm text-red-900">
            <AlertTriangle className="h-4 w-4" />
            {lista.length} tomadores sem nenhum documento fiscal em 2026
          </CardTitle>
          <p className="text-xs text-red-800/80">
            Não têm NFS-e emitida <b>e</b> não têm recibo no Receita Saúde. É a fila de
            regularização de verdade — o restante do painel já tem pelo menos uma das duas fontes.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-red-200 bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Valor sem documento
              </div>
              <div className="mt-0.5 text-lg font-bold tabular-nums text-red-800">
                {brl(kpi?.valor_sem_documento ?? total)}
              </div>
            </div>
            <div className="rounded-lg border bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Lacuna total (com parciais)
              </div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">{brl(kpi?.lacuna ?? 0)}</div>
            </div>
            <div className="rounded-lg border bg-white px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Recibo parcial (complemento)
              </div>
              <div className="mt-0.5 text-lg font-bold tabular-nums">
                {kpi?.n_parcial ?? 0}{' '}
                <span className="text-xs font-normal text-muted-foreground">
                  · {brl(kpi?.valor_parcial ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <CardTitle className="text-sm">Quem não tem nenhum documento</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Ordenado por valor. Clique no cabeçalho da coluna para reordenar.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar nome ou CPF…"
                  className="w-56 rounded-md border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-foreground/40"
                />
              </div>
              <button
                type="button"
                onClick={baixarCsv}
                className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[600px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted/70">
                <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 text-left font-semibold">#</th>
                  <th
                    className="cursor-pointer px-3 py-2 text-left font-semibold"
                    onClick={() => setOrdem('nome')}
                  >
                    Tomador
                  </th>
                  <th className="px-3 py-2 text-left font-semibold">CPF/CNPJ</th>
                  <th className="px-3 py-2 text-left font-semibold">Cenário</th>
                  <th className="px-3 py-2 text-right font-semibold">Venda 2026</th>
                  <th
                    className="cursor-pointer px-3 py-2 text-right font-semibold"
                    onClick={() => setOrdem('valor')}
                  >
                    Falta documentar
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrada.map((x, i) => (
                  <tr key={x.doc + i} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="px-3 py-2 text-[11px] text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2 font-medium">{x.nome || '—'}</td>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                      {x.doc.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="outline" className="text-[10px] font-normal">
                        {CEN[x.classe] || x.classe}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {brl(x.venda)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-red-800">
                      {brl(x.falta)}
                    </td>
                  </tr>
                ))}
                {filtrada.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      Nenhum tomador encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="sticky bottom-0 bg-muted/70">
                <tr className="text-xs font-semibold">
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2">
                    {filtrada.length} tomador{filtrada.length === 1 ? '' : 'es'}
                  </td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2 text-right tabular-nums text-red-800">{brl(total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50/40">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4" />
            Limites desta leitura
          </CardTitle>
          <p className="text-xs text-amber-800/80">
            O que a base <b>não</b> alcança. Sem isto o número acima pareceria absoluto — e não é.
          </p>
        </CardHeader>
        <CardContent className="space-y-1.5 text-xs text-amber-900/90">
          {getCobertura() ? (
            <>
              <p>
                <b>
                  Base com corte em {getCobertura()!.ultima_nota.split('-').reverse().join('/')}
                </b>{' '}
                — a última venda registrada é desta data. Emissões e vendas posteriores não entram
                nesta conta.
              </p>
              {getCobertura()!.n_tomadores_sem_cpf > 0 && (
                <p>
                  <b>{getCobertura()!.n_tomadores_sem_cpf} tomador sem CPF/CNPJ no Clinicorp</b> (
                  {brl(getCobertura()!.valor_tomadores_sem_cpf)}):{' '}
                  {getCobertura()!
                    .tomadores_sem_cpf.map((t) => t.nome)
                    .join(', ')}
                  . Não há como cruzar com recibo nem cobrar documento sem identificar a pessoa.
                </p>
              )}
              <p>
                <b>{getCobertura()!.recibos_titular_divergente} recibos</b> (
                {brl(getCobertura()!.valor_titular_divergente)}) foram emitidos para um beneficiário
                diferente de quem pagou. O recibo é atribuído a quem <b>recebeu o serviço</b> — é
                essa pessoa que tem a venda no Clinicorp.
              </p>
            </>
          ) : (
            <p>Metadados de cobertura não publicados.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Como este número é calculado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            A lacuna é somada <b>tomador por tomador</b>:{' '}
            <code className="rounded bg-muted px-1">max(0, venda − nota − recibo)</code>. Antes o
            painel fazia <code className="rounded bg-muted px-1">venda total − nota total</code>, e
            isso permitia que a nota emitida a maior para um tomador abatesse a falta de outro —
            pessoas diferentes, documentos que não se comunicam.
          </p>
          <p>
            O recibo do Receita Saúde entra como documento válido: é renda declarada e tributada no
            Carnê-Leão, não omissão.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
