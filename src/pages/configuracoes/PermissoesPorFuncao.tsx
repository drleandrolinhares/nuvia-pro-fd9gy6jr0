import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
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
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  carregarMatriz,
  estadoDaLinha,
  liberada,
  aplicarEmMassa,
  vemDoCargo,
  ROTULO_ESTADO,
  type MatrizDados,
  type UsuarioLinha,
  type EstadoLinha,
  type AcaoEmMassa,
} from '@/services/permissoes-matriz'

/**
 * PERMISSÕES POR FUNÇÃO — o segundo caminho (LEANDRO, 30/11/2026)
 *
 * O caminho por pessoa continua exatamente como está. Aqui é o inverso:
 * escolho "Sala de Controle" e vejo, de uma vez, quem tem e quem não tem —
 * e marco ou desmarco vários de uma vez.
 *
 * Por que a marca é tri-estado: a permissão pode vir do CARGO. Se eu
 * simplesmente gravasse "sim/não" por pessoa, uma pessoa que herda do cargo
 * apareceria como exceção e a tela mentiria sobre a origem.
 */
export function PermissoesPorFuncao() {
  const { toast } = useToast()
  const [dados, setDados] = useState<MatrizDados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const [funcaoId, setFuncaoId] = useState<string>('')
  const [tipoFiltro, setTipoFiltro] = useState<'todas' | 'pagina' | 'acao'>('todas')
  const [moduloFiltro, setModuloFiltro] = useState<string>('todos')
  const [busca, setBusca] = useState('')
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

  /** Usuários filtrados pela busca, mas a contagem sempre olha todos. */
  const usuariosVisiveis = useMemo(() => {
    if (!dados) return []
    const b = busca.trim().toLowerCase()
    if (!b) return dados.usuarios
    return dados.usuarios.filter(
      (u) =>
        u.nome.toLowerCase().includes(b) ||
        (u.email ?? '').toLowerCase().includes(b) ||
        (u.cargo_nome ?? '').toLowerCase().includes(b),
    )
  }, [dados, busca])

  const resumo = useMemo(() => {
    if (!dados || !funcao) return { tem: 0, nao: 0, total: 0, admins: 0 }
    let tem = 0
    let admins = 0
    dados.usuarios.forEach((u) => {
      const e = estadoDaLinha(u, funcao.id, dados)
      if (e === 'admin') admins++
      else if (liberada(e)) tem++
    })
    const total = dados.usuarios.length - admins
    return { tem, nao: total - tem, total, admins }
  }, [dados, funcao])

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
      // Trabalha numa cópia para refletir na tela sem recarregar tudo.
      const copia: MatrizDados = {
        ...dados,
        porCargo: new Map(dados.porCargo),
        concedidas: new Map([...dados.concedidas].map(([k, v]) => [k, new Set(v)])),
        negadas: new Map([...dados.negadas].map(([k, v]) => [k, new Set(v)])),
      }
      const r = await aplicarEmMassa([...selecionados], funcao.id, acao, copia)

      // Quem foi salvo precisa da lista real do banco de novo; recarrego.
      const nova = await carregarMatriz()
      setDados(nova)
      setSelecionados(new Set())

      const rotulo =
        acao === 'liberar' ? 'liberada' : acao === 'bloquear' ? 'bloqueada' : 'volta ao padrão'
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
              <Select value={funcaoId} onValueChange={setFuncaoId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Escolha a função…" />
                </SelectTrigger>
                <SelectContent className="max-h-[320px]">
                  {funcoesFiltradas.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      <span className="flex items-center gap-2">
                        {f.tipo === 'acao' ? (
                          <Zap className="size-3.5 shrink-0 text-amber-600" />
                        ) : (
                          <FileText className="size-3.5 shrink-0 text-sky-600" />
                        )}
                        <span className="font-medium">{f.nome}</span>
                        <span className="text-[11px] text-muted-foreground">{f.modulo ?? '—'}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            className="h-8 w-[240px] pl-8 text-[12px]"
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          className="h-8 text-[11px] font-bold uppercase"
          onClick={selecionarTodosVisiveis}
        >
          <Users className="mr-1.5 size-3.5" />
          Todos visíveis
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
              const estado = funcao ? estadoDaLinha(u, funcao.id, dados!) : ('sem' as EstadoLinha)
              const rot = ROTULO_ESTADO[estado]
              const cargoDa = funcao ? vemDoCargo(u, funcao.id, dados!.porCargo) : false
              const marcado = selecionados.has(u.id)

              return (
                <div
                  key={u.id}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 transition-colors',
                    marcado && 'bg-amber-500/8',
                    u.isAdmin && 'opacity-90',
                  )}
                >
                  <Checkbox
                    checked={marcado}
                    disabled={u.isAdmin}
                    onCheckedChange={() => toggleUm(u.id)}
                    aria-label={`Selecionar ${u.nome}`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[13px] font-bold uppercase tracking-wide">
                        {u.nome}
                      </span>
                      {u.status && u.status.toLowerCase() !== 'ativo' && (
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

                  {/* "via cargo" só quando o cargo é a ÚNICA origem. Se a
                      pessoa tem exceção própria, o selo já diz isso e as
                      duas marcas juntas pareciam defeito. */}
                  {cargoDa && estado === 'cargo' && (
                    <span className="hidden shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground sm:block">
                      via cargo
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
        <b className="text-foreground">Como funciona:</b> a marca vem do <b>cargo</b> da pessoa.
        Liberar cria uma exceção quando o cargo não dá; bloquear vence o cargo; voltar ao cargo
        remove as duas exceções. Administradores têm acesso total e não são alterados aqui. O
        caminho por pessoa, em “Exceções por pessoa”, continua igual.
      </p>
    </div>
  )
}
