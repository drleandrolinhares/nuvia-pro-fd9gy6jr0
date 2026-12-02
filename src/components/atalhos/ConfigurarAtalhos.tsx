import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Loader2, Lock, Plus } from 'lucide-react'
import { CATALOGO_ATALHOS, type AtalhoId } from '@/lib/atalhos'
import {
  MAX_ATALHOS,
  carregarAtalhos,
  lerPreferencia,
  salvarAtalhos,
  padraoDoCargo,
} from '@/lib/atalhos-preferencia'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

/**
 * ============ CONFIGURAR ACESSOS RÁPIDOS ============
 *
 * Mesma tela em dois lugares (pedido de 02/12/2026):
 *  - na engrenagem ao lado do título "Acessos rápidos", na home, para ajustar
 *    na hora em que a pessoa pensa no assunto;
 *  - na aba "Acessos rápidos" do Perfil.
 *
 * Regras:
 *  - só lista o que a pessoa PODE abrir (permissão da rota). Atalho sem
 *    permissão não é oferecido — seria promessa que não se cumpre;
 *  - a ORDEM é a de exibição: o primeiro é o mais usado;
 *  - limite de MAX_ATALHOS (8). Sem limite, cada um marca tudo e volta o
 *    problema de ter dez cards que ninguém lê;
 *  - pode salvar ZERO: aí a seção some da home daquela pessoa.
 */
export function ConfigurarAtalhos({
  onSalvo,
  compacto,
}: {
  onSalvo?: (ids: AtalhoId[]) => void
  compacto?: boolean
}) {
  const { user, hasPermission, profile } = useAuth()
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [escolhidos, setEscolhidos] = useState<AtalhoId[]>([])

  // o que a pessoa pode abrir
  const disponiveis = useMemo(
    () => CATALOGO_ATALHOS.filter((a) => !a.permission || hasPermission(a.permission)),
    [hasPermission],
  )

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

  if (carregando) {
    return (
      <div className="flex items-center gap-2 py-6 text-[12px] text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Carregando seus atalhos…
      </div>
    )
  }

  return (
    <div className={cn('space-y-3', compacto && 'space-y-2')}>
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

      <ul className="divide-y divide-border rounded-lg border border-border">
        {disponiveis.map((a) => {
          const marcado = escolhidos.includes(a.id)
          const posicao = escolhidos.indexOf(a.id) + 1
          const Icone = a.icon
          return (
            <li
              key={a.id}
              className={cn(
                'flex items-center gap-2.5 px-2.5 py-2 transition-colors',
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

              {/* ordem só faz sentido para o que está marcado */}
              {marcado && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => mover(a.id, -1)}
                    disabled={posicao === 1}
                    aria-label={`Mover ${a.titulo} para cima`}
                    className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25 disabled:hover:bg-transparent"
                  >
                    <ChevronUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(a.id, 1)}
                    disabled={posicao === escolhidos.length}
                    aria-label={`Mover ${a.titulo} para baixo`}
                    className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-25 disabled:hover:bg-transparent"
                  >
                    <ChevronDown className="size-3.5" />
                  </button>
                </span>
              )}
            </li>
          )
        })}
        {disponiveis.length === 0 && (
          <li className="px-3 py-4 text-center text-[12px] text-muted-foreground">
            <Lock className="mx-auto mb-1 size-4 opacity-50" />
            Você ainda não tem acesso a nenhuma destas telas.
          </li>
        )}
      </ul>

      {disponiveis.length < CATALOGO_ATALHOS.length && (
        <p className="text-[10.5px] leading-relaxed text-muted-foreground">
          A lista mostra só as telas que suas permissões liberam. Para ter acesso a outra, fale com
          o administrador.
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-0.5">
        <Button size="sm" onClick={salvar} disabled={salvando} className="h-8 gap-1.5 text-[12px]">
          {salvando ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
          Salvar meus atalhos
        </Button>
      </div>
    </div>
  )
}
