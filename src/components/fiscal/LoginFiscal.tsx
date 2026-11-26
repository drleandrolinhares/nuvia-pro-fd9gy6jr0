import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { fiscalAuth, type FiscalUser, type FiscalPerms } from '@/lib/fiscalAuth'
import { Lock, LogOut, ShieldCheck, ShieldAlert, Eye, EyeOff } from 'lucide-react'

type Estado = 'carregando' | 'anonimo' | 'logado'

export function useFiscalAuth() {
  const [estado, setEstado] = useState<Estado>('carregando')
  const [user, setUser] = useState<FiscalUser | null>(null)
  const [perms, setPerms] = useState<FiscalPerms>({ podeDarBaixa: false, podeReverter: false })

  async function recarregar() {
    const { user } = await fiscalAuth.sessao()
    if (!user) {
      setUser(null)
      setPerms({ podeDarBaixa: false, podeReverter: false })
      setEstado('anonimo')
      return
    }
    setUser(user)
    const p = await fiscalAuth.permissoes()
    setPerms(p)
    setEstado('logado')
  }

  useEffect(() => {
    recarregar()
    const { data } = fiscalAuth.aoMudarSessao(() => {
      recarregar()
    })
    return () => data?.subscription?.unsubscribe?.()
  }, [])

  return {
    estado,
    user,
    perms,
    recarregar,
    sair: async () => {
      await fiscalAuth.sair()
      await recarregar()
    },
  }
}

export function TelaLogin({ onEntrou }: { onEntrou: () => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  // olho: mostra a senha digitada para conferir antes de entrar
  const [verSenha, setVerSenha] = useState(false)

  async function entrar() {
    setErro('')
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha do NUVIA PRO.')
      return
    }
    setIndo(true)
    try {
      await fiscalAuth.entrar(email, senha)
      onEntrou()
    } catch (e: any) {
      setErro(e?.message || 'Não foi possível entrar.')
    } finally {
      setIndo(false)
    }
  }

  return (
    <div className="flex min-h-[78vh] items-center justify-center p-4">
      <Card className="w-full max-w-[400px]">
        <CardHeader className="pb-3 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900">
            <Lock className="h-5 w-5 text-white" />
          </div>
          <CardTitle className="text-base">Gestão Fiscal Nuvia</CardTitle>
          <p className="text-xs text-muted-foreground">
            Entre com o mesmo e-mail e senha do <strong>NUVIA PRO</strong>. Não é preciso criar
            cadastro.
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
            Só quem tem a permissão <strong>Dar Baixa Fiscal</strong> no NUVIA PRO vê o botão de
            baixa. Quem não tem, consulta o painel normalmente.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function BarraUsuario({
  user,
  perms,
  onSair,
}: {
  user: FiscalUser | null
  perms: FiscalPerms
  onSair: () => void
}) {
  if (!user) return null
  const pode = perms.podeDarBaixa
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        {pode ? (
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
        ) : (
          <ShieldAlert className="h-4 w-4 text-amber-600" />
        )}
        <span className="font-medium">{user.nome || user.email}</span>
        <span className="text-muted-foreground">
          {pode ? '· pode dar baixa' : '· somente leitura'}
        </span>
      </div>
      <Button size="sm" variant="tertiary" onClick={onSair}>
        <LogOut className="mr-1 h-3.5 w-3.5" />
        sair
      </Button>
    </div>
  )
}
