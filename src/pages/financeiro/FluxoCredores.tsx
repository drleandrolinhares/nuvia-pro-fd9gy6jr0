/**
 * CREDORES VENCIDOS — dentro do NUVIA PRO.
 *
 * Era a rota /credores do sistema separado (Skip 74164). O painel
 * (`PainelCredores.tsx`) foi portado sem alterações; esta página é a casca:
 * sem login próprio e sem barra de usuário — isso é do sistema.
 *
 * A permissão é a mesma do fluxo ("Ver Fluxo de Caixa"), e dar baixa continua
 * exigindo "Dar Baixa em Contas a Pagar".
 */
import { useCallback, useEffect, useState } from 'react'
import { Loader2, ShieldAlert, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { auth, buscarDados, ErroSessao, type Usuario } from '@/fluxo/lib/authFluxo'
import type { Snapshot } from '@/fluxo/lib/tiposFluxo'
import PainelCredores from '@/fluxo/components/PainelCredores'

type Estado = 'carregando' | 'pronto' | 'erro' | 'sem-permissao'

export default function FluxoCredores() {
  const [estado, setEstado] = useState<Estado>('carregando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [dados, setDados] = useState<Snapshot | null>(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    setEstado('carregando')
    setErro('')
    const u = await auth.sessao()
    setUser(u)
    try {
      const d = await buscarDados()
      setDados(d.payload as Snapshot)
      setEstado('pronto')
    } catch (e: any) {
      const msg = e?.message || 'Falha ao carregar.'
      setErro(msg)
      setEstado(e instanceof ErroSessao ? 'erro' : /permiss/i.test(msg) ? 'sem-permissao' : 'erro')
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  if (estado === 'carregando') {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" /> carregando os credores…
      </div>
    )
  }

  if (estado === 'erro' || estado === 'sem-permissao') {
    return (
      <div className="mx-auto max-w-lg p-8">
        <Card className="p-6">
          <p className="flex items-center gap-2 text-base font-bold text-foreground">
            <ShieldAlert className="size-5 text-amber-600" />
            {estado === 'sem-permissao' ? 'Acesso não liberado' : 'Não foi possível abrir o painel'}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{erro}</p>
          <Button className="mt-4" onClick={carregar}>
            tentar de novo
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/financeiro/fluxo-caixa"
          className="flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
        >
          <ArrowLeft className="size-3.5" /> voltar ao fluxo de caixa
        </Link>
        <p className="text-xs text-muted-foreground">
          {user?.nome || user?.email}
          {user?.podeBaixar ? ' · pode dar baixa' : ' · só leitura'}
        </p>
      </div>

      <PainelCredores dados={dados!} usuario={user} onSessaoExpirada={carregar} />
    </>
  )
}
