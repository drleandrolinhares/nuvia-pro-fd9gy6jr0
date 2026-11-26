import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CheckCircle2, AlertTriangle, RotateCcw, ShieldCheck, Pencil } from 'lucide-react'
import { baixasApi, type Baixa } from '@/lib/baixas'

export const TIPOS: { valor: string; rotulo: string; resolve: string; pede: string }[] = [
  {
    valor: 'NOTA_MANUAL',
    rotulo: 'Nota emitida manualmente',
    resolve: 'Sem nota emitida',
    pede: 'Número/data da nota (opcional)',
  },
  {
    valor: 'NOTA_OUTRO_TOMADOR',
    rotulo: 'Nota em outro tomador',
    resolve: 'Sem nota / nota a maior',
    pede: 'CPF/CNPJ do tomador correto (obrigatório)',
  },
  {
    valor: 'COMPETENCIA_ANTERIOR',
    rotulo: 'Competência anterior',
    resolve: 'Nota de venda anterior',
    pede: 'Ano da venda',
  },
  {
    valor: 'VENDA_CANCELADA',
    rotulo: 'Venda cancelada',
    resolve: 'Sem nota / nota a maior',
    pede: 'Motivo',
  },
  {
    valor: 'NOTA_NAO_REEMITIR',
    rotulo: 'Nota cancelada — não reemitir',
    resolve: 'Notas canceladas',
    pede: 'Justificativa',
  },
  {
    valor: 'DUPLICIDADE',
    rotulo: 'Duplicidade',
    resolve: 'Nota a maior / a menor',
    pede: 'Qual lançamento vale',
  },
  {
    valor: 'EM_ANALISE',
    rotulo: 'Em análise com terceiro',
    resolve: 'Qualquer pendência',
    pede: 'Responsável e prazo (obrigatório)',
  },
]

export function chaveDoTomador(doc: string, ano: string) {
  return 'doc:' + doc + '|ano:' + ano
}

type Props = {
  doc: string
  nome: string
  ano: string
  venda: number
  nota: number
  podeDarBaixa: boolean
  onMudou: () => void
}

export function BotaoBaixa({ doc, nome, ano, venda, nota, podeDarBaixa, onMudou }: Props) {
  const [aberto, setAberto] = useState(false)
  const [tipo, setTipo] = useState('NOTA_MANUAL')
  const [decisao, setDecisao] = useState('')
  const [evidencia, setEvidencia] = useState('')
  const [validade, setValidade] = useState('')
  const [autor, setAutor] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const u = localStorage.getItem('fiscal_autor')
    if (u) setAutor(u)
  }, [])

  const def = useMemo(() => TIPOS.find((t) => t.valor === tipo) || TIPOS[0], [tipo])
  const exigeEvidencia = tipo === 'NOTA_OUTRO_TOMADOR' || tipo === 'EM_ANALISE'

  async function salvar() {
    setErro('')
    if (!decisao.trim()) {
      setErro('Descreva a decisão — é o que fica registrado para auditoria.')
      return
    }
    if (exigeEvidencia && !evidencia.trim()) {
      setErro(
        tipo === 'NOTA_OUTRO_TOMADOR'
          ? 'Informe o CPF/CNPJ do tomador correto.'
          : 'Informe o responsável e o prazo.',
      )
      return
    }
    if (tipo === 'EM_ANALISE' && !validade) {
      setErro('O tipo "em análise" exige uma data de revisão.')
      return
    }
    setSalvando(true)
    try {
      if (autor.trim()) localStorage.setItem('fiscal_autor', autor.trim())
      const ev: any = { texto: evidencia.trim() }
      if (tipo === 'NOTA_OUTRO_TOMADOR') {
        ev.doc_correto = evidencia.replace(/\D/g, '')
      }
      await baixasApi.criar({
        tipo,
        chave_natural: chaveDoTomador(doc, ano),
        retrato: { doc, nome, venda, nota },
        decisao: decisao.trim(),
        evidencia: ev,
        autor: autor.trim() || 'não identificado',
        validade: validade || '',
        status: 'ATIVA',
      })
      setAberto(false)
      setDecisao('')
      setEvidencia('')
      setValidade('')
      onMudou()
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível registrar a baixa.')
    } finally {
      setSalvando(false)
    }
  }

  if (!podeDarBaixa) return null

  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setAberto(true)}>
        Resolver
      </Button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Registrar baixa fiscal</DialogTitle>
            <DialogDescription>
              A venda e a nota continuam como vieram dos sistemas. O que fica gravado aqui é a
              decisão — ela sobrevive a todas as releituras.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="rounded-lg border bg-slate-50 p-3 text-sm">
              <p className="font-medium">{nome || '(sem nome)'}</p>
              <p className="font-mono text-xs text-slate-500">{doc}</p>
              <p className="mt-1 text-xs text-slate-600">
                Vendido R$ {venda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} · em nota
                R$ {nota.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Tipo de baixa</label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS.map((t) => (
                    <SelectItem key={t.valor} value={t.valor}>
                      {t.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-[11px] text-slate-500">
                Resolve: <strong>{def.resolve}</strong> · {def.pede}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                Decisão <span className="text-red-600">*</span>
              </label>
              <Textarea
                value={decisao}
                onChange={(e) => setDecisao(e.target.value)}
                rows={3}
                placeholder="Ex: Nota emitida manualmente em 05/11, nº 1234, R$ 17.844,00"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">
                {tipo === 'NOTA_OUTRO_TOMADOR'
                  ? 'CPF/CNPJ do tomador correto'
                  : tipo === 'EM_ANALISE'
                    ? 'Responsável e prazo'
                    : 'Evidência (opcional)'}
                {exigeEvidencia && <span className="text-red-600"> *</span>}
              </label>
              <Input
                value={evidencia}
                onChange={(e) => setEvidencia(e.target.value)}
                placeholder={
                  tipo === 'NOTA_OUTRO_TOMADOR' ? '000.000.000-00' : 'nº da nota, protocolo…'
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Revisar em{tipo === 'EM_ANALISE' ? ' *' : ''}
                </label>
                <Input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Quem está dando a baixa</label>
                <Input
                  value={autor}
                  onChange={(e) => setAutor(e.target.value)}
                  placeholder="seu nome"
                />
              </div>
            </div>

            {erro ? (
              <p className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">
                {erro}
              </p>
            ) : null}

            <p className="rounded border border-amber-200 bg-amber-50 p-2 text-[11px] leading-relaxed text-amber-900">
              Se este dado desaparecer da próxima leitura, a baixa continua valendo e aparece como
              órfã para conferência. Se o valor mudar, ela volta automaticamente para a pendência.
            </p>
          </div>

          <DialogFooter>
            <Button variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? 'Gravando…' : 'Registrar baixa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

const ROTULO_DESFECHO: Record<string, { cor: string; texto: string }> = {
  ATIVA: { cor: 'bg-emerald-100 text-emerald-800', texto: 'ativa' },
  ORFA: { cor: 'bg-amber-100 text-amber-800', texto: 'órfã — confira' },
  DIVERGENTE: { cor: 'bg-red-100 text-red-800', texto: 'divergente — voltou' },
  VENCIDA: { cor: 'bg-red-100 text-red-800', texto: 'vencida — voltou' },
  REVERTIDA: { cor: 'bg-slate-200 text-slate-600', texto: 'revertida' },
  INCOMPLETA: { cor: 'bg-orange-100 text-orange-800', texto: 'incompleta' },
}

/** 2026-11-11T20:03:00.000Z -> "11/11/2026 17:03" (Brasília). */
function quandoLegivel(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('pt-BR', {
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

export function PainelBaixas({ onMudou }: { onMudou: () => void }) {
  const [lista, setLista] = useState<Baixa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  // edição da decisão (corrige um card salvo errado, sem perder auditoria)
  const [editando, setEditando] = useState<Baixa | null>(null)
  const [eDecisao, setEDecisao] = useState('')
  const [eEvid, setEEvid] = useState('')
  const [eValidade, setEValidade] = useState('')
  const [eErro, setEErro] = useState('')
  const [eSalvando, setESalvando] = useState(false)

  function abrirEdicaoBaixa(b: Baixa) {
    setEditando(b)
    setEDecisao(b.decisao || '')
    setEEvid(String((b.evidencia as any)?.texto || ''))
    setEValidade(b.validade ? String(b.validade).slice(0, 10) : '')
    setEErro('')
  }

  async function salvarEdicaoBaixa() {
    if (!editando) return
    setEErro('')
    if (!eDecisao.trim()) {
      setEErro('A decisão não pode ficar vazia.')
      return
    }
    if (eDecisao.length > 5000) {
      setEErro(`A decisão tem ${eDecisao.length} caracteres e o limite é 5000.`)
      return
    }
    setESalvando(true)
    try {
      await baixasApi.editar(editando.id, {
        decisao: eDecisao.trim(),
        evidencia: { texto: eEvid.trim() },
        validade: eValidade,
      })
      setEditando(null)
      await carregar()
      onMudou()
    } catch (e: any) {
      setEErro(e?.message || 'Não foi possível salvar a correção.')
    } finally {
      setESalvando(false)
    }
  }

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      setLista(await baixasApi.listar())
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível ler as baixas.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  async function reverter(b: Baixa) {
    const motivo = window.prompt('Motivo da reversão:')
    if (motivo === null) return
    try {
      await baixasApi.reverter(b.id, motivo)
      await carregar()
      onMudou()
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível reverter.')
    }
  }

  const ativas = lista.filter((b) => b.status !== 'REVERTIDA')

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Baixas registradas ({ativas.length})
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Decisões que tiram um caso da pendência. Sobrevivem a todas as releituras — a coleta é
          descartável, a decisão não.
        </p>
      </CardHeader>
      <CardContent>
        {carregando ? <p className="text-xs text-muted-foreground">carregando…</p> : null}
        {erro ? <p className="text-xs text-red-600">{erro}</p> : null}
        {!carregando && ativas.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nenhuma baixa registrada ainda. Use o botão <strong>Resolver</strong> em qualquer linha
            da tabela.
          </p>
        ) : null}
        <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
          <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[560px]">
            <DialogHeader>
              <DialogTitle>Corrigir a decisão desta baixa</DialogTitle>
              <DialogDescription>
                A correção fica registrada no histórico, com o texto anterior, quem editou e a hora.
                Nada é apagado.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">
                  Decisão <span className="text-red-600">*</span>
                </label>
                <Textarea value={eDecisao} onChange={(e) => setEDecisao(e.target.value)} rows={5} />
                <p className="mt-0.5 text-right text-[10px] text-muted-foreground">
                  {eDecisao.length}/5000
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Evidência</label>
                  <Input value={eEvid} onChange={(e) => setEEvid(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Revisar em</label>
                  <Input
                    type="date"
                    value={eValidade}
                    onChange={(e) => setEValidade(e.target.value)}
                  />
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
              <Button onClick={salvarEdicaoBaixa} disabled={eSalvando}>
                {eSalvando ? 'Salvando…' : 'Salvar correção'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="space-y-2">
          {ativas.map((b) => {
            const d = ROTULO_DESFECHO[b.status] || ROTULO_DESFECHO.ATIVA
            const achado = TIPOS.find((t) => t.valor === b.tipo)
            const tipoRotulo = achado ? achado.rotulo : b.tipo
            return (
              <div
                key={b.id}
                className="flex items-start justify-between gap-3 rounded-lg border p-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge className={d.cor}>{d.texto}</Badge>
                    <span className="font-medium">{tipoRotulo}</span>
                    <span className="font-mono text-[10px] text-slate-500">{b.chave_natural}</span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-slate-700">{b.decisao}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {b.autor || 'não identificado'}
                    {b.validade ? ' · revisar em ' + String(b.validade).slice(0, 10) : ''}
                  </p>
                  {/* LOG: última ação com autor, dia e hora */}
                  {(() => {
                    const h: any[] = Array.isArray((b as any).historico) ? (b as any).historico : []
                    if (!h.length) return null
                    const u = h[h.length - 1]
                    const rot: Record<string, string> = {
                      CRIADO: 'deu a baixa',
                      EDITADO: 'editou',
                      REVERTIDO: 'reverteu',
                    }
                    return (
                      <p className="mt-0.5 text-[10px] text-slate-600">
                        {rot[u.acao] || u.acao} · {u.por} · {quandoLegivel(u.quando)}
                        {u.acao === 'EDITADO' &&
                          u.antes_decisao &&
                          u.antes_decisao !== b.decisao && (
                            <span className="block pl-2 text-slate-500">
                              era: “{String(u.antes_decisao).slice(0, 70)}
                              {String(u.antes_decisao).length > 70 ? '…' : ''}”
                            </span>
                          )}
                      </p>
                    )
                  })()}
                </div>
                <div className="flex shrink-0 flex-col gap-0.5">
                  <Button
                    size="sm"
                    variant="tertiary"
                    onClick={() => abrirEdicaoBaixa(b)}
                    title="Corrigir a decisão desta baixa"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="tertiary" onClick={() => reverter(b)} title="Reverter">
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

export function AvisoEstados() {
  return (
    <Card className="border-l-4 border-l-amber-400">
      <CardContent className="p-3 text-[11px] leading-relaxed text-slate-700">
        <p className="mb-1 flex items-center gap-1.5 font-semibold">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          Como a baixa se comporta quando os dados mudam
        </p>
        <ul className="list-disc space-y-0.5 pl-4">
          <li>
            <strong>Ativa</strong> — o caso existe e confere: fica fora da pendência.
          </li>
          <li>
            <strong>Órfã</strong> — o dado sumiu de uma releitura: a decisão continua valendo e
            aparece para conferência. Não vira erro.
          </li>
          <li>
            <strong>Divergente</strong> — o valor mudou: volta para a pendência e pede revisão.
          </li>
          <li>
            <strong>Vencida</strong> — passou da data de revisão: volta automaticamente.
          </li>
        </ul>
        <p className="mt-1.5 flex items-center gap-1 text-emerald-700">
          <CheckCircle2 className="h-3 w-3" /> Nada é apagado: reverter devolve o caso à lista.
        </p>
      </CardContent>
    </Card>
  )
}
