import { useState, useEffect } from 'react'
import { Mail, Plus, Trash2, Loader2, TriangleAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase/client'
import { criarEmail, removerEmail, listarEmails } from '@/services/alertas'

/**
 * Quem recebe os e-mails do ESTOQUE.
 *
 * Hoje o estoque dispara e-mail em um caso (alerta em tempo real):
 *  - ESTOQUE CRÍTICO: o item cruzou o mínimo — avisa no ato, sem relatório.
 *
 * Os destinatários ficam na tabela `alerta_emails` por escopo — a MESMA
 * mecânica da aba de configuração de Pedidos ("pedido_material"), então o
 * comportamento é igual nos dois módulos.
 */
export function EstoqueEmailsCard() {
  const { toast } = useToast()
  const [emails, setEmails] = useState<any[]>([])
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const [novo, setNovo] = useState('')
  const [carregando, setCarregando] = useState(true)

  const load = async () => {
    setCarregando(true)
    try {
      const [em, us] = await Promise.all([
        listarEmails(),
        supabase
          .from('usuarios')
          .select('id, nome, email, cargo:cargos!usuarios_cargo_id_fkey(nome)')
          .eq('status', 'ativo')
          .order('nome'),
      ])
      setEmails((em || []).filter((e: any) => e.escopo === 'estoque_critico'))
      setFuncionarios(us.data ?? [])
    } catch (e: any) {
      toast({
        title: 'Erro ao carregar destinatários',
        description: e.message,
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addEmail = async () => {
    if (!novo) return
    const f = funcionarios.find((x) => x.id === novo)
    if (!f?.email) {
      toast({
        title: 'Usuário sem e-mail cadastrado',
        description: 'Complete o e-mail no cadastro dele antes de adicionar.',
        variant: 'destructive',
      })
      return
    }
    try {
      await criarEmail({ escopo: 'estoque_critico', email: f.email, nome: f.nome })
      setNovo('')
      await load()
      toast({ title: 'E-mail cadastrado', description: `${f.nome} · ${f.email}` })
    } catch (e: any) {
      toast({ title: 'Não foi possível', description: e.message, variant: 'destructive' })
    }
  }

  const remover = async (id: string) => {
    try {
      await removerEmail(id)
      await load()
    } catch (e: any) {
      toast({ title: 'Erro ao remover', description: e.message, variant: 'destructive' })
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Mail className="size-4" /> Quem recebe os e-mails do estoque
        </CardTitle>
        <p className="text-[12px] text-muted-foreground">
          Alerta em tempo real quando um item <strong>cruza o mínimo</strong> (estoque crítico). O
          aviso dispara no ato — não é relatório diário — e só volta quando o item for reposto e
          cair no mínimo de novo.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <Select value={novo} onValueChange={setNovo}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar usuário cadastrado" />
            </SelectTrigger>
            <SelectContent>
              {funcionarios.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.nome}
                  {f.cargo?.nome ? ` · ${f.cargo.nome}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button className="gap-1" onClick={addEmail} disabled={!novo}>
            <Plus className="size-3.5" /> Adicionar
          </Button>
        </div>

        {carregando ? (
          <div className="flex justify-center py-3">
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          </div>
        ) : emails.length === 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2.5">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
            <p className="text-[11.5px] leading-snug text-amber-800 dark:text-amber-400">
              Nenhum destinatário — os alertas de estoque crítico{' '}
              <strong>não chegam a ninguém</strong>. Adicione pelo menos um e-mail.
            </p>
          </div>
        ) : (
          emails.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between border-b border-border py-1.5 last:border-0"
            >
              <div className="min-w-0">
                <span className="text-[12.5px] font-medium">{e.nome || e.email}</span>
                <span className="ml-2 text-[11px] text-muted-foreground">{e.email}</span>
              </div>
              <Button
                size="icon"
                variant="ghost"
                className="size-6"
                onClick={() => remover(e.id)}
                title="Remover destinatário"
              >
                <Trash2 className="size-3 text-red-600" />
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}
