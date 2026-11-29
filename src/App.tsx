import { useState, useEffect, Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { supabase } from '@/lib/supabase/client'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { CacheProvider } from '@/hooks/use-cache'
import { GlobalNormasPopup } from '@/components/normas/global-normas-popup'
import { SacNotificationPopup } from '@/components/sac/sac-notification-popup'
import Layout from './components/Layout'

import { Loader2, Lock, Shield } from 'lucide-react'
import { navData } from './components/app-sidebar'

// ─── Carregamento sob demanda ─────────────────────────────────────────────
// Cada tela vira um chunk próprio: abrir o sistema baixa só o que a rota
// precisa. Antes, as 41 telas entravam no bundle inicial (3,5 MB), e por
// isso toda página demorava a abrir (medido em 26/11/2026).
const carregar = (fn: () => Promise<any>) => lazy(fn)
const DocumentViewer = carregar(() => import('./pages/DocumentViewer'))
const Index = carregar(() => import('./pages/Index'))
const Estoque = carregar(() => import('./pages/Estoque'))
const Configuracoes = carregar(() => import('./pages/Configuracoes'))
const Usuarios = carregar(() => import('./pages/Usuarios'))
const Inadimplencia = carregar(() => import('./pages/financeiro/Inadimplencia'))
const InadimplenciaAgenda = carregar(() => import('./pages/financeiro/InadimplenciaAgenda'))
const Fornecedores = carregar(() => import('./pages/Fornecedores'))
const Perfil = carregar(() => import('./pages/Perfil'))
const CadastrosBasicos = carregar(() => import('./pages/admin/CadastrosBasicos'))
const RegistroUsuarios = carregar(() => import('./pages/admin/RegistroUsuarios'))
const DescontosPorPrazo = carregar(() => import('./pages/configuracoes/DescontosPorPrazo'))
const ConfiguracaoRotinas = carregar(() => import('./pages/configuracoes/ConfiguracaoRotinas'))
const EntradaEFaixas = carregar(() => import('./pages/configuracoes/EntradaEFaixas'))
const Placeholder = carregar(() => import('./pages/Placeholder'))
const Comunicados = carregar(() => import('./pages/operacional/Comunicados'))
const SAC = carregar(() => import('./pages/operacional/SAC'))
const Pedidos = carregar(() => import('./pages/operacional/pedidos/Pedidos'))
const RotinaDiaria = carregar(() => import('./pages/operacional/RotinaDiaria'))
const FET = carregar(() => import('./pages/operacional/FET'))
const ProAgenda = carregar(() => import('./pages/operacional/ProAgenda'))
const Roteiros = carregar(() => import('./pages/diretrizes/Roteiros'))
const Performance = carregar(() => import('./pages/operacional/Performance'))
const Parceiros = carregar(() => import('./pages/operacional/Parceiros'))
const Laboratorios = carregar(() => import('./pages/operacional/Laboratorios'))
const Invisalign = carregar(() => import('./pages/operacional/Invisalign'))
const Onboarding = carregar(() => import('./pages/intranet/Onboarding'))
const Treinamentos = carregar(() => import('./pages/intranet/Treinamentos'))
const Negociacao = carregar(() => import('./pages/comercial/Negociacao'))
const Vendas = carregar(() => import('./pages/comercial/Vendas'))
const CrcPerformance = carregar(() => import('./pages/comercial/CrcPerformance'))
const SalaDeControle = carregar(() => import('./pages/comercial/SalaDeControle'))
const FunilVendas = carregar(() => import('./pages/comercial/FunilVendas'))
const Pacientes = carregar(() => import('./pages/comercial/Pacientes'))
const ControleComissoes = carregar(() => import('./pages/comercial/ControleComissoes'))
const Precificacao = carregar(() => import('./pages/administrativo/Precificacao'))
const Manutencoes = carregar(() => import('./pages/administrativo/Manutencoes'))
const ControlePonto = carregar(() => import('./pages/administrativo/ControlePonto'))
const GestaoFiscal = carregar(() => import('./pages/financeiro/GestaoFiscal'))
const FiscalNfse = carregar(() => import('./pages/financeiro/FiscalNfse'))
const NotFound = carregar(() => import('./pages/NotFound'))
const Login = carregar(() => import('./pages/Login'))
const RecuperarSenha = carregar(() => import('./pages/RecuperarSenha'))
const RedefinirSenha = carregar(() => import('./pages/RedefinirSenha'))
const RecadastrarSenha = carregar(() => import('./pages/RecadastrarSenha'))
const Chat = carregar(() => import('./pages/Chat'))
const SmartLock = carregar(() => import('./pages/configuracoes/SmartLock'))
const ControleAcesso = carregar(() => import('./pages/configuracoes/ControleAcesso'))
const FluxoCaixa = carregar(() => import('./pages/financeiro/FluxoCaixa'))
const FluxoCredores = carregar(() => import('./pages/financeiro/FluxoCredores'))
const ExecucaoTratamentos = carregar(() => import('./pages/clinica/ExecucaoTratamentos'))

const getFirstAvailableRoute = (hasPermission: (p: string | string[]) => boolean) => {
  for (const group of navData) {
    if (group.isDirectLink) {
      if (!group.permission || hasPermission(group.permission)) {
        return group.url
      }
    } else if (group.items) {
      for (const item of group.items) {
        if (!item.permission || hasPermission(item.permission)) {
          return item.url
        }
      }
    }
  }
  return '/perfil'
}

const AccessDeniedMessage = ({ message }: { message: string }) => {
  const { signOut } = useAuth()
  return (
    <div className="app-canvas flex min-h-dvh flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-destructive/20 bg-card p-6 text-center shadow-card">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
          <Lock className="size-6" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Acesso bloqueado</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
        <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground/80">
          Caso precise acessar o sistema fora do seu horário, entre em contato com um administrador.
        </p>
        <button
          onClick={() => signOut()}
          className="mt-5 h-10 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2"
        >
          Sair do sistema
        </button>
      </div>
    </div>
  )
}

const AccessGuard = ({ children }: { children: React.ReactNode }) => {
  const { profile, acessoConfig, loading, user, isAdmin, isGerenteAdministrativo } = useAuth()
  const location = useLocation()
  const [checking, setChecking] = useState(true)
  const [blockReason, setBlockReason] = useState<string | null>(null)

  useEffect(() => {
    if (loading || !user) return

    if (isAdmin || isGerenteAdministrativo) {
      setChecking(false)
      return
    }

    const timeoutId = setTimeout(() => {
      console.warn('[AccessGuard] Absence check timeout — allowing access')
      setChecking(false)
    }, 5000)

    const checkAbsences = async () => {
      try {
        const now = new Date()
        const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
          .toISOString()
          .split('T')[0]

        const { data: absences } = await supabase
          .from('ausencias')
          .select('*')
          .or(`data.gte.${today},recorrencia.in.(semanal,mensal)`)

        if (absences && absences.length > 0) {
          const appliesToDate = (absence: any, dateStr: string, dateObj: Date) => {
            if (absence.recorrencia === 'nenhuma' || !absence.recorrencia) {
              return absence.data === dateStr
            }
            if (absence.data > dateStr) return false
            if (absence.data_fim && absence.data_fim < dateStr) return false

            if (absence.recorrencia === 'semanal') {
              const dayOfWeek = dateObj.getDay()
              return (
                absence.dias_semana &&
                Array.isArray(absence.dias_semana) &&
                absence.dias_semana.includes(dayOfWeek)
              )
            }
            if (absence.recorrencia === 'mensal') {
              return absence.dia_mes === dateObj.getDate()
            }
            return false
          }

          const nowObj = new Date()
          const todayAbsences = absences.filter((a) => appliesToDate(a, today, nowObj))
          const fullDayGlobal = todayAbsences.find((a) => !a.usuario_id && !a.hora_inicio)
          const fullDayUser = todayAbsences.find((a) => a.usuario_id === user.id && !a.hora_inicio)

          if (fullDayGlobal) {
            setBlockReason(`Sistema em recesso/feriado: ${fullDayGlobal.descricao}`)
            return
          }

          if (fullDayUser) {
            setBlockReason(
              `Acesso restrito: Você está de ${fullDayUser.tipo} (${fullDayUser.descricao})`,
            )
            return
          }
        }
        setBlockReason(null)
      } catch (error) {
        console.error('Error checking absences', error)
        setBlockReason(null)
      } finally {
        clearTimeout(timeoutId)
        setChecking(false)
      }
    }

    checkAbsences()

    return () => clearTimeout(timeoutId)
  }, [loading, user, profile, isAdmin, isGerenteAdministrativo])

  if (loading || checking) {
    return (
      <div className="flex min-h-[50vh] flex-1 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary/70" />
      </div>
    )
  }

  if (!isAdmin && !isGerenteAdministrativo && blockReason) {
    return <AccessDeniedMessage message={blockReason} />
  }

  if (!isAdmin && !isGerenteAdministrativo && acessoConfig) {
    const now = new Date()
    const day = now.getDay()
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`

    let inicio = ''
    let fim = ''

    switch (day) {
      case 0:
        inicio = acessoConfig.dom_inicio
        fim = acessoConfig.dom_fim
        break
      case 1:
        inicio = acessoConfig.seg_inicio
        fim = acessoConfig.seg_fim
        break
      case 2:
        inicio = acessoConfig.ter_inicio
        fim = acessoConfig.ter_fim
        break
      case 3:
        inicio = acessoConfig.qua_inicio
        fim = acessoConfig.qua_fim
        break
      case 4:
        inicio = acessoConfig.qui_inicio
        fim = acessoConfig.qui_fim
        break
      case 5:
        inicio = acessoConfig.sex_inicio
        fim = acessoConfig.sex_fim
        break
      case 6:
        inicio = acessoConfig.sab_inicio
        fim = acessoConfig.sab_fim
        break
    }

    if (inicio && fim) {
      inicio = inicio.substring(0, 5)
      fim = fim.substring(0, 5)

      if (currentTimeStr < inicio || currentTimeStr > fim) {
        return (
          <AccessDeniedMessage
            message={`O acesso ao sistema hoje é permitido apenas das ${inicio} às ${fim}.`}
          />
        )
      }
    }

    if (day === 6 && !location.pathname.startsWith('/intranet/performance')) {
      return <Navigate to="/intranet/performance" replace />
    }
  }

  return <>{children}</>
}

const PermissionDeniedMessage = () => {
  return (
    <div className="flex h-full min-h-[70vh] flex-1 flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card p-8 text-center shadow-card">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
          <Shield className="size-7" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Acesso restrito</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Sua conta não possui permissão para acessar este módulo.
        </p>
        <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground/80">
          Esta é uma área protegida. Solicite acesso a um administrador caso precise utilizar esta
          funcionalidade.
        </p>
      </div>
    </div>
  )
}

const ProtectedRoute = ({
  allowedPermissions,
  children,
  openToAll,
}: {
  allowedPermissions?: string[]
  children: React.ReactNode
  openToAll?: boolean
}) => {
  const { loading, hasPermission, profile, isAdmin, permissionsLoaded } = useAuth()
  const location = useLocation()
  const [loadingTimeout, setLoadingTimeout] = useState(false)

  useEffect(() => {
    if (!loading) {
      setLoadingTimeout(false)
      return
    }
    const timer = setTimeout(() => {
      console.warn('[auth] ProtectedRoute loading timeout — proceeding with available data')
      setLoadingTimeout(true)
    }, 5000)
    return () => clearTimeout(timer)
  }, [loading])

  if ((loading || (!permissionsLoaded && !isAdmin)) && !loadingTimeout) {
    return (
      <div className="flex min-h-[50vh] flex-1 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary/70" />
      </div>
    )
  }

  if (profile?.force_password_change && location.pathname !== '/recadastrar-senha') {
    return <Navigate to="/recadastrar-senha" replace />
  }

  if (isAdmin || openToAll) {
    return <>{children}</>
  }

  if (allowedPermissions && !hasPermission(allowedPermissions)) {
    return <PermissionDeniedMessage />
  }

  return <>{children}</>
}

/** Fallback leve enquanto o chunk da rota carrega (aparece por milissegundos). */
function CarregandoPagina() {
  return (
    <div className="flex h-[50vh] items-center justify-center gap-2 text-muted-foreground">
      <Loader2 className="size-5 animate-spin" />
      <span className="text-sm">carregando…</span>
    </div>
  )
}

const AppRoutes = () => {
  const { user, loading, profile } = useAuth()
  const [loadingTimeout, setLoadingTimeout] = useState(false)

  useEffect(() => {
    if (!loading) {
      setLoadingTimeout(false)
      return
    }
    const timer = setTimeout(() => {
      console.warn('[auth] AppRoutes loading timeout — proceeding with available data')
      setLoadingTimeout(true)
    }, 8000)
    return () => clearTimeout(timer)
  }, [loading])

  if (loading && !loadingTimeout) {
    return (
      <div className="app-canvas flex min-h-dvh flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="size-9 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">Carregando sistema…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  }

  if (profile?.status?.toLowerCase() === 'inativo') {
    return (
      <AccessDeniedMessage message="Sua conta está inativa. O acesso ao sistema foi bloqueado." />
    )
  }

  if (profile?.force_password_change) {
    return (
      <Routes>
        <Route path="/recadastrar-senha" element={<RecadastrarSenha />} />
        <Route path="*" element={<Navigate to="/recadastrar-senha" replace />} />
      </Routes>
    )
  }

  return (
    <Suspense fallback={<CarregandoPagina />}>
      <Routes>
        <Route path="/viewer" element={<DocumentViewer />} />
        <Route path="/recuperar-senha" element={<RecuperarSenha />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/recadastrar-senha" element={<RecadastrarSenha />} />
        <Route
          element={
            <AccessGuard>
              <Layout />
            </AccessGuard>
          }
        >
          <Route
            path="/"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Dashboard']}>
                <Index />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute openToAll={true}>
                <Perfil />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Chat']}>
                <Chat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/estoque"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Estoque']}>
                <Estoque />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Parâmetros Gerais']}>
                <Configuracoes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financeiro/inadimplencia"
            element={
              <ProtectedRoute allowedPermissions={['Ver Inadimplencia']}>
                <Inadimplencia />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financeiro/inadimplencia/agenda"
            element={
              <ProtectedRoute allowedPermissions={['Ver Inadimplencia']}>
                <InadimplenciaAgenda />
              </ProtectedRoute>
            }
          />
          <Route path="/colaboradores" element={<Navigate to="/usuarios" replace />} />
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute allowedPermissions={['Gerenciar Colaboradores']}>
                <Usuarios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/fornecedores"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Fornecedores']}>
                <Fornecedores />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cadastros"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Cadastros Básicos']}>
                <CadastrosBasicos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/registro"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Registro de Usuários']}>
                <RegistroUsuarios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes/rotinas"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Configurações de Rotinas']}>
                <ConfiguracaoRotinas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes/descontos"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Descontos']}>
                <DescontosPorPrazo />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes/faixas"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Faixas']}>
                <EntradaEFaixas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes/smart-lock"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Smart Lock']}>
                <SmartLock />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracoes/acesso"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Controle de Acesso']}>
                <ControleAcesso />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/performance"
            element={<Navigate to="/intranet/performance" replace />}
          />
          <Route
            path="/intranet/performance"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Performance']}>
                <Performance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/intranet/onboarding"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Onboarding']}>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/intranet/treinamentos"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Treinamentos']}>
                <Treinamentos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/pedidos"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Pedidos']}>
                <Pedidos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/sac"
            element={
              <ProtectedRoute allowedPermissions={['Acessar SAC']}>
                <SAC />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/rotina"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Rotina Diária']}>
                <RotinaDiaria />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/fet"
            element={
              <ProtectedRoute allowedPermissions={['Acessar FET']}>
                <FET />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/comunicados"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Comunicados']}>
                <Comunicados />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/parceiros"
            element={
              <ProtectedRoute
                allowedPermissions={['Acessar Gestão de Terceiros', 'Acessar Laboratórios']}
              >
                <Parceiros />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/laboratorios"
            element={
              <ProtectedRoute
                allowedPermissions={['Acessar Laboratórios', 'Acessar Gestão de Terceiros']}
              >
                <Laboratorios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operacional/invisalign"
            element={
              <ProtectedRoute
                allowedPermissions={['Acessar Gestão de Terceiros', 'Acessar Laboratórios']}
              >
                <Invisalign />
              </ProtectedRoute>
            }
          />
          <Route
            path="/administrativo/precificacao"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Precificação']}>
                <Precificacao />
              </ProtectedRoute>
            }
          />
          <Route
            path="/diretrizes/pro-agenda"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Pro Agenda']}>
                <ProAgenda />
              </ProtectedRoute>
            }
          />
          <Route
            path="/diretrizes/roteiros"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Roteiros']}>
                <Roteiros />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/funil"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Funil de Vendas']}>
                <FunilVendas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/vendas"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Gestão de Vendas']}>
                <Vendas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/crc"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Gestão de Vendas']}>
                <CrcPerformance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/sala-de-controle"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Gestão de Vendas']}>
                <SalaDeControle />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/negociacao"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Negociações']}>
                <Negociacao />
              </ProtectedRoute>
            }
          />
          <Route
            path="/administrativo/manutencoes"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Manutenções']}>
                <Manutencoes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/administrativo/ponto"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Controle de Ponto']}>
                <ControlePonto />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/comissoes"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Controle de Comissões']}>
                <ControleComissoes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/comercial/pacientes"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Pacientes']}>
                <Pacientes />
              </ProtectedRoute>
            }
          />
          {/* GESTÃO FISCAL (novo): auditoria NFS-e prefeitura x Clinicorp na
            integra, portada do sistema separado Skip 73899. */}
          <Route
            path="/financeiro/fiscal"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Gestão Fiscal']}>
                <FiscalNfse />
              </ProtectedRoute>
            }
          />
          {/* GESTÃO DE VENDAS: a tela que antes se chamava "Gestão fiscal" —
            rateio das vendas entre Vitali (PJ 01) e Souza Filho (PJ 02). */}
          <Route
            path="/financeiro/vendas-pj"
            element={
              <ProtectedRoute allowedPermissions={['Acessar Gestão de Vendas PJ']}>
                <GestaoFiscal />
              </ProtectedRoute>
            }
          />
          {/* EXECUÇÃO DE TRATAMENTOS — era o projeto separado Skip 73808. */}
          <Route
            path="/clinica/execucao"
            element={
              <ProtectedRoute allowedPermissions={['Ver Execucao de Tratamentos']}>
                <ExecucaoTratamentos />
              </ProtectedRoute>
            }
          />
          {/* FLUXO DE CAIXA — era o projeto separado Skip 74164. */}
          <Route
            path="/financeiro/fluxo-caixa"
            element={
              <ProtectedRoute allowedPermissions={['Ver Fluxo de Caixa']}>
                <FluxoCaixa />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financeiro/fluxo-caixa/credores"
            element={
              <ProtectedRoute allowedPermissions={['Ver Fluxo de Caixa']}>
                <FluxoCredores />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <CacheProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AppRoutes />
          <GlobalNormasPopup />
          <SacNotificationPopup />
        </TooltipProvider>
      </CacheProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
