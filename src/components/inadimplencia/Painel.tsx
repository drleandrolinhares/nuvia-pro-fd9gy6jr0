import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LogOut } from 'lucide-react'
import Cobranca from '@/components/inadimplencia/Cobranca'

export type Usuario = { id: string; email: string; nome: string }

function BarraUsuario({ user, onSair }: { user: Usuario | null; onSair: () => void }) {
  if (!user) return null
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: '8px 12px',
        fontSize: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Badge className="bg-emerald-100 text-emerald-800">acesso liberado</Badge>
        <span style={{ fontWeight: 600 }}>{user.nome || user.email}</span>
      </div>
      <Button size="sm" variant="outline" onClick={onSair}>
        <LogOut className="mr-1 h-3.5 w-3.5" />
        sair
      </Button>
    </div>
  )
}

type Item = { d: number; v: number }
type Paciente = {
  nome: string
  n: number
  total: number
  recente: number
  antigo: number
  aVencer: number
  abertos: number
  valorAVencer: number
  itens: Item[]
}

const C = {
  azul: '#1e6fd9',
  azulEsc: '#0b3a78',
  ciano: '#06a4c4',
  verde: '#12a150',
  ambar: '#e08b00',
  laranja: '#e4632a',
  vermelho: '#d32b2b',
  roxo: '#7b3fbf',
  tinta: '#0d1b2a',
  cinza: '#64748b',
  borda: '#e2e8f0',
}

const sombra = '0 1px 2px rgba(13,27,42,.06), 0 8px 24px -8px rgba(13,27,42,.14)'

// `brl` fica no ESCOPO DO MODULO, nao dentro de Painel: os subcomponentes
// (PainelComparacao, Mini, Bloco, Detalhe etc.) tambem formatam valores.
// Antes ela era `const` dentro de Painel e o build do Vite NAO acusa isso —
// esbuild remove os tipos sem checar, entao virava `ReferenceError: brl is not
// defined` em runtime e a tela ficava em BRANCO.
const brl = (n: number) =>
  'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Mesmo motivo de `brl`: usados tambem pelos subcomponentes, por isso ficam no
// modulo. Dentro de Painel eles davam ReferenceError em runtime.
const num = (n: number) => n.toLocaleString('pt-BR')

const dt = (aammdd: number) => {
  const s = String(aammdd)
  return `${s.slice(6, 8)}/${s.slice(4, 6)}/${s.slice(0, 4)}`
}

/**
 * Data de referencia (AAAA-MM-DD do corte) preenchida por carregarDados.
 * `diasAtraso` roda tambem nos subcomponentes, que nao recebem `dados`.
 */
let REF_MODULO = 0
export function definirRef(v: number) {
  REF_MODULO = Number(v) || 0
}

/** Dias de atraso ate a data de referencia. */
const diasAtraso = (aammdd: number, ref: number = REF_MODULO) => {
  const ms = (a: number) =>
    Date.UTC(Math.floor(a / 10000), (Math.floor(a / 100) % 100) - 1, a % 100)
  return Math.round((ms(ref) - ms(aammdd)) / 86400000)
}

export default function Painel({
  dados,
  user,
  onSair,
  linkAgenda,
}: {
  dados: any
  user: Usuario | null
  onSair: () => void
  linkAgenda: string
}) {
  const k = dados.kpis
  const AGING: [string, number, number][] = dados.aging
  const FAIXAS: [string, number][] = dados.faixas
  const POSICAO: string = dados.posicao
  const REF: number = dados.ref
  const COMPARACAO = dados.comparacao
  // publica a referencia para `diasAtraso` (usada tambem nos subcomponentes)
  definirRef(REF)
  const todos: Paciente[] = useMemo(() => dados.pacientes as Paciente[], [dados])
  const [aba, setAba] = useState(0)
  const [busca, setBusca] = useState('')
  const [sel, setSel] = useState<Paciente | null>(null)
  const [cobranca, setCobranca] = useState<Paciente | null>(null)
  const [ordem, setOrdem] = useState<{ col: string; asc: boolean }>({ col: '', asc: false })

  const abas = useMemo(
    () => [
      {
        nome: 'Mais recentes · 1 boleto',
        icone: '🕐',
        cor: C.azul,
        desc: 'Pacientes com UM único boleto vencido, do vencimento mais recente para o mais antigo. Quem tem só um título e acabou de vencer — cobrança direta, sem negociação de parcelas.',
        data: [...todos].filter((p) => p.n === 1).sort((a, b) => b.recente - a.recente),
      },
      {
        nome: '1 boleto · maior valor',
        icone: '💵',
        cor: C.ciano,
        desc: 'Pacientes com UM único boleto vencido, do maior para o menor valor. Ordena pelo valor do próprio boleto vencido — prioriza o dinheiro parado em título único.',
        data: [...todos].filter((p) => p.n === 1).sort((a, b) => b.total - a.total),
      },
      {
        nome: 'Até 3 boletos',
        icone: '3️⃣',
        cor: C.verde,
        desc: 'Pacientes com 1 a 3 boletos vencidos, ordenados pelo vencimento MAIS RECENTE do paciente — dos que venceram nos últimos meses para os mais antigos. Considera como referência o vencimento do último boleto.',
        data: [...todos]
          .filter((p) => p.n <= 3)
          .sort((a, b) => b.recente - a.recente || b.total - a.total),
      },
      {
        nome: 'Todos vencidos',
        icone: '🔴',
        cor: C.vermelho,
        desc: 'Pacientes sem nenhum boleto a vencer: 100% dos títulos em aberto já passaram do vencimento. São os casos mais graves — não há parcela futura para segurar o acordo.',
        data: [...todos].filter((p) => p.aVencer === 0),
      },
      {
        nome: 'Maior nº de boletos',
        icone: '📚',
        cor: C.roxo,
        desc: 'Ordem decrescente pela QUANTIDADE de boletos vencidos — não pelo valor. Muitos boletos no mesmo paciente costumam indicar tratamento interrompido.',
        data: [...todos].sort((a, b) => b.n - a.n || b.total - a.total),
      },
      {
        nome: 'Maior valor',
        icone: '💰',
        cor: C.laranja,
        desc: 'Ordem decrescente pela soma em reais dos boletos vencidos, sem descontar valores já pagos. Prioriza quem concentra mais dinheiro em atraso.',
        data: [...todos].sort((a, b) => b.total - a.total || b.n - a.n),
      },
    ],
    [todos],
  )

  const atual = abas[aba]

  // Busca GLOBAL: procura em TODOS os pacientes, não só na aba aberta.
  // Antes, procurar um nome na aba "1 boleto" não achava a pessoa que tem 12
  // boletos — e o usuário concluía que ela não estava no painel.
  const buscando = busca.trim().length > 0
  const base = useMemo(() => {
    if (!buscando) return atual.data
    const q = busca.trim().toLowerCase()
    return todos.filter((p) => p.nome.toLowerCase().includes(q))
  }, [buscando, busca, atual, todos])

  // em qual categoria cada paciente aparece (só quando há busca)
  const categorias = useMemo(() => {
    const m: Record<string, string[]> = {}
    if (!buscando) return m
    for (const p of todos) {
      const tags: string[] = []
      if (p.n === 1) tags.push('1 boleto')
      if (p.n <= 3) tags.push('até 3')
      if (p.aVencer === 0) tags.push('todos vencidos')
      if (p.n >= 10) tags.push('10+ boletos')
      if (p.total >= 5000) tags.push('5 mil+')
      m[p.nome] = tags
    }
    return m
  }, [buscando, todos])

  const linhas = useMemo(() => {
    let r = base
    if (ordem.col) {
      const s = ordem.asc ? 1 : -1
      r = [...r].sort((a: any, b: any) => {
        const va = a[ordem.col]
        const vb = b[ordem.col]
        return typeof va === 'number' ? (va - vb) * s : String(va).localeCompare(String(vb)) * s
      })
    }
    return r
  }, [base, ordem])

  const totBol = linhas.reduce((s, p) => s + p.n, 0)
  const totVal = linhas.reduce((s, p) => s + p.total, 0)
  const maxAging = Math.max(...AGING.map((a) => a[2]))
  const totFaixas = FAIXAS.reduce((s, f) => s + f[1], 0)
  const coresFaixa = [C.ciano, '#2bb3a3', C.ambar, C.laranja, C.vermelho]

  const comp = COMPARACAO
  const subiuLista = comp ? comp.subiu.slice(0, 8) : []
  const caiuLista = comp ? comp.caiu.slice(0, 8) : []

  return (
    <div
      style={{
        background: '#f1f5f9',
        minHeight: '100%',
        fontFamily: 'Roboto, system-ui, sans-serif',
        color: C.tinta,
      }}
    >
      <div style={{ maxWidth: 1340, margin: '0 auto', padding: '26px 18px 70px' }}>
        <div style={{ marginBottom: 14 }}>
          <BarraUsuario user={user} onSair={onSair} />
        </div>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 18,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: `linear-gradient(135deg, ${C.azul}, ${C.ciano})`,
                display: 'grid',
                placeItems: 'center',
                fontSize: 20,
                color: '#fff',
                boxShadow: sombra,
              }}
            >
              📊
            </div>
            <div>
              <h1 style={{ fontSize: 25, margin: 0, letterSpacing: -0.6, fontWeight: 750 }}>
                Inadimplência
              </h1>
              <div style={{ fontSize: 12.5, color: C.cinza, marginTop: 1 }}>
                Instituto Odontológico Souza Filho · Vitali Odontologia
              </div>
              <div style={{ fontSize: 12, color: C.cinza, marginTop: 5, maxWidth: 660 }}>
                Quem deve, quanto deve e há quanto tempo. Cada linha é um paciente com boleto
                vencido, com o valor, a data do vencimento e os dias de atraso — pronto para a régua
                de cobrança. A última coluna registra o contato e agenda o retorno.
              </div>
            </div>
          </div>
          <a
            href={linkAgenda}
            style={{
              background: '#fff',
              border: `1px solid ${C.borda}`,
              borderRadius: 10,
              padding: '10px 15px',
              fontSize: 12.5,
              fontWeight: 700,
              color: C.azul,
              textDecoration: 'none',
              boxShadow: sombra,
              whiteSpace: 'nowrap',
            }}
          >
            📅 Agenda de cobrança
          </a>
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: '9px 15px',
              fontSize: 12,
              color: C.cinza,
              boxShadow: sombra,
              textAlign: 'right',
            }}
          >
            Posição em <b style={{ color: C.tinta }}>{POSICAO}</b> · vencido = venceu até ontem e
            não foi pago
            <div style={{ fontSize: 11, marginTop: 2, color: '#94a3b8' }}>
              {num(k.pacientes)} pacientes · {num(k.boletos)} boletos · {num(k.aVencerN)} a vencer
            </div>
          </div>
        </div>

        {/* Painel de comparação */}
        {comp && <PainelComparacao comp={comp} subiu={subiuLista} caiu={caiuLista} />}
        {!comp && (
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 13,
              padding: '14px 18px',
              marginBottom: 16,
              boxShadow: sombra,
              fontSize: 12.5,
              color: C.cinza,
            }}
          >
            <b style={{ color: C.tinta }}>Primeiro dia de acompanhamento.</b> A partir de amanhã
            esta área mostra quanto a inadimplência variou em relação ao dia anterior e quais
            pacientes puxaram o número.
          </div>
        )}

        {/* KPIs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(178px, 1fr))',
            gap: 11,
            marginBottom: 15,
          }}
        >
          <Kpi
            rotulo="Pacientes em atraso"
            valor={num(k.pacientes)}
            nota="pelo menos 1 boleto vencido"
            cor={C.azul}
            icone="👥"
            delta={comp?.delta.pacientes}
          />
          <Kpi
            rotulo="Boletos vencidos"
            valor={num(k.boletos)}
            nota="títulos sem pagamento"
            cor={C.ciano}
            icone="🧾"
            delta={comp?.delta.boletos}
          />
          <Kpi
            rotulo="Valor vencido"
            valor={brl(k.valor)}
            nota="valor nominal, sem juros nem multa"
            cor={C.vermelho}
            icone="💸"
            destaque
            delta={comp?.delta.valor}
            deltaMoeda
          />
          <Kpi
            rotulo="Ticket médio"
            valor={brl(k.ticket)}
            nota="valor médio por boleto vencido"
            cor={C.ambar}
            icone="🎯"
            delta={comp?.delta.ticket}
            deltaMoeda
          />
          <Kpi
            rotulo="Maior atraso"
            valor={num(k.maiorAtraso) + ' d'}
            nota="dias corridos do boleto mais antigo"
            cor={C.laranja}
            icone="⏳"
          />
          <Kpi
            rotulo="Acima de 90 dias"
            valor={brl(k.acima90)}
            nota={`${Math.round((k.acima90 / k.valor) * 100)}% do valor · ${num(k.boletos90)} boletos`}
            cor={C.roxo}
            icone="🚨"
            destaque
            delta={comp?.delta.acima90}
            deltaMoeda
          />
        </div>

        {/* Gráficos */}
        <div
          style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 12, marginBottom: 18 }}
          className="graf"
        >
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 13,
              padding: '17px 19px',
              boxShadow: sombra,
            }}
          >
            <Titulo>Há quanto tempo estão atrasados</Titulo>
            <p style={{ fontSize: 11.5, color: '#94a3b8', margin: '0 0 12px', lineHeight: 1.5 }}>
              Valor vencido por faixa de atraso. Quanto mais à direita, mais difícil a recuperação:
              acima de 90 dias, a cobrança exige negociação.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {AGING.map((a, i) => (
                <div
                  key={a[0]}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '84px 1fr 96px',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 12.5,
                  }}
                >
                  <span style={{ color: C.cinza, fontWeight: 600 }}>{a[0]}</span>
                  <div
                    style={{
                      background: '#eef2f7',
                      borderRadius: 6,
                      height: 22,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${(a[2] / maxAging) * 100}%`,
                        height: '100%',
                        borderRadius: 6,
                        background: `linear-gradient(90deg, ${coresFaixa[i]}bb, ${coresFaixa[i]})`,
                      }}
                    />
                  </div>
                  <span
                    style={{
                      textAlign: 'right',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {brl(a[2])}
                  </span>
                  <span
                    style={{ gridColumn: '2 / 4', fontSize: 10.5, color: C.cinza, marginTop: -5 }}
                  >
                    {num(a[1])} boletos
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 13,
              padding: '17px 19px',
              boxShadow: sombra,
            }}
          >
            <Titulo>Quantos boletos cada paciente acumula</Titulo>
            <p style={{ fontSize: 11.5, color: '#94a3b8', margin: '0 0 12px', lineHeight: 1.5 }}>
              Muitos boletos vencidos no mesmo paciente indicam parada no meio do tratamento, não
              esquecimento de uma parcela.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <Donut total={totFaixas} faixas={FAIXAS} />
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, flex: 1 }}
              >
                {FAIXAS.map((f, i) => (
                  <div key={f[0]} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: coresFaixa[i],
                        flex: '0 0 auto',
                      }}
                    />
                    <span>{f[0]}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 700 }}>{f[1]}</span>
                    <span style={{ color: C.cinza, width: 38, textAlign: 'right', fontSize: 11 }}>
                      {Math.round((f[1] / totFaixas) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Abas */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderBottom: 'none',
            borderRadius: '13px 13px 0 0',
            padding: '10px 10px 0',
          }}
        >
          {abas.map((a, i) => (
            <button
              key={a.nome}
              onClick={() => {
                setAba(i)
                setOrdem({ col: '', asc: false })
              }}
              style={{
                border: 'none',
                cursor: 'pointer',
                padding: '10px 15px',
                fontSize: 12.5,
                fontWeight: 700,
                fontFamily: 'inherit',
                borderRadius: '9px 9px 0 0',
                background: i === aba ? a.cor : 'transparent',
                color: i === aba ? '#fff' : C.cinza,
                transition: 'all .15s',
              }}
            >
              <span style={{ marginRight: 6 }}>{a.icone}</span>
              {i + 1}. {a.nome}
            </button>
          ))}
        </div>

        <div
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: '0 0 13px 13px',
            boxShadow: sombra,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '13px 17px',
              borderBottom: '1px solid #eef2f7',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{ fontSize: 11.5, color: C.cinza, flex: 1, minWidth: 230, lineHeight: 1.5 }}
            >
              {buscando ? (
                <>
                  Buscando <b style={{ color: C.tinta }}>“{busca.trim()}”</b> em todos os{' '}
                  {num(todos.length)} pacientes, independente da aba. As etiquetas mostram em quais
                  recortes cada um aparece.
                </>
              ) : (
                atual.desc
              )}
            </div>
            <Pill cor={atual.cor}>{num(linhas.length)} pacientes</Pill>
            <Pill cor={C.azulEsc}>{num(totBol)} boletos</Pill>
            <Pill cor={C.vermelho}>{brl(totVal)}</Pill>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13 }}>🔎</span>
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar em todos os pacientes…"
                style={{
                  border: buscando ? `1px solid ${C.azul}` : '1px solid #dbe2ea',
                  borderRadius: 9,
                  padding: '8px 12px',
                  fontSize: 12.5,
                  fontFamily: 'inherit',
                  width: 230,
                  outline: 'none',
                }}
              />
              {buscando && (
                <button
                  onClick={() => setBusca('')}
                  title="Limpar busca"
                  style={{
                    border: '1px solid #e2e8f0',
                    background: '#fff',
                    borderRadius: 8,
                    padding: '6px 9px',
                    fontSize: 11,
                    cursor: 'pointer',
                    color: C.cinza,
                    fontFamily: 'inherit',
                  }}
                >
                  limpar
                </button>
              )}
            </div>
          </div>

          <div style={{ maxHeight: 540, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr>
                  {[
                    ['', ''],
                    ['nome', 'Paciente'],
                    ['n', 'Boletos vencidos'],
                    ['total', 'Valor vencido'],
                    ['recente', 'Venceu em'],
                    ['antigo', '1º vencimento'],
                    ['dias', 'Atraso máx.'],
                    ['aVencer', 'A vencer'],
                    ['cobranca', 'Cobrança'],
                  ].map(([col, label]) => (
                    <th
                      key={label || 'rk'}
                      onClick={() => {
                        if (!col || col === 'cobranca') return
                        setOrdem({ col, asc: ordem.col === col ? !ordem.asc : col === 'nome' })
                      }}
                      style={{
                        position: 'sticky',
                        top: 0,
                        background: '#f8fafc',
                        textAlign: ['n', 'total', 'recente', 'antigo', 'dias', 'aVencer'].includes(
                          col,
                        )
                          ? 'right'
                          : 'left',
                        padding: '9px 14px',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        color: C.cinza,
                        borderBottom: '1px solid #e8edf3',
                        cursor: col ? 'pointer' : 'default',
                        whiteSpace: 'nowrap',
                        fontWeight: 700,
                      }}
                    >
                      {label}
                      {ordem.col === col && col ? (ordem.asc ? ' ▲' : ' ▼') : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((p, i) => {
                  const dMax = diasAtraso(p.antigo)
                  return (
                    <tr
                      key={p.nome + i}
                      onClick={() => setSel(p)}
                      style={{ cursor: 'pointer', borderBottom: '1px solid #f4f7fa' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fbfd')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td
                        style={{ padding: '9px 14px', color: '#94a3b8', fontSize: 10.5, width: 34 }}
                      >
                        {i + 1}
                      </td>
                      <td style={{ padding: '9px 14px', fontWeight: 550 }}>
                        {p.nome}
                        {p.aVencer === 0 && (
                          <Selo cor={C.vermelho} bg="#fdeaea">
                            todos vencidos
                          </Selo>
                        )}
                        {dMax > 365 && (
                          <Selo cor="#b45309" bg="#fef3e2">
                            +1 ano
                          </Selo>
                        )}
                        {buscando &&
                          (categorias[p.nome] || []).slice(0, 3).map((t) => (
                            <Selo key={t} cor="#475569" bg="#eef2f7">
                              {t}
                            </Selo>
                          ))}
                      </td>
                      <td
                        style={{
                          padding: '9px 14px',
                          textAlign: 'right',
                          fontWeight: 700,
                          color: C.azulEsc,
                        }}
                      >
                        {p.n}
                      </td>
                      <td style={{ padding: '9px 14px', textAlign: 'right', fontWeight: 700 }}>
                        {brl(p.total)}
                      </td>
                      <td style={{ padding: '9px 14px', textAlign: 'right', color: C.cinza }}>
                        {dt(p.recente)}
                      </td>
                      <td style={{ padding: '9px 14px', textAlign: 'right', color: C.cinza }}>
                        {dt(p.antigo)}
                      </td>
                      <td style={{ padding: '9px 14px', textAlign: 'right' }}>
                        <span
                          style={{
                            background: dMax > 365 ? '#fdeaea' : dMax > 90 ? '#fef3e2' : '#eef7f0',
                            color: dMax > 365 ? C.vermelho : dMax > 90 ? '#b45309' : C.verde,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 11,
                          }}
                        >
                          {num(dMax)}d
                        </span>
                      </td>
                      <td
                        style={{
                          padding: '9px 14px',
                          textAlign: 'right',
                          color: p.aVencer ? C.verde : '#cbd5e1',
                          fontWeight: p.aVencer ? 600 : 400,
                        }}
                      >
                        {p.aVencer || '—'}
                      </td>
                      <td
                        style={{ padding: '6px 14px', textAlign: 'right' }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => setCobranca(p)}
                          title="Interações de cobrança, agendamento e resolução"
                          style={{
                            border: '1px solid #cbd5e1',
                            background: '#fff',
                            borderRadius: 8,
                            padding: '6px 11px',
                            fontSize: 11,
                            fontWeight: 700,
                            color: C.azul,
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          💬 Cobrar
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {linhas.length === 0 && (
                  <tr>
                    <td colSpan={9} style={{ padding: 30, textAlign: 'center', color: C.cinza }}>
                      Nenhum paciente encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div
            style={{
              padding: '10px 17px',
              borderTop: '1px solid #eef2f7',
              background: '#f8fafc',
              fontSize: 11.5,
              color: C.cinza,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span>
              {num(linhas.length)} de {num(atual.data.length)} pacientes · clique na linha para ver
              os boletos
            </span>
            <span>Fonte: Clinicorp · atualizado automaticamente todo dia às 7h</span>
          </div>
        </div>

        <div
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 13,
            padding: '17px 19px',
            marginTop: 16,
            boxShadow: sombra,
          }}
        >
          <h2
            style={{
              fontSize: 11.5,
              margin: '0 0 12px',
              textTransform: 'uppercase',
              letterSpacing: 0.65,
              color: C.cinza,
              fontWeight: 700,
            }}
          >
            Como ler este painel
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))',
              gap: '12px 26px',
            }}
          >
            {[
              [
                'Vencido',
                'Boleto cujo vencimento já passou e não tem pagamento registrado. Vence hoje ou depois não conta como vencido.',
              ],
              [
                'Valor vencido',
                'Soma nominal dos boletos em atraso, sem juros, multa ou correção. É o valor de face do que não entrou.',
              ],
              [
                'A vencer',
                'Parcelas futuras que o paciente ainda vai pagar. Quem não tem nenhuma parcela futura está com o plano totalmente em atraso.',
              ],
              [
                'Acima de 90 dias',
                'Faixa em que a cobrança já exige negociação. É o indicador mais importante: dinheiro antigo tem baixa chance de recuperação.',
              ],
              [
                'As 5 abas',
                'Recentes, até 3 boletos, todos vencidos, maior número de boletos e maior valor — visões complementares para a régua de cobrança.',
              ],
              [
                'Detalhe do paciente',
                'Clique na linha para abrir a lista de cada boleto com vencimento, dias de atraso e valor.',
              ],
            ].map(([t, d]) => (
              <div key={t}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.tinta, marginBottom: 2 }}>
                  {t}
                </div>
                <div style={{ fontSize: 11.5, color: C.cinza, lineHeight: 1.5 }}>{d}</div>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            textAlign: 'center',
            fontSize: 11,
            color: '#94a3b8',
            lineHeight: 1.6,
          }}
        >
          <div style={{ fontWeight: 700, color: C.cinza }}>
            Nuvia Odontologia · Inadimplência · Instituto Odontológico Souza Filho e Vitali
            Odontologia
          </div>
          <div>
            Fonte: Clinicorp — títulos em aberto com vencimento até ontem · posição em {POSICAO}
          </div>
          <div>
            {num(k.pacientes)} pacientes · {num(k.boletos)} boletos vencidos · {brl(k.valor)} ·{' '}
            {num(k.aVencerN)} boletos a vencer ({brl(k.aVencer)})
          </div>
          <div style={{ fontSize: 10, color: '#b6c2d0', marginTop: 2 }}>
            Atualizado automaticamente todo dia às 7h. Documento de gestão interna.
          </div>
        </div>
      </div>

      {sel && <Detalhe p={sel} fechar={() => setSel(null)} />}
      {cobranca && <Cobranca paciente={cobranca} fechar={() => setCobranca(null)} />}

      <style>{`
        @media (max-width: 900px) { .graf { grid-template-columns: 1fr !important; } }
        ::-webkit-scrollbar { width: 9px; height: 9px; }
        ::-webkit-scrollbar-thumb { background: #cfd8e3; border-radius: 5px; }
      `}</style>
    </div>
  )
}

/* ---------- comparação ---------- */

function PainelComparacao({ comp, subiu, caiu }: any) {
  const subiuValor = comp.variacao > 0
  const cor = comp.direcao === 'estavel' ? C.cinza : subiuValor ? C.vermelho : C.verde
  const icone = comp.direcao === 'estavel' ? '➖' : subiuValor ? '▲' : '▼'
  const sinal = subiuValor ? '+' : comp.variacao < 0 ? '−' : ''
  const dataRef = comp.comparado_com.split('-').reverse().join('/')

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 13,
        padding: '16px 19px',
        marginBottom: 16,
        boxShadow: sombra,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 14,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: 0.65,
              color: C.cinza,
              fontWeight: 700,
              marginBottom: 6,
            }}
          >
            Comparação com {dataRef}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 27, fontWeight: 780, letterSpacing: -1, color: cor }}>
              {icone} {sinal}
              {brl(Math.abs(comp.variacao))}
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 650,
                color: cor,
                background: cor + '14',
                padding: '3px 9px',
                borderRadius: 7,
              }}
            >
              {comp.variacao_pct !== null
                ? `${Math.abs(comp.variacao_pct).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%`
                : '—'}
            </span>
            <span style={{ fontSize: 12.5, color: C.cinza }}>
              a inadimplência <b style={{ color: C.tinta }}>{comp.direcao}</b> em relação a ontem
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Mini rotulo="Pacientes" valor={comp.delta.pacientes} />
          <Mini rotulo="Boletos" valor={comp.delta.boletos} />
          <Mini rotulo="Acima 90d" valor={comp.delta.acima90} moeda />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }} className="graf">
        <Bloco
          titulo="Puxaram para cima"
          cor={C.vermelho}
          icone="▲"
          lista={subiu}
          vazio="Nenhum paciente aumentou a dívida."
        />
        <Bloco
          titulo="Contribuíram para reduzir"
          cor={C.verde}
          icone="▼"
          lista={caiu}
          vazio="Nenhum paciente reduziu a dívida."
        />
      </div>

      {comp.total_mudancas > subiu.length + caiu.length && (
        <div style={{ fontSize: 11, color: C.cinza, marginTop: 10 }}>
          Mostrando os 8 maiores de cada lado · {comp.total_mudancas} pacientes com mudança no
          total.
        </div>
      )}
    </div>
  )
}

function Bloco({ titulo, cor, icone, lista, vazio }: any) {
  return (
    <div style={{ border: '1px solid #eef2f7', borderRadius: 10, overflow: 'hidden' }}>
      <div
        style={{
          background: cor + '0f',
          padding: '8px 12px',
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          color: cor,
        }}
      >
        {icone} {titulo}
      </div>
      {lista.length === 0 ? (
        <div style={{ padding: '14px 12px', fontSize: 11.5, color: C.cinza }}>{vazio}</div>
      ) : (
        <div>
          {lista.map((m: any, i: number) => (
            <div
              key={m.pid + '' + i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 12px',
                borderTop: i ? '1px solid #f6f8fa' : 'none',
                fontSize: 12,
              }}
            >
              <span
                style={{
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  fontWeight: 500,
                }}
              >
                {m.paciente}
              </span>
              <span style={{ color: '#94a3b8', fontSize: 10.5, whiteSpace: 'nowrap' }}>
                {m.boletosAntes}→{m.boletosAgora}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  color: cor,
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.delta > 0 ? '+' : '−'}
                {brl(Math.abs(m.delta))}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Mini({ rotulo, valor, moeda }: any) {
  const positivo = valor > 0
  const cor = Math.abs(valor) < 0.005 ? C.cinza : positivo ? C.vermelho : C.verde
  const txt = moeda ? brl(Math.abs(valor)) : Math.abs(valor).toLocaleString('pt-BR')
  return (
    <span
      style={{
        background: '#f4f7fa',
        borderRadius: 8,
        padding: '6px 10px',
        fontSize: 11,
        color: C.cinza,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {rotulo}{' '}
      <b style={{ color: cor }}>{Math.abs(valor) < 0.005 ? '=' : (positivo ? '+' : '−') + txt}</b>
    </span>
  )
}

/* ---------- componentes base ---------- */

function Kpi({ rotulo, valor, nota, cor, icone, destaque, delta, deltaMoeda }: any) {
  const temDelta = typeof delta === 'number' && Math.abs(delta) >= 0.005
  const subiu = temDelta && delta > 0
  const corDelta = subiu ? C.vermelho : C.verde
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '13px 15px',
        boxShadow: sombra,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{ position: 'absolute', top: 0, left: 0, width: 3, height: '100%', background: cor }}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 6,
        }}
      >
        <div
          style={{
            fontSize: 10.5,
            textTransform: 'uppercase',
            letterSpacing: 0.55,
            color: C.cinza,
            fontWeight: 700,
            lineHeight: 1.35,
          }}
        >
          {rotulo}
        </div>
        <span style={{ fontSize: 14, opacity: 0.85 }}>{icone}</span>
      </div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 750,
          letterSpacing: -0.6,
          color: destaque ? cor : C.tinta,
        }}
      >
        {valor}
      </div>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}
      >
        <span style={{ fontSize: 10.5, color: C.cinza }}>{nota}</span>
        {temDelta && (
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: corDelta,
              background: corDelta + '14',
              padding: '1px 6px',
              borderRadius: 5,
              whiteSpace: 'nowrap',
            }}
          >
            {subiu ? '▲' : '▼'}{' '}
            {deltaMoeda ? brl(Math.abs(delta)) : Math.abs(delta).toLocaleString('pt-BR')}
          </span>
        )}
      </div>
    </div>
  )
}

function Titulo({ children }: any) {
  return (
    <h2
      style={{
        fontSize: 11.5,
        margin: '0 0 14px',
        textTransform: 'uppercase',
        letterSpacing: 0.65,
        color: C.cinza,
        fontWeight: 700,
      }}
    >
      {children}
    </h2>
  )
}

function Pill({ cor, children }: any) {
  return (
    <span
      style={{
        background: cor + '16',
        color: cor,
        borderRadius: 999,
        padding: '5px 11px',
        fontSize: 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  )
}

function Selo({ cor, bg, children }: any) {
  return (
    <span
      style={{
        display: 'inline-block',
        fontSize: 9.5,
        fontWeight: 700,
        padding: '2px 7px',
        borderRadius: 5,
        marginLeft: 7,
        verticalAlign: 1,
        background: bg,
        color: cor,
      }}
    >
      {children}
    </span>
  )
}

function Donut({ total, faixas }: { total: number; faixas: [string, number][] }) {
  const coresFaixa = [C.ciano, '#2bb3a3', C.ambar, C.laranja, C.vermelho]
  let acc = 0
  const stops = faixas.map((f, i) => {
    const ini = (acc / total) * 100
    acc += f[1]
    const fim = (acc / total) * 100
    return `${coresFaixa[i]} ${ini.toFixed(2)}% ${fim.toFixed(2)}%`
  })
  return (
    <div
      style={{
        width: 148,
        height: 148,
        borderRadius: '50%',
        background: `conic-gradient(${stops.join(',')})`,
        position: 'relative',
        flex: '0 0 auto',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 26,
          background: '#fff',
          borderRadius: '50%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <b style={{ fontSize: 23, letterSpacing: -0.9 }}>{total}</b>
        <span
          style={{ fontSize: 9.5, color: C.cinza, textTransform: 'uppercase', letterSpacing: 0.6 }}
        >
          pacientes
        </span>
      </div>
    </div>
  )
}

function Detalhe({ p, fechar }: { p: Paciente; fechar: () => void }) {
  const dMax = diasAtraso(p.antigo)
  return (
    <div
      onClick={(e) => e.target === e.currentTarget && fechar()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(13,27,42,.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 18,
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 15,
          maxWidth: 740,
          width: '100%',
          maxHeight: '87vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(13,27,42,.3)',
        }}
      >
        <div
          style={{
            padding: '19px 21px 15px',
            borderBottom: '1px solid #eef2f7',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 14,
            alignItems: 'flex-start',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: 17, letterSpacing: -0.3 }}>{p.nome}</h3>
            <div style={{ fontSize: 11.5, color: C.cinza }}>
              {p.n} boletos vencidos · {brl(p.total)} · {p.abertos} títulos em aberto
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 11 }}>
              <Chip rotulo="Venceu em" valor={dt(p.recente)} />
              <Chip rotulo="1º vencimento" valor={dt(p.antigo)} />
              <Chip
                rotulo="Atraso máximo"
                valor={`${num(dMax)} dias`}
                cor={dMax > 365 ? C.vermelho : C.ambar}
              />
              {p.aVencer === 0 ? (
                <Chip rotulo="Situação" valor="todos vencidos" cor={C.vermelho} />
              ) : (
                <Chip
                  rotulo="A vencer"
                  valor={`${p.aVencer} · ${brl(p.valorAVencer)}`}
                  cor={C.verde}
                />
              )}
            </div>
          </div>
          <button
            onClick={fechar}
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: 9,
              width: 32,
              height: 32,
              cursor: 'pointer',
              fontSize: 17,
              color: '#475569',
              flex: '0 0 auto',
            }}
          >
            ×
          </button>
        </div>
        <div style={{ overflow: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr>
                {['Vencimento', 'Atraso', 'Valor'].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      position: 'sticky',
                      top: 0,
                      background: '#f8fafc',
                      textAlign: i ? 'right' : 'left',
                      padding: '9px 15px',
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: 0.5,
                      color: C.cinza,
                      borderBottom: '1px solid #e8edf3',
                      fontWeight: 700,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.itens.map((it, i) => {
                const d = diasAtraso(it.d)
                return (
                  <tr key={i} style={{ borderBottom: '1px solid #f4f7fa' }}>
                    <td style={{ padding: '8px 15px' }}>{dt(it.d)}</td>
                    <td
                      style={{
                        padding: '8px 15px',
                        textAlign: 'right',
                        color: d > 365 ? C.vermelho : d > 90 ? C.ambar : C.cinza,
                        fontWeight: 600,
                      }}
                    >
                      {num(d)}d
                    </td>
                    <td style={{ padding: '8px 15px', textAlign: 'right', fontWeight: 650 }}>
                      {brl(it.v)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Chip({ rotulo, valor, cor }: any) {
  return (
    <span
      style={{
        background: '#f4f7fa',
        borderRadius: 8,
        padding: '6px 10px',
        fontSize: 11,
        fontWeight: 600,
        color: C.cinza,
      }}
    >
      {rotulo} <b style={{ color: cor || C.azulEsc, marginLeft: 3 }}>{valor}</b>
    </span>
  )
}
