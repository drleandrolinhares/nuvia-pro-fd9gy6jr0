import { useEffect, useMemo, useState } from 'react'
import { X, Loader2, Check, MessageSquareText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  CANAIS,
  RESULTADOS,
  TIPOS_RESOLUCAO,
  cobrancaApi,
  dataHora,
  diaMes,
  hojeISO,
  somaDias,
  type Canal,
  type Interacao,
  type Resolucao,
  type ResultadoInad,
  type TipoResolucao,
} from '@/lib/cobranca-inadimplencia'

/**
 * Cobrança de UM paciente — abre em modal, dentro do painel de Inadimplência.
 *
 * Reúne o que o Leandro pediu: histórico de interações com QUEM registrou
 * (vem da sessão do NUVIA PRO), agendamento do próximo contato e resolução do
 * caso inteiro ou por partes. Nada é apagado: reverter devolve o caso.
 */
const brl = (n: number) =>
  (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export function CobrancaInadimplencia({
  paciente,
  onFechar,
  onMudou,
}: {
  paciente: { nome: string; n: number; total: number; aVencer: number }
  onFechar: () => void
  onMudou?: () => void
}) {
  const [interacoes, setInteracoes] = useState<Interacao[]>([])
  const [resolucoes, setResolucoes] = useState<Resolucao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [canal, setCanal] = useState<Canal>('LIGACAO')
  const [resultado, setResultado] = useState<ResultadoInad>('SEM_CONTATO')
  const [detalhes, setDetalhes] = useState('')
  const [agendar, setAgendar] = useState(true)
  const [proxData, setProxData] = useState(somaDias(hojeISO(), 3))
  const [proxHora, setProxHora] = useState('09:00')

  const [modoResolucao, setModoResolucao] = useState(false)
  const [tipo, setTipo] = useState<TipoResolucao>('PAGOU')
  const [valorRes, setValorRes] = useState('')
  const [descRes, setDescRes] = useState('')

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      const [i, r] = await Promise.all([
        cobrancaApi.interacoes(paciente.nome),
        cobrancaApi.resolucoes(paciente.nome),
      ])
      setInteracoes(i)
      setResolucoes(r)
    } catch (e: any) {
      setErro(e?.message || 'não foi possível carregar o histórico')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.nome])

  const resumo = useMemo(() => cobrancaApi.resumo(resolucoes), [resolucoes])
  const falta = Math.max(0, paciente.total - resumo.resolvido)
  const pct = paciente.total > 0 ? Math.min(100, (resumo.resolvido / paciente.total) * 100) : 0

  async function registrar() {
    if (!detalhes.trim()) {
      setErro('Descreva o que aconteceu no contato.')
      return
    }
    setSalvando(true)
    setErro('')
    try {
      await cobrancaApi.criarInteracao({
        paciente_nome: paciente.nome,
        canal,
        resultado,
        detalhes: detalhes.trim(),
        proximo_contato: agendar && proxData ? proxData : '',
        proximo_hora: agendar && proxHora ? proxHora : '',
      })
      setDetalhes('')
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setErro(e?.message || 'não foi possível salvar')
    } finally {
      setSalvando(false)
    }
  }

  async function resolver() {
    const v = Number(String(valorRes).replace(',', '.'))
    if (!isFinite(v) || v <= 0) {
      setErro('Informe o valor resolvido.')
      return
    }
    if (!descRes.trim()) {
      setErro('Descreva a resolução.')
      return
    }
    const t = TIPOS_RESOLUCAO.find((x) => x.valor === tipo)
    setSalvando(true)
    setErro('')
    try {
      await cobrancaApi.criarResolucao({
        paciente_nome: paciente.nome,
        tipo,
        valor: v,
        valor_vencido: paciente.total,
        descricao: descRes.trim(),
        data_fato: hojeISO(),
        status: t?.padrao,
      })
      setValorRes('')
      setDescRes('')
      setModoResolucao(false)
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setErro(e?.message || 'não foi possível registrar')
    } finally {
      setSalvando(false)
    }
  }

  async function reverter(id: string) {
    setSalvando(true)
    try {
      await cobrancaApi.reverterResolucao(id)
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setErro(e?.message || 'não foi possível reverter')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center overflow-auto bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div className="w-full max-w-[820px] overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-[16.5px] font-bold text-foreground">{paciente.nome}</h3>
            <p className="text-[11.5px] text-muted-foreground">
              {paciente.n} boletos vencidos · {brl(paciente.total)} em atraso
              {paciente.aVencer > 0 ? ` · ${paciente.aVencer} a vencer` : ' · todos vencidos'}
            </p>
          </div>
          <Button size="icon" variant="ghost" className="size-8 shrink-0" onClick={onFechar}>
            <X className="size-4" />
          </Button>
        </div>

        {/* progresso do caso */}
        <div className="border-b border-border bg-muted/40 px-5 py-3">
          <div className="mb-1.5 flex justify-between text-[11.5px]">
            <span className="font-bold text-foreground">
              {brl(resumo.resolvido)} resolvido de {brl(paciente.total)}
            </span>
            <span className={falta > 0 ? 'font-bold text-red-600' : 'font-bold text-emerald-600'}>
              {falta > 0 ? `falta ${brl(falta)}` : '✓ caso fechado'}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded bg-muted">
            <div
              className={`h-full transition-all ${pct >= 100 ? 'bg-emerald-600' : 'bg-[#1e6fd9]'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {resumo.pendente > 0 && (
            <p className="mt-1.5 text-[11px] text-amber-700">
              {brl(resumo.pendente)} ainda pendente de confirmação
            </p>
          )}
        </div>

        {erro && (
          <div className="mx-5 mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
            {erro}
          </div>
        )}

        <div className="px-5 pb-5 pt-4">
          {/* histórico */}
          <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
            Interações de cobrança ({interacoes.length})
          </p>

          {carregando ? (
            <p className="flex items-center gap-2 py-2 text-[12px] text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> carregando…
            </p>
          ) : interacoes.length === 0 ? (
            <p className="rounded border border-dashed border-border bg-muted/30 px-3 py-3 text-center text-[12px] text-muted-foreground">
              Nenhum contato registrado ainda. O primeiro fica salvo com seu nome e a hora.
            </p>
          ) : (
            <div className="mb-4 flex max-h-[240px] flex-col gap-2 overflow-auto">
              {interacoes.map((i) => {
                const res = RESULTADOS.find((r) => r.valor === i.resultado)
                const cn = CANAIS.find((c) => c.valor === i.canal)
                return (
                  <div
                    key={i.id}
                    className="rounded-lg border border-border bg-card px-3 py-2"
                    style={{ borderLeft: `3px solid ${res?.cor || '#64748b'}` }}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                      <span className="font-bold text-foreground">
                        {cn?.icone} {res?.rotulo || i.resultado}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">{dataHora(i.created)}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="font-semibold text-[#0b3a78] dark:text-[#9fc3f0]">
                        {i.autor_nome || i.autor_email}
                      </span>
                      {i.proximo_contato && (
                        <Badge
                          variant="outline"
                          className="ml-auto border-[#1e6fd9]/30 bg-[#1e6fd9]/10 text-[10px] text-[#1e6fd9]"
                        >
                          reagendar {diaMes(i.proximo_contato)}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-foreground/80">
                      {i.detalhes}
                    </p>
                  </div>
                )
              })}
            </div>
          )}

          {/* resoluções */}
          {resolucoes.filter((r) => r.status !== 'REVERTIDA').length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Resoluções
              </p>
              {resolucoes
                .filter((r) => r.status !== 'REVERTIDA')
                .map((r) => (
                  <div
                    key={r.id}
                    className={`mb-1.5 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] ${
                      r.status === 'RESOLVIDA'
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-amber-500/30 bg-amber-500/10'
                    }`}
                  >
                    <span
                      className={`font-bold ${
                        r.status === 'RESOLVIDA' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {brl(r.valor)}
                    </span>
                    <span className="text-muted-foreground">
                      {TIPOS_RESOLUCAO.find((t) => t.valor === r.tipo)?.rotulo || r.tipo}
                    </span>
                    <span className="min-w-[120px] flex-1 text-foreground/80">{r.descricao}</span>
                    <span className="text-[10.5px] text-muted-foreground">{r.autor_nome}</span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[10.5px]"
                      onClick={() => reverter(r.id)}
                      disabled={salvando}
                    >
                      reverter
                    </Button>
                  </div>
                ))}
            </div>
          )}

          {/* form de interação */}
          <div className="border-t border-border pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
              <MessageSquareText className="size-3" /> Registrar contato
            </p>

            <div className="mb-2.5 grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Canal
                </label>
                <select
                  value={canal}
                  onChange={(e) => setCanal(e.target.value as Canal)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12.5px]"
                >
                  {CANAIS.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.icone} {c.rotulo}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Resultado
                </label>
                <select
                  value={resultado}
                  onChange={(e) => setResultado(e.target.value as ResultadoInad)}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12.5px]"
                >
                  {RESULTADOS.map((r) => (
                    <option key={r.valor} value={r.valor}>
                      {r.rotulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
              O que ficou combinado
            </label>
            <textarea
              value={detalhes}
              onChange={(e) => setDetalhes(e.target.value)}
              placeholder="Ex.: não atendeu as 3 ligações. Mensagem no WhatsApp entregue. Vai falar com o filho e retorna."
              rows={3}
              className="w-full resize-y rounded-md border border-input bg-background px-2.5 py-2 text-[12.5px] leading-relaxed"
            />

            <div className="my-3 flex flex-wrap items-center gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-semibold">
                <input
                  type="checkbox"
                  checked={agendar}
                  onChange={(e) => setAgendar(e.target.checked)}
                  className="size-3.5 accent-primary"
                />
                Agendar próximo contato
              </label>
              {agendar && (
                <>
                  <Input
                    type="date"
                    value={proxData}
                    onChange={(e) => setProxData(e.target.value)}
                    className="h-8 w-[150px] text-[12px]"
                  />
                  <Input
                    type="time"
                    value={proxHora}
                    onChange={(e) => setProxHora(e.target.value)}
                    className="h-8 w-[100px] text-[12px]"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    aparece na agenda do dia
                  </span>
                </>
              )}
            </div>

            {!modoResolucao ? (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={registrar} disabled={salvando}>
                  {salvando ? 'salvando…' : 'Salvar interação'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    setModoResolucao(true)
                    setValorRes(falta > 0 ? falta.toFixed(2) : '')
                  }}
                >
                  <Check className="mr-1 size-3.5" /> Resolver caso
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                <p className="mb-2 text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300">
                  Resolver{' '}
                  {resumo.resolvido > 0 ? '(nada é apagado: reverter devolve o caso)' : 'o caso'}
                </p>
                <div className="mb-2 grid gap-2.5 sm:grid-cols-[1.6fr_1fr]">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      Como resolve
                    </label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as TipoResolucao)}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-[12.5px]"
                    >
                      {TIPOS_RESOLUCAO.map((t) => (
                        <option key={t.valor} value={t.valor}>
                          {t.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      Valor (R$)
                    </label>
                    <Input
                      value={valorRes}
                      onChange={(e) => setValorRes(e.target.value)}
                      inputMode="decimal"
                      placeholder="0,00"
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => setValorRes(String(paciente.total.toFixed(2)))}
                  >
                    valor todo · {brl(paciente.total)}
                  </Button>
                  {falta > 0 && falta !== paciente.total && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[11px]"
                      onClick={() => setValorRes(String(falta.toFixed(2)))}
                    >
                      o que falta · {brl(falta)}
                    </Button>
                  )}
                </div>
                <label className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Justificativa
                </label>
                <Input
                  value={descRes}
                  onChange={(e) => setDescRes(e.target.value)}
                  placeholder="Ex.: pagou via Pix em 11/11, comprovante 4471"
                  className="h-9"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={resolver}
                    disabled={salvando}
                  >
                    caso fechado
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-amber-600 text-amber-700 hover:bg-amber-50"
                    onClick={resolver}
                    disabled={salvando}
                  >
                    + parcial
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setModoResolucao(false)
                      setErro('')
                    }}
                  >
                    cancelar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
