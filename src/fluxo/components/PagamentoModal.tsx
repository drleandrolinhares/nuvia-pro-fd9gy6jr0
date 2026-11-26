import { useMemo, useState } from 'react'
import { FORMAS_PAGAMENTO, contasFallback, type ContaFinanceira } from '@/fluxo/lib/pagamento'

export type TituloPagavel = {
  venc: string
  dias: number
  valor: number
  desc: string
}

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

const hoje = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const isoParaBr = (iso: string) => {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

/** Input de moeda que aceita digitação livre e formata em Real. */
function CampoValor({
  label,
  valor,
  onChange,
  obrigatorio,
  ajuda,
  readOnly,
  destaque,
}: {
  label: string
  valor: number
  onChange?: (v: number) => void
  obrigatorio?: boolean
  ajuda?: string
  readOnly?: boolean
  destaque?: boolean
}) {
  const [texto, setTexto] = useState<string | null>(null)
  const exibicao =
    texto !== null ? texto : valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })

  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-700">
        {label}
        {obrigatorio && <span className="text-rose-500">*</span>}
        {ajuda && (
          <span
            title={ajuda}
            className="inline-flex h-3.5 w-3.5 cursor-help items-center justify-center rounded-full border border-slate-400 text-[9px] text-slate-500"
          >
            ?
          </span>
        )}
      </span>
      <div
        className={`flex items-center rounded border ${
          destaque ? 'border-emerald-300 bg-emerald-50' : 'border-slate-300 bg-white'
        } ${readOnly ? 'bg-slate-100' : ''}`}
      >
        <span className="pl-2 pr-1 text-xs text-slate-500">R$</span>
        <input
          inputMode="decimal"
          readOnly={readOnly}
          value={exibicao}
          onChange={(e) => {
            const limpo = e.target.value.replace(/[^\d,.]/g, '')
            setTexto(limpo)
            const n = Number(limpo.replace(/\./g, '').replace(',', '.'))
            if (!Number.isNaN(n) && onChange) onChange(n)
          }}
          onFocus={() => setTexto(valor.toFixed(2).replace('.', ','))}
          onBlur={() => setTexto(null)}
          className={`w-full bg-transparent px-1 py-1.5 text-right text-sm tabular-nums outline-none ${
            readOnly ? 'text-slate-600' : 'text-slate-900'
          }`}
        />
      </div>
    </label>
  )
}

export default function PagamentoModal({
  titulo,
  credor,
  installmentId,
  onFechar,
  onConfirmar,
}: {
  titulo: TituloPagavel
  credor: string
  installmentId?: string
  onFechar: () => void
  onConfirmar: (dados: {
    valorPago: number
    juros: number
    multa: number
    desconto: number
    dataPagamento: string
    formaPagamento: string
    contaId: string
    contaNome: string
    observacao: string
    emitirRecibo: boolean
    anexoNome: string
  }) => void
}) {
  const [valorPago, setValorPago] = useState(titulo.valor)
  const [juros, setJuros] = useState(0)
  const [multa, setMulta] = useState(0)
  const [desconto, setDesconto] = useState(0)
  const [dataPagamento, setDataPagamento] = useState(hoje())
  const [forma, setForma] = useState('PIX_PAGAMENTO_INSTANTANEO')
  const [conta, setConta] = useState<ContaFinanceira>(
    contasFallback.find((c) => c.nome.toLowerCase().includes('sicoob')) ?? contasFallback[0],
  )
  const [obs, setObs] = useState('')
  const [mostrarObs, setMostrarObs] = useState(false)
  const [anexo, setAnexo] = useState('')
  const [menuAcoes, setMenuAcoes] = useState(false)
  const [erro, setErro] = useState('')

  const contas = contasFallback

  const totalPago = useMemo(
    () => Number((valorPago + juros + multa - desconto).toFixed(2)),
    [valorPago, juros, multa, desconto],
  )

  const saldo = titulo.valor
  const excede = totalPago > saldo + 0.009

  function confirmar() {
    if (!conta) {
      setErro('Selecione a conta.')
      return
    }
    if (!dataPagamento) {
      setErro('Informe a data do pagamento.')
      return
    }
    if (valorPago <= 0) {
      setErro('O valor pago deve ser maior que zero.')
      return
    }
    if (excede) {
      setErro(`O total pago (${brl(totalPago)}) é maior que o saldo da parcela (${brl(saldo)}).`)
      return
    }
    setErro('')
    onConfirmar({
      valorPago,
      juros,
      multa,
      desconto,
      dataPagamento,
      formaPagamento: forma,
      contaId: conta.id,
      contaNome: conta.nome,
      observacao: obs,
      emitirRecibo: false,
      anexoNome: anexo,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-label="Informar pagamento"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar()
      }}
    >
      <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl">
        {/* cabeçalho */}
        <div className="border-b border-slate-200 px-6 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Informar pagamento</h2>
              <p className="mt-1 text-xs text-slate-500">
                Você pode fazer o pagamento total ou parcial do saldo da parcela. O valor restante
                ficará em aberto.
              </p>
            </div>
            <button
              onClick={onFechar}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Fechar"
              type="button"
            >
              ✕
            </button>
          </div>
          <div className="mt-3 rounded border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-xs font-medium text-slate-700">{credor}</p>
            <p className="text-[11px] text-slate-500">
              {titulo.desc} · venc. {titulo.venc} · {titulo.dias} dias de atraso
            </p>
          </div>
        </div>

        {/* corpo */}
        <div className="px-6 py-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Informações do pagamento</h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <CampoValor label="Valor da parcela" valor={saldo} readOnly />

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Data do pagamento
              </span>
              <div className="flex items-center rounded border border-slate-300 bg-white">
                <input
                  type="date"
                  value={dataPagamento}
                  onChange={(e) => setDataPagamento(e.target.value)}
                  className="w-full bg-transparent px-2 py-1.5 text-sm text-slate-900 outline-none"
                />
              </div>
            </label>

            <CampoValor
              label="Valor pago"
              valor={valorPago}
              onChange={setValorPago}
              ajuda="Pode ser menor que o saldo: o restante fica em aberto."
            />
            <CampoValor label="Juros" valor={juros} onChange={setJuros} obrigatorio />

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">
                Forma de pagamento <span className="text-rose-500">*</span>
              </span>
              <select
                value={forma}
                onChange={(e) => setForma(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-sky-500"
              >
                {FORMAS_PAGAMENTO.map((f) => (
                  <option key={f.code} value={f.code}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-700">Conta</span>
              <select
                value={conta?.id ?? ''}
                onChange={(e) => {
                  const c = contas.find((x) => x.id === e.target.value)
                  if (c) setConta(c)
                }}
                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-sky-500"
              >
                {contas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
                <option value="__nova">+ Adicionar nova conta</option>
              </select>
            </label>

            <CampoValor label="Multa" valor={multa} onChange={setMulta} obrigatorio />
            <CampoValor label="Desconto" valor={desconto} onChange={setDesconto} obrigatorio />
          </div>

          <div className="mt-4 flex items-center justify-between rounded border border-slate-300 bg-slate-50 px-3 py-2">
            <span className="text-sm font-medium text-slate-700">Total Pago</span>
            <span className="text-lg font-bold tabular-nums text-slate-900">{brl(totalPago)}</span>
          </div>

          {/* observações */}
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Observações</h3>
            {mostrarObs ? (
              <textarea
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                rows={3}
                placeholder="Escreva uma observação sobre este pagamento…"
                className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-sky-500"
              />
            ) : (
              <button
                type="button"
                onClick={() => setMostrarObs(true)}
                className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Inserir observação
              </button>
            )}
          </div>

          {/* anexos */}
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Anexos</h3>
            <label className="inline-flex cursor-pointer items-center rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              Inserir anexos
              <input
                type="file"
                className="hidden"
                onChange={(e) => setAnexo(e.target.files?.[0]?.name ?? '')}
              />
            </label>
            {anexo && <p className="mt-1 text-[11px] text-emerald-700">Anexado: {anexo}</p>}
          </div>

          {erro && (
            <p className="mt-3 rounded bg-rose-50 px-3 py-2 text-xs text-rose-800">{erro}</p>
          )}

          {excede && !erro && (
            <p className="mt-3 rounded bg-amber-50 px-3 py-2 text-xs text-amber-900">
              O total pago passa do saldo da parcela. Ajuste o valor pago ou o desconto.
            </p>
          )}
        </div>

        {/* rodapé */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={onFechar}
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuAcoes((v) => !v)}
                className="flex items-center gap-1 rounded border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100"
              >
                Outras ações
                <span className="text-[9px]">▼</span>
              </button>
              {menuAcoes && (
                <div className="absolute bottom-full right-0 mb-1 w-56 rounded border border-slate-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuAcoes(false)
                      onConfirmar({
                        valorPago,
                        juros,
                        multa,
                        desconto,
                        dataPagamento,
                        formaPagamento: forma,
                        contaId: conta.id,
                        contaNome: conta.nome,
                        observacao: obs,
                        emitirRecibo: true,
                        anexoNome: anexo,
                      })
                    }}
                    className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                  >
                    Confirmar e emitir recibo
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={confirmar}
              className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              disabled={excede}
            >
              Confirmar pagamento
            </button>
          </div>
        </div>

        {installmentId && (
          <p className="px-6 pb-3 text-[10px] text-slate-400">Parcela: {installmentId}</p>
        )}
      </div>
    </div>
  )
}

export { brl, isoParaBr, hoje }
