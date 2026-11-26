import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { dados } from '@/lib/dados'
import { cen as cenSemNota, regs as regsSemNota } from '@/lib/cen-semnota'
import { cen as cenAMenor, regs as regsAMenor } from '@/lib/cen-amenor'
import { amaior, ok, anterior, semvenda, parse, type Tom } from '@/lib/cen-resto'
import { datasDe } from '@/lib/datas'
import { buscarFiscal, carregarFiscal, ErroSessao } from '@/lib/fiscalDados'
import { baixasApi, type Baixa } from '@/lib/baixas'
import {
  BotaoBaixa,
  PainelBaixas,
  AvisoEstados,
  chaveDoTomador,
} from '@/components/fiscal/BaixaFiscal'
import { useFiscalAuth, TelaLogin, BarraUsuario } from '@/components/fiscal/LoginFiscal'
import ReceitaSaude from '@/components/fiscal/ReceitaSaude'

import Conciliar from '@/components/fiscal/Conciliacao'
import { getDoisSentidos } from '@/lib/conciliacaoDados'
import { getKpiLacuna } from '@/lib/kpiLacuna'
import { getRecibos } from '@/lib/receitaSaudeDados'
import { pfDoTomador, getResumoPf } from '@/lib/cruzamentoPf'
import { SolucoesParciais } from '@/components/fiscal/SolucoesParciais'
import { parciaisApi, type SolucaoParcial } from '@/lib/solucoesParciais'
import { docUnificado, EMPRESA } from '@/lib/mapaUnificado'
import { BotaoAtualizarFiscal } from '@/components/fiscal/BotaoAtualizarFiscal'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import {
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  Info,
  MinusCircle,
  Search,
  ShieldCheck,
} from 'lucide-react'

// NAO usar `const MESES = dados.meses` no nivel de modulo: `dados` so e
// preenchido depois do login (carregarFiscal), e no import ele ainda esta
// vazio. A resolucao acontece dentro do componente.
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const COR: Record<string, string> = { SOUZA: '#1e3a8a', VITALI: '#b8860b', CPF: '#0f766e' }
const NOME: Record<string, string> = { SOUZA: 'Souza Filho', VITALI: 'Vitali', CPF: 'CPF Leandro' }
const rot = (m: string) => `${MES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`

const brl = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
const brl2 = brl

const CEN: Record<string, { titulo: string; cor: string; icone: any; desc: string }> = {
  SEM_NOTA: {
    titulo: '1. Sem nota emitida',
    cor: '#b91c1c',
    icone: FileWarning,
    desc: 'Venda registrada no Clinicorp em 2026 e nenhuma NFS-e emitida para o tomador.',
  },
  NOTA_A_MENOR: {
    titulo: '2. Nota a menor',
    cor: '#b45309',
    icone: MinusCircle,
    desc: 'Existe nota, mas o valor emitido é menor que o vendido no período.',
  },
  NOTA_A_MAIOR: {
    titulo: '3. Nota a maior',
    cor: '#a16207',
    icone: AlertTriangle,
    desc: 'O valor emitido supera o vendido em 2026 — verificar se cobre venda anterior ou se houve erro.',
  },
  NOTA_DE_VENDA_ANTERIOR: {
    titulo: '4. Nota de venda anterior',
    cor: '#0369a1',
    icone: Search,
    desc: 'Nota emitida em 2026 sem venda no ano, mas o tomador tem venda em 2025 — provável competência anterior.',
  },
  NOTA_SEM_VENDA: {
    titulo: '5. Nota sem venda',
    cor: '#7c3aed',
    icone: AlertTriangle,
    desc: 'Nota emitida sem venda em 2026 nem em 2025. Revisar origem.',
  },
  OK: {
    titulo: '6. Lançamento correto',
    cor: '#15803d',
    icone: CheckCircle2,
    desc: 'Total emitido igual ao total vendido, com diferença de até R$ 1.',
  },
  // Bloco 7 — pedido do Leandro (11/11/2026): um caso resolvido saía da
  // pendência mas continuava aparecendo no cenário de origem, e ao buscar o CPF
  // em "Por cenário" ele voltava como se ainda estivesse pendente. Agora todo
  // caso com baixa ativa é MOSTRADO aqui, com etiqueta do bloco de onde saiu,
  // e some dos blocos 1 a 6.
  RESOLVIDOS: {
    titulo: '7. Resolvidos',
    cor: '#0f766e',
    icone: ShieldCheck,
    desc: 'Casos que você decidiu e saíram da pendência, com a etiqueta do bloco de origem.',
  },
}

type AjudaProps = { rotulo: string; children: React.ReactNode; largura?: number }

/**
 * Icone de ajuda com balao proprio, preso ao <body> por posicao fixa:
 * a tabela rola dentro de um container com overflow, que recortaria um
 * balao ancorado no proprio elemento.
 */
function Ajuda({ rotulo, children, largura = 300 }: AjudaProps) {
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  // Fixado pelo clique: no toque nao existe hover, e no mouse o balao
  // sumiria justamente quando a seta fosse para cima dele para ler.
  const [fixo, setFixo] = useState(false)

  const fechar = () => {
    setFixo(false)
    setPos(null)
  }

  const abrir = () => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const x = Math.min(
      Math.max(8, r.left + r.width / 2 - largura / 2),
      window.innerWidth - largura - 8,
    )
    setPos({ x, y: r.bottom + 8 })
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={rotulo}
        aria-expanded={!!pos}
        onMouseEnter={abrir}
        onMouseLeave={() => {
          if (!fixo) setPos(null)
        }}
        onFocus={abrir}
        onBlur={() => {
          if (!fixo) setPos(null)
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (fixo) {
            fechar()
          } else {
            setFixo(true)
            abrir()
          }
        }}
        className="cursor-help rounded-full text-slate-500 outline-none transition-colors hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-slate-500"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {pos && (
        <div
          role="tooltip"
          onMouseLeave={() => {
            if (!fixo) setPos(null)
          }}
          style={{ left: pos.x, top: pos.y, width: largura }}
          className="fixed z-[9999] rounded-lg border border-slate-300 bg-white p-3 text-left font-normal normal-case tracking-normal text-slate-700 shadow-xl"
        >
          {children}
          {fixo && (
            <button
              type="button"
              onClick={fechar}
              className="mt-2 block w-full rounded border border-slate-200 py-0.5 text-[11px] text-slate-500 hover:bg-slate-50"
            >
              fechar
            </button>
          )}
        </div>
      )}
    </>
  )
}

type TomComCen = Tom & { _cen?: string }

/** Só os dígitos: o CPF pode estar "098.080.857-09" na tela e "09808085709" no dado. */
const soDigitos = (s: string) => (s || '').replace(/\D/g, '')

/**
 * Faixa de reconciliacao: avisa que parte do "a documentar" ja tem recibo de
 * pessoa fisica no Receita Saude. Sem isso o numero grande do topo assusta
 * sem motivo — ele nao desconta a PF.
 */
function AvisoPf() {
  const r = getResumoPf()
  if (!r || !r.antes) return null
  const reduz = r.antes - r.depois
  if (reduz <= 1) return null
  const pct = (100 * reduz) / r.antes

  return (
    <div className="mt-2 rounded border border-emerald-300 bg-emerald-50 px-2 py-1.5">
      <p className="text-[11px] font-bold text-emerald-900">
        O recibo do Receita Saúde já reduziu esta lacuna em {brl(reduz)} ({pct.toFixed(1)}%)
      </p>
      <p className="mt-0.5 text-[10.5px] leading-relaxed text-emerald-800/80">
        {r.coberto} tomadores com recibo que cobre a venda · {r.soma} com nota + recibo fechando ·{' '}
        {r.parcial} com recibo parcial. Sem o recibo de PF a lacuna seria{' '}
        <b className="tabular-nums">{brl(r.antes)}</b>; ela já está descontada do total acima. Veja
        caso a caso na coluna <b>Recibo PF</b>.
      </p>
    </div>
  )
}

/**
 * Celula da coluna "Recibo PF".
 *
 * O mesmo CPF pode ter venda na clinica E recibo no Receita Saude. Antes o
 * painel mostrava so a NFS-e e classificava como "sem nota" — um falso
 * negativo, porque o valor estava documentado em pessoa fisica.
 */
/** 98582003749 -> 985.820.037-49 (ou CNPJ). */
function formataDoc(d: string): string {
  const s = soDigitos(String(d ?? ''))
  if (s.length === 11) return s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  if (s.length === 14) return s.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
  return s
}

/**
 * Os recibos de um CPF, prontos para exibir na propria linha.
 *
 * O CPF pode aparecer como beneficiario (quem recebeu o servico) ou como
 * titular (quem pagou). O recibo e do beneficiario, mas se o titular for quem
 * esta na tela, ele tambem precisa ver o documento — por isso procuramos nos
 * dois e marcamos o papel.
 */
function recibosDoCpf(doc: string): { d: string; v: number; r: string; papel?: string }[] {
  const alvo = soDigitos(doc)
  const r = getRecibos()
  if (!r || !alvo) return []
  // indice completo: inclui quem foi so PAGADOR (titular) e nao beneficiario
  const doIndice = (r as any).recibos_por_cpf?.[alvo]
  if (Array.isArray(doIndice) && doIndice.length) return doIndice
  const p = r.pacientes_lista.find((x) => x.cpf === alvo)
  return p && p.itens.length ? p.itens : []
}

/** Nome do paciente a partir do CPF, usando a lista do Receita Saude. */
function nomeDoRecibo(doc: string): string {
  const r = getRecibos()
  if (!r) return ''
  const alvo = soDigitos(doc)
  const p = r.pacientes_lista.find((x) => x.cpf === alvo)
  return p && !p.nome.startsWith('CPF ') ? p.nome : ''
}

/**
 * Celula consolidada da busca: mostra, para o MESMO documento, em quais CNPJs
 * ha NFS-e e se ha recibo de pessoa fisica.
 *
 * Antes a busca mostrava so a NFS-e: quem tinha o valor em recibo aparecia como
 * "sem nota". E quem tinha o CPF apenas no responsavel financeiro do Clinicorp
 * nem era encontrado.
 */
function FontesDoDoc({ doc }: { doc: string }) {
  const u = docUnificado(doc)
  if (!u || (!u.nota && !u.rec)) {
    return <span className="text-xs text-muted-foreground">—</span>
  }
  return (
    <div className="flex flex-col items-end gap-1">
      {u.emp.length > 0 && (
        <div className="flex flex-wrap justify-end gap-1">
          {u.emp.map((e) => (
            <span
              key={e}
              title={`NFS-e emitida por ${EMPRESA[e]?.cnpj || e}`}
              className={`rounded border px-1 py-0.5 text-[10px] font-semibold ${
                e === 'SOUZA'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : e === 'VITALI'
                    ? 'border-sky-300 bg-sky-50 text-sky-800'
                    : 'border-violet-300 bg-violet-50 text-violet-800'
              }`}
            >
              {e}
            </span>
          ))}
        </div>
      )}
      {/*
        NAO repetir o recibo aqui: ele tem coluna propria ("Recibos do Receita
        Saude"). Antes o mesmo valor aparecia nas duas celulas e a linha ficava
        ilegivel — reclamacao do Leandro em 09/11/2026.
      */}
      {u.campos.length > 0 && u.campos.some((c) => c === 'responsavel') && (
        <span
          title="CPF localizado no responsável financeiro do Clinicorp"
          className="text-[9px] text-muted-foreground"
        >
          via responsável
        </span>
      )}
    </div>
  )
}

function ReciboPf({ doc, venda, nota }: { doc: string; venda: number; nota: number }) {
  const [aberto, setAberto] = useState(false)
  const pf = pfDoTomador(doc)
  if (!pf || pf.rec <= 0) {
    return (
      <div className="text-right">
        <span className="text-xs text-muted-foreground">nenhum</span>
        <div className="text-[10px] text-muted-foreground/70">sem recibo PF</div>
      </div>
    )
  }
  const recibos = recibosDoCpf(doc)
  // Sem venda no Clinicorp: o recibo existe, mas nao ha venda de 2026 para
  // comparar. Nao classificar como "cobre" — nao ha o que cobrir.
  const semVenda = venda <= 0
  const cobre = !semVenda && (pf.sit === 'COBERTO_PF' || pf.rec >= venda - 1)
  const soma = pf.sit === 'NOTA_PF_SOMA'
  const cor = semVenda ? 'sky' : cobre || soma ? 'emerald' : 'amber'
  const rotulo = semVenda
    ? 'só pessoa física'
    : cobre
      ? 'cobre a venda'
      : soma
        ? 'nota + recibo fecham'
        : 'cobre só parte'
  const classe =
    cor === 'emerald'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
      : cor === 'sky'
        ? 'border-sky-300 bg-sky-50 text-sky-800'
        : 'border-amber-300 bg-amber-50 text-amber-800'

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-xs font-semibold tabular-nums transition hover:brightness-95 ${classe}`}
        title={aberto ? 'Clique para esconder os recibos' : 'Clique para ver os recibos'}
      >
        {brl(pf.rec)}
        <span className="text-[10px] font-normal opacity-80">
          {aberto ? '▲' : '▼'} {pf.n} {pf.n === 1 ? 'recibo' : 'recibos'}
        </span>
      </button>
      <span className="text-[10px] font-medium text-muted-foreground">{rotulo}</span>
      {aberto && (
        <div className="mt-0.5 w-[262px] rounded border border-teal-200 bg-teal-50/60 p-1.5 text-left">
          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-teal-900">
            <span>Recibos do Receita Saúde</span>
            <span>{pf.n}</span>
          </div>
          {recibos.length === 0 ? (
            <div className="px-1 py-1 text-[10px] text-muted-foreground">carregando…</div>
          ) : (
            <table className="w-full text-[10.5px]">
              <thead>
                <tr className="text-[9px] uppercase text-teal-800/70">
                  <th className="px-1 py-0.5 text-left font-semibold">Data</th>
                  <th className="px-1 py-0.5 text-left font-semibold">Nº do recibo</th>
                  <th className="px-1 py-0.5 text-right font-semibold">Valor</th>
                </tr>
              </thead>
              <tbody>
                {recibos.map((r, i) => (
                  <tr key={i} className="border-t border-teal-200/60">
                    <td className="px-1 py-0.5 tabular-nums">{r.d}</td>
                    <td className="px-1 py-0.5 font-mono text-[9.5px]">{r.r}</td>
                    <td className="px-1 py-0.5 text-right font-semibold tabular-nums">
                      {brl(r.v)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-teal-300">
                  <td className="px-1 pt-0.5 text-[9px] uppercase text-teal-800/70" colSpan={2}>
                    total
                  </td>
                  <td className="px-1 pt-0.5 text-right font-bold tabular-nums text-teal-900">
                    {brl(pf.rec)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

function ListaTom({
  regs,
  cor,
  ano,
  podeDarBaixa,
  q,
  onQ,
  banco,
  mostrarOrigem,
  onBaixaMudou,
}: {
  regs: Tom[]
  cor: string
  ano: string
  podeDarBaixa: boolean
  /** termo de busca — vem do pai, para valer em TODAS as abas */
  q: string
  onQ: (v: string) => void
  /** universo completo (todos os cenários); é nele que a busca procura */
  banco?: TomComCen[]
  /** bloco 7: mostra SEMPRE de qual cenário o caso veio */
  mostrarOrigem?: boolean
  /** avisa o Index para recalcular os blocos (o caso muda de aba na hora) */
  onBaixaMudou?: () => void
}) {
  // `cor` chega como a CHAVE do cenário (para a etiqueta da busca) e também já
  // chegou como hex em chamadas antigas: aceitar os dois evita pintar o texto
  // com um nome de cor inválido.
  const corHex = CEN[cor]?.cor || cor

  const [baixas, setBaixas] = useState<Record<string, Baixa[]>>({})
  const [recarregar, setRecarregar] = useState(0)
  // qual caso esta com o painel de solucoes parciais aberto (chave natural)
  const [parcialAberto, setParcialAberto] = useState('')
  // parciais de todos os casos, para mostrar o valor ja coberto no botao
  const [parciais, setParciais] = useState<Record<string, SolucaoParcial[]>>({})

  useEffect(() => {
    parciaisApi
      .listarTodas()
      .then((lista) => {
        const m: Record<string, SolucaoParcial[]> = {}
        for (const p of lista) {
          if (p.status === 'REVERTIDA') continue
          ;(m[p.chave_natural] ||= []).push(p)
        }
        setParciais(m)
      })
      .catch(() => setParciais({}))
  }, [recarregar])

  /**
   * Quanto as parciais ja cobriram deste caso.
   *
   * RECIBO_PF e DUPLICIDADE ficam fora: os dois ja estao descontados no proprio
   * pendente do caso (venda − nota − recibo), entao somar aqui contaria duas
   * vezes o mesmo valor.
   */
  const somaParciais = (chave: string) => {
    const l = parciais[chave] || []
    return l
      .filter((p) => p.status === 'RESOLVIDA' && p.tipo !== 'RECIBO_PF' && p.tipo !== 'DUPLICIDADE')
      .reduce((s, p) => s + (p.valor || 0), 0)
  }

  useEffect(() => {
    baixasApi
      .porChave()
      .then(setBaixas)
      .catch(() => setBaixas({}))
  }, [recarregar])

  /** Devolve o caso à pendência (desfaz a baixa) — usado no bloco 7. */
  async function devolver(b: Baixa) {
    const motivo = window.prompt(
      'Devolver este caso à pendência. Motivo (fica registrado no histórico):',
    )
    if (motivo === null) return
    try {
      await baixasApi.reverter(b.id, motivo)
      setRecarregar((n) => n + 1)
      onBaixaMudou?.()
    } catch (e: any) {
      window.alert(e?.message || 'Não foi possível devolver o caso.')
    }
  }

  // A busca NAO se limita à aba: quem procura um CPF quer saber em que cenário
  // ele caiu, não adivinhar a aba certa. Sem termo, mostra só a aba corrente.
  const universo: TomComCen[] = banco ?? regs
  const buscando = q.trim().length > 0
  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return regs as TomComCen[]
    const alvoDoc = soDigitos(t)

    const achados = universo.filter((r) => {
      if (r.nome.toLowerCase().includes(t)) return true
      return !!alvoDoc && soDigitos(r.doc).includes(alvoDoc)
    })
    if (achados.length) return achados

    // BUG corrigido em 09/11/2026: havia CPF com recibo no Receita Saude que
    // NAO esta entre os tomadores do cruzamento (paciente que pagou como PF mas
    // nao tem venda no Clinicorp em 2026). A busca olhava so `universo` e
    // devolvia vazio — parecia que o recibo nao existia. Agora, quando nada
    // aparece nos tomadores, procuramos nos recibos e montamos uma linha
    // sintetica para o CPF ser mostrado mesmo assim.
    if (alvoDoc) {
      const pf = pfDoTomador(alvoDoc)
      if (pf && pf.rec > 0) {
        return [
          {
            doc: alvoDoc,
            nome: nomeDoRecibo(alvoDoc) || `CPF ${formataDoc(alvoDoc)}`,
            venda: 0,
            nota: 0,
            n: 0,
            _cen: 'RECEITA_SAUDE',
          } as unknown as TomComCen,
        ]
      }
    }
    return []
  }, [q, regs, universo])

  /**
   * Nome curto da empresa emissora.
   *
   * Uma mesma pessoa pode ter varias NFS-e no ano — e elas podem ter saido de
   * CNPJs diferentes (Souza Filho, Vitali, CPF Leandro). Sem mostrar a empresa,
   * o numero da nota nao identifica nada: "nº 652" e "nº 4280" so fazem sentido
   * junto de quem emitiu.
   */
  const EMP_CURTA: Record<string, string> = {
    'Souza Filho': 'SOUZA',
    Vitali: 'VITALI',
    'CPF Leandro': 'CPF',
  }
  const empCurta = (e: string) => EMP_CURTA[e] || (e || '').toUpperCase()

  /**
   * Etiqueta do cenario na linha.
   *
   * Dois casos, os dois pedidos pelo Leandro:
   *  - busca em "Por cenário": mostra em qual bloco o caso caiu, inclusive
   *    RESOLVIDOS (antes, um caso resolvido continuava aparecendo no bloco de
   *    origem como se ainda estivesse pendente);
   *  - bloco 7: mostra SEMPRE de onde o caso veio, para não se perder o
   *    histórico de qual pendência ele era.
   */
  const buscaEmTodos = (r: TomComCen) => {
    if (!r._cen) return null
    const deveMostrar = mostrarOrigem || (buscando && r._cen !== cor)
    if (!deveMostrar) return null
    const c = CEN[r._cen]
    if (!c) return null
    // no bloco 7, a etiqueta diz "veio de"; na busca, apenas nomeia o cenário
    const rotulo = mostrarOrigem ? 'veio de: ' + c.titulo : c.titulo
    return (
      <span
        className="ml-2 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold"
        style={{ backgroundColor: `${c.cor}18`, color: c.cor }}
        title={mostrarOrigem ? 'Cenário de origem antes de ser resolvido' : undefined}
      >
        {rotulo}
      </span>
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder="Buscar por nome ou CPF/CNPJ em todos os cenários…"
          className="min-w-[240px] flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
        />
        {buscando && (
          <button
            type="button"
            onClick={() => onQ('')}
            className="rounded border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            limpar
          </button>
        )}
      </div>
      {buscando && (
        <p className="mb-2 text-xs text-sky-800">
          Buscando em <strong>todos os {universo.length} tomadores</strong> — a lista abaixo mostra
          em qual cenário cada um caiu.
        </p>
      )}
      <div className="rounded-lg border">
        {/* table-fixed: as 11 colunas dividem a largura disponivel em vez de
            empurrar a tabela para fora da tela (era o que causava a rolagem
            horizontal). break-words deixa o nome do tomador quebrar em vez de
            alargar a coluna. */}
        <table className="w-full table-fixed text-sm">
          {/* Larguras proporcionais: o nome precisa de espaco, a coluna de notas
              e a maior, e as de valor sao estreitas. Sem isto o table-fixed
              dividiria tudo por igual e o nome quebraria letra a letra. */}
          {/* Larguras medidas no navegador: os valores em R$ precisam de ~100px
              e a coluna de notas ~240px. As colunas de texto cedem espaco. */}
          <colgroup>
            <col style={{ width: '12.5%' }} />
            <col style={{ width: '7.5%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '6.5%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '4.5%' }} />
            <col style={{ width: '19.5%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '4%' }} />
            <col style={{ width: '8.5%' }} />
          </colgroup>
          <thead>
            {/* Faixa de grupo: mesmo assunto lado a lado, assunto diferente com
                outra cor. Pedido do Leandro em 09/11/2026. */}
            <tr className="text-[10px] uppercase tracking-wider">
              <th
                className="bg-slate-200 px-3 py-1.5 text-left font-bold text-slate-700"
                colSpan={2}
              >
                Quem é o tomador
              </th>
              <th
                className="border-l-2 border-slate-300 bg-slate-100 px-3 py-1.5 text-left font-bold text-slate-600"
                colSpan={2}
              >
                Venda no Clinicorp
              </th>
              <th
                className="border-l-2 border-emerald-400 bg-emerald-100 px-3 py-1.5 text-left font-bold text-emerald-900"
                colSpan={4}
              >
                NFS-e · declarada à prefeitura
              </th>
              <th className="border-l-2 border-teal-400 bg-teal-100 px-3 py-1.5 text-left font-bold text-teal-900">
                Recibo · pessoa física
              </th>
              <th
                className="border-l-2 border-slate-300 bg-slate-100 px-3 py-1.5 text-left font-bold text-slate-600"
                colSpan={2}
              >
                Controle
              </th>
            </tr>
            <tr className="text-[11px] uppercase text-slate-600">
              <th className="bg-slate-200/60 px-3 py-2 text-left font-semibold">Tomador</th>
              <th className="bg-slate-200/60 px-3 py-2 text-left font-semibold">CPF/CNPJ</th>
              <th className="border-l-2 border-slate-300 bg-slate-100 px-3 py-2 text-right font-semibold">
                Venda 2026
              </th>
              <th className="bg-slate-100 px-3 py-2 text-left font-semibold">Data da venda</th>
              <th className="border-l-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-right font-semibold text-emerald-900">
                Total
              </th>
              <th className="bg-emerald-50 px-3 py-2 text-right font-semibold text-emerald-900">
                <span className="inline-flex items-center justify-end gap-1">
                  Emitida por
                  <Ajuda rotulo="Quem emitiu a nota" largura={340}>
                    <p className="mb-1 text-[13px] font-semibold">Qual empresa emitiu a NFS-e</p>
                    <p className="text-xs leading-relaxed">
                      <b>SOUZA</b> = Souza Filho, CNPJ 61.902.428/0001-14.
                      <br />
                      <b>VITALI</b> = Vitali, CNPJ 11.079.182/0001-54.
                    </p>
                    <p className="mt-2 text-xs leading-relaxed">
                      Um mesmo paciente pode ter nota nas duas empresas, ou uma parte em nota e
                      outra em recibo do Receita Saúde.
                    </p>
                  </Ajuda>
                </span>
              </th>
              <th className="border-l-2 border-teal-400 bg-teal-50 px-3 py-2 text-right font-semibold text-teal-900">
                <span className="inline-flex items-center justify-end gap-1">
                  Recibos
                  <Ajuda rotulo="Como ver os recibos" largura={340}>
                    <p className="mb-1 text-[13px] font-semibold">Clique no valor</p>
                    <p className="text-xs leading-relaxed">
                      O botão abre a lista de recibos daquele CPF — data, número e valor de cada um.
                      Não precisa ir para outra aba.
                    </p>
                    <div className="mt-2 space-y-1 text-xs leading-relaxed">
                      <p>
                        <span className="mr-1 rounded bg-emerald-100 px-1 font-mono font-semibold text-emerald-800">
                          cobre a venda
                        </span>
                        o recibo fecha o valor vendido — não falta documento.
                      </p>
                      <p>
                        <span className="mr-1 rounded bg-amber-100 px-1 font-mono font-semibold text-amber-800">
                          cobre só parte
                        </span>
                        ainda falta complemento.
                      </p>
                      <p>
                        <span className="mr-1 rounded bg-sky-100 px-1 font-mono font-semibold text-sky-800">
                          só pessoa física
                        </span>
                        tem recibo, mas nenhuma venda registrada no Clinicorp.
                      </p>
                    </div>
                  </Ajuda>
                </span>
              </th>
              <th className="bg-emerald-50 px-3 py-2 text-left font-semibold text-emerald-900">
                Data · nº · valor
              </th>
              <th className="bg-emerald-50 px-3 py-2 text-right font-semibold text-emerald-900">
                <span className="inline-flex items-center justify-end gap-1">
                  Diferença
                  <Ajuda rotulo="O que significa a diferença" largura={330}>
                    <p className="mb-1 text-[13px] font-semibold">O que é a Diferença</p>
                    <p className="text-xs leading-relaxed">
                      É o <strong>valor das NFS-e emitidas</strong> menos o{' '}
                      <strong>valor vendido no Clinicorp</strong>, no mesmo ano (2026). Em outras
                      palavras: <em>o que foi declarado à prefeitura</em> comparado com{' '}
                      <em>o que foi vendido</em>.
                    </p>
                    <div className="mt-2 space-y-1.5 text-xs leading-relaxed">
                      <p>
                        <span className="mr-1 inline-block rounded bg-emerald-100 px-1 font-mono font-semibold text-emerald-800">
                          R$ 0,00
                        </span>
                        nota e venda batem — nada a fazer.
                      </p>
                      <p>
                        <span className="mr-1 inline-block rounded bg-amber-100 px-1 font-mono font-semibold text-amber-800">
                          positiva
                        </span>
                        foi emitida nota <strong>acima</strong> da venda de 2026 (valor declarado a
                        maior, ou nota de venda de ano anterior).
                      </p>
                      <p>
                        <span className="mr-1 inline-block rounded bg-red-100 px-1 font-mono font-semibold text-red-800">
                          negativa
                        </span>
                        há venda de 2026 <strong>sem nota</strong> ou com nota a menor — é o caso
                        que exige emissão ou nota complementar.
                      </p>
                    </div>
                  </Ajuda>
                </span>
              </th>
              <th className="border-l-2 border-slate-300 bg-slate-100 px-3 py-2 text-center font-semibold">
                Nº notas
              </th>
              <th className="bg-slate-100 px-3 py-2 text-center font-semibold">Baixa</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((r, i) => {
              const dt = datasDe(r.doc)
              const notaExata = dt.notas.reduce((s, n) => s + n.v, 0)
              return (
                <Fragment key={i}>
                  <tr className="border-b align-top last:border-0 hover:bg-slate-50">
                    <td className="bg-slate-50 px-3 py-2 font-medium">
                      {r.nome}
                      {buscaEmTodos(r)}
                    </td>
                    <td className="bg-slate-50 px-3 py-2 font-mono text-xs text-muted-foreground">
                      {r.doc}
                    </td>
                    <td className="px-3 py-2 bg-white text-right tabular-nums">
                      {r.venda ? brl2(r.venda) : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {dt.vendas.length ? (
                        <div className="flex flex-wrap gap-1">
                          {dt.vendas.map((d, j) => (
                            <span
                              key={j}
                              className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-slate-700"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {dt.notas.length ? brl(notaExata) : r.nota ? brl2(r.nota) : '—'}
                    </td>
                    <td className="px-3 py-2 bg-emerald-50/50 text-right">
                      <FontesDoDoc doc={r.doc} />
                    </td>
                    <td className="px-3 py-2">
                      {dt.notas.length ? (
                        <div className="flex flex-col gap-1">
                          {dt.notas.map((n, j) => (
                            <div
                              key={j}
                              title={`${n.e} · nota nº ${n.n}`}
                              className="grid w-fit grid-cols-[68px_1fr_auto] items-baseline gap-x-2 rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-emerald-900"
                            >
                              <span className="font-semibold">{n.d}</span>
                              <span className="text-[10px] text-emerald-800">
                                nº {n.n}
                                <span className="ml-1 rounded bg-emerald-200/80 px-1 py-px font-sans text-[9px] font-bold tracking-wide text-emerald-900">
                                  {empCurta(n.e)}
                                </span>
                              </span>
                              <span className="text-right font-semibold">{brl(n.v)}</span>
                            </div>
                          ))}
                          {dt.notas.length > 1 && (
                            <div className="mt-0.5 flex w-fit items-baseline gap-2 border-t border-emerald-300 pt-0.5 text-[10px] text-emerald-900">
                              <span className="uppercase tracking-wide text-emerald-700">
                                soma {dt.notas.length} notas
                              </span>
                              <span className="ml-auto font-mono font-semibold tabular-nums">
                                {brl(dt.notas.reduce((s, n) => s + n.v, 0))}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td
                      className="px-3 py-2 text-right font-semibold tabular-nums"
                      style={{ color: notaExata - r.venda < -1 ? corHex : '#334155' }}
                    >
                      {r.venda || r.nota ? (
                        <span className="inline-flex items-center gap-1">
                          {brl2(notaExata - r.venda)}
                          <Ajuda
                            rotulo={`Como foi calculada a diferença de ${r.nome}`}
                            largura={300}
                          >
                            <p className="mb-1 text-[13px] font-semibold">
                              Como este valor foi calculado
                            </p>
                            <p className="text-xs leading-relaxed">
                              NFS-e emitida <strong>{brl(notaExata)}</strong> − venda Clinicorp{' '}
                              <strong>{brl(r.venda)}</strong> ={' '}
                              <strong>{brl(notaExata - r.venda)}</strong>
                            </p>
                            <p className="mt-2 border-t border-slate-200 pt-2 text-xs leading-relaxed">
                              {Math.abs(notaExata - r.venda) < 1 ? (
                                <>
                                  <strong className="text-emerald-700">Bate:</strong> a soma das{' '}
                                  {dt.notas.length} nota(s) é igual à venda de 2026.
                                </>
                              ) : notaExata > r.venda ? (
                                <>
                                  <strong className="text-amber-700">
                                    Nota maior que a venda:
                                  </strong>{' '}
                                  foi declarado {brl(notaExata - r.venda)} a mais. Pode ser nota de
                                  venda de ano anterior ou valor a maior — vale conferir a origem.
                                </>
                              ) : (
                                <>
                                  <strong className="text-red-700">Falta nota:</strong> há{' '}
                                  {brl(r.venda - notaExata)} vendidos em 2026 sem NFS-e
                                  correspondente. É o caso que pede emissão ou nota complementar.
                                </>
                              )}
                            </p>
                          </Ajuda>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2 border-l-2 border-teal-300 bg-teal-50/50 text-right">
                      <ReciboPf doc={r.doc} venda={r.venda} nota={r.nota} />
                    </td>
                    <td className="border-l-2 border-slate-300 bg-slate-100 px-3 py-2 text-center">
                      {r.n}
                    </td>
                    <td className="bg-slate-100 px-2 py-2 text-center">
                      <div className="flex flex-col items-stretch gap-1">
                        {baixas[chaveDoTomador(r.doc, ano)]?.length ? (
                          <>
                            <span className="inline-flex items-center justify-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              resolvido
                            </span>
                            {/* No bloco 7 a ação é o contrário: devolver à
                                pendência. Fica aqui, na própria linha, porque é
                                o único jeito de desfazer sem ir ao painel. */}
                            {mostrarOrigem && podeDarBaixa && (
                              <button
                                type="button"
                                onClick={() => devolver(baixas[chaveDoTomador(r.doc, ano)][0])}
                                title="Devolver este caso à pendência"
                                className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                devolver
                              </button>
                            )}
                          </>
                        ) : (
                          <BotaoBaixa
                            doc={r.doc}
                            nome={r.nome}
                            ano={ano}
                            venda={r.venda}
                            nota={notaExata || r.nota}
                            podeDarBaixa={podeDarBaixa}
                            onMudou={() => {
                              setRecarregar((n) => n + 1)
                              onBaixaMudou?.()
                            }}
                          />
                        )}
                        {/* Solucoes PARCIAIS: abre o painel daquele caso. Fica em
                          botao proprio porque nao "resolve" o caso inteiro — ele
                          continua no radar ate a soma fechar. */}
                        <button
                          type="button"
                          onClick={() =>
                            setParcialAberto(
                              parcialAberto === chaveDoTomador(r.doc, ano)
                                ? ''
                                : chaveDoTomador(r.doc, ano),
                            )
                          }
                          title="Registrar/acompanhar soluções parciais deste caso"
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            parcialAberto === chaveDoTomador(r.doc, ano)
                              ? 'border-amber-500 bg-amber-100 text-amber-900'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {somaParciais(chaveDoTomador(r.doc, ano)) > 0
                            ? 'parciais · ' + brl(somaParciais(chaveDoTomador(r.doc, ano)))
                            : 'parciais'}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {parcialAberto === chaveDoTomador(r.doc, ano) && (
                    <tr>
                      <td colSpan={11} className="border-b bg-slate-50/80 px-3 py-2">
                        <SolucoesParciais
                          chave={chaveDoTomador(r.doc, ano)}
                          nome={r.nome}
                          doc={r.doc}
                          venda={r.venda}
                          pendenteCaso={Math.max(
                            0,
                            (r.venda || 0) -
                              (notaExata || r.nota || 0) -
                              (pfDoTomador(r.doc)?.rec || 0),
                          )}
                          podeEditar={podeDarBaixa}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {buscando
          ? `${filtrados.length} encontrado(s) em todos os cenários.`
          : `${filtrados.length} de ${regs.length} tomadores.`}
      </p>
    </div>
  )
}

export default function PainelFiscal() {
  const { estado, user, perms, recarregar, sair } = useFiscalAuth()

  // Os dados NAO estao mais no bundle: chegam por rota autenticada depois do
  // login. `pronto` so vira true com o payload ja distribuido nos modulos,
  // entao o JSX abaixo nunca le um painel vazio.
  const [pronto, setPronto] = useState(false)
  const [erroDados, setErroDados] = useState('')
  // versao do snapshot (AAAA-MM-DD): o botao "Atualizar agora" acompanha isto
  // para saber quando a coleta nova chegou, e o estado forca o re-render
  // depois de redistribuir o payload nos modulos.
  const [versao, setVersao] = useState('')
  // recarga do painel financeiro: quem muda um vinculo/parcial pede para o
  // Index buscar o payload de novo (setRecarregar do ListaTom nao existe aqui)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (estado !== 'logado') {
      setPronto(false)
      return
    }
    let vivo = true
    setErroDados('')
    buscarFiscal()
      .then((r) => {
        if (!vivo) return
        carregarFiscal(r.payload)
        setVersao(r.data || '')
        setPronto(true)
      })
      .catch((e: any) => {
        if (!vivo) return
        // Sessao vencida: sai para o login em vez de travar na tela de erro
        // (lá o "tentar de novo" reaproveitaria o mesmo token invalido).
        if (e instanceof ErroSessao || e?.expirada) {
          setPronto(false)
          setErroDados('')
          sair()
          return
        }
        setErroDados(e?.message || 'Falha ao carregar os dados.')
        setPronto(false)
      })
    return () => {
      vivo = false
    }
    // `recarga` entra nas dependencias: ao conciliar um documento ou registrar
    // uma parcial, o Index busca o payload de novo — assim os numeros do topo
    // acompanham o trabalho sem precisar de F5.
  }, [estado, recarga])

  const MESES = (dados.meses || []) as string[]

  // Dependencia em `pronto`: no primeiro render (antes do login) as listas
  // ainda estao vazias. Sem isso o useMemo congelaria o resultado vazio.
  const arr = useMemo(
    () => [
      { key: 'SEM_NOTA', lista: parse(regsSemNota) },
      { key: 'NOTA_A_MENOR', lista: parse(regsAMenor) },
      { key: 'NOTA_A_MAIOR', lista: parse(amaior) },
      { key: 'NOTA_DE_VENDA_ANTERIOR', lista: parse(anterior) },
      { key: 'NOTA_SEM_VENDA', lista: parse(semvenda) },
      { key: 'OK', lista: parse(ok) },
    ],
    [pronto],
  )

  // Busca única para todas as abas: quem digita um CPF quer descobrir em que
  // cenário ele caiu, e não adivinhar qual aba abrir. O termo vive aqui (no pai)
  // para atravessar as abas; cada lista continua mostrando a sua.
  const [q, setQ] = useState('')

  /**
   * BAIXAS ATIVAS — a chave do que está resolvido.
   *
   * Pedido do Leandro (11/11/2026): ao dar baixa, a etiqueta "resolvido"
   * aparecia na linha, mas o caso continuava dentro do seu cenário — e a busca
   * por CPF em "Por cenário" exibia o valor em "nota a maior", como se ainda
   * estivesse pendente. Agora o caso resolvido sai dos blocos 1 a 6 e passa a
   * viver no bloco 7, guardando o cenário de origem na etiqueta.
   *
   * `versaoBaixas` é o gatilho de recarga: quando alguém dá baixa, a lista
   * recarrega e o caso anda de bloco na mesma tela.
   */
  const [baixasAtivas, setBaixasAtivas] = useState<Record<string, boolean>>({})
  const [versaoBaixas, setVersaoBaixas] = useState(0)

  useEffect(() => {
    if (!pronto) return
    let vivo = true
    baixasApi
      .porChave()
      .then((m) => {
        if (!vivo) return
        const ativas: Record<string, boolean> = {}
        for (const k of Object.keys(m || {})) {
          const lista = (m as any)[k] || []
          const temAtiva = lista.some((b: any) => b && b.status !== 'REVERTIDA')
          if (temAtiva) ativas[k] = true
        }
        setBaixasAtivas(ativas)
      })
      .catch(() => setBaixasAtivas({}))
    return () => {
      vivo = false
    }
  }, [pronto, versaoBaixas])

  /** Chave de baixa de um tomador — mesma função usada no botão e no hook. */
  const chaveDe = (t: Tom, ano: string) => chaveDoTomador(t.doc, ano)

  /**
   * Divide cada cenário em (pendente, resolvido) e monta o bloco 7.
   *
   * Regra: um caso é RESOLVIDO quando existe baixa com status != REVERTIDA
   * para a chave daquele tomador no exercício. Só depois de resolvido ele se
   * move — nada muda antes disso.
   */
  const { cenariosVivos, resolvidos } = useMemo(() => {
    const ano = String(dados.periodo || '').slice(-4) || '2026'
    const vivos: { key: string; lista: Tom[] }[] = []
    const movidos: TomComCen[] = []
    for (const a of arr) {
      const pendentes: Tom[] = []
      for (const t of a.lista) {
        if (baixasAtivas[chaveDe(t, ano)]) {
          movidos.push({ ...t, _cen: a.key })
        } else {
          pendentes.push(t)
        }
      }
      vivos.push({ key: a.key, lista: pendentes })
    }
    movidos.sort((x, y) => (y.venda || y.nota || 0) - (x.venda || x.nota || 0))
    return { cenariosVivos: vivos, resolvidos: movidos }
  }, [arr, baixasAtivas])

  // `arr` continua sendo a fonte para o bloco 7; os blocos 1-6 usam os vivos
  const banco = useMemo(() => {
    const out: TomComCen[] = []
    for (const a of cenariosVivos) for (const t of a.lista) out.push({ ...t, _cen: a.key })
    for (const t of resolvidos) out.push({ ...t, _cen: 'RESOLVIDOS' })
    return out
  }, [cenariosVivos, resolvidos])

  // Guardas: `dados` chega em tempo de execucao. No primeiro render (antes do
  // login) ele esta vazio; somar undefined zeraria a tela inteira.
  const somaEm = (bloco: any, i: number) =>
    (bloco?.SOUZA?.[i] || 0) + (bloco?.VITALI?.[i] || 0) + (bloco?.CPF?.[i] || 0)

  const serie = MESES.map((m, i) => ({
    mes: rot(m),
    Vendas: somaEm(dados.pagMes, i),
    Notas: somaEm(dados.nfeMes, i),
  }))

  const pizza = (dados.ordemCenario || [])
    .filter((k: string) => CEN[k] && dados.resumo?.[k])
    .map((k: string) => ({
      name: CEN[k].titulo,
      value: dados.resumo[k].venda || dados.resumo[k].nota,
      cor: CEN[k].cor,
    }))
    .filter((p: any) => p.value > 0)

  // `dados` e preenchido em tempo de execucao: ler dentro do componente e o que
  // garante o valor real. Guarda para o primeiro render antes da carga.
  const dadosOk = pronto && Object.keys(dados.resumo || {}).length > 0

  const semNota = dados.resumo?.SEM_NOTA || { n: 0, venda: 0, nota: 0 }

  // Gate de acesso: a pagina consulta o NUVIA PRO. Sem sessao, pede login.
  // Quem esta logado mas nao tem "Acessar Gestao Fiscal" continua vendo o
  // painel (dados ja publicos), porem sem poder dar baixa.
  if (estado === 'carregando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-muted-foreground">verificando acesso…</p>
      </div>
    )
  }

  if (estado === 'anonimo') {
    return (
      <div className="min-h-screen bg-slate-50">
        <TelaLogin onEntrou={recarregar} />
      </div>
    )
  }

  // Logado, mas o payload ainda nao chegou (ou falhou): nao monta o painel.
  if (erroDados) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-[440px] rounded-lg border bg-white p-5 text-sm">
          <p className="mb-1 font-semibold">Não foi possível abrir o painel</p>
          <p className="mb-3 text-slate-600">{erroDados}</p>
          <button
            type="button"
            onClick={() => {
              setPronto(false)
              setErroDados('')
              buscarFiscal()
                .then((r) => {
                  carregarFiscal(r.payload)
                  setPronto(true)
                })
                .catch((e: any) => setErroDados(e?.message || 'Falha ao carregar os dados.'))
            }}
            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            tentar de novo
          </button>
        </div>
      </div>
    )
  }

  if (!dadosOk) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-muted-foreground">carregando os dados…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b-4 border-red-600 bg-slate-900 px-6 py-5 text-white">
        <div className="mx-auto flex w-full max-w-none flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-400">
              Nuvia Odontologia · Gestão Fiscal
            </p>
            <h1 className="mt-1 text-2xl font-bold">NFS-e da prefeitura × vendas do Clinicorp</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-300">
              Confere, tomador por tomador, se o que foi vendido na clínica em 2026 tem nota fiscal
              emitida — e mostra onde falta documento para regularizar.
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              {dados.periodo} · 3 fontes emissoras · competência contra competência
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Data-base: 08/11/2026 (dados com corte em 07/11/2026)
            </p>
          </div>
          <div className="space-y-2 text-right text-xs text-slate-400">
            <p>
              {dados.totais.n_notas} notas ativas · {dados.totais.n_canceladas} canceladas
            </p>
            <p>{dados.totais.n_notas_todas} notas lidas na prefeitura</p>
            <BotaoAtualizarFiscal
              versao={versao}
              onNovo={(data) => {
                setVersao(data)
                // remonta a arvore: os modulos ja foram recarregados in place,
                // mas o React precisa de um novo render para ler os valores.
                setPronto(false)
                setTimeout(() => setPronto(true), 0)
              }}
              onSessaoExpirada={() => {
                setPronto(false)
                sair()
              }}
            />
          </div>
        </div>
      </header>

      {/* Sem max-width: a tabela do Por cenário tem 11 colunas e precisa da
          largura toda. Antes eram 1400px e sobrava espaco vazio dos dois lados
          (pedido do Leandro em 09/11/2026). */}
      <main className="mx-auto w-full max-w-none space-y-5 px-4 py-6">
        <BarraUsuario user={user} perms={perms} onSair={sair} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              t: 'Vendido no Clinicorp',
              v: brl(dados.totais.venda),
              s: 'vendas de 2026, por data da venda',
              c: '#0f172a',
            },
            {
              t: 'Nota emitida',
              v: brl(dados.totais.nota),
              s: `${dados.totais.n_notas} NFS-e ativas no período`,
              c: '#15803d',
            },
            {
              // ANALISE 2 (pagamento -> documento): o dinheiro que entrou e nao
              // tem nota nem recibo. Fonte: PaymentDate do Clinicorp.
              t: 'Recebido sem documento',
              v: brl(getDoisSentidos()?.recebido_sem_documento || 0),
              s: `${getDoisSentidos()?.n_tomadores_devendo_documento || 0} pacientes · pagou e não tem nota`,
              c: '#b91c1c',
            },
            {
              // ANALISE 1 (documento -> pagamento): nota emitida sem lastro.
              t: 'Documento sem recebimento',
              v: brl(getDoisSentidos()?.analise1?.excedente || 0),
              s: `${getDoisSentidos()?.analise1?.n || 0} pacientes · emitiu acima do recebido`,
              c: '#b45309',
            },
          ].map((k) => (
            <Card key={k.t} className="border-l-4 shadow-sm" style={{ borderLeftColor: k.c }}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {k.t}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: k.c }}>
                  {k.v}
                </p>
                <p className="text-xs text-muted-foreground">{k.s}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-l-4 border-l-red-600 bg-red-50/60">
          <CardContent className="flex flex-wrap items-start gap-3 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="min-w-[290px] flex-1 text-sm">
              {/*
                O parecer segue o REGIME DE CAIXA, igual aos cards do topo.
                Antes ele usava a lacuna por VENDA (R$ 669 mil), enquanto os
                cards ja mostravam caixa (R$ 1,49 mi) — dois totais diferentes
                na mesma tela. A aba "Sem documento" foi aposentada em 10/11.
              */}
              <p className="font-semibold text-red-900">
                Parecer: {brl(getDoisSentidos()?.recebido_sem_documento || 0)} recebidos em{' '}
                {getDoisSentidos()?.ano || '2026'} e ainda sem nota ou recibo
              </p>
              <p className="mt-0.5 text-xs text-red-800/80">
                A lacuna é a diferença entre o <b>recebido</b> (data do pagamento) e o documentado.
                Ela se forma assim:
              </p>

              {/*
                A decomposicao e POR TOMADOR, igual ao KPI. Antes ela usava a
                conta global (venda total - nota total), que deixava a nota a
                maior de um tomador abater a falta de outro — e por isso a soma
                das linhas nao fechava mais com o numero do topo.
              */}
              <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {[
                  {
                    t: 'Sem nota: venda que falta (já sem os recibos PF)',
                    v: getKpiLacuna()?.lacuna_sem_nota ?? dados.resumo.SEM_NOTA.venda,
                    n: dados.resumo.SEM_NOTA.n,
                    s: '+',
                  },
                  {
                    t: 'Nota a menor: diferença que falta (já sem os recibos PF)',
                    v:
                      getKpiLacuna()?.lacuna_a_menor ??
                      dados.resumo.NOTA_A_MENOR.venda - dados.resumo.NOTA_A_MENOR.nota,
                    n: dados.resumo.NOTA_A_MENOR.n,
                    s: '+',
                  },
                ].map((l) => (
                  <div
                    key={l.t}
                    className="flex items-baseline justify-between gap-2 border-b border-red-200/70 pb-1 text-[11px]"
                  >
                    <span className="text-red-900/90">
                      <span className="mr-1 font-mono font-bold">{l.s}</span>
                      {l.t}
                    </span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums text-red-900">
                      {brl(l.v)}
                      <span className="ml-1 font-sans font-normal text-red-800/60">{l.n}</span>
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-1.5 text-xs font-bold text-red-900">
                = {brl(getKpiLacuna()?.lacuna ?? dados.gap)} a documentar ·{' '}
                {(getKpiLacuna()?.lacuna_pct ?? dados.gapPct).toFixed(1)}% do vendido
              </p>
              <AvisoPf />
              <p className="mt-1 text-[11px] text-red-800/70">
                A conta é feita <b>tomador por tomador</b>: o que falta em um não é coberto pela
                nota emitida a maior para outro — são pessoas diferentes. A comparação é competência
                contra competência (venda de 2026 × nota e recibo de 2026); comparar com dinheiro
                recebido geraria um gap falso de cerca de R$ 1,5 milhão, porque um boleto pago em
                2026 pode quitar venda de 2024. A diferença de 3 centavos entre a soma das duas
                linhas acima e o total é arredondamento.
              </p>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="cenarios">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="cenarios">Cenários</TabsTrigger>
            <TabsTrigger value="mes">Mês × empresa</TabsTrigger>
            <TabsTrigger value="detalhe">Por cenário</TabsTrigger>
            <TabsTrigger value="receita">Receita Saúde</TabsTrigger>
            <TabsTrigger value="conciliar">Conciliar</TabsTrigger>
            <TabsTrigger value="criterios">Método</TabsTrigger>
          </TabsList>

          <TabsContent value="cenarios" className="mt-4 space-y-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">
                    Vendas no Clinicorp × notas emitidas, mês a mês
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Cada barra é o total do mês somando as 3 fontes emissoras. A distância entre a
                    barra azul (vendeu) e a verde (emitiu nota) é o que falta documentar.
                  </p>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={290}>
                    <BarChart data={serie} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="mes"
                        tick={{ fontSize: 10, fill: '#5b6472' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#5b6472' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      />
                      <ChartTooltip
                        formatter={(v: any, n: any) => [brl2(Number(v)), n]}
                        contentStyle={{ fontSize: 12, borderRadius: 8 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Vendas" fill="#1e3a8a" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="Notas" fill="#15803d" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Composição dos tomadores</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Quantos tomadores em cada situação e qual o valor envolvido.
                  </p>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={pizza}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={44}
                        outerRadius={78}
                        paddingAngle={2}
                      >
                        {pizza.map((p: any, i: number) => (
                          <Cell key={i} fill={p.cor} />
                        ))}
                      </Pie>
                      <ChartTooltip
                        formatter={(v: any) => brl2(Number(v))}
                        contentStyle={{ fontSize: 11, borderRadius: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1">
                    {dados.ordemCenario.map((k: string) => (
                      <div key={k} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2 w-2 shrink-0 rounded-sm"
                            style={{ background: CEN[k].cor }}
                          />
                          <span className="truncate">{CEN[k].titulo}</span>
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">
                          {dados.resumo[k].n}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dados.ordemCenario.map((k: string) => {
                const c = CEN[k]
                const r = dados.resumo[k]
                const Icon = c.icone
                return (
                  <Card key={k} className="border-t-4" style={{ borderTopColor: c.cor }}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: c.cor }} />
                        <div>
                          <p className="text-sm font-semibold" style={{ color: c.cor }}>
                            {c.titulo}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                            {c.desc}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <p className="text-lg font-bold tabular-nums" style={{ color: c.cor }}>
                            {r.n}
                          </p>
                          <p className="text-[10px] uppercase text-muted-foreground">tomadores</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums">
                            {brl(r.venda || r.nota)}
                          </p>
                          <p className="text-[10px] uppercase text-muted-foreground">
                            {r.venda ? 'vendido' : 'nota'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Os 6 cenários somam{' '}
              <strong>
                {dados.ordemCenario.reduce((s: number, k: string) => s + dados.resumo[k].n, 0)}{' '}
                tomadores
              </strong>{' '}
              — cada tomador está em um só. A numeração segue a ordem de ação: começa no maior
              passivo (nada emitido) e termina no que já está certo. A marcação{' '}
              <strong>fonte divergente</strong> (nota emitida por empresa diferente da que recebeu)
              não é cenário: ela atravessa os demais e aparece na aba de mesmo nome.
            </p>
          </TabsContent>

          <TabsContent value="mes" className="mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Por empresa emissora e mês</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Quanto cada empresa faturou no Clinicorp e quanto emitiu de nota, mês a mês.
                  Valores em R$ · <strong>primeiro número = vendido</strong>,{' '}
                  <strong>segundo = nota emitida</strong>.
                </p>
              </CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-slate-100 text-xs uppercase text-slate-600">
                      <th className="px-4 py-2.5 text-left font-semibold">Mês</th>
                      {dados.fontes.map((f: string) => (
                        <th
                          key={f}
                          className="px-3 py-2.5 text-right font-semibold"
                          style={{ color: COR[f] }}
                        >
                          {NOME[f]} — recebido / nota
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MESES.map((m: string, i: number) => (
                      <tr key={m} className="border-b hover:bg-slate-50">
                        <td className="px-4 py-2 font-medium">{rot(m)}</td>
                        {dados.fontes.map((f: string) => (
                          <td key={f} className="px-3 py-2 text-right text-xs tabular-nums">
                            <span className="text-slate-600">{brl(dados.pagMes[f][i])}</span>
                            <span className="text-slate-300"> / </span>
                            <span className="font-semibold" style={{ color: COR[f] }}>
                              {brl(dados.nfeMes[f][i])}
                            </span>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900 text-white">
                      <td className="px-4 py-2.5 font-semibold">Total</td>
                      {dados.fontes.map((f: string) => {
                        const pag = dados.pagMes[f].reduce((a: number, b: number) => a + b, 0)
                        const nfe = dados.nfeMes[f].reduce((a: number, b: number) => a + b, 0)
                        return (
                          <td
                            key={f}
                            className="px-3 py-2.5 text-right text-xs font-bold tabular-nums"
                          >
                            {brl(pag)} / {brl(nfe)}
                          </td>
                        )
                      })}
                    </tr>
                  </tfoot>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="detalhe" className="mt-4 space-y-4">
            <AvisoEstados />
            <PainelBaixas onMudou={() => window.location.reload()} />
            <Tabs defaultValue="SEM_NOTA">
              <TabsList className="w-full justify-start overflow-x-auto">
                {cenariosVivos.map((a) => (
                  <TabsTrigger key={a.key} value={a.key} className="text-xs">
                    {CEN[a.key].titulo} ({a.lista.length})
                  </TabsTrigger>
                ))}
                {/* Bloco 7: só aparece quando existe algo resolvido. */}
                {resolvidos.length > 0 && (
                  <TabsTrigger
                    value="RESOLVIDOS"
                    className="text-xs font-semibold"
                    style={{ color: CEN.RESOLVIDOS.cor }}
                  >
                    {CEN.RESOLVIDOS.titulo} ({resolvidos.length})
                  </TabsTrigger>
                )}
              </TabsList>
              {cenariosVivos.map((a) => (
                <TabsContent key={a.key} value={a.key} className="mt-3">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm" style={{ color: CEN[a.key].cor }}>
                        {CEN[a.key].titulo}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">{CEN[a.key].desc}</p>
                    </CardHeader>
                    <CardContent>
                      <ListaTom
                        regs={a.lista}
                        cor={a.key}
                        ano={String(dados.periodo || '').slice(-4) || '2026'}
                        podeDarBaixa={perms.podeDarBaixa}
                        q={q}
                        onQ={setQ}
                        banco={banco}
                        onBaixaMudou={() => setVersaoBaixas((n) => n + 1)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}

              {resolvidos.length > 0 && (
                <TabsContent value="RESOLVIDOS" className="mt-3">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm" style={{ color: CEN.RESOLVIDOS.cor }}>
                        {CEN.RESOLVIDOS.titulo} ({resolvidos.length})
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">{CEN.RESOLVIDOS.desc}</p>
                    </CardHeader>
                    <CardContent>
                      <ListaTom
                        regs={resolvidos as Tom[]}
                        cor="RESOLVIDOS"
                        ano={String(dados.periodo || '').slice(-4) || '2026'}
                        podeDarBaixa={perms.podeDarBaixa}
                        q={q}
                        onQ={setQ}
                        banco={banco}
                        mostrarOrigem
                        onBaixaMudou={() => setVersaoBaixas((n) => n + 1)}
                      />
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>
          </TabsContent>

          <TabsContent value="receita" className="mt-4 space-y-4">
            <ReceitaSaude dados={getRecibos()} />
          </TabsContent>

          <TabsContent value="conciliar" className="mt-4 space-y-4">
            {/*
              Conciliacao documento x tratamento. Existe porque nem a NFS-e nem
              o recibo trazem o TreatmentId: sem o vinculo, qualquer atribuicao
              e estimativa. Aqui a decisao e humana e fica gravada.
            */}
            <Conciliar dados={getDoisSentidos()} />
          </TabsContent>

          <TabsContent value="criterios" className="mt-4 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Como a auditoria foi feita</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Cruzamento das notas emitidas na Prefeitura de Linhares com as vendas registradas
                  no Clinicorp, nas 3 fontes emissoras do grupo.
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  [
                    'Base das notas',
                    `Todas as NFS-e emitidas nas 3 empresas do Clinicorp (Souza Filho, Vitali e CPF Leandro) entre 01/01/2026 e 07/11/2026 — ${dados.totais.n_notas_todas} notas, sendo ${dados.totais.n_canceladas} canceladas/substituídas (R$ ${dados.totais.valor_cancelado.toLocaleString('pt-BR')}), excluídas da apuração.`,
                  ],
                  [
                    'Base das vendas',
                    'Títulos lançados no Clinicorp com data de venda (PostDate) em 2026 — o documento fiscal nasce da venda, não do recebimento.',
                  ],
                  [
                    'Por que não comparar com recebimento',
                    'Um boleto pago em 2026 pode quitar venda de 2024. Comparar nota com caixa gera gap falso de R$ 1,5 mi; comparando competência com competência o gap é R$ 517 mil.',
                  ],
                  [
                    'Casamento',
                    'Tomador (CPF/CNPJ) + valor, com tolerância de R$ 1,00 no total por tomador.',
                  ],
                  [
                    'Canceladas',
                    'Notas canceladas ou substituídas foram lidas e separadas — não entram como documento válido.',
                  ],
                  [
                    'Limite conhecido',
                    'A API da prefeitura devolve no máximo 1.000 notas por consulta; a coleta foi feita por ano para não truncar.',
                  ],
                ].map(([t, d]) => (
                  <div key={t} className="flex gap-3 border-b pb-3 last:border-0">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <p className="font-medium">{t}</p>
                      <p className="text-muted-foreground">{d}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <div className="grid gap-3 sm:grid-cols-3">
              {dados.fontes.map((f: string) => {
                const i = dados.infoFontes[f]
                return (
                  <Card key={f} className="border-t-4" style={{ borderTopColor: COR[f] }}>
                    <CardContent className="p-4">
                      <p className="text-sm font-semibold" style={{ color: COR[f] }}>
                        {i.nome}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">{i.cnpj}</p>
                      <p className="mt-1 text-xs">
                        {i.regime} · {i.doc}
                      </p>
                      <p className="mt-2 text-lg font-bold tabular-nums" style={{ color: COR[f] }}>
                        {brl(dados.nfeMes[f].reduce((a: number, b: number) => a + b, 0))}
                      </p>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        nota emitida em 2026
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>
        </Tabs>

        <footer className="space-y-1 pb-8 pt-4 text-center text-[11px] text-muted-foreground">
          <p className="font-semibold text-slate-600">
            Nuvia Odontologia · Gestão Fiscal · Auditoria NFS-e × Clinicorp 2026
          </p>
          <p>
            Fontes: NFS-e da Prefeitura de Linhares (3 emissores) e vendas do Clinicorp · Instituto
            Odontológico Souza Filho
          </p>
          <p>
            Período {dados.periodo} · data-base 08/11/2026 · {dados.totais.n_notas_todas} notas
            lidas, {dados.totais.n_notas} ativas
          </p>
          <p className="text-[10px] text-slate-400">
            Documento de gestão interna. Não substitui a apuração contábil nem a guia oficial de
            recolhimento.
          </p>
        </footer>
      </main>
    </div>
  )
}
