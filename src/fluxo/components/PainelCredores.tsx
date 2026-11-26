import { useMemo, useState } from 'react'
import type { Credor, Snapshot, Titulo, Usuario } from '@/lib/tiposFluxo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import PagamentoModal from '@/fluxo/components/PagamentoModal'
import { labelForma } from '@/fluxo/lib/pagamento'
import { efetivarBaixa, ErroSessao } from '@/fluxo/lib/authFluxo'

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

const brlCurto = (v: number) =>
  v >= 1000
    ? `R$ ${(v / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`
    : brl(v)

const pct = (v: number) => `${v.toFixed(1).replace('.', ',').replace(',0', '')}%`

type TituloComCredor = Titulo & { credor: string; chave: string }

function FaixaAtraso({ dias }: { dias: number }) {
  const cor =
    dias >= 90
      ? 'bg-rose-100 text-rose-800 border-rose-300'
      : dias >= 60
        ? 'bg-amber-100 text-amber-900 border-amber-300'
        : 'bg-slate-100 text-slate-700 border-slate-300'
  return (
    <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold ${cor}`}>
      {dias} dias
    </span>
  )
}

export default function CredoresVencidos({
  dados,
  usuario,
  onSessaoExpirada,
}: {
  dados: Snapshot
  usuario: Usuario | null
  onSessaoExpirada: () => void
}) {
  const [aberto, setAberto] = useState<number | null>(0)
  const [busca, setBusca] = useState('')
  const [pagando, setPagando] = useState<TituloComCredor | null>(null)
  const [baixas, setBaixas] = useState<Record<string, 'efetivada'>>({})
  const [aviso, setAviso] = useState('')
  const [erroAviso, setErroAviso] = useState(false)

  const credores = dados.credores
  const resumo = dados.resumo

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return credores
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => !q || c.nome.toLowerCase().includes(q))
  }, [busca, credores])

  const max = credores[0]?.total || 1
  const credorAberto = aberto !== null ? credores[aberto] : null
  const top5 = credores.slice(0, 5).reduce((a, c) => a + c.total, 0)
  const acima90 = credores.reduce(
    (a, c) => a + c.titulos.filter((t) => t.dias >= 90).reduce((x, t) => x + t.valor, 0),
    0,
  )

  function chaveDe(c: Credor, t: Titulo) {
    return `${c.nome}__${t.venc}__${t.valor.toFixed(2)}__${t.desc}`
  }

  async function registrarBaixa(dadosPg: {
    valorPago: number
    juros: number
    multa: number
    desconto: number
    dataPagamento: string
    formaPagamento: string
    contaId: string
    contaNome: string
    observacao: string
  }) {
    const t = pagando
    if (!t) return
    if (!usuario?.podeBaixar) {
      setErroAviso(true)
      setAviso('Sua conta não tem a permissão "Dar Baixa em Contas a Pagar" no NUVIA PRO.')
      setPagando(null)
      return
    }

    try {
      const resp = await efetivarBaixa({
        credor: t.credor,
        vencimento: t.venc,
        valor: dadosPg.valorPago,
        juros: dadosPg.juros,
        multa: dadosPg.multa,
        desconto: dadosPg.desconto,
        conta_financeira: dadosPg.contaId,
        data_pagamento: dadosPg.dataPagamento,
        metodo_pagamento: dadosPg.formaPagamento,
        observacao: dadosPg.observacao,
      })
      setBaixas((b) => ({ ...b, [t.chave]: 'efetivada' }))
      setErroAviso(false)
      setAviso(
        `Baixa efetivada no Conta Azul · ${t.credor} · ${brl(dadosPg.valorPago)} · ` +
          `${labelForma(dadosPg.formaPagamento)} · recibo ${String(resp?.baixa_id ?? '').slice(0, 8)}`,
      )
    } catch (e: any) {
      if (e instanceof ErroSessao) {
        onSessaoExpirada()
        return
      }
      setErroAviso(true)
      setAviso('O Conta Azul não aceitou a baixa: ' + (e?.message || 'erro desconhecido'))
    }
    setPagando(null)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-rose-600">
                Contas a pagar · vencidas
              </p>
              <h1 className="mt-0.5 text-xl font-semibold text-slate-900">
                Maiores credores com títulos vencidos
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Clique em um credor para abrir os títulos · <strong>Realizar pagamento</strong>{' '}
                efetiva no Conta Azul
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-slate-400">Posição</p>
              <p className="text-sm font-medium text-slate-700">{resumo ? dados.posicao : ''}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-5 py-6">
        {aviso && (
          <div
            className={`flex items-start justify-between gap-3 rounded border px-4 py-3 ${
              erroAviso
                ? 'border-rose-300 bg-rose-50 text-rose-900'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900'
            }`}
          >
            <p className="text-sm">{aviso}</p>
            <button onClick={() => setAviso('')} className="text-xs hover:underline" type="button">
              fechar
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-rose-300 bg-rose-50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
              Total vencido
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-rose-800">
              {brl(resumo.totalVencido)}
            </p>
            <p className="mt-1 text-xs text-rose-700">{resumo.titulos} títulos atrasados</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Credores
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{resumo.credores}</p>
            <p className="mt-1 text-xs text-slate-500">fornecedores com dívida atrasada</p>
          </div>
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
              Concentração
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">
              {pct((top5 / resumo.totalVencido) * 100)}
            </p>
            <p className="mt-1 text-xs text-amber-800">nos 5 maiores credores</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Acima de 90 dias
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {brlCurto(acima90)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {pct((acima90 / resumo.totalVencido) * 100)} do total vencido
            </p>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <Card className="h-fit">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Ranking por valor vencido</CardTitle>
              <Input
                placeholder="Filtrar credor…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="mt-2 h-8 text-sm"
              />
            </CardHeader>
            <CardContent className="pt-1">
              <div className="max-h-[560px] space-y-1 overflow-y-auto pr-1">
                {lista.map(({ c, i }) => {
                  const ativo = aberto === i
                  return (
                    <button
                      key={c.nome}
                      onClick={() => setAberto(ativo ? null : i)}
                      className={`w-full rounded border p-2 text-left transition ${
                        ativo
                          ? 'border-sky-400 bg-sky-50 ring-1 ring-sky-200'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-xs font-medium text-slate-800">
                          {c.nome}
                        </span>
                        <span className="shrink-0 text-xs font-bold tabular-nums text-rose-700">
                          {brl(c.total)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-100">
                          <div
                            className="h-full bg-rose-500"
                            style={{ width: `${Math.max(2, (c.total / max) * 100)}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {c.qtd} tít. · {c.maiorAtraso}d
                        </span>
                      </div>
                    </button>
                  )
                })}
                {lista.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-400">
                    Nenhum credor encontrado.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <div>
            {credorAberto ? (
              <Card className="border-slate-300 shadow-sm">
                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                  <div>
                    <CardTitle className="text-base text-slate-900">{credorAberto.nome}</CardTitle>
                    <p className="mt-1 text-xs text-slate-500">
                      {credorAberto.qtd}{' '}
                      {credorAberto.qtd === 1 ? 'título vencido' : 'títulos vencidos'} · maior
                      atraso{' '}
                      <strong className="text-slate-700">{credorAberto.maiorAtraso} dias</strong>
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wide text-slate-400">
                        Total vencido
                      </p>
                      <p className="text-xl font-bold tabular-nums text-rose-700">
                        {brl(credorAberto.total)}
                      </p>
                    </div>
                    <button
                      onClick={() => setAberto(null)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                      aria-label="Fechar detalhe"
                      type="button"
                    >
                      ✕
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="overflow-hidden rounded border border-slate-200">
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
                          <th className="py-1.5 pl-2 pr-2 font-semibold">Venc.</th>
                          <th className="py-1.5 pr-2 font-semibold">Título lançado</th>
                          <th className="py-1.5 pr-2 text-right font-semibold">Atraso</th>
                          <th className="py-1.5 pr-2 text-right font-semibold">Valor</th>
                          <th className="py-1.5 pr-2 text-right font-semibold">Pagamento</th>
                        </tr>
                      </thead>
                      <tbody>
                        {credorAberto.titulos.map((t, i) => {
                          const chave = chaveDe(credorAberto, t)
                          const feita = baixas[chave]
                          return (
                            <tr key={i} className="border-b border-slate-100 last:border-0">
                              <td className="py-1.5 pl-2 pr-2 text-xs tabular-nums text-slate-500">
                                {t.venc}
                              </td>
                              <td className="py-1.5 pr-2 text-xs text-slate-700">{t.desc}</td>
                              <td className="py-1.5 pr-2 text-right">
                                <FaixaAtraso dias={t.dias} />
                              </td>
                              <td className="py-1.5 pr-2 text-right text-xs font-semibold tabular-nums text-slate-900">
                                {brl(t.valor)}
                              </td>
                              <td className="py-1.5 pr-2 text-right">
                                {feita ? (
                                  <span className="inline-block rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                    Pago
                                  </span>
                                ) : usuario?.podeBaixar ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPagando({ ...t, credor: credorAberto.nome, chave })
                                    }
                                    className="rounded border border-emerald-500 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white"
                                  >
                                    Realizar pagamento
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-slate-400">só leitura</span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-slate-300 bg-slate-50">
                          <td
                            colSpan={3}
                            className="py-1.5 pl-2 text-xs font-semibold uppercase text-slate-600"
                          >
                            Total
                          </td>
                          <td className="py-1.5 pr-2 text-right text-sm font-bold tabular-nums text-rose-700">
                            {brl(credorAberto.total)}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Valores conforme o saldo em aberto de cada parcela no Conta Azul.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-dashed">
                <CardContent className="py-16 text-center">
                  <p className="text-sm font-medium text-slate-600">
                    Selecione um credor no ranking
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Os títulos vencidos aparecem aqui, com vencimento, atraso e valor
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Todos os credores</CardTitle>
            <p className="text-xs text-slate-500">
              Ordenado pelo valor vencido · clique na linha para abrir os títulos
            </p>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-500">
                  <th className="py-2 pl-4 pr-2 font-semibold">#</th>
                  <th className="py-2 pr-2 font-semibold">Credor</th>
                  <th className="py-2 pr-2 text-right font-semibold">Títulos</th>
                  <th className="py-2 pr-2 text-right font-semibold">Maior atraso</th>
                  <th className="py-2 pr-4 text-right font-semibold">Vencido</th>
                </tr>
              </thead>
              <tbody>
                {credores.map((c, i) => {
                  const ativo = aberto === i
                  return (
                    <tr
                      key={c.nome}
                      onClick={() => {
                        setAberto(ativo ? null : i)
                        if (!ativo) window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className={`cursor-pointer border-b border-slate-100 ${
                        ativo ? 'bg-sky-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2 text-xs text-slate-400">{i + 1}</td>
                      <td className="py-2 pr-2 text-slate-800">{c.nome}</td>
                      <td className="py-2 pr-2 text-right tabular-nums text-slate-600">{c.qtd}</td>
                      <td className="py-2 pr-2 text-right tabular-nums text-slate-600">
                        {c.maiorAtraso}d
                      </td>
                      <td className="py-2 pr-4 text-right font-semibold tabular-nums text-rose-700">
                        {brl(c.total)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 bg-slate-50">
                  <td
                    colSpan={2}
                    className="py-2 pl-4 text-xs font-semibold uppercase text-slate-600"
                  >
                    Total
                  </td>
                  <td className="py-2 pr-2 text-right font-bold tabular-nums text-slate-700">
                    {resumo.titulos}
                  </td>
                  <td />
                  <td className="py-2 pr-4 text-right font-bold tabular-nums text-rose-800">
                    {brl(resumo.totalVencido)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        <footer className="pb-4 text-center text-xs text-slate-400">
          Conta Azul · contas a pagar vencidas · posição {dados.posicao}
        </footer>
      </main>

      {pagando && (
        <PagamentoModal
          titulo={pagando}
          credor={pagando.credor}
          onFechar={() => setPagando(null)}
          onConfirmar={registrarBaixa}
        />
      )}
    </div>
  )
}
