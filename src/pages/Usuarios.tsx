import { useState, useEffect } from 'react'
import {
  getUsuarios,
  getCargos,
  updateUsuarioStatus,
  updateUsuarioRole,
  UsuarioWithCargo,
} from '@/services/usuarios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/page-header'
import { calcularJornada, minutosParaHHMM } from '@/lib/jornada'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Eye,
  UserX,
  UserCheck,
  ShieldAlert,
  Loader2,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Settings,
  CalendarClock,
  KeyRound,
  Users,
  Shield,
} from 'lucide-react'
import ColaboradorFormSheet from '@/components/colaboradores/ColaboradorFormSheet'
import { resetUserPassword } from '@/services/permissoes'
import { PermissoesEditorDialog } from './configuracoes/PermissoesEditorDialog'
import { PermissoesTab } from './configuracoes/PermissoesTab'
import { Can } from '@/components/permissions/can'
import { AusenciaTemporariaDialog } from '@/components/performance/ausencia-temporaria-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { Tables } from '@/lib/supabase/types'
import { supabase } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { useAuth, isAdminRole } from '@/hooks/use-auth'

export type ExtendedUsuario = UsuarioWithCargo & {
  ordem?: number
  saldo_carteira?: number
  horario_entrada?: string | null
  inicio_lanche_manha?: string | null
  fim_lanche_manha?: string | null
  saida_almoco?: string | null
  retorno_almoco?: string | null
  inicio_lanche_tarde?: string | null
  fim_lanche_tarde?: string | null
  horario_saida?: string | null
}

const timeToMinutes = (timeStr?: string | null) => {
  if (!timeStr) return 0
  const parts = timeStr.split(':')
  if (parts.length < 2) return 0
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  if (isNaN(h) || isNaN(m)) return 0
  return h * 60 + m
}

const formatTimeShort = (timeStr?: string | null) => {
  if (!timeStr) return '-'
  const parts = timeStr.split(':')
  if (parts.length >= 2) return `${parts[0]}:${parts[1]}`
  return timeStr
}

/**
 * Coluna TOTAL da lista.
 *
 * Usa `calcularJornada` (`@/lib/jornada`), a MESMA função da prévia do
 * formulário — não há como os dois números divergirem.
 *
 * Regra de 27/11/2026: total = (Saída Manhã − Entrada Manhã) + (Saída Tarde −
 * Entrada Tarde); almoço é o intervalo entre os blocos e os lanches não são
 * descontados. Excelente lembrete de por que a conta NÃO mora mais aqui: esta
 * cópia já ficou para trás uma vez e passou meses mostrando número errado.
 */
const calculateTotalHours = (u: ExtendedUsuario) => {
  const r = calcularJornada(u)
  if (!r.preenchido) return '-'
  return minutosParaHHMM(r.liquido)
}

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<ExtendedUsuario[]>([])
  const [cargos, setCargos] = useState<Tables<'cargos'>[]>([])
  const [loading, setLoading] = useState(true)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  /** aba ativa: equipe (lista) ou cargos & permissões — agora vivem juntos */
  const [aba, setAba] = useState<'equipe' | 'cargos'>('equipe')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ativo')
  const [cargoFilter, setCargoFilter] = useState<string>('todos')

  const [sheetOpen, setSheetOpen] = useState(false)
  const [showAusencia, setShowAusencia] = useState(false)
  const [editingUsuario, setEditingUsuario] = useState<ExtendedUsuario | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  // Se as permissões não chegarem (sessão expirada, rede, refresh), a tela não pode
  // ficar girando para sempre: após 6s ela libera com o que tiver.
  const [permissionsTimedOut, setPermissionsTimedOut] = useState(false)
  const [permissoesOpen, setPermissoesOpen] = useState(false)
  const [usuarioPermissoes, setUsuarioPermissoes] = useState<ExtendedUsuario | null>(null)

  const { profile, isAdmin, hasPermission: checkPermission, permissionsLoaded } = useAuth()

  useEffect(() => {
    if (permissionsLoaded) return
    const timer = setTimeout(() => {
      console.warn('[Usuarios] permissionsLoaded timeout — liberando a tela')
      setPermissionsTimedOut(true)
    }, 6000)
    return () => clearTimeout(timer)
  }, [permissionsLoaded])

  // O `load()` também tem de soltar a tela mesmo se uma das consultas nunca responder.
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => {
      console.warn('[Usuarios] load timeout — liberando a tela')
      setLoading(false)
    }, 15000)
    return () => clearTimeout(timer)
  }, [loading])

  const load = async () => {
    try {
      const permitted = isAdmin || checkPermission('Gerenciar Colaboradores')
      setHasPermission(permitted)

      if (permitted) {
        const [us, cs, { data: transacoes }] = await Promise.all([
          getUsuarios(),
          getCargos(),
          supabase.from('carteira_transacoes').select('usuario_id, tipo, valor'),
        ])

        const saldos: Record<string, number> = {}
        if (transacoes) {
          transacoes.forEach((t) => {
            if (!saldos[t.usuario_id]) saldos[t.usuario_id] = 0
            if (t.tipo === 'credito') saldos[t.usuario_id] += Number(t.valor)
            else if (t.tipo === 'debito' || t.tipo === 'saque')
              saldos[t.usuario_id] -= Number(t.valor)
          })
        }

        const { data: scheduleData } = await supabase
          .from('usuarios')
          .select(
            'id, ordem, horario_entrada, inicio_lanche_manha, fim_lanche_manha, saida_almoco, retorno_almoco, inicio_lanche_tarde, fim_lanche_tarde, horario_saida',
          )

        const extendedUs = us.map((u) => {
          const s = scheduleData?.find((sd) => sd.id === u.id)
          return { ...u, ...s, saldo_carteira: saldos[u.id] || 0 } as ExtendedUsuario
        })

        extendedUs.sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
        setUsuarios(extendedUs)
        setCargos(cs)
      }
    } catch (error: any) {
      console.error('[Usuarios] Error loading data:', error)
      const errMsg = error?.message
        ? `Erro ao carregar usuários: ${error.message}`
        : 'Erro ao carregar dados. Verifique suas permissões e tente novamente.'
      toast.error(errMsg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleNew = () => {
    setEditingUsuario(null)
    setSheetOpen(true)
  }

  const handleEdit = (u: ExtendedUsuario) => {
    setEditingUsuario(u)
    setSheetOpen(true)
  }

  const handleToggleStatus = async (id: string, currentStatus: string | null) => {
    try {
      const status = currentStatus || 'ativo'
      const newStatus = status === 'ativo' ? 'inativo' : 'ativo'
      await updateUsuarioStatus(id, newStatus)
      setUsuarios(usuarios.map((u) => (u.id === id ? { ...u, status: newStatus } : u)))
      toast.success(`Status atualizado para ${newStatus}`)
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar status')
    }
  }

  const handleToggleRole = async (id: string, newRole: string) => {
    try {
      await updateUsuarioRole(id, newRole)
      setUsuarios(usuarios.map((u) => (u.id === id ? { ...u, role: newRole } : u)))
      toast.success(`Permissão atualizada com sucesso`)
    } catch (error) {
      console.error(error)
      toast.error('Erro ao atualizar permissão')
    }
  }

  const handleResetPassword = async (usuario: ExtendedUsuario) => {
    try {
      await resetUserPassword(usuario.id)
      toast.success(
        `Senha de ${usuario.nome} resetada para 123456. O usuário deverá trocar a senha no próximo login.`,
      )
    } catch (error: any) {
      console.error(error)
      toast.error(error.message || 'Erro ao resetar senha')
    }
  }

  const isFiltered = search !== '' || statusFilter !== 'todos' || cargoFilter !== 'todos'

  /**
   * ============ ORDEM MANUAL DA EQUIPE ============
   *
   * LEANDRO (02/12/2026): "preciso poder mover a posição verticalmente dos
   * funcionários na tela... para deixar nomes e funções parecidas, visualmente
   * um na sequência do outro".
   *
   * O arrastar-e-soltar já existia aqui, mas NÃO funcionava, por dois motivos:
   *
   *  1. `supabase.from(...).update()` NÃO lança exceção em erro — devolve
   *     `{ error }`. O `try/catch` em volta nunca disparava e o toast dizia
   *     "Ordem atualizada com sucesso" mesmo quando o RLS barrava tudo.
   *     Pior: a tela mostrava a nova ordem e o banco não mudava, então a
   *     próxima recarga desfazia o trabalho sem explicação.
   *
   *  2. Ninguém sabia que dava para arrastar: não havia pegada visível e,
   *     com busca ou filtro ligado, o arrasto era bloqueado em silêncio.
   *
   * O que mudou:
   *  - `persistirOrdem` confere o `error` de CADA update. Se o RLS barrar,
   *    avisa qual permissão falta em vez de mentir;
   *  - botões ↑ ↓ além do arrasto (funcionam no toque e não dependem de mira);
   *  - os filtros deixam claro que a reordenação está suspensa e oferecem
   *    "Limpar" em vez de simplesmente não fazer nada.
   */
  const [salvandoOrdem, setSalvandoOrdem] = useState(false)

  /**
   * A CAUSA RAIZ de o arrasto nunca ter funcionado: `statusFilter` já nasce
   * como 'ativo', então `isFiltered` era SEMPRE verdadeiro na abertura da
   * tela e todo movimento era descartado em silêncio.
   *
   * Correção de fundo: mover passou a operar sobre a lista COMPLETA pelo `id`
   * da pessoa, não pelo índice da linha na tela. Assim a reordenação funciona
   * mesmo com busca ou filtro ligados — e filtrar por cargo deixa de ser um
   * impedimento para arrumar a sequência.
   */
  const moverNaListaCompleta = (id: string, delta: number): ExtendedUsuario[] | null => {
    const atual = usuarios.findIndex((u) => u.id === id)
    const destino = atual + delta
    if (atual < 0 || destino < 0 || destino >= usuarios.length) return null
    const nova = [...usuarios]
    ;[nova[atual], nova[destino]] = [nova[destino], nova[atual]]
    return nova
  }

  const persistirOrdem = async (lista: ExtendedUsuario[]) => {
    setSalvandoOrdem(true)
    try {
      const resultados = await Promise.all(
        lista.map((u, i) => supabase.from('usuarios').update({ ordem: i }).eq('id', u.id)),
      )
      // o erro vem no retorno, não como exceção
      const falha = resultados.find((r) => r.error)?.error
      if (falha) {
        toast.error(
          /policy|permission|denied/i.test(falha.message)
            ? 'Sem permissão para salvar a ordem. Precisa da permissão “Editar Usuario”.'
            : `Não foi possível salvar a ordem: ${falha.message}`,
        )
        load()
        return false
      }
      toast.success('Ordem atualizada')
      return true
    } finally {
      setSalvandoOrdem(false)
    }
  }

  /**
   * Sobe/desce uma pessoa trocando com a PRÓXIMA VISÍVEL.
   *
   * Com filtro ligado (e o filtro "Ativos" já vem ligado), trocar com a
   * posição vizinha da lista completa podia pegar alguém escondido: a tela
   * não mudava nada e parecia que o clique não funcionou. Agora o vizinho é
   * sempre alguém que está na tela.
   */
  const mover = async (id: string, direcao: -1 | 1) => {
    const visiveis = filteredUsuarios
    const iVis = visiveis.findIndex((u) => u.id === id)
    const vizinho = visiveis[iVis + direcao]
    if (iVis < 0 || !vizinho) return

    const atual = usuarios.findIndex((u) => u.id === id)
    const destino = usuarios.findIndex((u) => u.id === vizinho.id)
    if (atual < 0 || destino < 0) return

    const nova = [...usuarios]
    const [movido] = nova.splice(atual, 1)
    nova.splice(destino, 0, movido)
    setUsuarios(nova)
    await persistirOrdem(nova)
  }

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = async (e: React.DragEvent, idDestino: string) => {
    e.preventDefault()
    if (!draggedId || draggedId === idDestino) return

    const origem = usuarios.findIndex((u) => u.id === draggedId)
    const destino = usuarios.findIndex((u) => u.id === idDestino)
    setDraggedId(null)
    if (origem < 0 || destino < 0) return

    const nova = [...usuarios]
    const [arrastado] = nova.splice(origem, 1)
    nova.splice(destino, 0, arrastado)
    setUsuarios(nova)
    await persistirOrdem(nova)
  }

  if ((loading && !permissionsTimedOut) || (!permissionsLoaded && !permissionsTimedOut)) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    )
  }

  if (hasPermission === false) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
        <ShieldAlert className="w-16 h-16 text-destructive" />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Acesso Negado
        </h2>
        <p className="text-muted-foreground max-w-md text-center">
          Você não possui permissão para gerenciar usuários. Solicite acesso ao administrador do
          sistema.
        </p>
      </div>
    )
  }

  const filteredUsuarios = usuarios.filter((u) => {
    const matchSearch =
      u.nome.toLowerCase().includes(search.toLowerCase()) || (u.cpf && u.cpf.includes(search))
    const userStatus = u.status || 'ativo'
    const matchStatus = statusFilter === 'todos' || userStatus === statusFilter
    const matchCargo =
      cargoFilter === 'todos' ||
      u.cargo_id === cargoFilter ||
      (u as any).cargo_secundario_id === cargoFilter
    return matchSearch && matchStatus && matchCargo
  })

  return (
    <div className="p-6 md:p-8 max-w-full mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <PageHeader
        title="Gestão de usuários"
        description="Equipe da clínica, cargos e acessos — tudo no mesmo lugar."
        icon={Users}
        actions={
          <div className="flex flex-col gap-2 sm:flex-row">
            {isAdmin && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setShowAusencia(true)}
                  className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white font-bold uppercase tracking-wider text-xs transition-all shadow-sm"
                >
                  <CalendarClock className="w-4 h-4 mr-2" />
                  Ausência Temporária
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white font-bold uppercase tracking-wider text-xs transition-all shadow-sm"
                >
                  <Link to="/configuracoes/acesso">
                    <Settings className="w-4 h-4 mr-2" />
                    Controle de Acesso
                  </Link>
                </Button>
              </>
            )}
            {aba === 'equipe' && (
              <Can acao="Criar Usuario" pagina="Acessar Usuários">
                <Button
                  onClick={handleNew}
                  className="bg-slate-200 text-slate-700 hover:bg-amber-500 hover:text-white font-bold uppercase tracking-wider text-xs transition-all shadow-sm"
                >
                  <Plus className="size-4" />
                  Novo usuário
                </Button>
              </Can>
            )}
          </div>
        }
      />

      {/* Abas: EQUIPE (pessoas) e CARGOS & PERMISSÕES (o que cada um acessa).
          Antes "Cargos e Permissões" morava em Parâmetros Gerais, e a aba
          "Usuários e RH" duplicava esta lista — confusão que gerou o pedido. */}
      <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
        <button
          type="button"
          onClick={() => setAba('equipe')}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[12.5px] font-semibold transition-colors',
            aba === 'equipe'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Users className="size-3.5" /> Equipe
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setAba('cargos')}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[12.5px] font-semibold transition-colors',
              aba === 'cargos'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Shield className="size-3.5" /> Cargos & Permissões
          </button>
        )}
      </div>

      {aba === 'equipe' && (
        <div className="bg-card border rounded-xl shadow-sm p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou CPF..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background"
              />
            </div>
            <div className="w-full md:w-56">
              <Select value={cargoFilter} onValueChange={setCargoFilter}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Cargo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Cargos</SelectItem>
                  {cargos.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full md:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os Status</SelectItem>
                  <SelectItem value="ativo">Ativos</SelectItem>
                  <SelectItem value="inativo">Inativos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Filtro ligado esconde a posição real: sem este aviso, a pessoa
              tenta arrastar, nada acontece e ela não entende por quê. */}
          {isFiltered && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 text-[11.5px] text-foreground">
              <span className="font-semibold">Você está vendo só parte da equipe.</span>
              <span className="text-muted-foreground">
                As setas movem dentro do que está na tela. Para ver a sequência inteira, limpe os
                filtros.
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCargoFilter('todos')
                  setStatusFilter('todos')
                }}
                className="ml-auto rounded border border-border bg-card px-2 py-0.5 text-[11px] font-semibold hover:bg-muted"
              >
                Limpar filtros
              </button>
            </div>
          )}

          <div className="rounded-md border overflow-x-auto bg-background">
            <Table className="min-w-max w-full text-sm">
              <TableHeader className="bg-slate-50/50 dark:bg-slate-900/50">
                <TableRow>
                  <TableHead className="w-8 px-1"></TableHead>
                  <TableHead className="px-2">Usuário</TableHead>
                  <TableHead className="px-2">Cargo</TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Entrada"
                  >
                    Entrada
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Início Lanche Manhã"
                  >
                    I.L.M.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Fim Lanche Manhã"
                  >
                    F.L.M.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Saída Almoço"
                  >
                    S.Alm.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Retorno Almoço"
                  >
                    R.Alm.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Início Lanche Tarde"
                  >
                    I.L.T.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Fim Lanche Tarde"
                  >
                    F.L.T.
                  </TableHead>
                  <TableHead
                    className="px-1 text-[11px] whitespace-nowrap text-center"
                    title="Saída"
                  >
                    Saída
                  </TableHead>
                  <TableHead className="px-2 text-xs whitespace-nowrap font-bold text-amber-600 text-center">
                    Total
                  </TableHead>
                  <TableHead className="px-2 text-right whitespace-nowrap">
                    Saldo Carteira
                  </TableHead>
                  <TableHead className="px-2 text-center">Admin</TableHead>
                  <TableHead className="px-2">Status</TableHead>
                  <TableHead className="w-[60px] px-2 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsuarios.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={14} className="text-center py-10 text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <UserX className="w-8 h-8 opacity-20" />
                        <p>Nenhum usuário encontrado.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsuarios.map((usuario, index) => {
                    const status = usuario.status || 'ativo'
                    return (
                      <TableRow
                        key={usuario.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, usuario.id)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, usuario.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className={cn(
                          'group transition-colors',
                          draggedId === usuario.id ? 'opacity-50 bg-muted' : 'hover:bg-muted/50',
                        )}
                      >
                        <TableCell className="w-[62px] px-1">
                          <div className="flex items-center gap-0.5">
                            <div
                              className="cursor-grab active:cursor-grabbing rounded p-0.5 hover:bg-muted"
                              title="Arraste para reordenar"
                            >
                              <GripVertical className="w-3.5 h-3.5 text-muted-foreground/50 group-hover:text-foreground" />
                            </div>
                            {/* setas: funcionam no toque e não dependem de mira */}
                            <div className="flex flex-col">
                              <button
                                type="button"
                                onClick={() => mover(usuario.id, -1)}
                                disabled={
                                  usuarios.findIndex((u) => u.id === usuario.id) === 0 ||
                                  salvandoOrdem
                                }
                                aria-label={`Subir ${usuario.nome}`}
                                title="Subir"
                                className="grid h-[13px] w-4 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-20"
                              >
                                <ChevronUp className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => mover(usuario.id, 1)}
                                disabled={
                                  usuarios.findIndex((u) => u.id === usuario.id) ===
                                    usuarios.length - 1 || salvandoOrdem
                                }
                                aria-label={`Descer ${usuario.nome}`}
                                title="Descer"
                                className="grid h-[13px] w-4 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-20"
                              >
                                <ChevronDown className="size-3" />
                              </button>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-2">
                          <div className="flex items-center gap-3 py-1">
                            <Avatar className="h-9 w-9 border border-amber-500/20 shadow-sm hidden sm:flex">
                              <AvatarFallback className="bg-slate-900 text-amber-500 text-xs font-bold uppercase">
                                {usuario.nome
                                  .split(' ')
                                  .map((n) => n[0])
                                  .slice(0, 2)
                                  .join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-bold text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap uppercase tracking-wide">
                                {usuario.nome}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate max-w-[120px] font-medium tracking-wider">
                                {usuario.cpf || 'SEM CPF'}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-2">
                          <div
                            className="font-medium text-xs whitespace-nowrap truncate max-w-[140px]"
                            title={usuario.cargo?.nome || 'Não definido'}
                          >
                            {usuario.cargo?.nome || 'Não definido'}
                          </div>
                          {(usuario as any).cargo_secundario_id &&
                            cargos.find((c) => c.id === (usuario as any).cargo_secundario_id) && (
                              <div className="text-[10px] font-medium text-amber-600 dark:text-amber-500 mt-0.5 whitespace-nowrap truncate max-w-[140px]">
                                +{' '}
                                {
                                  cargos.find((c) => c.id === (usuario as any).cargo_secundario_id)
                                    ?.nome
                                }
                              </div>
                            )}
                          <div className="text-[10px] text-muted-foreground mt-0.5 whitespace-nowrap truncate max-w-[140px]">
                            {usuario.cargo?.setor || '-'}
                          </div>
                        </TableCell>

                        {/* Horários */}
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center font-medium">
                          {formatTimeShort(usuario.horario_entrada)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center text-muted-foreground">
                          {formatTimeShort(usuario.inicio_lanche_manha)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center text-muted-foreground">
                          {formatTimeShort(usuario.fim_lanche_manha)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center font-medium">
                          {formatTimeShort(usuario.saida_almoco)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center font-medium">
                          {formatTimeShort(usuario.retorno_almoco)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center text-muted-foreground">
                          {formatTimeShort(usuario.inicio_lanche_tarde)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center text-muted-foreground">
                          {formatTimeShort(usuario.fim_lanche_tarde)}
                        </TableCell>
                        <TableCell className="px-1 text-[11px] whitespace-nowrap text-center font-medium">
                          {formatTimeShort(usuario.horario_saida)}
                        </TableCell>

                        <TableCell className="px-2 text-[11px] whitespace-nowrap font-bold text-amber-600 text-center">
                          {calculateTotalHours(usuario)}
                        </TableCell>

                        <TableCell className="px-2 text-right font-bold whitespace-nowrap text-xs">
                          <span
                            className={cn(
                              usuario.saldo_carteira && usuario.saldo_carteira > 0
                                ? 'text-emerald-600'
                                : usuario.saldo_carteira && usuario.saldo_carteira < 0
                                  ? 'text-red-600'
                                  : 'text-slate-500',
                            )}
                          >
                            R$ {(usuario.saldo_carteira || 0).toFixed(2).replace('.', ',')}
                          </span>
                        </TableCell>

                        <TableCell className="px-2 text-center">
                          <Switch
                            checked={isAdminRole(usuario.role)}
                            onCheckedChange={(checked) =>
                              handleToggleRole(usuario.id, checked ? 'admin' : 'user')
                            }
                            disabled={!isAdmin || usuario.id === profile?.id}
                            className="data-[state=checked]:bg-amber-500"
                          />
                        </TableCell>

                        <TableCell className="px-2">
                          <Badge
                            variant={status === 'ativo' ? 'default' : 'secondary'}
                            className={cn(
                              'text-[10px] px-1.5 py-0',
                              status === 'ativo'
                                ? 'bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-400 border-none'
                                : 'opacity-70',
                            )}
                          >
                            {status === 'ativo' ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-2 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                                <span className="sr-only">Abrir menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuLabel>Ações</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleEdit(usuario)}
                                className="cursor-pointer"
                              >
                                <Eye className="w-4 h-4 mr-2 text-slate-500" /> Visualizar Detalhes
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleEdit(usuario)}
                                className="cursor-pointer"
                              >
                                <Edit className="w-4 h-4 mr-2 text-slate-500" /> Editar
                              </DropdownMenuItem>
                              <Can acao="Gerenciar Permissoes" pagina="Acessar Usuários">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setUsuarioPermissoes(usuario)
                                    setPermissoesOpen(true)
                                  }}
                                  className="cursor-pointer"
                                >
                                  <ShieldAlert className="w-4 h-4 mr-2 text-slate-500" /> Permissões
                                  de acesso
                                </DropdownMenuItem>
                              </Can>
                              <Can acao="Resetar Senha" pagina="Acessar Usuários">
                                <DropdownMenuItem
                                  onClick={() => handleResetPassword(usuario)}
                                  className="cursor-pointer"
                                >
                                  <KeyRound className="w-4 h-4 mr-2 text-slate-500" /> Resetar Senha
                                </DropdownMenuItem>
                              </Can>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleToggleStatus(usuario.id, status)}
                                className={`cursor-pointer ${status === 'ativo' ? 'text-destructive focus:text-destructive' : 'text-emerald-600 focus:text-emerald-600'}`}
                              >
                                {status === 'ativo' ? (
                                  <>
                                    <UserX className="w-4 h-4 mr-2" /> Desativar
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="w-4 h-4 mr-2" /> Ativar
                                  </>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {aba === 'cargos' && isAdmin && <PermissoesTab />}

      <ColaboradorFormSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        cargos={cargos}
        usuario={editingUsuario}
        onSuccess={load}
        isAdmin={isAdmin}
      />
      <AusenciaTemporariaDialog open={showAusencia} onOpenChange={setShowAusencia} />

      {usuarioPermissoes && (
        <PermissoesEditorDialog
          open={permissoesOpen}
          onOpenChange={(v) => {
            setPermissoesOpen(v)
            if (!v) setUsuarioPermissoes(null)
          }}
          usuario={usuarioPermissoes}
          onSave={load}
        />
      )}
    </div>
  )
}
