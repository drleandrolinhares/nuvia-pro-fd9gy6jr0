// Painel do fluxo de caixa: recebe o snapshot protegido por prop.
// Nenhum dado fica embutido no bundle.
import type { Snapshot, Usuario } from '@/fluxo/lib/tiposFluxo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

const brlCurto = (v: number) =>
  Math.abs(v) >= 1000
    ? `R$ ${(v / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mil`
    : brl(v)

const diaMes = (iso: string) => {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}
const maisDias = (iso: string, n: number) => {
  const dt = new Date(`${iso}T12:00:00`)
  dt.setDate(dt.getDate() + n)
  return dt.toISOString().slice(0, 10)
}
const semanaTexto = (ini: string) => `${diaMes(ini)} – ${diaMes(maisDias(ini, 6))}`
const mesNome = (iso: string) => {
  const [a, m] = iso.split('-')
  const n = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${n[Number(m) - 1]}/${a.slice(2)}`
}

function Caixa({
  titulo,
  valor,
  detalhe,
  tom,
  forte,
}: {
  titulo: string
  valor: string
  detalhe?: string
  tom: 'verde' | 'azul' | 'vermelho' | 'ambar' | 'neutro'
  forte?: boolean
}) {
  const bordas = {
    verde: 'border-emerald-300 bg-emerald-50',
    azul: 'border-sky-300 bg-sky-50',
    vermelho: 'border-rose-300 bg-rose-50',
    ambar: 'border-amber-300 bg-amber-50',
    neutro: 'border-slate-200 bg-white',
  }
  const cor = {
    verde: 'text-emerald-800',
    azul: 'text-sky-800',
    vermelho: 'text-rose-800',
    ambar: 'text-amber-900',
    neutro: 'text-slate-900',
  }
  return (
    <div className={`rounded-lg border p-4 ${bordas[tom]}`}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
      <p className={`mt-1 tabular-nums ${forte ? 'text-3xl' : 'text-2xl'} font-bold ${cor[tom]}`}>
        {valor}
      </p>
      {detalhe && <p className="mt-1 text-xs text-slate-600">{detalhe}</p>}
    </div>
  )
}

export default function PainelFluxo({
  dados,
  usuario,
}: {
  dados: Snapshot
  usuario: Usuario | null
}) {
  // O total do rodapé soma EXATAMENTE as linhas que a tabela mostra. Antes ele
  // somava 12 enquanto a tabela exibia 14, e o número não fechava com o que se
  // via — o leitor somava as colunas e não batia.
  const todos = dados.meses.reduce((a, m) => ({ r: a.r + m.receber, p: a.p + m.pagar }), {
    r: 0,
    p: 0,
  })
  const nMeses = dados.meses.length
  const proxima = dados.semanas[1]
  const maxVal = Math.max(...dados.semanas.map((s) => Math.max(s.receber, s.pagar)))

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Fluxo de Caixa · Nuvia Odontologia
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Receitas do Clinicorp × despesas do Conta Azul · previsão pela data de vencimento
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wide text-slate-400">Posição</p>
              <p className="text-sm font-medium text-slate-700">{dados.posicao}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-5 py-6">
        <section>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
              Semana corrente ·{' '}
              <span className="font-normal normal-case text-slate-500">
                {diaMes(dados.atual.ini)} a {diaMes(maisDias(dados.atual.ini, 6))}
              </span>
            </h2>
            <span className="text-xs text-slate-400">sábado → sexta</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Caixa titulo="Já recebido" valor={brl(dados.atual.realizado)} tom="verde" />
            <Caixa
              titulo="A receber"
              valor={brl(dados.atual.aReceber)}
              detalhe="cai em 09 e 10/11"
              tom="azul"
            />
            <Caixa titulo="A pagar" valor={brl(dados.atual.aPagar)} tom="vermelho" />
            <Caixa
              titulo="Saldo da semana"
              valor={brl(dados.atual.realizado + dados.atual.aReceber - dados.atual.aPagar)}
              detalhe="receita − despesa"
              tom="ambar"
              forte
            />
          </div>
        </section>

        {/* Honestidade do dado: se o Conta Azul não respondeu, a despesa veio do
            último retrato. O painel diz isso em vez de mostrar número velho
            como se fosse de hoje. */}
        {(dados as any).despesa_cache ? (
          <Card className="border-amber-400 bg-amber-50">
            <CardContent className="py-3 text-sm text-amber-900">
              <strong>Despesa do último retrato.</strong> O Conta Azul não respondeu nesta coleta,
              então os valores de <em>a pagar</em> e do ranking de credores são da última coleta
              bem-sucedida — não de agora. A receita (Clinicorp) é fresca.
            </CardContent>
          </Card>
        ) : null}

        <Card className="border-rose-300 bg-rose-50">
          <CardContent className="flex flex-wrap items-center gap-3 py-4">
            <span className="rounded-full bg-rose-200 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
              Atenção
            </span>
            <p className="flex-1 text-sm text-rose-900">
              O Conta Azul tem <strong>{brl(dados.contasAzul.vencido)}</strong> em contas{' '}
              <strong>vencidas</strong> e não pagas ({dados.contasAzul.titulosAbertos} títulos em
              aberto somam {brlCurto(dados.contasAzul.totalAberto)}). Isso não entra no fluxo futuro
              — é dívida já atrasada, não despesa prevista.
            </p>
            <a
              href="/credores"
              className="shrink-0 rounded border border-rose-400 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Ver credores e títulos vencidos →
            </a>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Receita, despesa e saldo por semana</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {dados.semanas.map((s, i) => {
                  const saldo = s.receber - s.pagar
                  return (
                    <div key={s.ref} className="flex items-center gap-3">
                      <div className="w-24 shrink-0 text-xs text-slate-600">
                        {semanaTexto(s.ref)}
                        {i === 0 && <span className="ml-1 text-[10px] text-sky-600">atual</span>}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 flex-1 overflow-hidden rounded bg-slate-100">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${Math.max(1, (s.receber / maxVal) * 100)}%` }}
                            />
                          </div>
                          <span className="w-20 text-right text-[10px] tabular-nums text-emerald-700">
                            {brlCurto(s.receber)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 flex-1 overflow-hidden rounded bg-slate-100">
                            <div
                              className="h-full bg-rose-500"
                              style={{ width: `${Math.max(1, (s.pagar / maxVal) * 100)}%` }}
                            />
                          </div>
                          <span className="w-20 text-right text-[10px] tabular-nums text-rose-700">
                            {brlCurto(s.pagar)}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`w-24 shrink-0 text-right text-xs font-bold tabular-nums ${
                          saldo >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {saldo >= 0 ? '+' : '−'} {brlCurto(Math.abs(saldo))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Fluxo do mês</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wide text-slate-500">
                    <th className="pb-2 font-medium">Mês</th>
                    <th className="pb-2 text-right font-medium">A receber</th>
                    <th className="pb-2 text-right font-medium">A pagar</th>
                    <th className="pb-2 text-right font-medium">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.meses.map((m, i) => {
                    const saldo = m.receber - m.pagar
                    return (
                      <tr
                        key={m.ref}
                        className={`border-b border-slate-100 ${i === 0 ? 'bg-sky-50' : ''}`}
                      >
                        <td className="py-1.5 text-slate-700">{mesNome(m.ref + '-01')}</td>
                        <td className="py-1.5 text-right tabular-nums text-emerald-700">
                          {brlCurto(m.receber)}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-rose-700">
                          {brlCurto(m.pagar)}
                        </td>
                        <td
                          className={`py-1.5 text-right font-semibold tabular-nums ${
                            saldo >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {brlCurto(saldo)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300">
                    <td className="pt-2 text-[10px] font-semibold uppercase text-slate-600">
                      {nMeses} meses
                    </td>
                    <td className="pt-2 text-right font-bold tabular-nums text-emerald-700">
                      {brlCurto(todos.r)}
                    </td>
                    <td className="pt-2 text-right font-bold tabular-nums text-rose-700">
                      {brlCurto(todos.p)}
                    </td>
                    <td className="pt-2 text-right font-bold tabular-nums text-slate-900">
                      {brlCurto(todos.r - todos.p)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Caixa
            titulo="Próxima semana"
            valor={brl(proxima.receber - proxima.pagar)}
            detalhe={`recebe ${brlCurto(proxima.receber)} · paga ${brlCurto(proxima.pagar)}`}
            tom="neutro"
          />
          <Caixa
            titulo={`Saldo projetado (${nMeses} meses)`}
            valor={brl(todos.r - todos.p)}
            detalhe={`recebe ${brlCurto(todos.r)} · paga ${brlCurto(todos.p)}`}
            tom="neutro"
          />
          <Caixa
            titulo="Contas vencidas"
            valor={brl(dados.contasAzul.vencido)}
            detalhe="no Conta Azul, fora da projeção"
            tom="vermelho"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Para onde vai (12 meses fechados)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {dados.categorias.map((c) => (
                  <div key={c.nome} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-2 text-slate-600">{c.nome}</span>
                    <span className="shrink-0 tabular-nums text-slate-800">
                      {brlCurto(c.valor)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Maiores credores (12 meses fechados)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {dados.fornecedores.map((f) => (
                  <div key={f.nome} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-2 text-slate-600">{f.nome}</span>
                    <span className="shrink-0 tabular-nums text-slate-800">
                      {brlCurto(f.valor)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <details className="rounded-lg border border-slate-200 bg-white px-4 py-3 open:pb-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700 marker:text-slate-400">
            Como ler este painel
          </summary>
          <div className="mt-3 grid gap-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p>
                <strong className="text-slate-800">A semana corrente</strong> é sábado → sexta. O
                que já entrou aparece em <em>já recebido</em>; o que ainda vai cair, em{' '}
                <em>a receber</em>. O boleto entra no dia do vencimento, o cartão de crédito cai 30
                dias depois da venda e o débito no dia seguinte.
              </p>
              <p>
                <strong className="text-slate-800">A receber</strong> vem das parcelas em aberto do
                Clinicorp. <strong className="text-slate-800">A pagar</strong> vem das contas a
                pagar do Conta Azul, pela data de vencimento.
              </p>
            </div>
            <div className="space-y-1.5">
              <p>
                <strong className="text-slate-800">Contas vencidas</strong> ficam fora da projeção:
                são dívida já atrasada, não despesa prevista. Somam {brl(dados.contasAzul.vencido)}{' '}
                em {dados.contasAzul.titulosAbertos} títulos e aparecem separadas para não distorcer
                o saldo futuro.
              </p>
              <p>
                <strong className="text-slate-800">O saldo projetado</strong> soma todas as linhas
                da tabela do mês — o mesmo número do rodapé. Meses em vermelho são os que fecham
                negativos: é ali que o caixa aperta.
              </p>
            </div>
          </div>
        </details>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
          <span>
            Acesso: <strong>{usuario?.nome || usuario?.email}</strong>
            {usuario?.podeBaixar ? (
              <Badge className="ml-2 bg-emerald-100 text-emerald-800">pode dar baixa</Badge>
            ) : (
              <Badge className="ml-2 bg-slate-100 text-slate-700">só leitura</Badge>
            )}
          </span>
          <span>fonte: Conta Azul (API oficial) + Clinicorp</span>
        </div>

        <footer className="space-y-1 pb-6 text-center text-xs text-slate-400">
          <p>
            Fluxo de Caixa · Nuvia Odontologia · posição{' '}
            <strong className="text-slate-500">{dados.posicao}</strong> · valores em R$
          </p>
          <p>
            Fontes: <strong className="text-slate-500">Clinicorp</strong> (receita) e{' '}
            <strong className="text-slate-500">Conta Azul</strong> (despesa). Acesso restrito por
            permissão do NUVIA PRO.
          </p>
        </footer>
      </main>
    </div>
  )
}
