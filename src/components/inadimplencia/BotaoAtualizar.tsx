import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, Lock, RefreshCw } from 'lucide-react'
import { supa, buscarDados } from '@/lib/authInadimplencia'
import pb from '@/lib/pocketbase/client'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Carimbo = {
  dia: string
  atualizado: boolean
  por?: string
  email?: string
  quando?: string
  status?: string
}

/**
 * "Atualizar agora": pede a coleta nas fontes e espera o snapshot novo.
 *
 * TRAVA DE UMA POR DIA (Leandro, 26/11/2026): a coleta le todos os sistemas
 * conectados e consome creditos. O backend reserva o dia no primeiro clique e
 * recusa os seguintes com 409; aqui mostramos o carimbo de quem atualizou,
 * com data e hora, e o botao nasce bloqueado quando o dia ja foi usado.
 *
 * A trava real e do banco (indice unico painel+dia), nao desta tela: duas
 * pessoas clicando ao mesmo tempo nao conseguem furar.
 */
export function BotaoAtualizar({
  rota,
  versao,
  onNovo,
}: {
  rota: string
  versao: string
  onNovo: (payload: any, data: string) => void
}) {
  const [indo, setIndo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [carimbo, setCarimbo] = useState<Carimbo | null>(null)

  const base = (pb.baseUrl || '').replace(/\/$/, '')

  /** Consulta se o dia ja foi usado — sem exigir login, para o carimbo aparecer. */
  async function lerCarimbo() {
    try {
      const r = await fetch(base + '/backend/v1/inadimplencia/atualizacao-do-dia')
      if (!r.ok) return
      setCarimbo(await r.json())
    } catch {
      /* sem rede: segue sem carimbo */
    }
  }

  useEffect(() => {
    lerCarimbo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bloqueado = !!carimbo?.atualizado

  async function clicar() {
    if (indo || bloqueado) return
    setIndo(true)
    setAviso('pedindo a coleta nas fontes…')
    try {
      // token válido (força refresh: a aba pode ter ficado pausada)
      const r0 = await supa.auth.refreshSession()
      const { data: atual } = await supa.auth.getSession()
      const tk = r0.data.session?.access_token || atual.session?.access_token || ''
      if (!tk) throw new Error('sessão expirada — entre de novo')

      const resp = await fetch(base + rota, {
        method: 'POST',
        headers: { 'X-Fiscal-Token': tk },
      })

      // 409 = o dia ja foi usado (por esta pessoa ou por outra)
      if (resp.status === 409) {
        let msg = 'A atualização de hoje já foi feita.'
        try {
          const j = await resp.json()
          if (j.mensagem) msg = j.mensagem
        } catch {
          /* corpo não-JSON */
        }
        setAviso(msg)
        await lerCarimbo()
        return
      }

      if (resp.status === 401) throw new Error('sessão expirada — entre de novo')
      if (resp.status === 403) throw new Error('sua conta não tem permissão para atualizar')
      if (resp.status === 502) throw new Error('o disparo falhou — tente de novo em instantes')
      if (!resp.ok) throw new Error('não foi possível pedir a atualização')

      await lerCarimbo()

      // espera até 3 min: a coleta fala com Clinicorp e Conta Azul
      const limite = Date.now() + 180000
      while (Date.now() < limite) {
        await espera(4000)
        setAviso('coletando… ' + Math.round((limite - Date.now()) / 1000) + 's')
        try {
          const d = await buscarDados()
          if (d.data && d.data !== versao) {
            onNovo(d.payload, d.data)
            setAviso('dados atualizados agora')
            setTimeout(() => setAviso(''), 6000)
            await lerCarimbo()
            return
          }
        } catch {
          /* segue tentando */
        }
      }
      setAviso('a coleta continua rodando — recarregue em instantes')
    } catch (e: any) {
      setAviso(e?.message || 'não foi possível atualizar')
    } finally {
      setIndo(false)
    }
  }

  // data e hora do carimbo em formato brasileiro
  const quando = carimbo?.quando
    ? carimbo.quando.slice(0, 10).split('-').reverse().join('/') +
      ' às ' +
      carimbo.quando.slice(11, 16)
    : ''

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {aviso && !bloqueado && <span className="text-xs text-sky-700">{aviso}</span>}
        <button
          type="button"
          onClick={clicar}
          disabled={indo || bloqueado}
          title={
            bloqueado
              ? 'A atualização de hoje já foi feita — cada coleta consome créditos'
              : 'Busca os dados agora nas fontes conectadas'
          }
          className={`flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold ${
            bloqueado
              ? 'cursor-not-allowed border-emerald-300 bg-emerald-50 text-emerald-800'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-60'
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
        <p className="flex items-center gap-1 text-[11px] text-emerald-800">
          <CheckCircle2 className="h-3 w-3" />
          {carimbo?.por || carimbo?.email || 'alguém'}
          {quando ? ` · ${quando}` : ''}
          <span className="text-muted-foreground">· uma atualização por dia</span>
        </p>
      )}
    </div>
  )
}
