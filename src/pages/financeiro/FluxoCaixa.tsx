/**
 * FLUXO DE CAIXA — dentro do NUVIA PRO.
 *
 * Era o sistema separado Skip 74164. O painel (`PainelFluxo.tsx`) e a tela de
 * credores foram portados sem alterações; esta página é a casca:
 *
 *  - NÃO tem login: quem chega já passou pelo ProtectedRoute com a permissão
 *    "Ver Fluxo de Caixa";
 *  - NÃO tem barra de usuário nem "sair": isso é do sistema;
 *  - "Dar baixa" continua dependendo de permissão PRÓPRIA
 *    ("Dar Baixa em Contas a Pagar") — ver não é poder pagar;
 *  - o botão "Atualizar agora" respeita a TRAVA DE UMA POR DIA.
 *
 * O dado continua no backend do 74164, porque a rotina diária publica lá.
 */
import { useCallback, useEffect, useState } from 'react'
import { Loader2, ShieldAlert, RefreshCw, Lock, CheckCircle2, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  auth,
  buscarDados,
  dispararAtualizacao,
  ErroSessao,
  type Usuario,
} from '@/fluxo/lib/authFluxo'
import type { Snapshot } from '@/fluxo/lib/tiposFluxo'
import PainelFluxo from '@/fluxo/components/PainelFluxo'
import { supabase } from '@/lib/supabase/client'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

type Estado = 'carregando' | 'pronto' | 'erro' | 'sem-permissao'
type StatusDia = {
  dia?: string
  origem?: string
  status?: string
  por_nome?: string
  por_email?: string
  iniciado_em?: string
  atualizado?: boolean
}

/** Hoje em Brasília (UTC−3): em UTC, 22h de Brasília cairia no dia seguinte. */
function hojeBrasilia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export default function FluxoCaixa() {
  const [estado, setEstado] = useState<Estado>('carregando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [dados, setDados] = useState<Snapshot | null>(null)
  const [erro, setErro] = useState('')
  const [carimbo, setCarimbo] = useState<StatusDia | null>(null)
  const [indo, setIndo] = useState(false)
  const [aviso, setAviso] = useState('')

  const hoje = hojeBrasilia()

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

  async function lerCarimbo() {
    try {
      const { data, error } = await supabase.rpc('painel_status_do_dia', { p_painel: 'fluxo' })
      if (error || !data) return
      setCarimbo(data as StatusDia)
    } catch {
      /* sem rede: cai para a comparação do gerado_em */
    }
  }

  useEffect(() => {
    carregar()
    lerCarimbo()
  }, [carregar])

  // A posição do fluxo é identificada pelo `posicao` (data) do snapshot.
  const posicaoHoje = (() => {
    const p = (dados as any)?.posicao
    if (!p) return false
    // posicao pode vir como 'AAAA-MM-DD' ou 'DD/MM/AAAA'
    if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p === hoje
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(p)) {
      const [d, m, a] = p.split('/')
      return `${a}-${m}-${d}` === hoje
    }
    return false
  })()

  const reservadoHoje = !!carimbo?.dia && carimbo.dia === hoje && carimbo.status !== 'FALHOU'
  const bloqueado = reservadoHoje || posicaoHoje

  const quando = carimbo?.iniciado_em
    ? new Date(carimbo.iniciado_em).toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  async function atualizar() {
    if (indo || bloqueado) return
    setIndo(true)
    setAviso('pedindo a coleta nas fontes…')
    const antes = (dados as any)?.gerado_em || ''
    try {
      await dispararAtualizacao()
      await lerCarimbo()

      const limite = Date.now() + 180000
      let novo: Snapshot | null = null
      while (Date.now() < limite) {
        await espera(4000)
        setAviso(`coletando… ${Math.round((limite - Date.now()) / 1000)}s`)
        try {
          const d = await buscarDados()
          const p = d.payload as Snapshot
          if ((p as any)?.gerado_em && (p as any).gerado_em !== antes) {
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
        await lerCarimbo()
      } else {
        setAviso('a coleta ainda está rodando — recarregue em instantes')
      }
    } catch (e: any) {
      setAviso(e?.message || 'não foi possível atualizar')
    } finally {
      setIndo(false)
    }
  }

  if (estado === 'carregando') {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" /> carregando o fluxo de caixa…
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
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span>
            posição <strong>{dados?.posicao || '—'}</strong>
            {aviso && <span className="ml-2 text-sky-700">· {aviso}</span>}
          </span>
          <Link
            to="/financeiro/fluxo-caixa/credores"
            className="flex items-center gap-1 font-medium text-sky-700 hover:underline"
          >
            credores vencidos <ArrowRight className="size-3" />
          </Link>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button
            variant={bloqueado ? 'outline' : 'default'}
            size="sm"
            onClick={atualizar}
            disabled={indo || bloqueado}
            title={
              bloqueado
                ? 'A atualização de hoje já foi feita — uma por dia'
                : 'Busca os dados agora no Clinicorp e no Conta Azul'
            }
            className={bloqueado ? 'border-emerald-500/40 text-emerald-700' : ''}
          >
            {indo ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : bloqueado ? (
              <Lock className="mr-1.5 size-3.5" />
            ) : (
              <RefreshCw className="mr-1.5 size-3.5" />
            )}
            {indo ? 'atualizando…' : bloqueado ? 'atualizado hoje' : 'Atualizar agora'}
          </Button>
          {bloqueado && (
            <p className="flex items-center gap-1 text-[11px] text-emerald-700">
              <CheckCircle2 className="size-3" />
              {reservadoHoje
                ? `${carimbo?.origem === 'AUTOMATICO' ? 'automático' : 'manual'}${
                    quando ? ` · ${quando}` : ''
                  }`
                : 'dados de hoje já publicados'}
              <span className="text-muted-foreground">· uma atualização por dia</span>
            </p>
          )}
        </div>
      </div>

      <PainelFluxo dados={dados!} usuario={user} />
    </>
  )
}
