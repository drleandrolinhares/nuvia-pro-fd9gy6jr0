/**
 * Painel de cobrança de UM paciente — abre na última coluna da tabela.
 *
 * Reúne as três coisas que o Leandro pediu em 11/11/2026:
 *   1. histórico de interações, com QUEM registrou (vem do login), data e hora;
 *   2. campo para agendar o próximo contato (vira compromisso na agenda);
 *   3. resolução do caso — inteiro ou por partes, como o CONTROLE do fiscal.
 */
import { useEffect, useMemo, useState } from 'react'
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
  type Resultado,
  type TipoResolucao,
} from '@/lib/cobrancaApi'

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

const brl = (n: number) =>
  'R$ ' +
  (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const campo: React.CSSProperties = {
  border: '1px solid #dbe2ea',
  borderRadius: 9,
  padding: '8px 11px',
  fontSize: 12.5,
  fontFamily: 'inherit',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
  background: '#fff',
  color: C.tinta,
}

const rotulo: React.CSSProperties = {
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  color: C.cinza,
  display: 'block',
  marginBottom: 4,
}

export type PacienteCobranca = {
  nome: string
  n: number
  total: number
  aVencer: number
}

export default function Cobranca({
  paciente,
  fechar,
  onMudou,
}: {
  paciente: PacienteCobranca
  fechar: () => void
  onMudou?: () => void
}) {
  const [interacoes, setInteracoes] = useState<Interacao[]>([])
  const [resolucoes, setResolucoes] = useState<Resolucao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  // formulário de interação
  const [canal, setCanal] = useState<Canal>('LIGACAO')
  const [resultado, setResultado] = useState<Resultado>('SEM_CONTATO')
  const [detalhes, setDetalhes] = useState('')
  const [agendar, setAgendar] = useState(true)
  const [proxData, setProxData] = useState(somaDias(hojeISO(), 3))
  const [proxHora, setProxHora] = useState('09:00')

  // resolução (controle)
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
      const r = await cobrancaApi.criarInteracao({
        paciente_nome: paciente.nome,
        canal,
        resultado,
        detalhes: detalhes.trim(),
        proximo_contato: agendar && proxData ? proxData : '',
        proximo_hora: agendar && proxHora ? proxHora : '',
      })
      setDetalhes('')
      if (r.compromisso_id) {
        setErro('')
      }
      await carregar()
      onMudou?.()
    } catch (e: any) {
      setErro(e?.message || 'não foi possível salvar')
    } finally {
      setSalvando(false)
    }
  }

  async function resolver(parcial: boolean) {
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
      // O status vem do TIPO, nao do botao. "Parcial" e so uma fatia menor do
      // mesmo fato: se o paciente pagou 30% em Pix, esses 30% estao resolvidos
      // e o resto continua na regua. Marcar como PENDENTE por ser parcial
      // esconderia dinheiro que ja entrou.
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
      onClick={(e) => e.target === e.currentTarget && fechar()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(13,27,42,.5)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '24px 16px',
        zIndex: 60,
        overflow: 'auto',
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 15,
          maxWidth: 820,
          width: '100%',
          boxShadow: '0 24px 60px rgba(13,27,42,.3)',
          overflow: 'hidden',
        }}
      >
        {/* cabeçalho */}
        <div
          style={{
            padding: '17px 20px 14px',
            borderBottom: '1px solid #eef2f7',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 14,
            alignItems: 'flex-start',
          }}
        >
          <div>
            <h3 style={{ margin: '0 0 5px', fontSize: 16.5, letterSpacing: -0.3 }}>
              {paciente.nome}
            </h3>
            <div style={{ fontSize: 11.5, color: C.cinza }}>
              {paciente.n} boletos vencidos · {brl(paciente.total)} em atraso
              {paciente.aVencer > 0 ? ` · ${paciente.aVencer} a vencer` : ' · todos vencidos'}
            </div>
          </div>
          <button
            onClick={fechar}
            aria-label="Fechar"
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: 9,
              width: 32,
              height: 32,
              cursor: 'pointer',
              fontSize: 17,
              color: '#475569',
              lineHeight: 1,
              flex: '0 0 auto',
            }}
          >
            ×
          </button>
        </div>

        {/* barra de progresso do caso */}
        <div
          style={{ padding: '13px 20px', background: '#f8fafc', borderBottom: '1px solid #eef2f7' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11.5,
              marginBottom: 6,
            }}
          >
            <span style={{ fontWeight: 700, color: C.tinta }}>
              {brl(resumo.resolvido)} resolvido de {brl(paciente.total)}
            </span>
            <span style={{ color: falta > 0 ? C.vermelho : C.verde, fontWeight: 700 }}>
              {falta > 0 ? `falta ${brl(falta)}` : '✓ caso fechado'}
            </span>
          </div>
          <div style={{ height: 8, background: '#e6ecf3', borderRadius: 5, overflow: 'hidden' }}>
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: pct >= 100 ? C.verde : C.azul,
                transition: 'width .3s',
              }}
            />
          </div>
          {resumo.pendente > 0 && (
            <div style={{ fontSize: 11, color: C.ambar, marginTop: 5 }}>
              {brl(resumo.pendente)} ainda pendente de confirmação
            </div>
          )}
        </div>

        {erro && (
          <div
            style={{
              margin: '12px 20px 0',
              padding: '8px 11px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: 8,
              fontSize: 11.5,
              color: '#b91c1c',
            }}
          >
            {erro}
          </div>
        )}

        <div style={{ padding: '16px 20px 20px' }}>
          {/* histórico */}
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: 0.6,
              color: C.cinza,
              textTransform: 'uppercase',
              marginBottom: 9,
            }}
          >
            Interações de cobrança ({interacoes.length})
          </div>

          {carregando ? (
            <div style={{ fontSize: 12, color: C.cinza, padding: '10px 0' }}>carregando…</div>
          ) : interacoes.length === 0 ? (
            <div
              style={{
                fontSize: 12,
                color: C.cinza,
                background: '#f8fafc',
                border: '1px dashed #dbe2ea',
                borderRadius: 9,
                padding: 13,
                textAlign: 'center',
              }}
            >
              Nenhum contato registrado ainda. O primeiro fica salvo com seu nome e a hora.
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxHeight: 240,
                overflow: 'auto',
                marginBottom: 16,
              }}
            >
              {interacoes.map((i) => {
                const res = RESULTADOS.find((r) => r.valor === i.resultado)
                const cn = CANAIS.find((c) => c.valor === i.canal)
                return (
                  <div
                    key={i.id}
                    style={{
                      border: '1px solid #eef2f7',
                      borderLeft: `3px solid ${res?.cor || C.cinza}`,
                      borderRadius: 8,
                      padding: '9px 12px',
                      background: '#fff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                        alignItems: 'center',
                        fontSize: 11.5,
                      }}
                    >
                      <span style={{ fontWeight: 700, color: C.tinta }}>
                        {cn?.icone} {res?.rotulo || i.resultado}
                      </span>
                      <span style={{ color: C.cinza }}>·</span>
                      <span style={{ color: C.cinza }}>{dataHora(i.created)}</span>
                      <span style={{ color: C.cinza }}>·</span>
                      <span style={{ color: C.azulEsc, fontWeight: 600 }}>
                        {i.autor_nome || i.autor_email}
                      </span>
                      {i.proximo_contato && (
                        <span
                          style={{
                            marginLeft: 'auto',
                            background: '#eef6ff',
                            color: C.azul,
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 10.5,
                            fontWeight: 700,
                          }}
                        >
                          reagendar {diaMes(i.proximo_contato)}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#334155',
                        marginTop: 4,
                        lineHeight: 1.5,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {i.detalhes}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* resoluções */}
          {resolucoes.filter((r) => r.status !== 'REVERTIDA').length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: 0.6,
                  color: C.cinza,
                  textTransform: 'uppercase',
                  marginBottom: 8,
                }}
              >
                Resoluções
              </div>
              {resolucoes
                .filter((r) => r.status !== 'REVERTIDA')
                .map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '7px 11px',
                      border: '1px solid #eef2f7',
                      borderRadius: 8,
                      marginBottom: 6,
                      fontSize: 11.5,
                      background: r.status === 'RESOLVIDA' ? '#f0fdf4' : '#fffbeb',
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 700,
                        color: r.status === 'RESOLVIDA' ? C.verde : C.ambar,
                      }}
                    >
                      {brl(r.valor)}
                    </span>
                    <span style={{ color: C.cinza }}>
                      {TIPOS_RESOLUCAO.find((t) => t.valor === r.tipo)?.rotulo || r.tipo}
                    </span>
                    <span style={{ color: '#334155', flex: 1, minWidth: 120 }}>{r.descricao}</span>
                    <span style={{ color: C.cinza, fontSize: 10.5 }}>{r.autor_nome}</span>
                    <button
                      onClick={() => reverter(r.id)}
                      disabled={salvando}
                      style={{
                        border: '1px solid #e2e8f0',
                        background: '#fff',
                        borderRadius: 6,
                        padding: '3px 8px',
                        fontSize: 10.5,
                        cursor: 'pointer',
                        color: C.cinza,
                      }}
                    >
                      reverter
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* formulário de interação */}
          <div style={{ borderTop: '1px solid #eef2f7', paddingTop: 14 }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: 0.6,
                color: C.cinza,
                textTransform: 'uppercase',
                marginBottom: 9,
              }}
            >
              Registrar contato
            </div>

            <div
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}
            >
              <div>
                <label style={rotulo}>Canal</label>
                <select
                  value={canal}
                  onChange={(e) => setCanal(e.target.value as Canal)}
                  style={campo}
                >
                  {CANAIS.map((c) => (
                    <option key={c.valor} value={c.valor}>
                      {c.icone} {c.rotulo}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={rotulo}>Resultado</label>
                <select
                  value={resultado}
                  onChange={(e) => setResultado(e.target.value as Resultado)}
                  style={campo}
                >
                  {RESULTADOS.map((r) => (
                    <option key={r.valor} value={r.valor}>
                      {r.rotulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label style={rotulo}>O que ficou combinado</label>
            <textarea
              value={detalhes}
              onChange={(e) => setDetalhes(e.target.value)}
              placeholder="Ex.: não atendeu as 3 ligações. Mensagem no WhatsApp entregue. Vai falar com o filho e retorna."
              rows={3}
              style={{ ...campo, resize: 'vertical', lineHeight: 1.5 }}
            />

            <div
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                flexWrap: 'wrap',
                margin: '11px 0 13px',
                background: '#f8fafc',
                border: '1px solid #eef2f7',
                borderRadius: 9,
                padding: '9px 12px',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: 12,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                <input
                  type="checkbox"
                  checked={agendar}
                  onChange={(e) => setAgendar(e.target.checked)}
                  style={{ width: 15, height: 15, cursor: 'pointer' }}
                />
                Agendar próximo contato
              </label>
              {agendar && (
                <>
                  <input
                    type="date"
                    value={proxData}
                    onChange={(e) => setProxData(e.target.value)}
                    style={{ ...campo, width: 150 }}
                  />
                  <input
                    type="time"
                    value={proxHora}
                    onChange={(e) => setProxHora(e.target.value)}
                    style={{ ...campo, width: 100 }}
                  />
                  <span style={{ fontSize: 11, color: C.cinza }}>aparece na agenda do dia</span>
                </>
              )}
            </div>

            {!modoResolucao ? (
              <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                <button
                  onClick={registrar}
                  disabled={salvando}
                  style={{
                    background: C.azul,
                    color: '#fff',
                    border: 'none',
                    borderRadius: 9,
                    padding: '10px 18px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: salvando ? 'default' : 'pointer',
                    opacity: salvando ? 0.6 : 1,
                    fontFamily: 'inherit',
                  }}
                >
                  {salvando ? 'salvando…' : 'Salvar interação'}
                </button>
                <button
                  onClick={() => {
                    setModoResolucao(true)
                    setValorRes(falta > 0 ? falta.toFixed(2) : '')
                  }}
                  style={{
                    background: '#fff',
                    color: C.verde,
                    border: `1px solid ${C.verde}`,
                    borderRadius: 9,
                    padding: '10px 18px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  ✓ Resolver caso
                </button>
              </div>
            ) : (
              <div
                style={{
                  background: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: 11,
                  padding: 13,
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#166534', marginBottom: 9 }}>
                  Resolver{' '}
                  {resumo.resolvido > 0 ? '(nada é apagado: reverter devolve o caso)' : 'o caso'}
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.6fr 1fr',
                    gap: 10,
                    marginBottom: 9,
                  }}
                >
                  <div>
                    <label style={rotulo}>Como resolve</label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as TipoResolucao)}
                      style={campo}
                    >
                      {TIPOS_RESOLUCAO.map((t) => (
                        <option key={t.valor} value={t.valor}>
                          {t.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={rotulo}>Valor (R$)</label>
                    <input
                      value={valorRes}
                      onChange={(e) => setValorRes(e.target.value)}
                      inputMode="decimal"
                      placeholder="0,00"
                      style={campo}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 9 }}>
                  <button
                    type="button"
                    onClick={() => setValorRes(String(paciente.total.toFixed(2)))}
                    style={{ ...miniBotao, borderColor: C.verde, color: C.verde }}
                  >
                    valor todo · {brl(paciente.total)}
                  </button>
                  {falta > 0 && falta !== paciente.total && (
                    <button
                      type="button"
                      onClick={() => setValorRes(String(falta.toFixed(2)))}
                      style={{ ...miniBotao, borderColor: C.azul, color: C.azul }}
                    >
                      o que falta · {brl(falta)}
                    </button>
                  )}
                </div>
                <label style={rotulo}>Justificativa</label>
                <input
                  value={descRes}
                  onChange={(e) => setDescRes(e.target.value)}
                  placeholder="Ex.: pagou via Pix em 11/11, comprovante 4471"
                  style={campo}
                />
                <div style={{ display: 'flex', gap: 8, marginTop: 11, flexWrap: 'wrap' }}>
                  <button
                    onClick={() => resolver(false)}
                    disabled={salvando}
                    style={{
                      background: C.verde,
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '9px 16px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    caso fechado
                  </button>
                  <button
                    onClick={() => resolver(true)}
                    disabled={salvando}
                    style={{
                      background: '#fff',
                      color: C.ambar,
                      border: `1px solid ${C.ambar}`,
                      borderRadius: 8,
                      padding: '9px 16px',
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    + parcial
                  </button>
                  <button
                    onClick={() => {
                      setModoResolucao(false)
                      setErro('')
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: C.cinza,
                      fontSize: 12,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const miniBotao: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #cbd5e1',
  borderRadius: 7,
  padding: '5px 10px',
  fontSize: 11,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontWeight: 600,
}
