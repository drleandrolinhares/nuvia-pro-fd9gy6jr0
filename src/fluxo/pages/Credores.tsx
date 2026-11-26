import { useEffect, useState } from 'react'
import { auth, buscarDados, ErroSessao, type Usuario } from '@/fluxo/lib/authFluxo'
import type { Snapshot } from '@/fluxo/lib/tiposFluxo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { LogOut, Loader2, Lock, ShieldAlert, Eye, EyeOff } from 'lucide-react'
import PainelCredores from '@/fluxo/components/PainelCredores'

type Estado = 'verificando' | 'anonimo' | 'carregando' | 'pronto' | 'erro'

export default function Credores() {
  const [estado, setEstado] = useState<Estado>('verificando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [dados, setDados] = useState<Snapshot | null>(null)
  const [erro, setErro] = useState('')

  async function carregar() {
    setEstado('carregando')
    setErro('')
    try {
      const d = await buscarDados()
      setDados(d.payload as Snapshot)
      setEstado('pronto')
    } catch (e: any) {
      if (e instanceof ErroSessao || e?.expirada) {
        setUser(null)
        setDados(null)
        setErro('')
        setEstado('anonimo')
        return
      }
      setErro(e?.message || 'Falha ao carregar.')
      setEstado('erro')
    }
  }

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const u = await auth.sessao()
      if (!vivo) return
      if (!u) {
        setEstado('anonimo')
        return
      }
      setUser(u)
      await carregar()
    })()
    const { data } = auth.aoMudar(() => {
      auth.sessao().then((u) => {
        if (!u) {
          setUser(null)
          setDados(null)
          setEstado('anonimo')
        } else {
          setUser(u)
          carregar()
        }
      })
    })
    return () => {
      vivo = false
      data?.subscription?.unsubscribe?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function sair() {
    await auth.sair()
    setUser(null)
    setDados(null)
    setEstado('anonimo')
  }

  if (estado === 'verificando' || estado === 'carregando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {estado === 'carregando' ? 'carregando os dados…' : 'verificando acesso…'}
        </div>
      </div>
    )
  }

  if (estado === 'anonimo')
    return (
      <TelaLogin
        onEntrou={async () => {
          const u = await auth.sessao()
          setUser(u)
          await carregar()
        }}
      />
    )

  if (estado === 'erro') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-[440px]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Não foi possível abrir o painel
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-slate-700">{erro}</p>
            <div className="flex gap-2">
              <Button onClick={carregar}>tentar de novo</Button>
              <Button variant="secondary" onClick={sair}>
                sair
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <BarraUsuario user={user} onSair={sair} podeBaixar={!!user?.podeBaixar} />
      <PainelCredores dados={dados!} usuario={user} onSessaoExpirada={sair} />
    </div>
  )
}

function TelaLogin({ onEntrou }: { onEntrou: () => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const [verSenha, setVerSenha] = useState(false)

  async function entrar() {
    setErro('')
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha do NUVIA PRO.')
      return
    }
    setIndo(true)
    try {
      await auth.entrar(email, senha)
      onEntrou()
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível entrar.')
    } finally {
      setIndo(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-[400px]">
        <CardHeader className="pb-3 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900">
            <Lock className="h-5 w-5 text-white" />
          </div>
          <CardTitle className="text-base">Fluxo de Caixa · Nuvia</CardTitle>
          <p className="text-xs text-muted-foreground">
            Área restrita. Entre com o mesmo e-mail e senha do <strong>NUVIA PRO</strong>.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">E-mail</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Senha</label>
            <div className="relative">
              <Input
                type={verSenha ? 'text' : 'password'}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="pr-10"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') entrar()
                }}
              />
              <button
                type="button"
                onClick={() => setVerSenha((v) => !v)}
                aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={verSenha}
                title={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 hover:text-slate-800 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {erro ? (
            <p className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">
              {erro}
            </p>
          ) : null}
          <Button className="w-full" onClick={entrar} disabled={indo}>
            {indo ? 'Entrando…' : 'Entrar'}
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            Ver exige a permissão <strong>Ver Fluxo de Caixa</strong>; dar baixa exige{' '}
            <strong>Dar Baixa em Contas a Pagar</strong> — ambas no NUVIA PRO.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function BarraUsuario({
  user,
  onSair,
  podeBaixar,
}: {
  user: Usuario | null
  onSair: () => void
  podeBaixar: boolean
}) {
  if (!user) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-2 text-xs">
      <div className="flex items-center gap-2">
        <Badge className="bg-emerald-100 text-emerald-800">acesso liberado</Badge>
        <span className="font-medium">{user.nome || user.email}</span>
        {!podeBaixar && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            só leitura
          </span>
        )}
      </div>
      <Button size="sm" variant="tertiary" onClick={onSair}>
        <LogOut className="mr-1 h-3.5 w-3.5" />
        sair
      </Button>
    </div>
  )
}
