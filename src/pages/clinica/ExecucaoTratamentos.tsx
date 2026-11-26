/**
 * EXECUÇÃO DE TRATAMENTOS — dentro do NUVIA PRO.
 *
 * Era o sistema separado Skip 73808. O painel (`Painel.tsx`) foi portado sem
 * alterações; esta página é a casca que o sistema precisa:
 *
 *  - NÃO tem login: quem chega já passou pelo ProtectedRoute com a permissão
 *    "Ver Execucao de Tratamentos";
 *  - NÃO tem barra de usuário nem "sair": isso é do sistema (menu lateral);
 *  - o botão "Atualizar agora" respeita a TRAVA DE UMA POR DIA: se a rotina
 *    das 07:00 já rodou, o botão nasce travado mostrando quem e quando.
 *
 * O dado continua no backend do 73808, porque a rotina diária publica lá.
 */
import { useCallback, useEffect, useState } from 'react'
import { Loader2, ShieldAlert, RefreshCw, Lock, CheckCircle2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  auth,
  buscarDados,
  ErroSessao,
  tokenValido,
  type Usuario,
} from '@/execucao/lib/authExecucao'
import { carregarDados } from '@/execucao/lib/dados'
import Painel from '@/execucao/components/Painel'
import pb from '@/execucao/lib/pocketbase/client'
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

export default function ExecucaoTratamentos() {
  const [estado, setEstado] = useState<Estado>('carregando')
  const [user, setUser] = useState<Usuario | null>(null)
  const [versao, setVersao] = useState('')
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
      // Preenche o módulo ANTES de montar o painel.
      carregarDados(d.payload)
      setVersao(d.data || '')
      setEstado('pronto')
    } catch (e: any) {
      const msg = e?.message || 'Falha ao carregar.'
      setErro(msg)
      setEstado(e instanceof ErroSessao ? 'erro' : /permiss/i.test(msg) ? 'sem-permissao' : 'erro')
    }
  }, [])

  async function lerCarimbo() {
    try {
      const { data, error } = await supabase.rpc('painel_status_do_dia', { p_painel: 'execucao' })
      if (error || !data) return
      setCarimbo(data as StatusDia)
    } catch {
      /* sem rede: cai para a comparação de data do snapshot */
    }
  }

  useEffect(() => {
    carregar()
    lerCarimbo()
  }, [carregar])

  const reservadoHoje = !!carimbo?.dia && carimbo.dia === hoje && carimbo.status !== 'FALHOU'
  const snapshotHoje = !!versao && versao.slice(0, 10) === hoje
  const bloqueado = reservadoHoje || snapshotHoje

  const quando = carimbo?.iniciado_em
    ? new Date(carimbo.iniciado_em).toLocaleTimeString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        hour: '2-digit',
        minute: '2-digit',
      })
    : ''

  /**
   * Pede a coleta. A trava é do BANCO (índice único painel+dia): duas pessoas
   * clicando juntas não furam. Aqui só espelhamos o resultado na tela.
   */
  async function atualizar() {
    if (indo || bloqueado) return
    setIndo(true)
    setAviso('pedindo a coleta…')
    try {
      const tk = await tokenValido()
      const base = (pb.baseUrl || '').replace(/\/$/, '')
      const resp = await fetch(base + '/backend/v1/execucao/atualizar', {
        method: 'POST',
        headers: { 'X-Fiscal-Token': tk },
      })
      if (resp.status === 401) throw new ErroSessao('Sessão expirada.')
      if (resp.status === 403) throw new Error('sua conta não tem permissão para atualizar')
      if (resp.status === 502) throw new Error('o disparo falhou — tente de novo em instantes')
      if (!resp.ok) throw new Error('não foi possível pedir a atualização')

      await lerCarimbo()

      const limite = Date.now() + 240000
      while (Date.now() < limite) {
        await espera(5000)
        setAviso('coletando… ' + Math.round((limite - Date.now()) / 1000) + 's')
        try {
          const d = await buscarDados()
          if (d.data && d.data !== versao) {
            carregarDados(d.payload)
            setVersao(d.data)
            setEstado('pronto')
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

  if (estado === 'carregando') {
    return (
      <div className="flex h-[60vh] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" /> carregando a execução de tratamentos…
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
        <p className="text-xs text-muted-foreground">
          {user?.nome || user?.email}
          {aviso && <span className="ml-2 text-sky-700">· {aviso}</span>}
        </p>
        <div className="flex flex-col items-end gap-1">
          <Button
            variant={bloqueado ? 'outline' : 'default'}
            size="sm"
            onClick={atualizar}
            disabled={indo || bloqueado}
            title={
              bloqueado
                ? 'A atualização de hoje já foi feita — uma por dia'
                : 'Busca os dados agora no Clinicorp'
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

      <Painel />
    </>
  )
}
