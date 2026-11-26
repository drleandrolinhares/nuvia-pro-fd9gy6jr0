/**
 * Conciliar — DUAS ANÁLISES, dois sentidos.
 *
 * ANÁLISE 2 (aba principal): PAGAMENTO -> DOCUMENTO
 *   Para cada real recebido (PaymentDate), existe nota ou recibo que cubra?
 *   É o "acusar a falta de nota" que o Leandro pediu. A fonte é o pagamento
 *   do Clinicorp, nunca a soma das parcelas do plano (parcela vencida e não
 *   paga inflava o número: Marcia Regina aparecia com R$ 23.487,50 quando o
 *   real recebido era R$ 12.925,46).
 *
 * ANÁLISE 1: DOCUMENTO -> PAGAMENTO
 *   Para cada documento emitido, existe recebimento que o justifique?
 *   Pega nota emitida para quem não pagou nada, ou muito acima do pago.
 */
import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, CheckCircle2, Search } from 'lucide-react'
import type { CasoCaixa, Analise1Tomador, DoisSentidos } from '@/lib/conciliacaoDados'

const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const dt = (s: string) => {
  if (!s) return '—'
  const [a, m, d] = s.split('-')
  return `${d}/${m}/${a}`
}

export default function Conciliar({ dados }: { dados: DoisSentidos | null }) {
  const [sentido, setSentido] = useState<'pagamento' | 'documento'>('pagamento')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState('')
  const [limite, setLimite] = useState(50)

  const fila = dados?.analise2?.tomadores || []
  const avulsos = dados?.analise1?.tomadores || []

  const filtrada = useMemo(() => {
    const t = busca.trim().toLowerCase()
    const base =
      sentido === 'pagamento'
        ? fila
        : avulsos.map((a) => ({
            doc: a.doc,
            nome: a.nome,
            recebido: a.recebido,
            documentado: a.emitido,
            falta: a.excedente,
            n_pagamentos: 0,
            pagamentos: [],
            documentos: a.documentos,
            _classe: a.classe,
          }))
    const comFiltro = t
      ? (base as any[]).filter(
          (c) => (c.nome || '').toLowerCase().includes(t) || c.doc.includes(t.replace(/\D/g, '')),
        )
      : base
    return (comFiltro as any[]).slice(0, limite)
  }, [sentido, busca, limite, fila, avulsos])

  if (!dados) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Nenhuma análise publicada ainda.
        </CardContent>
      </Card>
    )
  }

  const recebido = dados.recebido
  const semDoc = dados.recebido_sem_documento
  const pct = recebido > 0 ? (semDoc / recebido) * 100 : 0
  const faltaVisivel = filtrada.reduce((s: number, c: any) => s + (c.falta || 0), 0)

  return (
    <div className="space-y-3">
      {/* ------------------------------------------------ dois sentidos */}
      <div className="grid gap-3 lg:grid-cols-2">
        <button
          type="button"
          onClick={() => setSentido('pagamento')}
          className={`rounded-lg border-2 p-3 text-left transition ${
            sentido === 'pagamento'
              ? 'border-red-400 bg-red-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="h-4 w-4 text-red-600" />
            <span className="text-[11px] font-bold uppercase tracking-wide text-red-900">
              Análise 2 · pagamento → documento
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-700">
            <b>O dinheiro que entrou</b> e não tem nota nem recibo.
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-red-800">{brl(semDoc)}</p>
          <p className="text-[11px] text-muted-foreground">
            {dados.n_tomadores_devendo_documento} pacientes · de {brl(recebido)} recebidos (
            {pct.toFixed(1)}%)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSentido('documento')}
          className={`rounded-lg border-2 p-3 text-left transition ${
            sentido === 'documento'
              ? 'border-amber-400 bg-amber-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <ArrowUpRight className="h-4 w-4 text-amber-600" />
            <span className="text-[11px] font-bold uppercase tracking-wide text-amber-900">
              Análise 1 · documento → pagamento
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-700">
            <b>Nota ou recibo emitido</b> sem recebimento que justifique.
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-800">
            {brl(dados.analise1.excedente)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {dados.analise1.n} pacientes · documento acima do recebido
          </p>
        </button>
      </div>

      {/* ------------------------------------------------ barra de contexto */}
      <Card>
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted-foreground">
              Recebido em {dados.ano} (data do pagamento no Clinicorp):{' '}
              <b className="tabular-nums text-foreground">{brl(recebido)}</b>
            </span>
            {dados.pagamentos_sem_cpf?.n > 0 && (
              <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">
                {dados.pagamentos_sem_cpf.n} pagamentos sem CPF/CNPJ (
                {brl(dados.pagamentos_sem_cpf.valor)}) ficam fora da conta
              </span>
            )}
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-red-500" style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          <p className="mt-1 text-[10.5px] text-muted-foreground">
            a parte vermelha é o recebido que está sem documento
          </p>
        </CardContent>
      </Card>

      {/* ------------------------------------------------ lista */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <CardTitle className="text-sm">
                {sentido === 'pagamento'
                  ? 'Pagou e não tem documento'
                  : 'Documento sem pagamento que justifique'}
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {sentido === 'pagamento'
                  ? 'Cada linha é dinheiro que entrou. Clique para ver os pagamentos e o que foi emitido.'
                  : 'Cada linha é documento emitido acima do que foi recebido. Clique para ver as notas.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar paciente ou CPF…"
                  className="w-56 rounded-md border border-input bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-foreground/40"
                />
              </div>
              <select
                value={limite}
                onChange={(e) => setLimite(Number(e.target.value))}
                className="rounded-md border border-input bg-background px-2 py-1.5 text-xs"
              >
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={99999}>todos</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-muted/70">
                <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 text-left font-semibold">Paciente</th>
                  <th className="px-3 py-2 text-left font-semibold">CPF/CNPJ</th>
                  <th className="px-3 py-2 text-right font-semibold">Recebido</th>
                  <th className="px-3 py-2 text-right font-semibold">Documentado</th>
                  <th className="px-3 py-2 text-right font-semibold">
                    {sentido === 'pagamento' ? 'Falta' : 'Excedente'}
                  </th>
                  <th className="px-3 py-2 text-center font-semibold">
                    {sentido === 'pagamento' ? 'Pagamentos' : 'Notas'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrada.map((c: any) => {
                  const exp = aberto === c.doc
                  return (
                    <>
                      <tr
                        key={c.doc}
                        onClick={() => setAberto(exp ? '' : c.doc)}
                        className="cursor-pointer border-b last:border-0 hover:bg-muted/40"
                      >
                        <td className="px-3 py-2 font-medium">{c.nome || '—'}</td>
                        <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                          {c.doc}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{brl(c.recebido)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                          {brl(c.documentado)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-red-800">
                          {brl(c.falta)}
                        </td>
                        <td className="px-3 py-2 text-center text-xs text-muted-foreground">
                          {sentido === 'pagamento' ? c.n_pagamentos : c.documentos.length}
                        </td>
                      </tr>
                      {exp && (
                        <tr key={c.doc + '-d'} className="bg-slate-50">
                          <td colSpan={6} className="px-3 py-3">
                            <div className="grid gap-3 md:grid-cols-2">
                              {sentido === 'pagamento' && (
                                <div>
                                  <p className="mb-1 text-[11px] font-bold uppercase text-slate-600">
                                    Pagamentos recebidos ({c.pagamentos.length})
                                  </p>
                                  <ul className="space-y-0.5 text-[11px]">
                                    {c.pagamentos.map((p: any, i: number) => (
                                      <li
                                        key={i}
                                        className="flex justify-between gap-2 rounded border border-slate-200 bg-white px-2 py-0.5"
                                      >
                                        <span className="tabular-nums">{dt(p.data)}</span>
                                        <span className="text-muted-foreground">{p.forma}</span>
                                        <span className="font-semibold tabular-nums">
                                          {brl(p.valor)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              <div>
                                <p className="mb-1 text-[11px] font-bold uppercase text-slate-600">
                                  Documentos emitidos ({c.documentos.length})
                                </p>
                                {c.documentos.length === 0 ? (
                                  <p className="flex items-center gap-1 text-[11px] text-red-700">
                                    <AlertTriangle className="h-3 w-3" /> nenhum documento emitido
                                  </p>
                                ) : (
                                  <ul className="space-y-0.5 text-[11px]">
                                    {c.documentos.map((d: any) => (
                                      <li
                                        key={d.chave}
                                        className="flex justify-between gap-2 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5"
                                      >
                                        <span className="font-mono">
                                          {d.chave.startsWith('recibo') ? 'Recibo' : 'NFS-e'}{' '}
                                          {d.numero}
                                        </span>
                                        <span className="text-muted-foreground">
                                          {dt(d.data)} · {d.empresa || 'Receita Saúde'}
                                        </span>
                                        <span className="font-semibold tabular-nums">
                                          {brl(d.valor)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
                {filtrada.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                      <CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-emerald-600" />
                      Nada nesta visão — tudo documentado.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="sticky bottom-0 bg-muted/70">
                <tr className="text-xs font-semibold">
                  <td className="px-3 py-2" colSpan={4}>
                    {filtrada.length} paciente(s) nesta visão
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-red-800">
                    {brl(faltaVisivel)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Por que os dois sentidos importam</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            <b className="text-foreground">Análise 2 (pagamento → documento)</b> responde “entrou
            dinheiro e não emiti nota?”. É a que mede risco fiscal de omissão. Usa a{' '}
            <b>data do pagamento</b> no Clinicorp — nunca a soma das parcelas do plano, porque
            parcela vencida e não paga não é dinheiro recebido.
          </p>
          <p>
            <b className="text-foreground">Análise 1 (documento → pagamento)</b> responde “emiti
            nota sem ter recebido?”. Pega nota adiantada, nota de outro tomador e erro de valor.
          </p>
          <p className="text-amber-800">
            Só olhar um dos lados esconde metade do problema: sem a análise 2, dinheiro sem nota
            passa despercebido; sem a 1, nota sem lastro também.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
