import { useEffect, useState } from 'react'
import { auth, buscarDados, ErroSessao, type Usuario } from '@/execucao/lib/authExecucao'
import { carregarDados } from '@/execucao/lib/dados'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, EyeOff } from 'lucide-react'

type Estado = 'verificando' | 'anonimo' | 'carregando' | 'pronto' | 'erro'

// O painel e importado estaticamente de proposito: ele nao contem dado nenhum
// (tudo vem de carregarDados), entao nao ha nada a esconder no bundle dele.
import Painel from '@/execucao/components/Painel'
import { BotaoAtualizar } from '@/execucao/components/BotaoAtualizar'

export default function Index() {
  const [estado, setEstado] = useState<Estado>('verificando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [erro, setErro] = useState('')
  const [versao, setVersao] = useState('')

  async function carregar() {
    setEstado('carregando')
    setErro('')
    try {
      const d = await buscarDados()
      // Preenche o modulo ANTES de montar o painel: quando o JSX roda, os
      // valores ja estao la.
      carregarDados(d.payload)
      setVersao(d.data || '')
      setEstado('pronto')
    } catch (e: any) {
      // Sessao vencida volta ao login: "tentar de novo" reaproveitaria o mesmo
      // token invalido e falharia para sempre, sem caminho de volta.
      if (e instanceof ErroSessao || e?.expirada) {
        setUser(null)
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
  }, [])

  async function sair() {
    await auth.sair()
    setUser(null)
    setEstado('anonimo')
  }

  if (estado === 'verificando' || estado === 'carregando') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
          {estado === 'carregando' ? 'carregando os dados…' : 'verificando acesso…'}
        </div>
      </div>
    )
  }

  if (estado === 'anonimo') {
    return (
      <TelaLogin
        onEntrou={async () => {
          const u = await auth.sessao()
          setUser(u)
          await carregar()
        }}
      />
    )
  }

  if (estado === 'erro') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-[440px]">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Não foi possível abrir o painel</CardTitle>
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
    <>
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b bg-white px-4 py-1.5 text-xs">
        <span className="text-slate-600">
          Acesso liberado · <strong>{user?.nome || user?.email}</strong>
        </span>
        <button
          type="button"
          onClick={sair}
          className="rounded border border-slate-300 px-2 py-0.5 text-slate-600 hover:bg-slate-50"
        >
          sair
        </button>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-end px-4 pt-3">
        <BotaoAtualizar
          rota="/backend/v1/execucao/atualizar"
          versao={versao}
          onNovo={(payload, data) => {
            carregarDados(payload)
            setVersao(data)
          }}
        />
      </div>
      <Painel />
    </>
  )
}

function TelaLogin({ onEntrou }: { onEntrou: () => void }) {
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
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-lg">
            🔒
          </div>
          <CardTitle className="text-base">Execução de Tratamentos · Nuvia</CardTitle>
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
            O acesso é liberado pela permissão <strong>Ver Execução de Tratamentos</strong> no NUVIA
            PRO.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
