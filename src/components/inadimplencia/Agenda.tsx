/**
 * Agenda de cobrança — o "Google Agenda" dos compromissos de cobrança.
 *
 * Por que existe (Leandro, 11/11/2026): agendar 100 compromissos em 60 dias é
 * impossível de memorizar. Aqui o colaborador abre o dia e vê o que tem para
 * hoje, com o que foi combinado escrito na linha. É rotina obrigatória diária.
 *
 * Visões:
 *   - HOJE: a lista do dia, com marcar como feito e reagendar em 1 clique.
 *   - DIA ESCOLHIDO: clicar num dia do mapa abre os compromissos daquele dia.
 *   - PRÓXIMOS 60 DIAS: o mapa do que vem, dia por dia.
 *   - BUSCA: procura paciente na agenda inteira, sem voltar ao painel.
 *
 * Portada do projeto Skip 73551 em 26/11/2026, agora DENTRO do NUVIA PRO
 * (/financeiro/inadimplencia/agenda). Só os links internos mudaram.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  CANAIS,
  cobrancaApi,
  diaMes,
  diaSemana,
  hojeISO,
  somaDias,
  type Compromisso,
} from '@/lib/cobrancaApi'
import { auth } from '@/lib/authInadimplencia'

const C = {
  azul: '#1e6fd9',
  azulEsc: '#0b3a78',
  verde: '#12a150',
  ambar: '#e08b00',
  vermelho: '#d32b2b',
  roxo: '#7b3fbf',
  tinta: '#0d1b2a',
  cinza: '#64748b',
  borda: '#e2e8f0',
}

const sombra = '0 1px 2px rgba(13,27,42,.06), 0 8px 24px -8px rgba(13,27,42,.14)'

export default function Agenda({ linkPainel }: { linkPainel: string }) {
  const hoje = hojeISO()
  // A janela de carga é mais larga que o mapa: a busca precisa achar
  // compromisso antigo e distante, não só os 60 dias que aparecem.
  const de = somaDias(hoje, -120)
  const ate = somaDias(hoje, 240)
  const [itens, setItens] = useState<Compromisso[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvandoId, setSalvandoId] = useState('')
  const [semSessao, setSemSessao] = useState(false)
  // dia aberto no mapa (null = nenhum)
  const [diaSel, setDiaSel] = useState<string | null>(null)
  // ver todos os futuros
  const [verTodos, setVerTodos] = useState(false)
  const [busca, setBusca] = useState('')

  async function carregar() {
    setCarregando(true)
    setErro('')
    try {
      const u = await auth.sessao()
      if (!u) {
        setSemSessao(true)
        setCarregando(false)
        return
      }
      setSemSessao(false)
      const r = await cobrancaApi.agenda(de, ate)
      setItens(r)
    } catch (e: any) {
      const msg = e?.message || 'não foi possível carregar a agenda'
      setErro(msg)
      if (/sess|entr|permiss/i.test(msg)) setSemSessao(true)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pendentes = useMemo(() => itens.filter((i) => i.status === 'PENDENTE'), [itens])

  const limite60 = somaDias(hoje, 60)
  const deHoje = useMemo(() => pendentes.filter((i) => i.data === hoje), [pendentes, hoje])
  const atrasados = useMemo(() => pendentes.filter((i) => i.data < hoje), [pendentes, hoje])
  // Só os 60 dias que o mapa mostra: o KPI e a lista precisam falar do MESMO
  // universo, senão o número do topo não bate com o que se vê ao clicar.
  const proximos60 = useMemo(
    () => pendentes.filter((i) => i.data > hoje && i.data <= limite60),
    [pendentes, hoje, limite60],
  )

  // busca: nome do paciente, detalhes ou data
  const achados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return []
    return itens
      .filter(
        (i) =>
          i.paciente_nome.toLowerCase().includes(q) ||
          (i.detalhes || '').toLowerCase().includes(q) ||
          i.data.includes(q),
      )
      .sort((a, b) => a.data.localeCompare(b.data) || (a.hora || '').localeCompare(b.hora || ''))
  }, [itens, busca])

  // mapa dos próximos 60 dias
  const mapa = useMemo(() => {
    const m: Record<string, Compromisso[]> = {}
    for (const i of pendentes) (m[i.data] = m[i.data] || []).push(i)
    return m
  }, [pendentes])

  const dias = useMemo(() => {
    const out: string[] = []
    for (let k = 0; k < 60; k++) out.push(somaDias(hoje, k))
    return out
  }, [hoje])

  const doDiaEscolhido = useMemo(() => {
    if (!diaSel) return []
    return [...(mapa[diaSel] || [])].sort((a, b) => (a.hora || '').localeCompare(b.hora || ''))
  }, [diaSel, mapa])

  async function marcar(id: string, status: 'CONCLUIDO' | 'CANCELADO') {
    setSalvandoId(id)
    try {
      await cobrancaApi.atualizarCompromisso({ id, status })
      setItens((l) => l.map((i) => (i.id === id ? { ...i, status } : i)))
    } catch (e: any) {
      setErro(e?.message || 'não foi possível atualizar')
    } finally {
      setSalvandoId('')
    }
  }

  async function reagendar(id: string, dias: number) {
    setSalvandoId(id)
    try {
      const atual = itens.find((i) => i.id === id)
      const base = atual?.data && atual.data > hoje ? atual.data : hoje
      const novo = somaDias(base, dias)
      await cobrancaApi.atualizarCompromisso({ id, data: novo })
      setItens((l) => l.map((i) => (i.id === id ? { ...i, data: novo } : i)))
    } catch (e: any) {
      setErro(e?.message || 'não foi possível reagendar')
    } finally {
      setSalvandoId('')
    }
  }

  return (
    <div
      style={{
        background: '#f1f5f9',
        minHeight: '100%',
        fontFamily: 'Roboto, system-ui, sans-serif',
        color: C.tinta,
      }}
    >
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '22px 16px 60px' }}>
        {/* cabeçalho */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: `linear-gradient(135deg, ${C.azul}, ${C.roxo})`,
              display: 'grid',
              placeItems: 'center',
              fontSize: 20,
              color: '#fff',
              boxShadow: sombra,
            }}
          >
            📅
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ fontSize: 23, margin: 0, letterSpacing: -0.6, fontWeight: 750 }}>
              Agenda de cobrança
            </h1>
            <div style={{ fontSize: 12.5, color: C.cinza, marginTop: 1 }}>
              Instituto Odontológico Souza Filho · rotina diária de contato
            </div>
          </div>
          <a
            href={linkPainel}
            style={{
              background: '#fff',
              border: `1px solid ${C.borda}`,
              borderRadius: 9,
              padding: '9px 14px',
              fontSize: 12,
              fontWeight: 700,
              color: C.azul,
              textDecoration: 'none',
            }}
          >
            ← voltar ao painel
          </a>
        </div>

        {/* busca — procura na agenda inteira, sem sair da tela */}
        <div
          style={{
            background: '#fff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            padding: '11px 14px',
            marginBottom: 14,
            boxShadow: sombra,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 15 }}>🔎</span>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar paciente, assunto ou data na agenda…"
            style={{
              border: '1px solid #dbe2ea',
              borderRadius: 9,
              padding: '9px 12px',
              fontSize: 13,
              fontFamily: 'inherit',
              flex: 1,
              minWidth: 220,
              outline: 'none',
              color: C.tinta,
            }}
          />
          {busca && (
            <>
              <span style={{ fontSize: 11.5, color: C.cinza, whiteSpace: 'nowrap' }}>
                {achados.length} resultado(s)
              </span>
              <button
                onClick={() => setBusca('')}
                style={{ ...btnMini, borderColor: '#e2e8f0' }}
                title="Limpar busca"
              >
                limpar
              </button>
            </>
          )}
        </div>

        {semSessao && (
          <div
            style={{
              marginBottom: 14,
              padding: '14px 16px',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 11,
              fontSize: 12.5,
              color: C.tinta,
              boxShadow: sombra,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Área restrita</div>
            <div style={{ color: C.cinza, lineHeight: 1.55 }}>
              Entre com a mesma conta do <b>NUVIA PRO</b> no painel para abrir a agenda.
            </div>
            <a
              href={linkPainel}
              style={{
                display: 'inline-block',
                marginTop: 10,
                background: C.azul,
                color: '#fff',
                borderRadius: 8,
                padding: '8px 15px',
                fontSize: 12,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              ir para o painel
            </a>
          </div>
        )}

        {erro && !semSessao && (
          <div
            style={{
              marginBottom: 14,
              padding: '9px 12px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 9,
              fontSize: 12,
              color: '#b91c1c',
            }}
          >
            {erro}
          </div>
        )}

        {/* Resultado da busca aparece EM CIMA, mas nao esconde a agenda:
            quem procura não perde o dia de vista. */}
        {!semSessao && busca.trim().length > 0 && (
          <Bloco
            titulo={`Resultados para “${busca.trim()}” — ${achados.length} compromisso(s)`}
            cor={C.roxo}
            itens={achados}
            salvandoId={salvandoId}
            onFeito={(id) => marcar(id, 'CONCLUIDO')}
            onReagendar={reagendar}
            mostrarData
            vazio="Nenhum compromisso com esse nome, assunto ou data."
          />
        )}
        {!semSessao && (
          <>
            {/* KPIs clicáveis */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(168px, 1fr))',
                gap: 11,
                marginBottom: 16,
              }}
            >
              <Kpi
                rotulo="Para hoje"
                valor={String(deHoje.length)}
                cor={deHoje.length ? C.azul : C.verde}
                icone="🎯"
                ativo={diaSel === hoje}
                onClick={() => {
                  setDiaSel(hoje)
                  setVerTodos(false)
                }}
              />
              <Kpi
                rotulo="Atrasados"
                valor={String(atrasados.length)}
                cor={atrasados.length ? C.vermelho : C.verde}
                icone="⚠️"
                onClick={() => {
                  setDiaSel(null)
                  setVerTodos(false)
                  document.getElementById('bloco-atrasados')?.scrollIntoView({ behavior: 'smooth' })
                }}
              />
              <Kpi
                rotulo="Próximos 60 dias"
                valor={String(proximos60.length)}
                cor={C.roxo}
                icone="🗓️"
                ativo={verTodos}
                onClick={() => {
                  setVerTodos((v) => !v)
                  setDiaSel(null)
                }}
              />
            </div>

            {/* atrasados */}
            {atrasados.length > 0 && (
              <div id="bloco-atrasados">
                <Bloco
                  titulo={`Atrasados — ${atrasados.length} compromisso(s) de dias anteriores sem contato`}
                  cor={C.vermelho}
                  itens={atrasados}
                  salvandoId={salvandoId}
                  onFeito={(id) => marcar(id, 'CONCLUIDO')}
                  onReagendar={reagendar}
                  mostrarData
                />
              </div>
            )}

            {/* dia escolhido no mapa */}
            {diaSel && (
              <Bloco
                titulo={`${diaSel === hoje ? 'Hoje · ' : ''}${diaSemana(diaSel)} — ${doDiaEscolhido.length} compromisso(s)`}
                cor={C.azul}
                itens={doDiaEscolhido}
                salvandoId={salvandoId}
                onFeito={(id) => marcar(id, 'CONCLUIDO')}
                onReagendar={reagendar}
                vazio="Nenhum compromisso neste dia."
              />
            )}

            {/* hoje, quando nenhum dia está aberto */}
            {!diaSel && (
              <Bloco
                titulo={`Hoje · ${diaSemana(hoje)} — ${deHoje.length} contato(s) para fazer`}
                cor={C.azul}
                itens={deHoje}
                salvandoId={salvandoId}
                onFeito={(id) => marcar(id, 'CONCLUIDO')}
                onReagendar={reagendar}
                vazio="Nenhum compromisso para hoje. Abra o painel, escolha os pacientes e registre o contato com data de retorno."
              />
            )}

            {/* todos os futuros */}
            {verTodos && (
              <Bloco
                titulo={`Próximos 60 dias — ${proximos60.length} compromisso(s)`}
                cor={C.roxo}
                itens={[...proximos60].sort(
                  (a, b) =>
                    a.data.localeCompare(b.data) || (a.hora || '').localeCompare(b.hora || ''),
                )}
                salvandoId={salvandoId}
                onFeito={(id) => marcar(id, 'CONCLUIDO')}
                onReagendar={reagendar}
                mostrarData
                vazio="Nenhum compromisso nos próximos 60 dias."
              />
            )}

            {/* mapa dos próximos 60 dias */}
            <div
              style={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: 13,
                padding: '16px 18px',
                marginTop: 16,
                boxShadow: sombra,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.6,
                    color: C.cinza,
                    textTransform: 'uppercase',
                  }}
                >
                  Próximos 60 dias — clique num dia para ver os compromissos
                </div>
                {diaSel && (
                  <button onClick={() => setDiaSel(null)} style={btnMini}>
                    fechar dia
                  </button>
                )}
              </div>
              {carregando ? (
                <div style={{ fontSize: 12, color: C.cinza }}>carregando…</div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))',
                    gap: 5,
                  }}
                >
                  {dias.map((d) => {
                    const n = (mapa[d] || []).length
                    const cor =
                      n === 0 ? '#f1f5f9' : n <= 2 ? '#dbeafe' : n <= 5 ? '#bfdbfe' : '#93c5fd'
                    const sel = diaSel === d
                    return (
                      <button
                        key={d}
                        onClick={() => setDiaSel(sel ? null : d)}
                        title={n ? `${n} compromisso(s) em ${diaSemana(d)}` : diaSemana(d)}
                        style={{
                          background: cor,
                          border: sel
                            ? `2px solid ${C.roxo}`
                            : d === hoje
                              ? `2px solid ${C.azul}`
                              : '1px solid #e8edf3',
                          borderRadius: 7,
                          padding: '6px 4px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          outline: 'none',
                          boxShadow: sel ? '0 0 0 3px rgba(123,63,191,.15)' : 'none',
                        }}
                      >
                        <div style={{ fontSize: 9.5, color: C.cinza, fontWeight: 600 }}>
                          {diaSemana(d).split(',')[0]}
                        </div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: C.tinta }}>
                          {diaMes(d)}
                        </div>
                        <div
                          style={{
                            fontSize: 10.5,
                            fontWeight: 800,
                            color: n ? C.azulEsc : '#cbd5e1',
                          }}
                        >
                          {n || '·'}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}

        <div
          style={{
            marginTop: 16,
            fontSize: 11,
            color: '#94a3b8',
            textAlign: 'center',
            lineHeight: 1.6,
          }}
        >
          <div style={{ fontWeight: 700, color: C.cinza }}>
            Nuvia Odontologia · Inadimplência · Agenda de cobrança
          </div>
          <div>Quem registra o contato aparece com nome e hora em cada linha. Nada é apagado.</div>
        </div>
      </div>
    </div>
  )
}

function Bloco({
  titulo,
  cor,
  itens,
  salvandoId,
  onFeito,
  onReagendar,
  vazio,
  mostrarData,
}: {
  titulo: string
  cor: string
  itens: Compromisso[]
  salvandoId: string
  onFeito: (id: string) => void
  onReagendar: (id: string, dias: number) => void
  vazio?: string
  mostrarData?: boolean
}) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: 13,
        overflow: 'hidden',
        marginBottom: 14,
        boxShadow: sombra,
      }}
    >
      <div
        style={{
          padding: '11px 16px',
          borderBottom: '1px solid #eef2f7',
          background: '#fff',
          borderLeft: `3px solid ${cor}`,
          fontSize: 12.5,
          fontWeight: 700,
          color: C.tinta,
        }}
      >
        {titulo}
      </div>

      {itens.length === 0 ? (
        <div style={{ padding: '22px 16px', textAlign: 'center', fontSize: 12, color: C.cinza }}>
          {vazio || 'Nada aqui.'}
        </div>
      ) : (
        itens.map((i) => {
          const cn = CANAIS.find((c) => c.valor === i.canal)
          return (
            <div
              key={i.id}
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
                padding: '11px 16px',
                borderBottom: '1px solid #f4f7fa',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ minWidth: 76, fontSize: 12, fontWeight: 800, color: cor }}>
                {mostrarData ? `${diaMes(i.data)}` : i.hora || '—'}
                {mostrarData && i.hora ? ` ${i.hora}` : ''}
                {!mostrarData && !i.hora ? '—' : ''}
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 13, fontWeight: 650, color: C.tinta }}>
                  {i.paciente_nome}
                </div>
                <div style={{ fontSize: 11.5, color: C.cinza, marginTop: 2, lineHeight: 1.5 }}>
                  {cn?.icone} {i.titulo}
                  {i.detalhes ? ` — ${i.detalhes}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  onClick={() => onFeito(i.id)}
                  disabled={salvandoId === i.id}
                  style={{
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    color: '#15803d',
                    borderRadius: 7,
                    padding: '5px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  ✓ feito
                </button>
                <button
                  onClick={() => onReagendar(i.id, 3)}
                  disabled={salvandoId === i.id}
                  style={btnMini}
                >
                  +3 dias
                </button>
                <button
                  onClick={() => onReagendar(i.id, 7)}
                  disabled={salvandoId === i.id}
                  style={btnMini}
                >
                  +7 dias
                </button>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

function Kpi({
  rotulo,
  valor,
  cor,
  icone,
  onClick,
  ativo,
}: {
  rotulo: string
  valor: string
  cor: string
  icone: string
  onClick?: () => void
  ativo?: boolean
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: '#fff',
        border: ativo ? `2px solid ${cor}` : '1px solid #e2e8f0',
        borderRadius: 12,
        padding: '12px 14px',
        boxShadow: sombra,
        textAlign: 'left',
        cursor: onClick ? 'pointer' : 'default',
        fontFamily: 'inherit',
        width: '100%',
      }}
    >
      <div
        style={{
          fontSize: 10.5,
          color: C.cinza,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {icone} {rotulo}
      </div>
      <div style={{ fontSize: 21, fontWeight: 800, color: cor, marginTop: 3, letterSpacing: -0.5 }}>
        {valor}
      </div>
    </button>
  )
}

const btnMini: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #cbd5e1',
  color: C.cinza,
  borderRadius: 7,
  padding: '5px 10px',
  fontSize: 11,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontWeight: 600,
}
