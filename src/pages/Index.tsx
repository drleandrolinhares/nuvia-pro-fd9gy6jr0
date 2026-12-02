import { useEffect, useMemo, useState, type ElementType, type ReactNode } from 'react'
import {
  Calendar,
  Cake,
  CheckCircle2,
  MessageSquare,
  Package,
  Target,
  TrendingDown,
  Wallet,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  LayoutDashboard,
  Boxes,
  RefreshCw,
  Clock,
  Users,
  ShieldCheck,
  Activity,
  Briefcase,
  CalendarDays,
  FileText,
  Handshake,
  Landmark,
  Wrench,
  GraduationCap,
  CircleDollarSign,
  ChevronDown,
  Plus,
  Settings2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  atalhosDaHome,
  carregarAtalhos,
  lerPreferencia,
  MAX_ATALHOS,
  type PreferenciaAtalhos,
} from '@/lib/atalhos-preferencia'
import { ConfigurarAtalhos } from '@/components/atalhos/ConfigurarAtalhos'
import { GestaoRH } from '@/components/rh/GestaoRH'
import { supabase } from '@/lib/supabase/client'
import { fetchProdutos, Produto } from '@/services/produtos'
import { SyncIndicator } from '@/components/ui/sync-indicator'
import { useCache } from '@/hooks/use-cache'
import { useAuth } from '@/hooks/use-auth'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * ============ PÁGINA INICIAL ============
 *
 * A lista de ACESSOS RÁPIDOS que existia aqui (10 cards fixos, iguais para
 * todo mundo) mudou de lugar em 02/12/2026: virou catálogo em
 * `@/lib/atalhos` + preferência por pessoa em `@/lib/atalhos-preferencia`.
 *
 * Motivo (Leandro): "tem coisa que é melhor para um, mas não é para o outro...
 * se for agradar todo mundo, teria que colocar infinitos atalhos". Agora cada
 * um escolhe até MAX_ATALHOS, na ordem que quiser, e a seção fica recolhida
 * como os acessos do iPhone.
 */

const Index = () => {
  const { user, profile, isAdmin, hasPermission } = useAuth()
  const { toast } = useToast()

  const [abertos, setAbertos] = useState(false)
  const [configAtalhos, setConfigAtalhos] = useState(false)
  const [preferencia, setPreferencia] = useState<PreferenciaAtalhos>({
    ids: [],
    personalizado: false,
  })

  useEffect(() => {
    if (!user?.id) return
    let vivo = true
    carregarAtalhos(user.id).then((p) => {
      if (vivo) setPreferencia(p)
    })
    // a engrenagem (e a aba do Perfil) avisa por evento: sem F5
    const aoMudar = (ev: Event) => {
      const d = (ev as CustomEvent).detail
      if (d) setPreferencia(lerPreferencia(d))
    }
    window.addEventListener('atalhos_alterados', aoMudar)
    return () => {
      vivo = false
      window.removeEventListener('atalhos_alterados', aoMudar)
    }
  }, [user?.id])

  const atalhos = useMemo(
    () =>
      atalhosDaHome({
        preferencia,
        cargo: (profile as any)?.cargo,
        setor: (profile as any)?.setor_clinica,
        hasPermission,
      }),
    [preferencia, profile, hasPermission],
  )

  const [produtos, setProdutos] = useState<Produto[]>([])
  const [loadingMeta, setLoadingMeta] = useState(true)
  const [loadingEstoque, setLoadingEstoque] = useState(true)
  const [loadingUsuarios, setLoadingUsuarios] = useState(true)
  const [loadingSAC, setLoadingSAC] = useState(true)
  const [todosUsuarios, setTodosUsuarios] = useState<any[]>([])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [possuiCarteira, setPossuiCarteira] = useState(false)
  const [saldoAtual, setSaldoAtual] = useState(0)
  const [saldoPerdido, setSaldoPerdido] = useState(0)
  const [minhasDemandas, setMinhasDemandas] = useState<any[]>([])
  const [metaFaturamento, setMetaFaturamento] = useState<{ valor: number } | null>(null)
  const [faturamentoAtual, setFaturamentoAtual] = useState(0)
  const [evolucao, setEvolucao] = useState<any[]>([])
  const [aniversariantes, setAniversariantes] = useState<any[]>([])

  const {
    data: kpis,
    loading: loadingKpis,
    refresh: refreshKpis,
  } = useCache<any>({
    key: `dashboard-kpis-${user?.id ?? 'anon'}`,
    ttl: 1000 * 60 * 2,
    fetcher: async () => {
      const { data, error } = await supabase.rpc('dashboard_kpis' as any)
      if (error) throw error
      return data
    },
    enabled: !!user?.id,
  })

  useEffect(() => {
    let vivo = true
    const carregarMeta = async () => {
      try {
        const { data } = await supabase
          .from('configuracoes')
          .select('valor')
          .eq('chave', 'meta_faturamento')
          .maybeSingle()
        if (vivo && data) setMetaFaturamento({ valor: Number((data as any).valor) || 0 })
      } catch {
        /* sem meta configurada */
      } finally {
        if (vivo) setLoadingMeta(false)
      }
    }
    carregarMeta()
    return () => {
      vivo = false
    }
  }, [])

  useEffect(() => {
    let vivo = true
    const carregarEstoque = async () => {
      try {
        // ATENÇÃO: `fetchProdutos()` devolve { data, error }, não o array.
        // Na reescrita de 02/12/2026 eu tratei como array e a página inteira
        // caiu no ErrorBoundary com "produtos.filter is not a function".
        const { data, error } = await fetchProdutos()
        if (error) throw error
        if (vivo) setProdutos(data ?? [])
      } catch {
        /* sem estoque */
      } finally {
        if (vivo) setLoadingEstoque(false)
      }
    }
    carregarEstoque()
    return () => {
      vivo = false
    }
  }, [])

  useEffect(() => {
    let vivo = true
    const carregarUsuarios = async () => {
      try {
        const { data } = await supabase
          .from('usuarios')
          .select('id, nome, avatar_url, cargo_id, data_nascimento, status')
          .eq('status', 'ativo')
        if (vivo) setTodosUsuarios(data ?? [])
      } catch {
        /* sem usuarios */
      } finally {
        if (vivo) setLoadingUsuarios(false)
      }
    }
    carregarUsuarios()
    return () => {
      vivo = false
    }
  }, [])

  useEffect(() => {
    let vivo = true
    const carregarSAC = async () => {
      try {
        const { data } = await (supabase as any)
          .from('sac_demandas')
          .select('*')
          .order('criado_em', { ascending: false })
          .limit(50)
        if (vivo && user?.id) {
          setMinhasDemandas((data ?? []).filter((d: any) => d.responsavel_id === user.id))
        }
      } catch {
        /* sem sac */
      } finally {
        if (vivo) setLoadingSAC(false)
      }
    }
    carregarSAC()
    return () => {
      vivo = false
    }
  }, [user?.id])

  /**
   * ITENS CRÍTICOS — correção de 02/12/2026.
   *
   * A versão anterior lia `p.estoque_atual` e `p.estoque_minimo`, colunas que
   * NÃO existem: as certas são `quantidade_estoque` e `quantidade_minima`.
   * Com `?? 0` dos dois lados, `0 <= 0` dava TRUE em toda linha e o KPI
   * mostrava 294 — o catálogo inteiro — em vez dos itens abaixo do mínimo.
   * Conferido no banco: 72 produtos com quantidade_estoque <= quantidade_minima
   * de um total de 294.
   */
  const estoqueCritico = useMemo(
    () =>
      produtos.filter(
        (p: any) => Number(p.quantidade_estoque ?? 0) <= Number(p.quantidade_minima ?? 0),
      ),
    [produtos],
  )

  /**
   * FATURAMENTO DO MÊS — também estava zerado na reescrita de 02/12/2026:
   * o estado existia, mas ninguém o alimentava, então o card mostrava R$ 0
   * para todo mundo. Agora soma `vendas_confirmadas.valor_tratamento` do mês
   * corrente (mesma tabela e mesma coluna que o Comercial usa).
   */
  useEffect(() => {
    let vivo = true
    const carregarFaturamento = async () => {
      const inicio = new Date()
      inicio.setDate(1)
      inicio.setHours(0, 0, 0, 0)
      const { data } = await supabase
        .from('vendas_confirmadas')
        .select('valor_tratamento')
        .gte('data_fechamento', inicio.toISOString().slice(0, 10))
      if (vivo && data) {
        setFaturamentoAtual(
          (data as any[]).reduce((s, v) => s + Number(v.valor_tratamento ?? 0), 0),
        )
      }
    }
    carregarFaturamento()
    return () => {
      vivo = false
    }
  }, [])

  return (
    <div className="space-y-5">
      {/* cabeçalho da página */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-foreground">Visão geral</h1>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            O que está acontecendo na clínica hoje.
          </p>
        </div>
        <Badge
          variant="outline"
          className="gap-1.5 px-2.5 py-1 text-[11px] font-semibold capitalize"
        >
          <Calendar className="size-3.5" />
          {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
        </Badge>
      </div>

      {/* ===== ACESSOS RÁPIDOS — recolhido, como no iPhone (02/12/2026) =====
          Pedido do Leandro: "fazer com que estes acessos rápidos ficassem
          ocultos, tipo acessos do iPhone... clicando abre as opções". Cada
          pessoa escolhe os seus (até MAX_ATALHOS) pela engrenagem — "cada
          usuário teria sua realidade que mais usa".

          Antes eram 10 cards fixos, com título e descrição, iguais para todos:
          ocupavam meia tela e empurravam os KPIs para baixo. Agora é uma linha
          fechada; aberta, mostra ícones redondos (8 cabem numa linha, 8 cards
          não caberiam). */}
      {atalhos.length > 0 && (
        <section aria-labelledby="acessos-rapidos">
          <div className="mb-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAbertos((v) => !v)}
              aria-expanded={abertos}
              aria-controls="lista-atalhos"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronDown
                className={cn('size-3.5 transition-transform', !abertos && '-rotate-90')}
              />
              <span id="acessos-rapidos">Acessos rápidos</span>
              <span className="rounded bg-muted px-1 text-[10px] font-bold leading-[16px] tabular-nums text-muted-foreground">
                {atalhos.length}
              </span>
            </button>
            <div className="h-px flex-1 bg-border/70" />
            <button
              type="button"
              onClick={() => setConfigAtalhos(true)}
              title="Escolher meus atalhos"
              aria-label="Configurar acessos rápidos"
              className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Settings2 className="size-3.5" />
            </button>
          </div>

          {abertos && (
            <div id="lista-atalhos" className="flex flex-wrap items-start gap-2">
              {atalhos.map((a) => {
                const Icone = a.icon
                return (
                  <Link
                    key={a.id}
                    to={a.url}
                    title={`${a.titulo} — ${a.descricao}`}
                    className="group flex w-[76px] flex-col items-center gap-1.5 rounded-lg p-1.5 text-center transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span
                      className="grid size-11 place-items-center rounded-full transition-transform group-hover:scale-105"
                      style={{ background: `${a.cor}16`, color: a.cor }}
                    >
                      <Icone className="size-5" />
                    </span>
                    <span className="line-clamp-2 text-[10.5px] font-semibold leading-tight text-foreground">
                      {a.titulo}
                    </span>
                  </Link>
                )
              })}
              <button
                type="button"
                onClick={() => setConfigAtalhos(true)}
                className="group flex w-[76px] flex-col items-center gap-1.5 rounded-lg p-1.5 text-center transition-colors hover:bg-muted/60"
              >
                <span className="grid size-11 place-items-center rounded-full border border-dashed border-border-strong text-muted-foreground transition-colors group-hover:border-foreground/40 group-hover:text-foreground">
                  <Plus className="size-5" />
                </span>
                <span className="text-[10.5px] font-semibold leading-tight text-muted-foreground">
                  Editar
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* PAINEL DA ENGRENAGEM — mesma configuração da aba do Perfil, aberta
          aqui para ajustar no lugar onde a pessoa pensa no assunto. */}
      {configAtalhos && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Settings2 className="size-4 text-muted-foreground" />
                <h3 className="text-[14px] font-bold text-foreground">Meus acessos rápidos</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfigAtalhos(false)}
                aria-label="Fechar"
                className="grid size-7 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden px-4 py-3">
              <ConfigurarAtalhos
                compacto
                onSalvo={(ids) => {
                  setPreferencia({ ids, personalizado: true })
                  setConfigAtalhos(false)
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ---- SALDO DE CARTEIRA ---- */}
      {possuiCarteira && (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-center gap-3 p-4 sm:p-4">
              <span className="grid size-9 place-items-center rounded-lg bg-success/10 text-success">
                <Wallet className="size-4" />
              </span>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Saldo em carteira
                </p>
                <p className="tabular text-[19px] font-bold text-foreground">
                  {saldoAtual.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 p-4 sm:p-4">
              <span className="grid size-9 place-items-center rounded-lg bg-destructive/10 text-destructive">
                <TrendingDown className="size-4" />
              </span>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                  Perdido no mês
                </p>
                <p className="tabular text-[19px] font-bold text-foreground">
                  {saldoPerdido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ---- KPIs ---- */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4 sm:p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Boxes className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Itens críticos
              </p>
              <p className="tabular text-[19px] font-bold text-foreground">
                {loadingEstoque ? '—' : estoqueCritico.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4 sm:p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Users className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Equipe ativa
              </p>
              <p className="tabular text-[19px] font-bold text-foreground">
                {loadingUsuarios ? '—' : todosUsuarios.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4 sm:p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <Activity className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Minhas demandas
              </p>
              <p className="tabular text-[19px] font-bold text-foreground">
                {loadingSAC ? '—' : minhasDemandas.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4 sm:p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
              <ShieldCheck className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                Faturamento
              </p>
              <p className="tabular text-[19px] font-bold text-foreground">
                {faturamentoAtual.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ---- ALERTA DE ESTOQUE ---- */}
      {estoqueCritico.length > 0 && (
        <Card className="border-warning/30 bg-warning/[0.06]">
          <CardContent className="flex items-start gap-3 p-4 sm:p-4">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-semibold text-foreground">
                {estoqueCritico.length} item(ns) no estoque mínimo
              </p>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                {estoqueCritico
                  .slice(0, 4)
                  .map((p: any) => p.nome)
                  .join(' · ')}
                {estoqueCritico.length > 4 && ` e mais ${estoqueCritico.length - 4}`}
              </p>
            </div>
            <Button asChild size="sm" variant="outline" className="h-7 gap-1 text-[11.5px]">
              <Link to="/estoque">
                Ver estoque <ArrowRight className="size-3" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ---- GESTÃO RH (só para quem tem) ---- */}
      {(isAdmin || hasPermission(['Acessar Performance'])) && <GestaoRH />}

      <div className="flex items-center justify-between pt-1">
        <SyncIndicator />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => refreshKpis()}
          disabled={loadingKpis}
          className="gap-1.5 text-[11.5px] text-muted-foreground"
        >
          <RefreshCw className={cn('size-3.5', loadingKpis && 'animate-spin')} />
          Atualizar
        </Button>
      </div>
    </div>
  )
}

export default Index
