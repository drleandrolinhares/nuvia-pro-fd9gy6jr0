import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Lock, RefreshCw } from 'lucide-react'
import { buscarFiscal, carregarFiscal, ErroSessao } from '@/lib/fiscalDados'
import { supa } from '@/lib/fiscalAuth'
import pb from '@/lib/pocketbase/fiscal'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Data de HOJE no fuso de Brasília, em AAAA-MM-DD.
 *
 * Tem de ser Brasília (UTC−3), nunca UTC: às 22h de Brasília o UTC já virou o
 * dia seguinte e a trava liberaria uma segunda coleta no mesmo dia.
 */
function hojeBrasilia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

type StatusDia = {
  dia?: string
  origem?: 'AUTOMATICO' | 'MANUAL'
  status?: 'EM_ANDAMENTO' | 'OK' | 'FALHOU'
  por_nome?: string
  por_email?: string
  iniciado_em?: string
  concluido_em?: string
  atualizado?: boolean
}

/**
 * "Atualizar agora" da Gestão Fiscal.
 *
 * TRAVA DE UMA ATUALIZAÇÃO POR DIA (Leandro, 26/11/2026):
 * "se o sistema fez automático, já deixa registrado e não faz mais manual; se
 * não fez, permite manual".
 *
 * A regra é decidida por DUAS fontes, nesta ordem:
 *  1. `fiscal_status_do_dia()` — a reserva do dia no banco (quem, quando,
 *     automático ou manual). É a fonte da verdade: existe índice único por dia,
 *     então duas pessoas clicando juntas não furam a trava.
 *  2. a `data` do próprio snapshot: se já é a data de hoje, a coleta de hoje
 *     aconteceu (foi a rotina das 07:15 ou um clique anterior) e o botão nasce
 *     travado mesmo que a reserva não tenha sido gravada.
 *
 * Dia marcado como FALHOU **não** consome a trava: aí o manual é liberado,
 * porque o automático não entregou o dado.
 */
export function BotaoAtualizarFiscal({
  versao,
  onNovo,
  onSessaoExpirada,
}: {
  versao: string
  onNovo: (data: string) => void
  onSessaoExpirada: () => void
}) {
  const [indo, setIndo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [carimbo, setCarimbo] = useState<StatusDia | null>(null)

  const hoje = hojeBrasilia()

  /** Lê a reserva do dia. Sem sessão válida, simplesmente não trava por aqui. */
  async function lerCarimbo() {
    try {
      const { data, error } = await supa.rpc('fiscal_status_do_dia')
      if (error || !data) return
      setCarimbo(data as StatusDia)
    } catch {
      /* sem rede: a trava cai para a comparacao de data do snapshot */
    }
  }

  useEffect(() => {
    lerCarimbo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 1) reserva do dia que NÃO falhou   OU   2) snapshot já é de hoje
  const reservadoHoje = !!carimbo?.dia && carimbo.dia === hoje && carimbo.status !== 'FALHOU'
  const snapshotHoje = !!versao && versao.slice(0, 10) === hoje
  const bloqueado = reservadoHoje || snapshotHoje

  const origem = carimbo?.origem === 'AUTOMATICO' ? 'automático' : 'manual'
  const quem = carimbo?.por_nome || carimbo?.por_email || ''
  const quando = carimbo?.iniciado_em
    ? new Date(carimbo.iniciado_em).toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  async function clicar() {
    if (indo || bloqueado) return
    setIndo(true)
    setAviso('pedindo a coleta nas fontes…')
    try {
      const r0 = await supa.auth.refreshSession()
      const { data: atual } = await supa.auth.getSession()
      const tk = r0.data.session?.access_token || atual.session?.access_token || ''
      if (!tk) throw new ErroSessao('Sessão expirada. Entre novamente.')

      const base = (pb.baseUrl || '').replace(/\/$/, '')
      const resp = await fetch(base + '/backend/v1/fiscal/atualizar', {
        method: 'POST',
        headers: { 'X-Fiscal-Token': tk },
      })
      if (resp.status === 401) throw new ErroSessao('Sessão expirada. Entre novamente.')
      if (resp.status === 403) throw new Error('sua conta não tem permissão para atualizar')
      if (resp.status === 502) throw new Error('o disparo falhou — tente de novo em instantes')
      if (!resp.ok) throw new Error('não foi possível pedir a atualização')

      // espera até 4 min: a auditoria lê prefeitura e Clinicorp
      const limite = Date.now() + 240000
      while (Date.now() < limite) {
        await espera(5000)
        setAviso('coletando… ' + Math.round((limite - Date.now()) / 1000) + 's')
        try {
          const d = await buscarFiscal()
          if (d.data && d.data !== versao) {
            carregarFiscal(d.payload)
            onNovo(d.data)
            setAviso('dados atualizados agora')
            setTimeout(() => setAviso(''), 6000)
            await lerCarimbo()
            return
          }
        } catch (e: any) {
          if (e instanceof ErroSessao || e?.expirada) {
            onSessaoExpirada()
            return
          }
          /* segue tentando */
        }
      }
      setAviso('a coleta continua rodando — recarregue em instantes')
    } catch (e: any) {
      if (e instanceof ErroSessao || e?.expirada) {
        onSessaoExpirada()
        return
      }
      setAviso(e?.message || 'não foi possível atualizar')
    } finally {
      setIndo(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {aviso && !bloqueado && <span className="text-xs text-sky-200">{aviso}</span>}
        <button
          type="button"
          onClick={clicar}
          disabled={indo || bloqueado}
          title={
            bloqueado
              ? 'A atualização de hoje já foi feita — uma por dia'
              : 'Busca os dados agora na prefeitura e no Clinicorp'
          }
          className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold ${
            bloqueado
              ? 'cursor-not-allowed border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-600 bg-slate-800 text-white hover:bg-slate-700 disabled:opacity-60'
          }`}
        >
          {indo ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : bloqueado ? (
            <Lock className="h-3.5 w-3.5" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {indo ? 'atualizando…' : bloqueado ? 'atualizado hoje' : 'Atualizar agora'}
        </button>
      </div>

      {bloqueado && (
        <p className="flex flex-wrap items-center gap-1 text-[11px] text-emerald-300">
          <CheckCircle2 className="h-3 w-3" />
          {reservadoHoje
            ? `atualização ${origem}${quem ? ` · ${quem}` : ''}${quando ? ` · ${quando}` : ''}`
            : 'dados de hoje já publicados'}
          <span className="text-slate-400">· uma atualização por dia</span>
        </p>
      )}
    </div>
  )
}
