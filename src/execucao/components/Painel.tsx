import { useMemo, useState } from 'react'
import {
  registros,
  finalizados,
  KPIS,
  RESUMO,
  POSICAO,
  brl,
  brlCurto,
  num,
  pct,
  faixaInfo,
  type Registro,
  type Finalizado,
} from '@/execucao/lib/dados'

const C = {
  azul: '#1e6fd9',
  ciano: '#06a4c4',
  verde: '#12a150',
  vermelho: '#d32b2b',
  roxo: '#7b3fbf',
  tinta: '#0d1b2a',
  cinza: '#64748b',
}
const sombra = '0 1px 2px rgba(13,27,42,.06), 0 8px 24px -8px rgba(13,27,42,.14)'

const ABAS = ['>100', '80-100', '60-80', '<60', 'final', 'todos'] as const

const ICONE: Record<string, string> = {
  '>100': '🚨',
  '80-100': '⚠️',
  '60-80': '📘',
  '<60': '⏸️',
  final: '✅',
  todos: '📋',
}

const DESCRICAO: Record<string, string> = {
  '>100':
    'Executou mais do que o paciente pagou. Trabalho entregue e ainda não cobrado: revisar o orçamento ou lançar a cobrança da diferença.',
  '80-100':
    'Execução quase alcançando o valor pago. Falta pouco para fechar o plano — programar as últimas sessões.',
  '60-80':
    'Execução entre 60% e 80% do valor pago. Ritmo adequado, mas exige acompanhamento para não parar no meio.',
  '<60':
    'Menos de 60% do valor pago já executado. Aqui estão os tratamentos parados ou recém-iniciados: é o maior volume de dinheiro recebido e não entregue.',
  final:
    'Planos encerrados no Clinicorp (Status CLOSED). Ficam como histórico do que foi concluído e não entram mais no controle de execução.',
  todos: 'Todos os tratamentos em aberto, de todas as faixas, em uma única lista.',
}

const ddmmyyyy = (iso: string) => {
  if (!iso) return '—'
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export default function Painel() {
  const todos: Registro[] = useMemo(() => registros(), [])
  const fins: Finalizado[] = useMemo(() => finalizados(), [])
  const [aba, setAba] = useState<string>('>100')
  const [busca, setBusca] = useState('')
  const [soSemAg, setSoSemAg] = useState(false)
  const [sel, setSel] = useState<any | null>(null)

  const ehFinal = aba === 'final'
  const porFaixa = (f: string) => todos.filter((r) => r.faixa === f)

  const lista: any[] = useMemo(() => {
    let base: any[] = ehFinal ? fins : aba === 'todos' ? todos : porFaixa(aba)
    if (!ehFinal && soSemAg) base = base.filter((r: Registro) => !r.agendado)
    const b = busca.trim().toLowerCase()
    if (b) base = base.filter((r: any) => r.nome.toLowerCase().includes(b))
    // TODAS as abas em ordem decrescente de percentual (executado ÷ pago).
    // Pedido do Leandro em 10/11/2026: "do maior percentual para o menor".
    // O desempate e por executado (maior primeiro) e depois por nome, para a
    // ordem nao mudar entre duas leituras do mesmo dado.
    return [...base].sort(
      (a: any, b2: any) =>
        (b2.pct || 0) - (a.pct || 0) ||
        (b2.executado || 0) - (a.executado || 0) ||
        String(a.nome).localeCompare(String(b2.nome), 'pt-BR'),
    )
  }, [aba, busca, soSemAg, todos, fins])

  const qtdAba = (f: string) =>
    f === 'final' ? fins.length : f === 'todos' ? todos.length : porFaixa(f).length

  const totExec = lista.reduce((s, r) => s + r.executado, 0)
  const totPago = lista.reduce((s, r) => s + r.pago, 0)
  const excedente =
    aba === '>100' ? lista.reduce((s, r) => s + Math.max(0, r.executado - r.pago), 0) : 0
  const aExecutar =
    aba === '<60' ? lista.reduce((s, r) => s + Math.max(0, r.pago - r.executado), 0) : 0
  const semAgNaAba = ehFinal
    ? 0
    : (aba === 'todos' ? todos : porFaixa(aba)).filter((r) => !r.agendado).length

  const maxVal = Math.max(...RESUMO.map((r) => Math.max(r.executado, r.pago)), 1)

  return (
    <div
      style={{
        background: '#f1f5f9',
        minHeight: '100vh',
        fontFamily: 'Roboto, system-ui, sans-serif',
        color: C.tinta,
      }}
    >
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '26px 18px 70px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 18,
            flexWrap: 'wrap',
            marginBottom: 16,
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
              🦷
            </div>
            <div>
              <h1 style={{ fontSize: 25, margin: 0, letterSpacing: -0.6, fontWeight: 750 }}>
                Execução de Tratamentos
              </h1>
              <div style={{ fontSize: 12.5, color: C.cinza, marginTop: 1 }}>
                Instituto Odontológico Souza Filho · Plano e Ficha Clínica + Agendamentos
              </div>
              <div style={{ fontSize: 12, color: C.cinza, marginTop: 5, maxWidth: 620 }}>
                Mostra quanto do tratamento o paciente já <b>pagou</b> e quanto a clínica já{' '}
                <b>executou</b> na cadeira. O que está pago e não executado é compromisso assumido
                com o paciente — e é isso que este painel cobra.
              </div>
            </div>
          </div>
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
            Posição em <b style={{ color: C.tinta }}>{POSICAO}</b> · executado ÷ valor pago
            <div style={{ fontSize: 11, marginTop: 2, color: '#94a3b8' }}>
              {num(KPIS.tratamentos)} tratamentos · {num(KPIS.pacientes)} pacientes
            </div>
          </div>
        </div>

        <div
          style={{
            background: '#fff',
            border: `1px solid ${C.roxo}33`,
            borderLeft: `4px solid ${C.roxo}`,
            borderRadius: 13,
            padding: '15px 19px',
            marginBottom: 12,
            boxShadow: sombra,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 20 }}>📅</span>
            <div style={{ flex: 1, minWidth: 250 }}>
              <div
                style={{
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  color: C.roxo,
                  fontWeight: 700,
                }}
              >
                Tratamento em aberto e SEM agendamento
              </div>
              <div style={{ fontSize: 13, color: C.cinza, marginTop: 2 }}>
                <b style={{ color: C.tinta, fontSize: 21, letterSpacing: -0.5 }}>
                  {num(KPIS.semAgPac)} pacientes
                </b>{' '}
                com plano aprovado e nenhuma consulta futura marcada ·{' '}
                <b style={{ color: C.roxo }}>{num(KPIS.semAgTrat)} tratamentos</b> parados
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                Paciente que pagou e não tem retorno marcado tende a não voltar. Estes são os que
                precisam de ligação da recepção.
              </div>
            </div>
            <button
              onClick={() => {
                setAba('todos')
                setSoSemAg(true)
              }}
              style={{
                border: `1px solid ${C.roxo}`,
                background: soSemAg ? C.roxo : '#fff',
                color: soSemAg ? '#fff' : C.roxo,
                borderRadius: 9,
                padding: '9px 15px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Filtrar SEM agendamento
            </button>
          </div>
        </div>

        <div
          style={{
            background: '#fff',
            border: `1px solid ${C.vermelho}33`,
            borderLeft: `4px solid ${C.vermelho}`,
            borderRadius: 13,
            padding: '15px 19px',
            marginBottom: 15,
            boxShadow: sombra,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 20 }}>🚨</span>
            <div style={{ flex: 1, minWidth: 250 }}>
              <div
                style={{
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                  color: C.vermelho,
                  fontWeight: 700,
                }}
              >
                Alerta — executaram mais do que pagaram
              </div>
              <div style={{ fontSize: 13, color: C.cinza, marginTop: 2 }}>
                <b style={{ color: C.tinta, fontSize: 21, letterSpacing: -0.5 }}>
                  {KPIS.alerta} pacientes
                </b>{' '}
                com execução acima de 100% do valor pago ·{' '}
                <b style={{ color: C.vermelho }}>{brl(KPIS.alertaValor)}</b> a maior
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                Trabalho entregue que ainda não foi cobrado. Ou o plano foi orçado a menor, ou falta
                lançar a cobrança da diferença.
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 11,
            marginBottom: 15,
          }}
        >
          <Kpi
            rotulo="Tratamentos em aberto"
            valor={num(KPIS.tratamentos)}
            nota="planos ainda em andamento"
            cor={C.azul}
            icone="📋"
          />
          <Kpi
            rotulo="Pacientes"
            valor={num(KPIS.pacientes)}
            nota="com pelo menos um plano aberto"
            cor={C.ciano}
            icone="👥"
          />
          <Kpi
            rotulo="Sem agendamento"
            valor={num(KPIS.semAgPac)}
            nota={`${num(KPIS.semAgTrat)} tratamentos parados`}
            cor={C.roxo}
            icone="📅"
            destaque
          />
          <Kpi
            rotulo="Com agendamento"
            valor={num(KPIS.comAgPac)}
            nota="têm consulta futura marcada"
            cor={C.verde}
            icone="✅"
          />
          <Kpi
            rotulo="Finalizados"
            valor={num(KPIS.finTrat)}
            nota={`${KPIS.finPac} pacientes · ${brlCurto(KPIS.finExec)} executados`}
            cor={C.verde}
            icone="🏁"
          />
        </div>

        <div
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 13,
            padding: '17px 19px',
            marginBottom: 16,
            boxShadow: sombra,
          }}
        >
          <h2
            style={{
              fontSize: 11.5,
              margin: '0 0 4px',
              textTransform: 'uppercase',
              letterSpacing: 0.65,
              color: C.cinza,
              fontWeight: 700,
            }}
          >
            Executado × Pago por faixa
          </h2>
          <p style={{ fontSize: 11.5, color: '#94a3b8', margin: '0 0 14px', lineHeight: 1.5 }}>
            Cada barra compara o que já foi executado (colorida) com o que foi pago (cinza). A barra
            colorida menor que a cinza indica tratamento pago e não entregue. Percentual = executado
            ÷ pago.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            {RESUMO.map((r) => {
              const info = faixaInfo(r.chave)
              return (
                <div key={r.chave}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      marginBottom: 5,
                      flexWrap: 'wrap',
                      gap: 6,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: info.cor }}>
                      {info.rotulo}
                      <span style={{ color: C.cinza, fontWeight: 500, marginLeft: 8 }}>
                        {r.pacientes} pacientes · {r.tratamentos} tratamentos
                      </span>
                    </span>
                    <span style={{ color: C.cinza }}>
                      exec <b style={{ color: C.tinta }}>{brlCurto(r.executado)}</b> · pago{' '}
                      <b style={{ color: C.tinta }}>{brlCurto(r.pago)}</b>
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div
                      style={{
                        background: '#eef2f7',
                        borderRadius: 5,
                        height: 13,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${(r.executado / maxVal) * 100}%`,
                          height: '100%',
                          background: info.cor,
                          borderRadius: 5,
                        }}
                      />
                    </div>
                    <div
                      style={{
                        background: '#eef2f7',
                        borderRadius: 5,
                        height: 13,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${(r.pago / maxVal) * 100}%`,
                          height: '100%',
                          background: '#94a3b8',
                          borderRadius: 5,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 11, color: C.cinza, marginTop: 12 }}>
            <span>
              <span
                style={{
                  display: 'inline-block',
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: C.vermelho,
                  marginRight: 5,
                }}
              />
              executado
            </span>
            <span>
              <span
                style={{
                  display: 'inline-block',
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: '#94a3b8',
                  marginRight: 5,
                }}
              />
              pago
            </span>
          </div>
        </div>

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
          {ABAS.map((f) => {
            const info = faixaInfo(f)
            const ativo = aba === f
            return (
              <button
                key={f}
                onClick={() => {
                  setAba(f)
                  if (f === 'final') setSoSemAg(false)
                }}
                style={{
                  border: 'none',
                  cursor: 'pointer',
                  padding: '10px 14px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                  borderRadius: '9px 9px 0 0',
                  background: ativo ? (f === 'todos' ? C.tinta : info.cor) : 'transparent',
                  color: ativo ? '#fff' : C.cinza,
                }}
              >
                {ICONE[f]} {f === 'todos' ? 'Todos' : info.rotulo} · {qtdAba(f)}
              </button>
            )
          })}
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
              gap: 9,
              padding: '12px 17px',
              borderBottom: '1px solid #eef2f7',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{ fontSize: 11.5, color: C.cinza, flex: 1, minWidth: 190, lineHeight: 1.5 }}
            >
              {DESCRICAO[aba]}
            </span>
            {!ehFinal && (
              <button
                onClick={() => setSoSemAg(!soSemAg)}
                style={{
                  border: `1px solid ${soSemAg ? C.roxo : '#dbe2ea'}`,
                  background: soSemAg ? C.roxo : '#fff',
                  color: soSemAg ? '#fff' : C.cinza,
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  whiteSpace: 'nowrap',
                }}
              >
                📅 SEM AGENDAMENTO · {num(semAgNaAba)}
              </button>
            )}
            <Pill cor={C.azul}>
              {num(lista.length)} {ehFinal ? 'finalizados' : 'tratamentos'}
            </Pill>
            <Pill cor={C.vermelho}>{brlCurto(totExec)} executado</Pill>
            <Pill cor={C.cinza}>{brlCurto(totPago)} pago</Pill>
            {excedente > 0 && <Pill cor={C.vermelho}>+{brlCurto(excedente)}</Pill>}
            {aExecutar > 0 && <Pill cor={C.roxo}>{brlCurto(aExecutar)} a executar</Pill>}
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar paciente…"
              style={{
                border: '1px solid #dbe2ea',
                borderRadius: 9,
                padding: '8px 12px',
                fontSize: 12.5,
                fontFamily: 'inherit',
                width: 175,
                outline: 'none',
              }}
            />
          </div>

          <div style={{ maxHeight: 570, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr>
                  {(ehFinal
                    ? ['', 'Paciente', '% exec/pago', 'Executado', 'Pago', 'Diferença']
                    : [
                        '',
                        'Paciente',
                        '% exec/pago',
                        'Executado',
                        'Pago',
                        'Diferença',
                        'Agendamento',
                      ]
                  ).map((h, i) => (
                    <th
                      key={h + i}
                      style={{
                        position: 'sticky',
                        top: 0,
                        background: '#f8fafc',
                        textAlign: i >= 2 && i <= 5 ? 'right' : 'left',
                        padding: '9px 13px',
                        fontSize: 10,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        color: C.cinza,
                        borderBottom: '1px solid #e8edf3',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lista.map((r: any, i: number) => {
                  const info = faixaInfo(ehFinal ? 'final' : r.faixa)
                  const dif = r.executado - r.pago
                  return (
                    <tr
                      key={r.nome + i}
                      onClick={() => setSel({ ...r, ehFinal })}
                      style={{ cursor: 'pointer', borderBottom: '1px solid #f4f7fa' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fbfd')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td
                        style={{ padding: '9px 13px', color: '#94a3b8', fontSize: 10.5, width: 32 }}
                      >
                        {i + 1}
                      </td>
                      <td style={{ padding: '9px 13px', fontWeight: 550 }}>{r.nome}</td>
                      <td style={{ padding: '9px 13px', textAlign: 'right' }}>
                        <span
                          style={{
                            background: info.bg,
                            color: info.cor,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 11.5,
                          }}
                        >
                          {r.pct === null ? '—' : pct(r.pct)}
                        </span>
                      </td>
                      <td style={{ padding: '9px 13px', textAlign: 'right', fontWeight: 650 }}>
                        {brl(r.executado)}
                      </td>
                      <td style={{ padding: '9px 13px', textAlign: 'right', color: C.cinza }}>
                        {brl(r.pago)}
                      </td>
                      <td
                        style={{
                          padding: '9px 13px',
                          textAlign: 'right',
                          fontWeight: 700,
                          color: dif > 0.005 ? C.vermelho : C.verde,
                        }}
                      >
                        {dif > 0.005 ? '+' : dif < -0.005 ? '−' : ''}
                        {brl(Math.abs(dif))}
                      </td>
                      {!ehFinal && (
                        <td style={{ padding: '9px 13px', whiteSpace: 'nowrap' }}>
                          {r.agendado ? (
                            <span
                              style={{
                                background: '#e8f8ee',
                                color: C.verde,
                                padding: '2px 8px',
                                borderRadius: 6,
                                fontWeight: 700,
                                fontSize: 11,
                              }}
                            >
                              AGENDADO {r.proximo ? ddmmyyyy(r.proximo).slice(0, 5) : ''}
                            </span>
                          ) : (
                            <span
                              style={{
                                background: '#f3ecfb',
                                color: C.roxo,
                                padding: '2px 8px',
                                borderRadius: 6,
                                fontWeight: 700,
                                fontSize: 11,
                              }}
                            >
                              SEM AGENDAMENTO
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  )
                })}
                {lista.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: 30, textAlign: 'center', color: C.cinza }}>
                      Nenhum registro encontrado.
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
            <span>{num(lista.length)} registros · clique na linha para ver o detalhe</span>
            <span>Clinicorp · Plano e Ficha Clínica + Agendamentos</span>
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
                'Executado',
                'Soma dos procedimentos marcados como executados no Plano e Ficha Clínica do Clinicorp.',
              ],
              [
                'Pago',
                'Soma das parcelas efetivamente recebidas do orçamento aprovado que gerou o tratamento.',
              ],
              [
                'Percentual (exec ÷ pago)',
                'Abaixo de 60% é tratamento parado; acima de 100% é trabalho entregue e não cobrado.',
              ],
              [
                'AGENDADO',
                'Só conta consulta com data futura e status Agendado ou Confirmado. Atendido e desmarcado não contam.',
              ],
              [
                'Finalizados',
                'Planos fechados no Clinicorp. Ficam como histórico e saem do controle de execução.',
              ],
              [
                'Por que importa',
                'Dinheiro que o paciente já pagou e a clínica ainda não entregou é compromisso assumido — e vira reclamação se ficar parado.',
              ],
            ].map(([t, d]) => (
              <div key={t}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: C.tinta,
                    marginBottom: 2,
                  }}
                >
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
            Nuvia Odontologia · Execução de Tratamentos · Instituto Odontológico Souza Filho
          </div>
          <div>Fonte: Clinicorp — Plano e Ficha Clínica e Agendamentos · posição em {POSICAO}</div>
          <div>
            {num(KPIS.tratamentos)} tratamentos em aberto · {num(KPIS.pacientes)} pacientes ·{' '}
            {num(KPIS.finTrat)} finalizados ({num(KPIS.finPac)} pacientes)
          </div>
          <div style={{ fontSize: 10, color: '#b6c2d0', marginTop: 2 }}>
            Documento de gestão interna. Clique em qualquer linha para ver o detalhe do paciente.
          </div>
        </div>
      </div>

      {sel && <Detalhe r={sel} fechar={() => setSel(null)} />}

      <style>{`
        ::-webkit-scrollbar { width: 9px; height: 9px; }
        ::-webkit-scrollbar-thumb { background: #cfd8e3; border-radius: 5px; }
      `}</style>
    </div>
  )
}

function Kpi({ rotulo, valor, nota, cor, icone, destaque }: any) {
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
          fontSize: 21,
          fontWeight: 750,
          letterSpacing: -0.6,
          color: destaque ? cor : C.tinta,
        }}
      >
        {valor}
      </div>
      <div style={{ fontSize: 10.5, color: C.cinza, marginTop: 3 }}>{nota}</div>
    </div>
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

function Linha({ rot, val, cor }: any) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: 12,
        padding: '9px 0',
        borderBottom: '1px solid #f4f7fa',
      }}
    >
      <span style={{ fontSize: 12.5, color: C.cinza }}>{rot}</span>
      <b style={{ fontSize: 15, color: cor, fontVariantNumeric: 'tabular-nums' }}>{val}</b>
    </div>
  )
}

function Detalhe({ r, fechar }: { r: any; fechar: () => void }) {
  const info = faixaInfo(r.ehFinal ? 'final' : r.faixa)
  const dif = r.executado - r.pago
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
          maxWidth: 620,
          width: '100%',
          maxHeight: '87vh',
          overflow: 'auto',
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
            <h3 style={{ margin: '0 0 7px', fontSize: 17, letterSpacing: -0.3 }}>{r.nome}</h3>
            <span
              style={{
                background: info.bg,
                color: info.cor,
                padding: '3px 9px',
                borderRadius: 7,
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              {r.pct === null ? '—' : pct(r.pct)} · {info.rotulo}
            </span>
            {!r.ehFinal && (
              <div style={{ marginTop: 10 }}>
                {r.agendado ? (
                  <span
                    style={{
                      background: '#e8f8ee',
                      color: C.verde,
                      padding: '3px 9px',
                      borderRadius: 7,
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    ✅ AGENDADO · próxima consulta {ddmmyyyy(r.proximo)}
                  </span>
                ) : (
                  <span
                    style={{
                      background: '#f3ecfb',
                      color: C.roxo,
                      padding: '3px 9px',
                      borderRadius: 7,
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    📅 SEM AGENDAMENTO
                  </span>
                )}
              </div>
            )}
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
            }}
          >
            ×
          </button>
        </div>
        <div style={{ padding: '16px 21px 20px' }}>
          <Linha rot="Valor total do tratamento" val={brl(r.total)} cor={C.tinta} />
          <Linha rot="Valor pago pelo paciente" val={brl(r.pago)} cor={C.verde} />
          <Linha rot="Valor executado" val={brl(r.executado)} cor={info.cor} />
          <Linha
            rot={dif > 0.005 ? 'Executado a maior' : 'Saldo ainda a executar'}
            val={brl(Math.abs(dif))}
            cor={dif > 0.005 ? C.vermelho : C.roxo}
          />
          <div style={{ fontSize: 11, color: C.cinza, lineHeight: 1.55, marginTop: 8 }}>
            {r.ehFinal
              ? 'Tratamento com plano finalizado no Clinicorp (Status CLOSED). Fica como histórico: já saiu do controle de execução, mas mostra o que foi concluído.'
              : 'O valor pago é a soma das parcelas recebidas do lançamento financeiro gerado pelo orçamento aprovado. O executado é a soma dos procedimentos marcados como executados no Plano e Ficha Clínica. AGENDADO exige consulta com data futura e status Agendado ou Confirmado.'}
          </div>
        </div>
      </div>
    </div>
  )
}
