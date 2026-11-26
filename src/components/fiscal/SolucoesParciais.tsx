/**
 * Painel de SOLUÇÕES PARCIAIS de um caso.
 *
 * A ideia é acompanhar um caso que não fecha de uma vez. Cada parcial é uma
 * fatia com valor próprio; a barra mostra quanto já foi resolvido e quanto
 * ainda falta, e a lista mantém o histórico do que foi feito — para o caso não
 * sair do radar enquanto outras coisas são resolvidas.
 *
 * EDIÇÃO (pedido do Leandro, 11/11/2026): durante os erros de gravação um card
 * ficou salvo com a descrição "TESTE". Agora cada parcial tem botão de editar,
 * e TODA ação (criação, edição, reversão) grava quem fez, dia e hora em
 * `historico`, visível no próprio card.
 */
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CheckCircle2, Clock, Pencil, Plus, RotateCcw, History } from 'lucide-react'
import {
  parciaisApi,
  TIPOS_PARCIAL,
  type SolucaoParcial,
  type TipoParcial,
} from '@/lib/solucoesParciais'

const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const COR: Record<string, string> = {
  emerald: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  teal: 'border-teal-300 bg-teal-50 text-teal-900',
  amber: 'border-amber-300 bg-amber-50 text-amber-900',
  violet: 'border-violet-300 bg-violet-50 text-violet-900',
  slate: 'border-slate-300 bg-slate-50 text-slate-700',
}

/** 2026-11-11T20:03:00.000Z -> "11/11/2026 17:03" (horário de Brasília). */
function quandoLegivel(iso: string): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return d.toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return String(iso).slice(0, 16).replace('T', ' ')
  }
}

const ROTULO_ACAO: Record<string, string> = {
  CRIADO: 'criou',
  EDITADO: 'editou',
  REVERTIDO: 'reverteu',
  RESOLVIDO: 'marcou como resolvida',
  STATUS: 'mudou a situação',
}

/** Nome legível dos campos alterados, para o log não mostrar chave técnica. */
const NOME_CAMPO: Record<string, string> = {
  descricao: 'descrição',
  valor: 'valor',
  referencia: 'referência',
  data_fato: 'data do fato',
  tipo: 'tipo',
  status: 'situação',
}

export function SolucoesParciais({
  chave,
  nome,
  doc,
  venda,
  pendenteCaso,
  podeEditar,
  onMudou,
}: {
  chave: string
  nome: string
  doc: string
  venda: number
  /** quanto ainda falta documentar neste caso (venda − nota − recibo) */
  pendenteCaso: number
  podeEditar: boolean
  /** avisa o pai que algo mudou (para o bloco Resolvidos acompanhar) */
  onMudou?: () => void
}) {
  const [lista, setLista] = useState<SolucaoParcial[]>([])
  const [carregando, setCarregando] = useState(true)
  const [aberto, setAberto] = useState(false)
  const [tipo, setTipo] = useState<TipoParcial>('NOTA_EMITIDA')
  const [valor, setValor] = useState('')
  const [descricao, setDescricao] = useState('')
  const [referencia, setReferencia] = useState('')
  const [dataFato, setDataFato] = useState('')
  const [status, setStatus] = useState<'RESOLVIDA' | 'PENDENTE'>('RESOLVIDA')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  // edição
  const [editando, setEditando] = useState<SolucaoParcial | null>(null)
  const [eDescricao, setEDescricao] = useState('')
  const [eValor, setEValor] = useState('')
  const [eReferencia, setEReferencia] = useState('')
  const [eData, setEData] = useState('')
  const [eStatus, setEStatus] = useState<'RESOLVIDA' | 'PENDENTE' | 'REVERTIDA'>('RESOLVIDA')
  const [eErro, setEErro] = useState('')
  const [eSalvando, setESalvando] = useState(false)

  // qual card está com o histórico aberto
  const [histAberto, setHistAberto] = useState('')

  async function carregar() {
    setCarregando(true)
    try {
      setLista(await parciaisApi.listarDaChave(chave))
    } catch {
      setLista([])
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [chave])

  const def = useMemo(() => TIPOS_PARCIAL.find((t) => t.valor === tipo) || TIPOS_PARCIAL[0], [tipo])

  useEffect(() => {
    setStatus(def.padraoStatus)
  }, [tipo])

  // ATENCAO — nao contar duas vezes.
  // `pendenteCaso` ja e venda − nota − recibo, ou seja, o recibo do Receita
  // Saude JA esta descontado. Entao uma parcial do tipo RECIBO_PF e apenas
  // confirmacao do que o sistema ja sabe: ela NAO soma de novo. O mesmo vale
  // para DUPLICIDADE, que tambem ja saiu da conta na leitura.
  const r = parciaisApi.resumo(lista)
  const jaNoSistema = lista
    .filter((p) => p.status !== 'REVERTIDA' && (p.tipo === 'RECIBO_PF' || p.tipo === 'DUPLICIDADE'))
    .reduce((s, p) => s + (p.valor || 0), 0)
  const coberto = Math.max(
    r.resolvido -
      lista
        .filter((p) => p.tipo === 'RECIBO_PF' || p.tipo === 'DUPLICIDADE')
        .reduce((s, p) => s + (p.valor || 0), 0),
    0,
  )
  const falta = Math.max(pendenteCaso - coberto, 0)
  const pct = pendenteCaso > 0 ? Math.min((coberto / pendenteCaso) * 100, 100) : falta < 1 ? 100 : 0
  const fechado = pendenteCaso > 0 ? falta < 1 : r.pendente < 1 && r.total > 0

  async function salvar() {
    setErro('')
    const v = Number(String(valor).replace(/\./g, '').replace(',', '.'))
    if (!v || v <= 0) {
      setErro('Informe o valor desta parte.')
      return
    }
    if (!descricao.trim()) {
      setErro('Descreva o que foi feito — é o histórico do caso.')
      return
    }
    setSalvando(true)
    try {
      await parciaisApi.criar({
        chave_natural: chave,
        tipo,
        valor: v,
        descricao: descricao.trim(),
        referencia: referencia.trim() || undefined,
        data_fato: dataFato || undefined,
        status,
      })
      setAberto(false)
      setValor('')
      setDescricao('')
      setReferencia('')
      setDataFato('')
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível salvar.')
    } finally {
      setSalvando(false)
    }
  }

  function abrirEdicao(p: SolucaoParcial) {
    setEditando(p)
    setEDescricao(p.descricao || '')
    setEValor(String(p.valor ?? ''))
    setEReferencia(p.referencia || '')
    setEData(p.data_fato ? String(p.data_fato).slice(0, 10) : '')
    setEStatus((p.status as any) || 'RESOLVIDA')
    setEErro('')
  }

  async function salvarEdicao() {
    if (!editando) return
    setEErro('')
    if (!eDescricao.trim()) {
      setEErro('A descrição não pode ficar vazia.')
      return
    }
    if (eDescricao.length > 5000) {
      setEErro(`A descrição tem ${eDescricao.length} caracteres e o limite é 5000.`)
      return
    }
    const v = Number(String(eValor).replace(/\./g, '').replace(',', '.'))
    if (!v || v <= 0) {
      setEErro('Informe um valor maior que zero.')
      return
    }
    setESalvando(true)
    try {
      await parciaisApi.editar(editando.id, {
        descricao: eDescricao.trim(),
        valor: v,
        referencia: eReferencia.trim(),
        data_fato: eData || '',
        status: eStatus,
      })
      setEditando(null)
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setEErro(e?.message || 'Não foi possível salvar a edição.')
    } finally {
      setESalvando(false)
    }
  }

  async function reverter(p: SolucaoParcial) {
    if (!window.confirm('Reverter esta solução parcial?')) return
    await parciaisApi.reverter(p.id)
    await carregar()
    onMudou?.()
  }

  return (
    <div className="rounded-lg border bg-white p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">
            {nome} <span className="font-mono text-[11px] text-muted-foreground">· {doc}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">
            Vendido {brl(venda)} · falta documentar{' '}
            <b className="text-red-800">{brl(pendenteCaso)}</b>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {fechado ? (
            <Badge className="bg-emerald-100 text-emerald-800">
              <CheckCircle2 className="mr-1 h-3 w-3" /> caso fechado
            </Badge>
          ) : (
            <Badge className="bg-amber-100 text-amber-800">
              <Clock className="mr-1 h-3 w-3" /> falta {brl(falta)}
            </Badge>
          )}
          {podeEditar && (
            <Button size="sm" variant="secondary" onClick={() => setAberto(true)}>
              <Plus className="mr-1 h-3.5 w-3.5" /> parcial
            </Button>
          )}
        </div>
      </div>

      {/* barra de progresso: quanto do pendente já foi coberto */}
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={fechado ? 'h-full bg-emerald-500' : 'h-full bg-amber-400'}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 text-[10.5px] text-muted-foreground">
        {brl(coberto)} resolvido por você de {brl(pendenteCaso)} pendente ({pct.toFixed(0)}%)
        {r.pendente > 0 ? ` · ${brl(r.pendente)} ainda em análise` : ''}
      </p>
      {jaNoSistema > 0 && (
        <p className="mt-0.5 text-[10px] text-teal-700">
          {brl(jaNoSistema)} já consta no sistema (recibo/duplicidade) — não soma de novo
        </p>
      )}

      {carregando ? (
        <p className="mt-2 text-xs text-muted-foreground">carregando…</p>
      ) : lista.length === 0 ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Nenhuma solução parcial registrada. Use <b>parcial</b> para registrar a primeira parte.
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {lista.map((p) => {
            const d = TIPOS_PARCIAL.find((t) => t.valor === p.tipo) || TIPOS_PARCIAL[0]
            const resolvida = p.status === 'RESOLVIDA'
            const hist = Array.isArray((p as any).historico) ? (p as any).historico : []
            const ultima = hist.length ? hist[hist.length - 1] : null
            return (
              <li
                key={p.id}
                className={`flex items-start justify-between gap-2 rounded border px-2 py-1.5 ${
                  COR[d.cor] || COR.slate
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-[11px] font-bold tabular-nums">{brl(p.valor)}</span>
                    <span className="text-[11px] font-semibold">{d.rotulo}</span>
                    <span
                      className={`rounded px-1 text-[9.5px] font-bold uppercase ${
                        resolvida
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {resolvida ? 'resolvida' : 'pendente'}
                    </span>
                    {(p as any).n_edicoes > 0 && (
                      <span
                        className="rounded bg-slate-200 px-1 text-[9.5px] font-bold text-slate-700"
                        title={`editada ${(p as any).n_edicoes}x`}
                      >
                        editada {(p as any).n_edicoes}x
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap text-[11px] leading-snug">{p.descricao}</p>
                  <p className="text-[9.5px] opacity-70">
                    {p.referencia ? `ref. ${p.referencia} · ` : ''}
                    {p.data_fato ? String(p.data_fato).slice(0, 10) + ' · ' : ''}
                    {p.autor || 'não identificado'}
                  </p>

                  {/* LOG: quem, o quê, dia e hora */}
                  {ultima && (
                    <p className="mt-0.5 text-[9.5px] text-slate-600">
                      {ROTULO_ACAO[ultima.acao] || ultima.acao} · {ultima.por} ·{' '}
                      {quandoLegivel(ultima.quando)}
                      {hist.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setHistAberto(histAberto === p.id ? '' : p.id)}
                          className="ml-1 inline-flex items-center gap-0.5 underline decoration-dotted"
                        >
                          <History className="h-2.5 w-2.5" /> ver {hist.length} ações
                        </button>
                      )}
                    </p>
                  )}

                  {histAberto === p.id && hist.length > 0 && (
                    <ul className="mt-1 space-y-0.5 rounded bg-white/70 p-1.5">
                      {hist.map((h: any, i: number) => (
                        <li key={i} className="text-[9.5px] leading-snug text-slate-700">
                          <b>{quandoLegivel(h.quando)}</b> · {h.por} ·{' '}
                          {ROTULO_ACAO[h.acao] || h.acao}
                          {Array.isArray(h.campos) && h.campos.length > 0 && (
                            <> ({h.campos.map((c: string) => NOME_CAMPO[c] || c).join(', ')})</>
                          )}
                          {h.acao === 'EDITADO' &&
                            h.antes &&
                            h.depois &&
                            h.antes.descricao !== h.depois.descricao && (
                              <span className="block pl-2 text-slate-500">
                                era: “{String(h.antes.descricao).slice(0, 90)}
                                {String(h.antes.descricao).length > 90 ? '…' : ''}”
                              </span>
                            )}
                          {h.nota ? (
                            <span className="block pl-2 text-slate-500">{h.nota}</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {podeEditar && (
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(p)}
                      title="Editar esta solução parcial"
                      className="rounded p-1 hover:bg-black/5"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => reverter(p)}
                      title="Reverter esta parcial"
                      className="rounded p-1 hover:bg-black/5"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {/* ---------------- registrar parcial ---------------- */}
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle>Registrar solução parcial</DialogTitle>
            <DialogDescription>
              Uma fatia do caso. O caso só fecha quando a soma cobrir o que falta — até lá ele
              continua no radar com o saldo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded border bg-slate-50 p-2 text-xs">
              <p className="font-medium">{nome}</p>
              <p className="text-muted-foreground">
                Vendido {brl(venda)} · falta {brl(pendenteCaso)} · já resolvido nas parciais{' '}
                {brl(coberto)}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">O que esta parte é</label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as TipoParcial)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_PARCIAL.map((t) => (
                    <SelectItem key={t.valor} value={t.valor}>
                      {t.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-[11px] text-muted-foreground">{def.ajuda}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Valor desta parte <span className="text-red-600">*</span>
                </label>
                <Input
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder="0,00"
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Situação</label>
                <Select value={status} onValueChange={(v) => setStatus(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RESOLVIDA">Resolvida — documentada</SelectItem>
                    <SelectItem value="PENDENTE">Pendente — ainda falta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                O que foi feito <span className="text-red-600">*</span>
              </label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={4}
                placeholder="Ex: Emiti NFS-e nº 1234 no Souza Filho referente ao Pix de 07/08"
              />
              <p className="mt-0.5 text-right text-[10px] text-muted-foreground">
                {descricao.length}/5000
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Referência</label>
                <Input
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="nº da nota / recibo"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Data do fato</label>
                <Input type="date" value={dataFato} onChange={(e) => setDataFato(e.target.value)} />
              </div>
            </div>

            {erro ? (
              <p className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                {erro}
              </p>
            ) : null}

            <p className="rounded border border-slate-200 bg-slate-50 p-2 text-[10.5px] leading-relaxed text-slate-600">
              A gravação registra automaticamente <b>quem</b> salvou, <b>dia</b> e <b>hora</b>. Se
              algo sair errado, o texto não é perdido: o card pode ser editado depois.
            </p>
          </div>

          <DialogFooter>
            <Button variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? 'Gravando…' : 'Registrar parcial'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ---------------- editar parcial ---------------- */}
      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Editar solução parcial</DialogTitle>
            <DialogDescription>
              A alteração fica registrada no histórico do card, com quem editou, dia e hora.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">
                O que foi feito <span className="text-red-600">*</span>
              </label>
              <Textarea
                value={eDescricao}
                onChange={(e) => setEDescricao(e.target.value)}
                rows={5}
              />
              <p className="mt-0.5 text-right text-[10px] text-muted-foreground">
                {eDescricao.length}/5000
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Valor</label>
                <Input
                  value={eValor}
                  onChange={(e) => setEValor(e.target.value)}
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Situação</label>
                <Select value={eStatus} onValueChange={(v) => setEStatus(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RESOLVIDA">Resolvida — documentada</SelectItem>
                    <SelectItem value="PENDENTE">Pendente — ainda falta</SelectItem>
                    <SelectItem value="REVERTIDA">Revertida</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Referência</label>
                <Input value={eReferencia} onChange={(e) => setEReferencia(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Data do fato</label>
                <Input type="date" value={eData} onChange={(e) => setEData(e.target.value)} />
              </div>
            </div>

            {eErro ? (
              <p className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                {eErro}
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={salvarEdicao} disabled={eSalvando}>
              {eSalvando ? 'Salvando…' : 'Salvar alteração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/**
 * Lista os casos que têm solução parcial em andamento (não fechados).
 * Serve para ver rapidamente o que ficou no radar.
 */
export function CasosEmAndamento({
  parciais,
  onAbrir,
}: {
  parciais: SolucaoParcial[]
  onAbrir: (chave: string) => void
}) {
  const porChave = useMemo(() => {
    const m = new Map<string, SolucaoParcial[]>()
    for (const p of parciais) {
      if (p.status === 'REVERTIDA') continue
      const arr = m.get(p.chave_natural) || []
      arr.push(p)
      m.set(p.chave_natural, arr)
    }
    return m
  }, [parciais])

  if (porChave.size === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Nenhum caso com solução parcial registrada ainda.
      </p>
    )
  }

  return (
    <ul className="space-y-1">
      {[...porChave.entries()].map(([chave, itens]) => {
        const r = parciaisApi.resumo(itens)
        const doc = chave.replace('doc:', '').split('|')[0]
        return (
          <li key={chave}>
            <button
              type="button"
              onClick={() => onAbrir(chave)}
              className="flex w-full items-center justify-between gap-2 rounded border px-2 py-1.5 text-left text-xs hover:bg-slate-50"
            >
              <span className="font-mono text-[11px]">{doc}</span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums text-emerald-700">{brl(r.resolvido)} ok</span>
                {r.pendente > 0 && (
                  <span className="tabular-nums text-amber-700">{brl(r.pendente)} pend.</span>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
