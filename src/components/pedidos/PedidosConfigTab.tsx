import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Settings2, Save, Plus, Trash2, Mail, Loader2, ShieldCheck } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase/client'
import { criarEmail, removerEmail, listarEmails } from '@/services/alertas'

interface Excecao {
  id: string
  usuario_id: string
  motivo: string | null
  ativo: boolean
  usuario?: { nome: string; email: string }
}

export function PedidosConfigTab() {
  const { toast } = useToast()
  const [cfg, setCfg] = useState<any>(null)
  const [excecoes, setExcecoes] = useState<Excecao[]>([])
  const [emails, setEmails] = useState<any[]>([])
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const [novoExc, setNovoExc] = useState('')
  const [novoMotivo, setNovoMotivo] = useState('')
  const [novoEmailUser, setNovoEmailUser] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [carregando, setCarregando] = useState(true)

  const load = async () => {
    setCarregando(true)
    try {
      const [c, ex, em, us] = await Promise.all([
        supabase.from('pedidos_config').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('pedidos_excecoes')
          .select('*, usuario:usuarios(nome, email)')
          .order('criado_em'),
        listarEmails(),
        supabase
          .from('usuarios')
          .select('id, nome, email, cargo_id, cargo:cargos!usuarios_cargo_id_fkey(nome)')
          .eq('status', 'ativo')
          .order('nome'),
      ])
      setCfg(c.data ?? { dia_semana: 5, hora_inicio: '00:00', hora_fim: '23:59', ativo: true })
      setExcecoes((ex.data ?? []) as any)
      setEmails(em.filter((e: any) => e.escopo === 'pedido_material'))
      setFuncionarios(us.data ?? [])
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const salvarCfg = async () => {
    setSalvando(true)
    try {
      const { error } = await supabase
        .from('pedidos_config')
        .upsert({ id: 1, ...cfg, atualizado_em: new Date().toISOString() })
      if (error) throw error
      toast({ title: 'Configuração salva' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const addExcecao = async () => {
    if (!novoExc) return
    try {
      const { error } = await supabase.from('pedidos_excecoes').insert({
        usuario_id: novoExc,
        motivo: novoMotivo.trim() || null,
      })
      if (error) {
        if (error.code === '23505') throw new Error('Este funcionário já tem exceção.')
        throw error
      }
      setNovoExc('')
      setNovoMotivo('')
      await load()
      toast({ title: 'Exceção criada' })
    } catch (e: any) {
      toast({ title: 'Não foi possível', description: e.message, variant: 'destructive' })
    }
  }

  const removerExcecao = async (id: string) => {
    try {
      await supabase.from('pedidos_excecoes').delete().eq('id', id)
      await load()
      toast({ title: 'Exceção removida' })
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' })
    }
  }

  const addEmail = async () => {
    if (!novoEmailUser) return
    // o e-mail vem do CADASTRO do usuário selecionado
    const f = funcionarios.find((x) => x.id === novoEmailUser)
    if (!f?.email) {
      toast({
        title: 'Usuário sem e-mail cadastrado',
        description: 'Complete o e-mail no cadastro dele antes de adicionar.',
        variant: 'destructive',
      })
      return
    }
    try {
      await criarEmail({ escopo: 'pedido_material', email: f.email, nome: f.nome })
      setNovoEmailUser('')
      await load()
      toast({ title: 'E-mail cadastrado', description: `${f.nome} · ${f.email}` })
    } catch (e: any) {
      toast({ title: 'Não foi possível', description: e.message, variant: 'destructive' })
    }
  }

  const removerEmailById = async (id: string) => {
    await removerEmail(id)
    await load()
  }

  const DIAS = [
    ['1', 'Segunda'],
    ['2', 'Terça'],
    ['3', 'Quarta'],
    ['4', 'Quinta'],
    ['5', 'Sexta'],
    ['6', 'Sábado'],
    ['0', 'Domingo'],
  ]

  if (carregando) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* janela */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Settings2 className="size-4" /> Janela de pedidos
          </CardTitle>
          <p className="text-[12px] text-muted-foreground">
            Fora desta janela, a tela de pedido fica bloqueada — com exceção de quem estiver na
            lista abaixo.
          </p>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className="space-y-1">
            <Label className="text-[11.5px]">Dia</Label>
            <Select
              value={String(cfg?.dia_semana ?? 5)}
              onValueChange={(v) => setCfg({ ...cfg, dia_semana: Number(v) })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIAS.map(([v, t]) => (
                  <SelectItem key={v} value={v}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11.5px]">Abre às</Label>
            <Input
              type="time"
              value={(cfg?.hora_inicio ?? '00:00').substring(0, 5)}
              onChange={(e) => setCfg({ ...cfg, hora_inicio: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11.5px]">Fecha às</Label>
            <Input
              type="time"
              value={(cfg?.hora_fim ?? '23:59').substring(0, 5)}
              onChange={(e) => setCfg({ ...cfg, hora_fim: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <Button className="w-full gap-1" onClick={salvarCfg} disabled={salvando}>
              {salvando ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              Salvar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* exceções */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="size-4" /> Exceções — podem pedir fora da janela
          </CardTitle>
          <p className="text-[12px] text-muted-foreground">
            Ex.: cirurgia no meio do procedimento. Quem está aqui pede a qualquer dia e hora.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <Select value={novoExc} onValueChange={setNovoExc}>
              <SelectTrigger>
                <SelectValue placeholder="Funcionário" />
              </SelectTrigger>
              <SelectContent>
                {funcionarios.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.nome} {f.cargo?.nome ? `· ${f.cargo.nome}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={novoMotivo}
              onChange={(e) => setNovoMotivo(e.target.value)}
              placeholder="Motivo (ex.: cirurgias)"
            />
            <Button className="gap-1" onClick={addExcecao} disabled={!novoExc}>
              <Plus className="size-3.5" /> Adicionar
            </Button>
          </div>
          {excecoes.length === 0 ? (
            <p className="rounded-md border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">
              Nenhuma exceção — todos obedecem à janela.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Funcionário</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead className="w-14 text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {excecoes.map((x) => (
                  <TableRow key={x.id}>
                    <TableCell className="font-medium">{x.usuario?.nome ?? '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{x.motivo || '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => removerExcecao(x.id)}
                      >
                        <Trash2 className="size-3.5 text-red-600" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* e-mails da central */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Mail className="size-4" /> Quem recebe o e-mail de "pedido recebido"
          </CardTitle>
          <p className="text-[12px] text-muted-foreground">
            Cada pedido enviado dispara um e-mail na hora, com quem pediu, setor e itens.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* seleciona o USUÁRIO cadastrado — o e-mail vem do cadastro dele */}
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <Select value={novoEmailUser} onValueChange={setNovoEmailUser}>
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
            <Button className="gap-1" onClick={addEmail} disabled={!novoEmailUser}>
              <Plus className="size-3.5" /> Adicionar
            </Button>
          </div>
          {emails.length === 0 ? (
            <p className="rounded-md border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">
              Nenhum e-mail — o dono da conta Gmail recebe tudo por padrão.
            </p>
          ) : (
            emails.map((e) => (
              <div
                key={e.id}
                className="flex items-center justify-between border-b border-border py-1.5 last:border-0"
              >
                <div>
                  <span className="text-[12.5px] font-medium">{e.nome || e.email}</span>
                  <span className="ml-2 text-[11px] text-muted-foreground">{e.email}</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-6"
                  onClick={() => removerEmailById(e.id)}
                >
                  <Trash2 className="size-3 text-red-600" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
