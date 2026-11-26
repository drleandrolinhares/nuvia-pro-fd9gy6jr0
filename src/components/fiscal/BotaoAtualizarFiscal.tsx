import { useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { buscarFiscal, carregarFiscal, ErroSessao } from '@/lib/fiscalDados'
import { supa } from '@/lib/fiscalAuth'
import pb from '@/lib/pocketbase/fiscal'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * "Atualizar agora" da Gestão Fiscal.
 *
 * O PocketBase não roda Python: a rota só avisa o Maestro, que roda a
 * auditoria (prefeitura + Clinicorp) e republica o snapshot. Aqui pedimos,
 * esperamos a `data` do snapshot mudar e então redistribuímos o payload nos
 * módulos da tela (`carregarFiscal`) — por isso o callback também avisa o pai
 * para forçar um novo render.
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

  async function clicar() {
    if (indo) return
    setIndo(true)
    setAviso('pedindo a coleta nas fontes…')
    try {
      // token válido (força refresh: a aba pode ter ficado pausada)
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
    <div className="flex flex-wrap items-center justify-end gap-2">
      {aviso && <span className="text-xs text-sky-200">{aviso}</span>}
      <button
        type="button"
        onClick={clicar}
        disabled={indo}
        title="Busca os dados agora na prefeitura e no Clinicorp"
        className="flex items-center gap-1.5 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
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
