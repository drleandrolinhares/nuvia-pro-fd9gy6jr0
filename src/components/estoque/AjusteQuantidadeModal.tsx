import { useEffect, useMemo, useState } from 'react'
import { Loader2, Search, ShieldAlert, History, PackageCheck } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase/client'
import { Produto } from '@/services/produtos'
import { casaBusca } from '@/components/manutencao/seletor-criavel'
import './estoque-dark-header.css'

/* ============================================================================
 * AJUSTE DE QUANTIDADE — exclusivo do administrador.
 *
 * Diferente de Entrada e Saída: aqui NÃO se registra movimentação, corrige-se
 * um número que estava errado (balanço). Entrada e Saída continuam liberadas
 * para a equipe com as permissões normais.
 *
 * Toda alteração é gravada em estoque_ajustes_qtd com autor, data/hora e
 * quantidade anterior/nova; o banco recusa edição da quantidade por quem não
 * é administrador (trigger produtos_protege_quantidade).
 * ========================================================================== */

interface AjusteHistorico {
  id: number
  quantidade_anterior: number | null
  quantidade_nova: number | null
  diferenca: number | null
  motivo: string | null
  usuario_nome: string | null
  usuario_email: string | null
  quando: string
}

export function AjusteQuantidadeModal({
  open,
  onOpenChange,
  produtos,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  produtos: Produto[]
  onSuccess: () => void
}) {
  const { toast } = useToast()
  const [busca, setBusca] = useState('')
  const [selecionado, setSelecionado] = useState<Produto | null>(null)
  const [nova, setNova] = useState('')
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [historico, setHistorico] = useState<AjusteHistorico[]>([])
  const [carregandoHist, setCarregandoHist] = useState(false)

  useEffect(() => {
    if (!open) {
      setBusca('')
      setSelecionado(null)
      setNova('')
      setMotivo('')
      setHistorico([])
    }
  }, [open])

  const lista = useMemo(() => {
    if (!busca.trim()) return produtos.slice(0, 8)
    return produtos.filter((p) => casaBusca(`${p.nome} ${p.marca ?? ''}`, busca)).slice(0, 8)
  }, [produtos, busca])

  const carregarHistorico = async (produtoId: string) => {
    setCarregandoHist(true)
    const { data } = await supabase
      .from('estoque_ajustes_qtd')
      .select('*')
      .eq('produto_id', produtoId)
      .order('quando', { ascending: false })
      .limit(10)
    setHistorico((data as AjusteHistorico[]) || [])
    setCarregandoHist(false)
  }

  const escolher = (p: Produto) => {
    setSelecionado(p)
    setNova(String(p.quantidade_estoque ?? 0))
    setBusca('')
    carregarHistorico(p.id)
  }

  const salvar = async () => {
    if (!selecionado) return
    const valor = parseInt(nova, 10)
    if (Number.isNaN(valor) || valor < 0) {
      toast({ title: 'Informe uma quantidade válida', variant: 'destructive' })
      return
    }
    if (valor === selecionado.quantidade_estoque) {
      toast({ title: 'A quantidade não mudou', variant: 'destructive' })
      return
    }
    setSalvando(true)
    try {
      const { error } = await supabase.rpc('ajustar_quantidade_estoque', {
        p_produto: selecionado.id,
        p_nova: valor,
        p_motivo: motivo.trim() || null,
      })
      if (error) throw error
      toast({
        title: 'Quantidade ajustada',
        description: `${selecionado.nome}: ${selecionado.quantidade_estoque} → ${valor}. Registrado no seu nome.`,
      })
      setSelecionado(null)
      setMotivo('')
      onSuccess()
      onOpenChange(false)
    } catch (e: any) {
      toast({
        title: 'Não foi possível ajustar',
        description: e?.message,
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  const diferenca = selecionado ? parseInt(nova || '0', 10) - selecionado.quantidade_estoque : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageCheck className="size-5 text-amber-500" />
            Ajustar quantidade em estoque
          </DialogTitle>
          <DialogDescription>
            Corrige o número atual — para balanço. Não gera entrada nem saída, e não altera o
            histórico de movimentações.
          </DialogDescription>
        </DialogHeader>

        {!selecionado ? (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                autoFocus
                className="pl-8"
                placeholder="Buscar produto por nome, marca ou iniciais…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {lista.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => escolher(p)}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2 text-left hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {p.nome}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">
                      {[p.marca, p.salas?.nome || p.sala].filter(Boolean).join(' · ') || '—'}
                    </span>
                  </span>
                  <Badge variant="outline" className="shrink-0 font-mono text-[11px]">
                    {p.quantidade_estoque}
                  </Badge>
                </button>
              ))}
              {lista.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-500">
                  Nenhum produto encontrado.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {selecionado.nome}
              </p>
              <p className="text-[11.5px] text-slate-500">
                {[selecionado.marca, selecionado.salas?.nome || selecionado.sala]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Quantidade atual</Label>
                <div className="flex h-10 items-center rounded-md border border-slate-200 bg-slate-100 px-3 font-mono text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {selecionado.quantidade_estoque}
                </div>
              </div>
              <div>
                <Label htmlFor="nova_qtd" className="text-xs">
                  Nova quantidade (contada)
                </Label>
                <Input
                  id="nova_qtd"
                  type="number"
                  min="0"
                  value={nova}
                  onChange={(e) => setNova(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            {diferenca !== 0 && (
              <p
                className={`text-[12px] font-medium ${diferenca > 0 ? 'text-emerald-600' : 'text-red-600'}`}
              >
                {diferenca > 0 ? '+' : ''}
                {diferenca} unidade(s) em relação ao sistema
              </p>
            )}

            <div>
              <Label htmlFor="motivo" className="text-xs">
                Motivo do ajuste
              </Label>
              <Input
                id="motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ex.: balanço de estoque · contagem física"
              />
            </div>

            <div className="rounded-lg border border-amber-300/50 bg-amber-50 p-2.5 dark:bg-amber-950/20">
              <p className="flex items-start gap-1.5 text-[11.5px] leading-snug text-amber-800 dark:text-amber-200">
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                Este ajuste fica registrado com o seu nome e a data/hora, e não pode ser editado nem
                apagado depois.
              </p>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <History className="size-3" /> últimos ajustes deste produto
              </p>
              {carregandoHist ? (
                <div className="flex justify-center py-3">
                  <Loader2 className="size-4 animate-spin text-slate-400" />
                </div>
              ) : historico.length === 0 ? (
                <p className="py-2 text-[12px] text-slate-500">Nenhum ajuste anterior.</p>
              ) : (
                <ul className="space-y-1">
                  {historico.map((h) => (
                    <li key={h.id} className="text-[11.5px] text-slate-600 dark:text-slate-400">
                      <span className="font-mono font-medium">
                        {h.quantidade_anterior} → {h.quantidade_nova}
                      </span>{' '}
                      · {h.usuario_nome || h.usuario_email} ·{' '}
                      {new Date(h.quando).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {h.motivo ? ` · ${h.motivo}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          {selecionado && (
            <>
              <Button variant="outline" onClick={() => setSelecionado(null)}>
                Trocar produto
              </Button>
              <Button onClick={salvar} disabled={salvando}>
                {salvando && <Loader2 className="mr-1.5 size-4 animate-spin" />}
                Ajustar quantidade
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
