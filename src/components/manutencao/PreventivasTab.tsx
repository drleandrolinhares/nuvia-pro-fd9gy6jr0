import { useMemo, useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import {
  CalendarClock,
  Plus,
  Mail,
  Trash2,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { criarEmail, removerEmail, type AlertaEmail, ROTULO_ESCOPO } from '@/services/alertas'

export interface PreventivaItem {
  id: string
  numero: number | null
  ativo_nome: string
  setor_nome: string | null
  descricao_problema: string | null
  data_abertura: string
  data_agendada: string | null
  status: string
  fornecedor_nome: string | null
  email_alerta_para: string[] | null
  email_alerta_enviado_em: string | null
}

const HOJE = () => new Date(new Date().toDateString())

function diasAte(iso: string) {
  const alvo = new Date(iso.substring(0, 10) + 'T12:00:00')
  return Math.round((alvo.getTime() - HOJE().getTime()) / 86400000)
}

const fmtData = (iso?: string | null) =>
  iso ? new Date(iso.substring(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '—'

/** janela de acompanhamento sugerida por distância */
function janela(dias: number) {
  if (dias < 0)
    return { rotulo: 'Atrasada', classe: 'border-red-500/50 bg-red-500/15 text-red-700' }
  if (dias === 0)
    return { rotulo: 'Hoje', classe: 'border-amber-500/50 bg-amber-500/15 text-amber-800' }
  if (dias <= 7)
    return {
      rotulo: 'Próximos 7 dias',
      classe: 'border-amber-500/50 bg-amber-500/15 text-amber-800',
    }
  if (dias <= 30)
    return {
      rotulo: 'Próximos 30 dias',
      classe: 'border-sky-500/50 bg-sky-500/15 text-sky-800',
    }
  return {
    rotulo: 'Futuro',
    classe: 'border-slate-400/40 bg-slate-500/10 text-slate-700',
  }
}

export function PreventivasTab({
  preventivas,
  emailsGlobais,
  emailsAtivos,
  carregando,
  onNovoEmail,
  onRemoverEmail,
}: {
  preventivas: PreventivaItem[]
  emailsGlobais: AlertaEmail[]
  emailsAtivos: Record<string, AlertaEmail[]>
  carregando: boolean
  onNovoEmail: (ativoId: string, email: string, nome?: string) => Promise<void>
  onRemoverEmail: (id: string) => Promise<void>
}) {
  const [filtro, setFiltro] = useState<'todas' | '7' | '30' | '90' | 'atrasadas'>('todas')
  const [emailModal, setEmailModal] = useState<PreventivaItem | null>(null)
  const [novoEmailUser, setNovoEmailUser] = useState('')
  const [funcionarios, setFuncionarios] = useState<
    { id: string; nome: string; email: string; cargos?: { nome: string } | null }[]
  >([])
  const [salvando, setSalvando] = useState(false)
  const { toast } = useToast()

  // usuários cadastrados (o e-mail vem do cadastro, não é digitado)
  useEffect(() => {
    let vivo = true
    supabase
      .from('usuarios')
      .select('id, nome, email, cargo:cargos!usuarios_cargo_id_fkey(nome)')
      .eq('status', 'ativo')
      .order('nome')
      .then(({ data }: any) => {
        if (vivo) setFuncionarios(data ?? [])
      })
    return () => {
      vivo = false
    }
  }, [])

  const ordenadas = useMemo(
    () =>
      [...preventivas].sort((a, b) =>
        (a.data_agendada ?? a.data_abertura).localeCompare(b.data_agendada ?? b.data_abertura),
      ),
    [preventivas],
  )

  const filtradas = useMemo(() => {
    if (filtro === 'todas') return ordenadas
    return ordenadas.filter((p) => {
      const d = diasAte(p.data_agendada ?? p.data_abertura)
      if (filtro === 'atrasadas') return d < 0
      return d >= 0 && d <= Number(filtro)
    })
  }, [ordenadas, filtro])

  const contagem = useMemo(() => {
    const c = { atrasadas: 0, sete: 0, trinta: 0, total: ordenadas.length }
    for (const p of ordenadas) {
      const d = diasAte(p.data_agendada ?? p.data_abertura)
      if (d < 0) c.atrasadas++
      if (d >= 0 && d <= 7) c.sete++
      if (d >= 0 && d <= 30) c.trinta++
    }
    return c
  }, [ordenadas])

  const salvarEmail = async () => {
    if (!emailModal) return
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
    setSalvando(true)
    try {
      await onNovoEmail(emailModal.id, f.email, f.nome)
      setNovoEmailUser('')
      toast({ title: 'E-mail cadastrado', description: `${f.nome} · ${f.email}` })
    } catch (e: any) {
      toast({ title: 'Não foi possível salvar', description: e.message, variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* resumo */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">Atrasadas</p>
            <p
              className={`text-2xl font-bold tabular-nums ${contagem.atrasadas > 0 ? 'text-red-600' : ''}`}
            >
              {contagem.atrasadas}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
              Próximos 7 dias
            </p>
            <p className="text-2xl font-bold tabular-nums text-amber-700">{contagem.sete}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
              Próximos 30 dias
            </p>
            <p className="text-2xl font-bold tabular-nums text-sky-700">{contagem.trinta}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[10.5px] uppercase tracking-wide text-muted-foreground">
              Total programado
            </p>
            <p className="text-2xl font-bold tabular-nums">{contagem.total}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <CalendarClock className="size-4" /> Preventivas programadas
              </CardTitle>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Todo agendamento futuro, ordenado pela data — com aviso automático por e-mail.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['todas', `Todas (${contagem.total})`],
                  ['atrasadas', `Atrasadas (${contagem.atrasadas})`],
                  ['7', `7 dias (${contagem.sete})`],
                  ['30', `30 dias (${contagem.trinta})`],
                  ['90', '90 dias'],
                ] as const
              ).map(([k, label]) => (
                <Button
                  key={k}
                  size="sm"
                  variant={filtro === k ? 'default' : 'outline'}
                  className="h-7 px-2.5 text-[11.5px]"
                  onClick={() => setFiltro(k)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {carregando ? (
            <div className="flex justify-center py-10">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtradas.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto mb-2 size-7 text-emerald-600" />
              <p className="text-[13px] font-medium">Nenhuma preventiva neste recorte.</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Agende uma nova ordem do tipo preventiva para ela aparecer aqui.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14 text-center">Nº</TableHead>
                  <TableHead>Equipamento</TableHead>
                  <TableHead>Serviço programado</TableHead>
                  <TableHead className="whitespace-nowrap">Data</TableHead>
                  <TableHead className="w-24 text-center">Falta</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead className="w-20 text-center">E-mails</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((p) => {
                  const data = p.data_agendada ?? p.data_abertura
                  const d = diasAte(data)
                  const j = janela(d)
                  const emails = [...emailsGlobais, ...(emailsAtivos[p.id] ?? [])]
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="text-center text-xs tabular-nums text-muted-foreground">
                        {p.numero ?? '—'}
                      </TableCell>
                      <TableCell className="max-w-[220px]">
                        <div className="font-medium">{p.ativo_nome}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {p.setor_nome || '—'}
                          {p.fornecedor_nome ? ` · ${p.fornecedor_nome}` : ''}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[260px]">
                        <span
                          className="block truncate text-[12.5px]"
                          title={p.descricao_problema ?? ''}
                        >
                          {p.descricao_problema || 'Não descrito'}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-[12.5px] font-medium">
                        {fmtData(data)}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`text-[12px] font-semibold tabular-nums ${d < 0 ? 'text-red-600' : d <= 7 ? 'text-amber-700' : 'text-muted-foreground'}`}
                        >
                          {d < 0 ? `${Math.abs(d)}d atrás` : d === 0 ? 'hoje' : `${d}d`}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={j.classe}>
                          {j.rotulo}
                        </Badge>
                        {p.email_alerta_enviado_em && (
                          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-emerald-700">
                            <Mail className="size-2.5" /> avisado
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 px-2 text-[11px]"
                          onClick={() => setEmailModal(p)}
                        >
                          <Mail className="size-3" />
                          {emails.length > 0 ? emails.length : 'nenhum'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* modal de e-mails da preventiva */}
      <Dialog open={!!emailModal} onOpenChange={(o) => !o && setEmailModal(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="size-4" /> Avisos por e-mail
            </DialogTitle>
            <DialogDescription>
              {emailModal?.ativo_nome} ·{' '}
              {fmtData(emailModal?.data_agendada ?? emailModal?.data_abertura)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Quem é avisado
            </p>
            {emailsGlobais.length > 0 && (
              <div className="rounded-md border border-border bg-muted/40 p-2">
                <p className="mb-1 text-[10.5px] font-medium text-muted-foreground">
                  Valem para todas as preventivas
                </p>
                {emailsGlobais.map((e) => (
                  <div key={e.id} className="flex items-center justify-between text-[12px]">
                    <span className="truncate">{e.email}</span>
                    <Badge variant="outline" className="text-[9.5px]">
                      geral
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {(emailsAtivos[emailModal?.id ?? ''] ?? []).length === 0 ? (
              <p className="rounded-md border border-dashed border-border py-3 text-center text-[12px] text-muted-foreground">
                Nenhum e-mail só desta preventiva.
              </p>
            ) : (
              (emailsAtivos[emailModal?.id ?? ''] ?? []).map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{e.email}</p>
                    {e.nome && <p className="text-[10.5px] text-muted-foreground">{e.nome}</p>}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    onClick={async () => {
                      await onRemoverEmail(e.id)
                      toast({ title: 'E-mail removido' })
                    }}
                  >
                    <Trash2 className="size-3.5 text-red-600" />
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2 rounded-lg border border-border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Adicionar e-mail
            </p>
            <div className="space-y-1">
              <Label className="text-[11.5px]">Usuário cadastrado *</Label>
              <Select value={novoEmailUser} onValueChange={setNovoEmailUser}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar usuário" />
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
            </div>
            <Button
              size="sm"
              className="w-full gap-1"
              onClick={salvarEmail}
              disabled={salvando || !novoEmailUser}
            >
              {salvando ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
              Cadastrar
            </Button>
            <p className="text-[10px] leading-snug text-muted-foreground">
              O e-mail vem do cadastro do usuário. Pode cadastrar quantos quiser — o aviso sai na
              data programada, uma única vez.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function IconeFalta({ dias }: { dias: number }) {
  if (dias < 0) return <AlertTriangle className="size-3.5 text-red-600" />
  if (dias === 0) return <Clock className="size-3.5 text-amber-600" />
  return <Clock className="size-3.5 text-muted-foreground" />
}

export { ROTULO_ESCOPO }
