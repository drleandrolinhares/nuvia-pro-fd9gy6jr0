import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Loader2,
  Search,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  Users,
  Grid3x3,
  FileText,
  Zap,
  Eye,
  EyeOff,
  Check,
  ChevronsUpDown,
} from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  carregarMatriz,
  estadoDaLinha,
  liberada,
  aplicarEmMassa,
  ROTULO_ESTADO,
  type MatrizDados,
  type UsuarioLinha,
  type EstadoLinha,
  type AcaoEmMassa,
} from '@/services/permissoes-matriz'

/**
 * PERMISSÕES POR FUNÇÃO — o segundo caminho (LEANDRO, 30/11/2026)
 *
 * O caminho por pessoa (as duas abas anteriores) continua exatamente igual.
 * Aqui é o inverso: escolho a FUNÇÃO e vejo todos os usuários de uma vez.
 *
 * Ajustes pedidos em 30/11:
 *  1) contas inativas ficam ESCONDIDAS por padrão (há muitas de teste), com
 *     um botão para mostrá-las quando ele quiser conferir;
 *  2) a marca é o próprio CHECKBOX da linha — marcado = tem acesso. Ele liga
 *     e desliga pessoa por pessoa, na hora, e escolhe o que manter.
 */
export function PermissoesPorFuncao() {
  const { toast } = useToast()
  const [dados, setDados] = useState<MatrizDados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [salvandoId, setSalvandoId] = useState<string | null>(null)

  const [funcaoId, setFuncaoId] = useState<string>('')
  const [comboAberto, setComboAberto] = useState(false)
  const [tipoFiltro, setTipoFiltro] = useState<'todas' | 'pagina' | 'acao'>('todas')
  const [moduloFiltro, setModuloFiltro] = useState<string>('todos')
  const [busca, setBusca] = useState('')
  /** inativos começam escondidos: a base tem muitas contas de teste */
  const [mostrarInativos, setMostrarInativos] = useState(false)
  /** seleção para as ações em massa (separada da marca de permissão) */
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set())

  const load = async () => {
    setCarregando(true)
    try {
      const d = await carregarMatriz()
      setDados(d)
      if (!funcaoId && d.funcoes.length > 0) setFuncaoId(d.funcoes[0].id)
    } catch (e: any) {
      toast({ title: 'Erro ao carregar', description: e.message, variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ehAtivo = (u: UsuarioLinha) => (u.status ?? 'ativo').toLowerCase() === 'ativo'

  const funcao = useMemo(
    () => dados?.funcoes.find((f) => f.id === funcaoId) ?? null,
    [dados, funcaoId],
  )

  const modulos = useMemo(() => {
    if (!dados) return []
    const s = new Set<string>()
    dados.funcoes.forEach((f) => f.modulo && s.add(f.modulo))
    return [...s].sort()
  }, [dados])

  const funcoesFiltradas = useMemo(() => {
    if (!dados) return []
    return dados.funcoes.filter(
      (f) =>
        (tipoFiltro === 'todas' || f.tipo === tipoFiltro) &&
        (moduloFiltro === 'todos' || f.modulo === moduloFiltro),
    )
  }, [dados, tipoFiltro, moduloFiltro])

  const inativosTotal = useMemo(
    () => (dados ? dados.usuarios.filter((u) => !ehAtivo(u)).length : 0),
    [dados],
  )

  /** Base de contagem: só ativos, a menos que ele peça para ver todos. */
  const usuariosBase = useMemo(() => {
    if (!dados) return []
    return mostrarInativos ? dados.usuarios : dados.usuarios.filter(ehAtivo)
  }, [dados, mostrarInativos])

  const usuariosVisiveis = useMemo(() => {
    const b = busca.trim().toLowerCase()
    if (!b) return usuariosBase
    return usuariosBase.filter(
      (u) =>
        u.nome.toLowerCase().includes(b) ||
        (u.email ?? '').toLowerCase().includes(b) ||
        (u.cargo_nome ?? '').toLowerCase().includes(b) ||
        (u.cargo_secundario_nome ?? '').toLowerCase().includes(b),
    )
  }, [usuariosBase, busca])

  const resumo = useMemo(() => {
    if (!dados || !funcao) return { tem: 0, nao: 0, total: 0, admins: 0 }
    let tem = 0
    let admins = 0
    usuariosBase.forEach((u) => {
      const e = estadoDaLinha(u, funcao.id, dados)
      if (e === 'admin') admins++
      else if (liberada(e)) tem++
    })
    const total = usuariosBase.length - admins
    return { tem, nao: total - tem, total, admins }
  }, [dados, funcao, usuariosBase])

  const recarregar = async () => {
    const nova = await carregarMatriz()
    setDados(nova)
    return nova
  }

  /**
   * Ligar/desligar UMA pessoa na hora. É o "mostre desmarcado e eu escolho":
   * clicou no checkbox, mudou a permissão daquela pessoa e só dela.
   */
  const alternarPessoa = async (u: UsuarioLinha) => {
    if (!dados || !funcao || salvando || salvandoId) return
    const estado = estadoDaLinha(u, funcao.id, dados)
    if (estado === 'admin') return

    const acao: AcaoEmMassa = liberada(estado) ? 'bloquear' : 'liberar'
    setSalvandoId(u.id)
    try {
      const copia: MatrizDados = {
        ...dados,
        porCargo: new Map(dados.porCargo),
        concedidas: new Map([...dados.concedidas].map(([k, v]) => [k, new Set(v)])),
        negadas: new Map([...dados.negadas].map(([k, v]) => [k, new Set(v)])),
      }
      const r = await aplicarEmMassa([u.id], funcao.id, acao, copia)
      await recarregar()
      if (r.falhas.length > 0) {
        toast({
          title: 'Não foi possível salvar',
          description: `${u.nome}: ${r.falhas[0].motivo}`,
          variant: 'destructive',
        })
      } else {
        toast({
          title: acao === 'liberar' ? 'Acesso liberado' : 'Acesso bloqueado',
          description: `${u.nome} · ${funcao.nome}`,
        })
      }
    } catch (e: any) {
      toast({ title: 'Erro ao salvar', description: e.message, variant: 'destructive' })
    } finally {
      setSalvandoId(null)
    }
  }

  const toggleUm = (id: string) => {
    setSelecionados((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const selecionarTodosVisiveis = () => {
    setSelecionados(new Set(usuariosVisiveis.filter((u) => !u.isAdmin).map((u) => u.id)))
  }

  const limparSelecao = () => setSelecionados(new Set())

  const aplicar = async (acao: AcaoEmMassa) => {
    if (!dados || !funcao || selecionados.size === 0) return
    setSalvando(true)
    try {
      const copia: MatrizDados = {
        ...dados,
        porCargo: new Map(dados.porCargo),
        concedidas: new Map([...dados.concedidas].map(([k, v]) => [k, new Set(v)])),
        negadas: new Map([...dados.negadas].map(([k, v]) => [k, new Set(v)])),
      }
      const r = await aplicarEmMassa([...selecionados], funcao.id, acao, copia)
      await recarregar()
      setSelecionados(new Set())

      const rotulo =
        acao === 'liberar' ? 'liberada' : acao === 'bloquear' ? 'bloqueada' : 'de volta ao cargo'
      if (r.falhas.length === 0) {
        toast({
          title: `${r.ok} ${r.ok === 1 ? 'pessoa' : 'pessoas'} com a função ${rotulo}`,
          description: funcao.nome,
        })
      } else {
        toast({
          title: `${r.ok} salvas, ${r.falhas.length} com erro`,
          description: r.falhas
            .map((f) => `${f.nome}: ${f.motivo}`)
            .join(' | ')
            .slice(0, 240),
          variant: 'destructive',
        })
      }
    } catch (e: any) {
      toast({ title: 'Erro ao salvar', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        Carregando usuários e funções…
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* ---------- ESCOLHA DA FUNÇÃO ---------- */}
      <Card className="border-border/60">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <div className="flex-1">
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <Grid3x3 className="size-3.5" />
                Função (página ou ação)
              </label>
              {/* SELETOR PESQUISÁVEL (LEANDRO, 30/11/2026).
                  Antes era um Select comum: não aceitava digitar e, com 105
                  funções, achar "Sala de Controle" era rolar a lista inteira.
                  Agora é um combobox que filtra ao digitar. */}
              <Popover open={comboAberto} onOpenChange={setComboAberto}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={comboAberto}
                    className="h-9 w-full justify-between font-normal"
                  >
                    {funcao ? (
                      <span className="flex min-w-0 items-center gap-2">
                        {funcao.tipo === 'acao' ? (
                          <Zap className="size-3.5 shrink-0 text-amber-600" />
                        ) : (
                          <FileText className="size-3.5 shrink-0 text-sky-600" />
                        )}
                        <span className="truncate font-medium">{funcao.nome}</span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {funcao.modulo ?? '—'}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Escolha a função…</span>
                    )}
                    <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Digite para achar a função… ex.: sala" />
                    <CommandList>
                      <CommandEmpty>Nenhuma função encontrada.</CommandEmpty>
                      <CommandGroup className="max-h-[300px] overflow-y-auto">
                        {funcoesFiltradas.map((f) => (
                          <CommandItem
                            key={f.id}
                            value={`${f.nome} ${f.modulo ?? ''} ${f.tipo}`}
                            onSelect={() => {
                              setFuncaoId(f.id)
                              setComboAberto(false)
                            }}
                          >
                            {f.tipo === 'acao' ? (
                              <Zap className="size-3.5 shrink-0 text-amber-600" />
                            ) : (
                              <FileText className="size-3.5 shrink-0 text-sky-600" />
                            )}
                            <span className="font-medium">{f.nome}</span>
                            <span className="ml-auto text-[11px] text-muted-foreground">
                              {f.modulo ?? '—'}
                            </span>
                            <Check
                              className={cn(
                                'ml-1 size-4',
                                funcaoId === f.id ? 'opacity-100' : 'opacity-0',
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex gap-2">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Tipo
                </label>
                <Select
                  value={tipoFiltro}
                  onValueChange={(v) => setTipoFiltro(v as 'todas' | 'pagina' | 'acao')}
                >
                  <SelectTrigger className="h-9 w-[118px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="pagina">Páginas</SelectItem>
                    <SelectItem value="acao">Ações</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Módulo
                </label>
                <Select value={moduloFiltro} onValueChange={setModuloFiltro}>
                  <SelectTrigger className="h-9 w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <SelectItem value="todos">Todos</SelectItem>
                    {modulos.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {funcao && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-3 text-[12px]">
              <Badge
                variant="outline"
                className={cn(
                  'uppercase tracking-wider',
                  funcao.tipo === 'acao'
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-800'
                    : 'border-sky-500/40 bg-sky-500/10 text-sky-800',
                )}
              >
                {funcao.tipo === 'acao' ? 'Ação' : 'Página'}
              </Badge>
              {funcao.parent_slug && (
                <span className="text-muted-foreground">
                  Pertence a <b className="text-foreground">{funcao.parent_slug}</b>
                </span>
              )}
              <span className="ml-auto flex items-center gap-3">
                <span className="flex items-center gap-1 font-bold text-emerald-700">
                  <ShieldCheck className="size-3.5" /> {resumo.tem} com acesso
                </span>
                <span className="flex items-center gap-1 font-bold text-red-700">
                  <ShieldAlert className="size-3.5" /> {resumo.nao} sem acesso
                </span>
                {resumo.admins > 0 && (
                  <span className="text-muted-foreground">{resumo.admins} admin (total)</span>
                )}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---------- BARRA DE AÇÃO EM MASSA ---------- */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-card/95 p-2.5 backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar pessoa, e-mail ou cargo…"
            className="h-8 w-[220px] pl-8 text-[12px]"
          />
        </div>

        {/* Esconder inativos — a base tem muitas contas de teste */}
        {inativosTotal > 0 && (
          <Button
            variant={mostrarInativos ? 'secondary' : 'outline'}
            size="sm"
            className="h-8 text-[11px] font-bold uppercase"
            onClick={() => {
              setMostrarInativos((v) => !v)
              setSelecionados(new Set())
            }}
            title={
              mostrarInativos ? 'Esconder as contas inativas' : 'Mostrar também as contas inativas'
            }
          >
            {mostrarInativos ? (
              <EyeOff className="mr-1.5 size-3.5" />
            ) : (
              <Eye className="mr-1.5 size-3.5" />
            )}
            {mostrarInativos
              ? `Esconder inativos (${inativosTotal})`
              : `Mostrar inativos (${inativosTotal})`}
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          className="h-8 text-[11px] font-bold uppercase"
          onClick={selecionarTodosVisiveis}
        >
          <Users className="mr-1.5 size-3.5" />
          Selecionar visíveis
        </Button>
        {selecionados.size > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-[11px] font-bold uppercase"
            onClick={limparSelecao}
          >
            Limpar ({selecionados.size})
          </Button>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {selecionados.size} selecionado{selecionados.size === 1 ? '' : 's'}
          </span>
          <Button
            size="sm"
            className="h-8 bg-emerald-600 text-[11px] font-bold uppercase text-white hover:bg-emerald-700"
            disabled={!selecionados.size || salvando}
            onClick={() => aplicar('liberar')}
          >
            {salvando ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="mr-1.5 size-3.5" />
            )}
            Liberar
          </Button>
          <Button
            size="sm"
            className="h-8 bg-red-600 text-[11px] font-bold uppercase text-white hover:bg-red-700"
            disabled={!selecionados.size || salvando}
            onClick={() => aplicar('bloquear')}
          >
            {salvando ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <ShieldAlert className="mr-1.5 size-3.5" />
            )}
            Bloquear
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-[11px] font-bold uppercase"
            disabled={!selecionados.size || salvando}
            onClick={() => aplicar('padrao')}
          >
            <RotateCcw className="mr-1.5 size-3.5" />
            Voltar ao cargo
          </Button>
        </div>
      </div>

      {/* ---------- LISTA ---------- */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="divide-y">
            {usuariosVisiveis.length === 0 && (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Nenhum usuário encontrado.
              </div>
            )}
            {usuariosVisiveis.map((u) => {
              const estado: EstadoLinha = funcao ? estadoDaLinha(u, funcao.id, dados!) : 'sem'
              const rot = ROTULO_ESTADO[estado]
              const temAcesso = liberada(estado)
              const marcado = selecionados.has(u.id)
              const salvandoEste = salvandoId === u.id

              return (
                <div
                  key={u.id}
                  onClick={() => {
                    if (u.isAdmin || salvandoEste) return
                    toggleUm(u.id)
                  }}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/40',
                    'border-l-2',
                    marcado ? 'border-amber-500 bg-amber-500/8 pl-2.5' : 'border-transparent',
                    !ehAtivo(u) && 'opacity-60',
                  )}
                  title={
                    u.isAdmin
                      ? 'Administrador tem acesso total'
                      : 'Clique na linha para selecionar em massa'
                  }
                >
                  {/* A MARCA É O CHECKBOX: marcado = tem acesso. Clicar
                      liga/desliga só esta pessoa, na hora. */}
                  <span
                    className="flex items-center"
                    onClick={(e) => e.stopPropagation()}
                    title={
                      u.isAdmin
                        ? 'Administrador: acesso total pelo banco'
                        : temAcesso
                          ? 'Clique para bloquear esta função'
                          : 'Clique para liberar esta função'
                    }
                  >
                    {salvandoEste ? (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    ) : (
                      <Checkbox
                        checked={
                          u.isAdmin ? true : estado === 'bloqueada' ? 'indeterminate' : temAcesso
                        }
                        disabled={u.isAdmin || salvando}
                        onCheckedChange={() => alternarPessoa(u)}
                        aria-label={`${u.nome} — ${temAcesso ? 'tem' : 'não tem'} acesso`}
                        className={cn(
                          estado === 'bloqueada' &&
                            'border-red-500 data-[state=indeterminate]:bg-red-500 data-[state=indeterminate]:text-white',
                        )}
                      />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[13px] font-bold uppercase tracking-wide">
                        {u.nome}
                      </span>
                      {!ehAtivo(u) && (
                        <Badge variant="secondary" className="h-4 px-1 text-[9px] uppercase">
                          {u.status}
                        </Badge>
                      )}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {u.cargo_nome || 'Sem cargo'}
                      {u.cargo_secundario_nome ? ` · ${u.cargo_secundario_nome}` : ''}
                      {u.email ? ` · ${u.email}` : ''}
                    </div>
                  </div>

                  <Badge
                    variant="outline"
                    className={cn('shrink-0 text-[9px] uppercase tracking-wider', rot.classe)}
                  >
                    {rot.texto}
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
        <b className="text-foreground">Como funciona:</b> o <b>quadradinho</b> é a marca — cheio
        quer dizer que a pessoa tem a função, vazio que não tem. Clicar nele liga ou desliga só
        aquela pessoa, na hora; se mudar de ideia, clique de novo. O risco no quadradinho (—)
        significa bloqueio explícito, que vence o cargo. Clicar na <b>linha</b> (fora do
        quadradinho) seleciona para aplicar em massa. Administradores têm acesso total e não são
        alterados aqui. O caminho por pessoa, em “Exceções por pessoa”, continua igual.
      </p>
    </div>
  )
}
