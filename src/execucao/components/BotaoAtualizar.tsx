import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { supa, buscarDados } from '@/execucao/lib/authExecucao'
import pb from '@/execucao/lib/pocketbase/client'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * "Atualizar agora": pede a coleta nas fontes e espera o snapshot novo.
 *
 * O PocketBase não roda Python — a rota só avisa o Maestro, que coleta e
 * republica. Por isso aqui acompanhamos a `data` do snapshot até mudar:
 * sem isso o usuário clicaria e não veria nada acontecer.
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

  async function clicar() {
    if (indo) return
    setIndo(true)
    setAviso('pedindo a coleta nas fontes…')
    try {
      const r0 = await supa.auth.refreshSession()
      const { data: atual } = await supa.auth.getSession()
      const tk = r0.data.session?.access_token || atual.session?.access_token || ''
      if (!tk) throw new Error('sessão expirada — entre de novo')

      const base = (pb.baseUrl || '').replace(/\/$/, '')
      const resp = await fetch(base + rota, {
        method: 'POST',
        headers: { 'X-Fiscal-Token': tk },
      })
      if (resp.status === 401) throw new Error('sessão expirada — entre de novo')
      if (resp.status === 403) throw new Error('sua conta não tem permissão para atualizar')
      if (resp.status === 502) throw new Error('o disparo falhou — tente de novo em instantes')
      if (!resp.ok) throw new Error('não foi possível pedir a atualização')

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

  return (
    <div className="flex items-center gap-2">
      {aviso && <span className="text-xs text-sky-700">{aviso}</span>}
      <button
        type="button"
        onClick={clicar}
        disabled={indo}
        title="Busca os dados agora nas fontes conectadas"
        className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
      >
        {indo ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw className="h-3.5 w-3.5" />
        )}
        {indo ? 'atualizando…' : 'Atualizar agora'}
      </button>
    </div>
  )
}
