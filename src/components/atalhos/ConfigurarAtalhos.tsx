import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Loader2, Plus, Search } from 'lucide-react'
import type { AtalhoId } from '@/lib/atalhos'
import {
  catalogoPermitido,
  carregarAtalhos,
  MAX_ATALHOS,
  padraoDoCargo,
  salvarAtalhos,
} from '@/lib/atalhos-preferencia'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

/**
 * ============ CONFIGURAR ACESSOS RÁPIDOS ============
 *
 * Mesma tela em dois lugares: engrenagem na home e aba no Perfil.
 *
 * Com 40 destinos (o menu inteiro), uma lista corrida virava paredão. Então:
 *  - itens AGRUPADOS por área, como no menu;
 *  - BUSCA por nome (sem acento, como o resto do sistema) para achar
 *    "Invisalign" sem rolar;
 *  - os marcados aparecem no topo, na ordem de exibição, com ↑↓.
 *
 * Só lista o que a pessoa pode abrir (mesma permissão do `ProtectedRoute`).
 */
export function ConfigurarAtalhos({
  onSalvo,
  compacto,
}: {
  onSalvo?: (ids: AtalhoId[]) => void
  compacto?: boolean
}) {
  const { user, hasPermission, profile } = useAuth()
  const { toast } = useToast()
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [escolhidos, setEscolhidos] = useState<AtalhoId[]>([])
  const [busca, setBusca] = useState('')

  const grupos = useMemo(() => catalogoPermitido(hasPermission), [hasPermission])
  const disponiveis = useMemo(() => grupos.flatMap((g) => g.itens), [grupos])

  useEffect(() => {
    let vivo = true
    if (!user?.id) return
    carregarAtalhos(user.id).then((pref) => {
      if (!vivo) return
      const base = pref.personalizado
        ? pref.ids
        : padraoDoCargo((profile as any)?.cargo, (profile as any)?.setor_clinica)
      setEscolhidos(base)
      setCarregando(false)
    })
    return () => {
      vivo = false
    }
  }, [user?.id, profile])

  const alternar = (id: AtalhoId) => {
    setEscolhidos((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= MAX_ATALHOS) {
        toast({
          title: `Máximo de ${MAX_ATALHOS} atalhos`,
          description: 'Remova um antes de adicionar outro.',
          variant: 'destructive',
        })
        return prev
      }
      return [...prev, id]
    })
  }

  const mover = (id: AtalhoId, direcao: -1 | 1) => {
    setEscolhidos((prev) => {
      const i = prev.indexOf(id)
      const j = i + direcao
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const copia = [...prev]
      ;[copia[i], copia[j]] = [copia[j], copia[i]]
      return copia
    })
  }

  const salvar = async () => {
    setSalvando(true)
    try {
      await salvarAtalhos(escolhidos)
      toast({
        title: 'Acessos rápidos atualizados',
        description:
          escolhidos.length === 0
            ? 'A seção fica oculta na sua home.'
            : `${escolhidos.length} atalho${escolhidos.length > 1 ? 's' : ''} na sua home.`,
      })
      onSalvo?.(escolhidos)
    } catch (e: any) {
      toast({ title: 'Não foi possível salvar', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const normalizar = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()

  const filtro = normalizar(busca.trim())

  if (carregando) {
    return (
      <div className="flex items-center gap-2 py-6 text-[12px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Carregando seus atalhos…
      </div>
    )
  }

  const escolhidosNaOrdem = escolhidos
    .map((id) => disponiveis.find((a) => a.id === id))
    .filter(Boolean) as typeof disponiveis

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-3', compacto && 'gap-2')}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[12px] text-muted-foreground">
          Marque o que você usa. A <strong className="font-semibold text-foreground">ordem</strong>{' '}
          é a que aparece na home.
        </p>
        <span
          className={cn(
            'text-[11px] font-bold tabular-nums',
            escolhidos.length > 0 ? 'text-foreground' : 'text-muted-foreground',
          )}
        >
          {escolhidos.length}/{MAX_ATALHOS}
        </span>
      </div>

      {/* --- os escolhidos, na ordem --- */}
      {escolhidosNaOrdem.length > 0 && (
        <div className="rounded-lg border border-border bg-muted/30 p-2">
          <p className="mb-1.5 px-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Na sua home · nesta ordem
          </p>
          <div className="flex flex-wrap gap-1.5">
            {escolhidosNaOrdem.map((a, i) => {
              const Icone = a.icon
              return (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card py-0.5 pl-1 pr-0.5"
                >
                  <span className="tabular text-[9.5px] font-bold text-muted-foreground">
                    {i + 1}
                  </span>
                  <Icone className="size-3" style={{ color: a.cor }} />
                  <span className="max-w-[110px] truncate text-[11px] font-semibold text-foreground">
                    {a.titulo}
                  </span>
                  <button
                    type="button"
                    onClick={() => mover(a.id, -1)}
                    disabled={i === 0}
                    aria-label={`Mover ${a.titulo} para cima`}
                    className="grid size-4 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25"
                  >
                    <ChevronUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(a.id, 1)}
                    disabled={i === escolhidosNaOrdem.length - 1}
                    aria-label={`Mover ${a.titulo} para baixo`}
                    className="grid size-4 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25"
                  >
                    <ChevronDown className="size-3" />
                  </button>
                </span>
              )
            })}
          </div>
        </div>
      )}

      {/* --- busca --- */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder={`Buscar entre ${disponiveis.length} telas…`}
          className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-2 text-[12px] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* --- catálogo agrupado --- */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid gap-3 sm:grid-cols-2">
          {grupos.map(({ grupo, itens }) => {
            const filtrados = filtro
              ? itens.filter(
                  (a) =>
                    normalizar(a.titulo).includes(filtro) ||
                    normalizar(a.descricao).includes(filtro),
                )
              : itens
            if (filtrados.length === 0) return null
            return (
              <div key={grupo}>
                <p className="sticky top-0 z-10 -mx-1 mb-1 bg-card px-1 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {grupo}
                </p>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {filtrados.map((a) => {
                    const marcado = escolhidos.includes(a.id)
                    const posicao = escolhidos.indexOf(a.id) + 1
                    const Icone = a.icon
                    return (
                      <li
                        key={a.id}
                        className={cn(
                          'flex items-center gap-2.5 px-2.5 py-1.5 transition-colors',
                          marcado ? 'bg-muted/40' : 'hover:bg-muted/20',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => alternar(a.id)}
                          aria-pressed={marcado}
                          aria-label={`${marcado ? 'Remover' : 'Adicionar'} ${a.titulo}`}
                          className={cn(
                            'grid size-5 shrink-0 place-items-center rounded border transition-colors',
                            marcado
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-border-strong bg-card text-transparent hover:border-foreground/40',
                          )}
                        >
                          <Check className="size-3" strokeWidth={3} />
                        </button>

                        <span
                          className="grid size-7 shrink-0 place-items-center rounded-md"
                          style={{ background: `${a.cor}14`, color: a.cor }}
                        >
                          <Icone className="size-3.5" />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-semibold text-foreground">
                              {a.titulo}
                            </span>
                            {marcado && (
                              <span className="shrink-0 rounded bg-primary px-1 text-[9px] font-bold leading-[14px] text-primary-foreground tabular-nums">
                                {posicao}º
                              </span>
                            )}
                          </span>
                          {!compacto && (
                            <span className="block truncate text-[10.5px] text-muted-foreground">
                              {a.descricao}
                            </span>
                          )}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
          {filtro &&
            grupos.every(
              (g) =>
                !g.itens.some(
                  (a) =>
                    normalizar(a.titulo).includes(filtro) ||
                    normalizar(a.descricao).includes(filtro),
                ),
            ) && (
              <p className="py-6 text-center text-[12px] text-muted-foreground">
                Nenhuma tela com “{busca}”.
              </p>
            )}
        </div>
        {disponiveis.length === 0 && (
          <p className="py-6 text-center text-[12px] text-muted-foreground">
            Você ainda não tem acesso a nenhuma destas telas.
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border pt-2">
        <p className="text-[10.5px] leading-tight text-muted-foreground">
          {disponiveis.length} telas liberadas pelas suas permissões.
        </p>
        <Button
          size="sm"
          onClick={salvar}
          disabled={salvando}
          className="h-8 shrink-0 gap-1.5 text-[12px]"
        >
          {salvando ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          Salvar meus atalhos
        </Button>
      </div>
    </div>
  )
}
