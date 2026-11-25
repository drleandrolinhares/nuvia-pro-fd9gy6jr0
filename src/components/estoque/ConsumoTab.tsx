import { useEffect, useMemo, useState } from 'react'
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Users,
  Package,
  Loader2,
  TrendingUp,
  Building2,
  Mail,
  Plus,
  Trash2,
  Download,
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase/client'
import {
  listarEntregas,
  agregarConsumo,
  type Entrega,
  type ConsumoPorPessoa,
  type ConsumoPorProduto,
} from '@/services/entregas-estoque'
import { listarEmails, criarEmail, removerEmail, type AlertaEmail } from '@/services/alertas'

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 2 })

const fmtDataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

type Recorte = 'mes' | 'mes_anterior' | '3m' | '6m' | 'ano' | 'custom'

function intervalo(r: Recorte, de: string, ate: string) {
  const hoje = new Date()
  switch (r) {
    case 'mes':
      return {
        de: format(startOfMonth(hoje), 'yyyy-MM-dd'),
        ate: format(endOfMonth(hoje), 'yyyy-MM-dd'),
        rotulo: format(hoje, 'MMMM yyyy', { locale: ptBR }),
      }
    case 'mes_anterior': {
      const m = subMonths(hoje, 1)
      return {
        de: format(startOfMonth(m), 'yyyy-MM-dd'),
        ate: format(endOfMonth(m), 'yyyy-MM-dd'),
        rotulo: format(m, 'MMMM yyyy', { locale: ptBR }),
      }
    }
    case '3m':
      return {
        de: format(startOfMonth(subMonths(hoje, 2)), 'yyyy-MM-dd'),
        ate: format(endOfMonth(hoje), 'yyyy-MM-dd'),
        rotulo: 'Últimos 3 meses',
      }
    case '6m':
      return {
        de: format(startOfMonth(subMonths(hoje, 5)), 'yyyy-MM-dd'),
        ate: format(endOfMonth(hoje), 'yyyy-MM-dd'),
        rotulo: 'Últimos 6 meses',
      }
    case 'ano':
      return {
        de: format(new Date(hoje.getFullYear(), 0, 1), 'yyyy-MM-dd'),
        ate: format(new Date(hoje.getFullYear(), 11, 31), 'yyyy-MM-dd'),
        rotulo: `Ano ${hoje.getFullYear()}`,
      }
    default:
      return { de, ate, rotulo: `${de} a ${ate}` }
  }
}

export function ConsumoTab() {
  const [recorte, setRecorte] = useState<Recorte>('mes')
  const [de, setDe] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [ate, setAte] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'))
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [carregando, setCarregando] = useState(true)
  const [pessoaSel, setPessoaSel] = useState<ConsumoPorPessoa | null>(null)
  const [emails, setEmails] = useState<AlertaEmail[]>([])
  const [modalEmail, setModalEmail] = useState<null | 'estoque_critico' | 'estoque_validade'>(null)
  const [novoEmailUser, setNovoEmailUser] = useState('')
  const [funcionarios, setFuncionarios] = useState<any[]>([])
  const { toast } = useToast()

  // usuários cadastrados (o e-mail vem do cadastro)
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

  const janela = useMemo(() => intervalo(recorte, de, ate), [recorte, de, ate])

  const carregar = async () => {
    setCarregando(true)
    try {
      setEntregas(await listarEntregas(janela.de, janela.ate))
    } catch (e: any) {
      toast({ title: 'Erro ao carregar', description: e?.message, variant: 'destructive' })
    } finally {
      setCarregando(false)
    }
  }

  const carregarEmails = async () => {
    try {
      setEmails(await listarEmails())
    } catch {
      /* silencioso: não bloqueia a tela */
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [janela.de, janela.ate])

  useEffect(() => {
    carregarEmails()
  }, [])

  const agg = useMemo(() => agregarConsumo(entregas), [entregas])

  const emailsDosEscopo = (escopo: 'estoque_critico' | 'estoque_validade') =>
    emails.filter((e) => e.escopo === escopo)

  const salvarEmail = async () => {
    if (!modalEmail) return
    // o e-mail vem do CADASTRO do usuário selecionado
    const f = funcionarios.find((x: any) => x.id === novoEmailUser)
    if (!f?.email) {
      toast({
        title: 'Usuário sem e-mail cadastrado',
        description: 'Complete o e-mail no cadastro dele antes de adicionar.',
        variant: 'destructive',
      })
      return
    }
    try {
      await criarEmail({ escopo: modalEmail, email: f.email, nome: f.nome })
      setNovoEmailUser('')
      await carregarEmails()
      toast({ title: 'E-mail cadastrado', description: `${f.nome} · ${f.email}` })
    } catch (e: any) {
      toast({ title: 'Não foi possível', description: e.message, variant: 'destructive' })
    }
  }

  const detalhePessoa = useMemo(() => {
    if (!pessoaSel) return []
    return entregas.filter(
      (e) => e.recebedor_nome === pessoaSel.nome && (e.recebedor_setor ?? '—') === pessoaSel.setor,
    )
  }, [pessoaSel, entregas])

  const exportarCsv = () => {
    const linhas = [
      [
        'Data',
        'Produto',
        'Qtd',
        'Valor unit.',
        'Valor total',
        'Recebedor',
        'Setor',
        'Entregue por',
      ],
      ...entregas.map((e) => [
        fmtDataHora(e.data_entrega),
        e.produto_nome ?? '',
        String(e.quantidade),
        e.valor_unitario.toFixed(2).replace('.', ','),
        Number(e.valor_total).toFixed(2).replace('.', ','),
        e.recebedor_nome,
        e.recebedor_setor ?? '',
        e.entregue_por_nome ?? '',
      ]),
    ]
    const csv = linhas
      .map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `consumo-estoque-${janela.de}-a-${janela.ate}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      {/* filtros */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-4">
          <div className="space-y-1">
            <Label className="text-[11.5px]">Período</Label>
            <Select value={recorte} onValueChange={(v) => setRecorte(v as Recorte)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mes">Mês atual</SelectItem>
                <SelectItem value="mes_anterior">Mês anterior</SelectItem>
                <SelectItem value="3m">Últimos 3 meses</SelectItem>
                <SelectItem value="6m">Últimos 6 meses</SelectItem>
                <SelectItem value="ano">Ano atual</SelectItem>
                <SelectItem value="custom">Personalizado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {recorte === 'custom' && (
            <>
              <div className="space-y-1">
                <Label className="text-[11.5px]">De</Label>
                <Input
                  type="date"
                  value={de}
                  onChange={(e) => setDe(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11.5px]">Até</Label>
                <Input
                  type="date"
                  value={ate}
                  onChange={(e) => setAte(e.target.value)}
                  className="w-40"
                />
              </div>
            </>
          )}
          <Button variant="outline" size="sm" className="ml-auto gap-1" onClick={exportarCsv}>
            <Download className="size-3.5" /> Exportar CSV
          </Button>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <TrendingUp className="size-3" /> Consumo no período
            </p>
            <p className="text-2xl font-bold tabular-nums">{brl(agg.valorTotal)}</p>
            <p className="text-[11px] text-muted-foreground">{janela.rotulo}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <Package className="size-3" /> Itens entregues
            </p>
            <p className="text-2xl font-bold tabular-nums">{agg.itensTotal}</p>
            <p className="text-[11px] text-muted-foreground">{entregas.length} entregas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <Users className="size-3" /> Pessoas atendidas
            </p>
            <p className="text-2xl font-bold tabular-nums">{agg.pessoas.length}</p>
            <p className="text-[11px] text-muted-foreground">quem retirou do estoque</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="flex items-center gap-1 text-[10.5px] uppercase tracking-wide text-muted-foreground">
              <Building2 className="size-3" /> Setores
            </p>
            <p className="text-2xl font-bold tabular-nums">{agg.setores.length}</p>
            <p className="text-[11px] text-muted-foreground">com consumo registrado</p>
          </CardContent>
        </Card>
      </div>

      {!carregando && entregas.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center">
            <Package className="mx-auto mb-2 size-8 text-muted-foreground" />
            <p className="text-[13px] font-medium">Nenhuma entrega registrada neste período.</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">
              Cada saída de estoque passa a pedir para quem o item foi entregue — a partir daí o
              consumo aparece aqui.
            </p>
          </CardContent>
        </Card>
      )}

      {carregando ? (
        <div className="flex justify-center py-10">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* por pessoa */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Users className="size-4" /> Quem mais consome
              </CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Ordenado por valor · clique para ver item a item
              </p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Funcionário</TableHead>
                    <TableHead>Setor</TableHead>
                    <TableHead className="text-right">Itens</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agg.pessoas.map((p: any) => (
                    <TableRow
                      key={p.nome + p.setor}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setPessoaSel(p)}
                    >
                      <TableCell className="font-medium">
                        {p.nome}
                        <span className="ml-1.5 text-[10.5px] text-muted-foreground">
                          {p.produtosDistintos} produto{p.produtosDistintos > 1 ? 's' : ''}
                        </span>
                      </TableCell>
                      <TableCell className="text-[12px] text-muted-foreground">{p.setor}</TableCell>
                      <TableCell className="text-right tabular-nums">{p.itens}</TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {brl(p.valor)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* por produto */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Package className="size-4" /> Produtos mais consumidos
              </CardTitle>
              <p className="text-[11.5px] text-muted-foreground">Por valor consumido no período</p>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Qtd</TableHead>
                    <TableHead className="text-right">Pessoas</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agg.produtos.slice(0, 15).map((p: any) => (
                    <TableRow key={p.nome}>
                      <TableCell>
                        <div className="font-medium">{p.nome}</div>
                        <div className="text-[10.5px] text-muted-foreground">{p.categoria}</div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{p.itens}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {p.pessoas}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {brl(p.valor)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* por setor */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="size-4" /> Consumo por setor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {agg.setores.map((s: any) => {
                const max = agg.setores[0]?.valor || 1
                return (
                  <div key={s.setor} className="space-y-1">
                    <div className="flex items-baseline justify-between text-[12.5px]">
                      <span className="font-medium">{s.setor}</span>
                      <span className="tabular-nums">
                        {brl(s.valor)}{' '}
                        <span className="text-[11px] text-muted-foreground">
                          · {s.itens} itens · {s.pessoas} pessoa{s.pessoas > 1 ? 's' : ''}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.max(2, (s.valor / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* avisos por e-mail do estoque */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Mail className="size-4" /> Avisos automáticos de estoque por e-mail
              </CardTitle>
              <p className="text-[11.5px] text-muted-foreground">
                Quem recebe quando um produto entra em nível crítico ou perto do vencimento.
              </p>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['estoque_critico', 'Nível crítico', 'Quando a quantidade alcança o mínimo'],
                  ['estoque_validade', 'Validade próxima', 'Conforme o prazo de alerta do produto'],
                ] as const
              ).map(([escopo, titulo, desc]) => (
                <div key={escopo} className="rounded-lg border border-border p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="text-[12.5px] font-semibold">{titulo}</p>
                      <p className="text-[10.5px] text-muted-foreground">{desc}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 px-2 text-[11px]"
                      onClick={() => setModalEmail(escopo)}
                    >
                      <Plus className="size-3" /> Adicionar
                    </Button>
                  </div>
                  {emailsDosEscopo(escopo).length === 0 ? (
                    <p className="py-2 text-[11.5px] text-muted-foreground">
                      Nenhum e-mail cadastrado — o alerta só aparece na tela.
                    </p>
                  ) : (
                    emailsDosEscopo(escopo).map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between border-t border-border py-1 first:border-0"
                      >
                        <span className="truncate text-[12px]">{e.email}</span>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-6"
                          onClick={async () => {
                            await removerEmail(e.id)
                            await carregarEmails()
                          }}
                        >
                          <Trash2 className="size-3 text-red-600" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* drill-down da pessoa */}
      <Dialog open={!!pessoaSel} onOpenChange={(o) => !o && setPessoaSel(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="size-4" /> {pessoaSel?.nome}
            </DialogTitle>
          </DialogHeader>
          <div className="mb-2 flex flex-wrap gap-2 text-[12px]">
            <Badge variant="outline">{pessoaSel?.setor}</Badge>
            <Badge variant="outline">{pessoaSel?.cargo}</Badge>
            <Badge variant="secondary">{brl(pessoaSel?.valor ?? 0)}</Badge>
            <Badge variant="secondary">{pessoaSel?.itens} itens</Badge>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Qtd</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detalhePessoa.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap text-[11.5px] tabular-nums">
                    {fmtDataHora(e.data_entrega)}
                  </TableCell>
                  <TableCell className="text-[12.5px]">{e.produto_nome}</TableCell>
                  <TableCell className="text-right tabular-nums">{e.quantidade}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {brl(Number(e.valor_total))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {pessoaSel && pessoaSel.ultima && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Última retirada: {fmtDataHora(pessoaSel.ultima)}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* modal de e-mail do estoque */}
      <Dialog open={!!modalEmail} onOpenChange={(o) => !o && setModalEmail(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="size-4" />
              {modalEmail === 'estoque_critico' ? 'Avisos de nível crítico' : 'Avisos de validade'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label className="text-[11.5px]">Usuário cadastrado *</Label>
              <Select value={novoEmailUser} onValueChange={setNovoEmailUser}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar usuário" />
                </SelectTrigger>
                <SelectContent>
                  {funcionarios.map((f: any) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.nome}
                      {f.cargo?.nome ? ` · ${f.cargo.nome}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full gap-1" onClick={salvarEmail} disabled={!novoEmailUser}>
              <Plus className="size-3.5" /> Cadastrar
            </Button>
            <p className="text-[10px] leading-snug text-muted-foreground">
              O e-mail vem do cadastro do usuário selecionado.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
