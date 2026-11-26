/**
 * INADIMPLÊNCIA — página única dentro do NUVIA PRO.
 *
 * Substitui o sistema separado (Skip 73551): mesmo painel, mesma cobrança,
 * mesma agenda, mesmos dados — com o login e o endereço do NUVIA PRO.
 *
 * Como funciona o acesso ao dado:
 *  - o snapshot continua no backend do projeto 73551, porque as rotinas
 *    diárias (07:00 e o publicar) gravam lá e NÃO podem ser alteradas;
 *  - a rota /backend/v1/inadimplencia valida o token do Supabase e a
 *    permissão "Ver Inadimplencia", então quem entra aqui é a sessão do
 *    sistema, não um segundo login.
 *
 * A sub-tela de agenda é uma ROTA própria (/financeiro/inadimplencia/agenda)
 * para o link "Agenda de cobrança" funcionar e o botão voltar do navegador
 * respeitar o caminho, igual ao painel antigo.
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { buscarDados, ErroSessaoInad, auth, type Usuario } from '@/lib/authInadimplencia'
import Painel from '@/components/inadimplencia/Painel'
import { BotaoAtualizar } from '@/components/inadimplencia/BotaoAtualizar'

type Estado = 'carregando' | 'pronto' | 'erro' | 'sem-permissao'

export default function Inadimplencia() {
  const navigate = useNavigate()
  const [estado, setEstado] = useState<Estado>('carregando')
  const [dados, setDados] = useState<{ data: string; payload: any } | null>(null)
  const [user, setUser] = useState<Usuario | null>(null)
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    setEstado('carregando')
    setErro('')
    const u = await auth.sessao()
    setUser(u)
    try {
      const d = await buscarDados()
      setDados(d)
      setEstado('pronto')
    } catch (e: any) {
      const msg = e?.message || 'Falha ao carregar.'
      setErro(msg)
      setEstado(
        e instanceof ErroSessaoInad ? 'erro' : /permiss/i.test(msg) ? 'sem-permissao' : 'erro',
      )
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const sair = async () => {
    await auth.sair()
    navigate('/')
  }

  if (estado === 'carregando') {
    return (
      <div className="flex h-[70vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" /> carregando a inadimplência…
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
          <p className="mt-1 text-[12px] text-muted-foreground">
            {estado === 'sem-permissao'
              ? 'Peça ao administrador para marcar "Ver Inadimplência" nas suas permissões.'
              : 'Tente novamente em instantes.'}
          </p>
          <Button className="mt-4" onClick={carregar}>
            tentar de novo
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <>
      {dados && (
        <div className="mx-auto flex max-w-[1340px] justify-end px-4 pt-3">
          <BotaoAtualizar
            rota="/backend/v1/inadimplencia/atualizar"
            versao={dados.data}
            onNovo={(payload, data) => setDados({ data, payload })}
          />
        </div>
      )}
      <Painel
        dados={dados!.payload}
        user={user}
        onSair={sair}
        linkAgenda="/financeiro/inadimplencia/agenda"
      />
    </>
  )
}
