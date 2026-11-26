import { useEffect, useRef, useState } from 'react'
import {
  auth,
  buscarDados,
  dispararAtualizacao,
  ErroSessao,
  type Usuario,
} from '@/fluxo/lib/authFluxo'
import type { Snapshot } from '@/fluxo/lib/tiposFluxo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LogOut, Loader2, Lock, ShieldAlert, Eye, EyeOff, RefreshCw, Check } from 'lucide-react'
import PainelFluxo from '@/fluxo/components/PainelFluxo'

type Estado = 'verificando' | 'anonimo' | 'carregando' | 'pronto' | 'erro'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function Index() {
  const [estado, setEstado] = useState<Estado>('verificando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [dados, setDados] = useState<Snapshot | null>(null)
  const [erro, setErro] = useState('')

  // atualização sob demanda
  const [atualizando, setAtualizando] = useState(false)
  const [aviso, setAviso] = useState('')
  // evita recarregar no meio de uma coleta
  const ocupado = useRef(false)

  async function carregar(silencioso = false) {
    if (!silencioso) setEstado('carregando')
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
      // numa recarga silenciosa (polling), não derruba o painel na tela
      if (silencioso) return
      setErro(e?.message || 'Falha ao carregar.')
      setEstado('erro')
    }
  }

  /**
   * "Atualizar agora": pede a coleta nas fontes e espera o snapshot novo.
   * O PocketBase só avisa o Maestro (ele não roda Python), então aqui
   * acompanhamos o `gerado_em` do snapshot até mudar.
   */
  async function atualizar() {
    if (atualizando || !user) return
    setAtualizando(true)
    setAviso('pedindo a coleta nas fontes…')
    const antes = dados?.gerado_em || ''
    try {
      await dispararAtualizacao()

      // espera até 3 minutos: a coleta fala com Clinicorp e Conta Azul
      const limite = Date.now() + 180000
      let novo: Snapshot | null = null
      while (Date.now() < limite) {
        await espera(4000)
        setAviso(`coletando… ${Math.round((limite - Date.now()) / 1000)}s`)
        try {
          const d = await buscarDados()
          const p = d.payload as Snapshot
          if (p?.gerado_em && p.gerado_em !== antes) {
            novo = p
            break
          }
        } catch {
          /* segue tentando */
        }
      }

      if (novo) {
        setDados(novo)
        setAviso('dados atualizados agora')
        setTimeout(() => setAviso(''), 6000)
      } else {
        setAviso('a coleta ainda está rodando — recarregue em instantes')
      }
    } catch (e: any) {
      setAviso(e?.message || 'não foi possível atualizar')
    } finally {
      setAtualizando(false)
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

  // Recarrega a cada 2 min: se a coleta rodou (por aqui ou pela rotina),
  // a tela acompanha sem o usuário apertar nada.
  useEffect(() => {
    if (estado !== 'pronto') return
    const t = setInterval(() => {
      if (!ocupado.current) carregar(true)
    }, 120000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado])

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
        titulo="Fluxo de Caixa · Nuvia"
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
              <Button onClick={() => carregar()}>tentar de novo</Button>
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-2 text-xs">
        <span className="text-slate-500">
          {user?.nome || user?.email}
          {user?.podeBaixar ? ' · pode dar baixa' : ' · só leitura'}
        </span>
        <div className="flex items-center gap-3">
          <a href="/credores" className="font-medium text-sky-700 hover:underline">
            credores vencidos →
          </a>
          <button
            onClick={sair}
            className="flex items-center gap-1 font-medium text-slate-500 hover:text-rose-700"
            type="button"
          >
            <LogOut className="h-3.5 w-3.5" /> sair
          </button>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <p className="text-xs text-slate-500">
          posição <strong>{dados?.posicao}</strong>
          {aviso && <span className="ml-2 text-sky-700">· {aviso}</span>}
        </p>
        <button
          type="button"
          onClick={atualizar}
          disabled={atualizando}
          title="Busca os dados agora no Clinicorp e no Conta Azul"
          className="flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {atualizando ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {atualizando ? 'atualizando…' : 'Atualizar agora'}
        </button>
      </div>

      <PainelFluxo dados={dados!} usuario={user} />
    </div>
  )
}

export function TelaLogin({ onEntrou, titulo }: { onEntrou: () => void; titulo: string }) {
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
          <CardTitle className="text-base">{titulo}</CardTitle>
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
            Acesso pela permissão <strong>Ver Fluxo de Caixa</strong>. Dar baixa exige{' '}
            <strong>Dar Baixa em Contas a Pagar</strong> — ambas no NUVIA PRO.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
