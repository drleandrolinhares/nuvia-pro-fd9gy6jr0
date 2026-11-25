import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/lib/supabase/client'
import { parsePtBrNumber } from '@/lib/utils'
import { Produto, formatProdutoVariacoes } from '@/services/produtos'
import { Loader2, Search, Check, PackageMinus, UserCheck, Lock } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { registrarEntrega } from '@/services/entregas-estoque'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { cn } from '@/lib/utils'

const formSchema = z
  .object({
    produto_id: z.string().min(1, 'Selecione um produto'),
    quantidade: z.preprocess(
      (v) => parsePtBrNumber(v),
      z.number().min(1, 'A quantidade deve ser maior que 0'),
    ),
    tipo_saida: z.enum(['definitiva', 'parcial']),
    quantidade_devolver: z.preprocess(
      (v) => (v === '' || v === undefined || v === null ? undefined : parsePtBrNumber(v)),
      z.number().optional(),
    ),
    descricao: z.string().optional(),
    observacoes: z.string().optional(),
    // para quem o item está sendo entregue (obrigatório: documenta o consumo)
    recebedor_id: z.string().optional(),
    recebedor_nome: z.string().min(2, 'Informe para quem você está entregando'),
    recebedor_setor: z.string().optional(),
    recebedor_cargo: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo_saida === 'parcial') {
      if (!data.descricao || data.descricao.trim().length === 0) {
        ctx.addIssue({
          path: ['descricao'],
          message: 'A descrição é obrigatória para baixa parcial',
          code: z.ZodIssueCode.custom,
        })
      }
      if (data.quantidade_devolver === undefined || data.quantidade_devolver <= 0) {
        ctx.addIssue({
          path: ['quantidade_devolver'],
          message: 'A quantidade a devolver é obrigatória',
          code: z.ZodIssueCode.custom,
        })
      }
    }
  })

interface SaidaProdutoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  produtos: Produto[]
  onSuccess: () => void
  camposDinamicos?: Record<string, { tamanho: string; diametro: string }>
}

export function SaidaProdutoModal({
  open,
  onOpenChange,
  produtos,
  onSuccess,
  camposDinamicos,
}: SaidaProdutoModalProps) {
  const [loading, setLoading] = useState(false)
  const [openCombobox, setOpenCombobox] = useState(false)
  const [funcionarios, setFuncionarios] = useState<
    { id: string; nome: string; cargo?: { nome: string; setor: string } | null }[]
  >([])
  const { toast } = useToast()
  const { user } = useAuth()

  // funcionários ativos para escolher quem recebe (evita digitar nome errado)
  useEffect(() => {
    if (!open) return
    let vivo = true
    ;(async () => {
      const { data } = await supabase
        .from('usuarios')
        .select('id, nome, cargo:cargos!usuarios_cargo_id_fkey(nome, setor)')
        .eq('status', 'ativo')
        .order('nome')
      if (!vivo) return
      setFuncionarios(
        (data ?? []).map((u: any) => ({
          id: u.id,
          nome: u.nome,
          cargo: u.cargo ? { nome: u.cargo.nome, setor: u.cargo.setor } : null,
        })),
      )
    })()
    return () => {
      vivo = false
    }
  }, [open])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      produto_id: '',
      quantidade: 1,
      tipo_saida: 'definitiva',
      quantidade_devolver: 1,
      descricao: '',
      observacoes: '',
      recebedor_nome: '',
      recebedor_setor: '',
    },
  })

  const tipoSaida = form.watch('tipo_saida')
  const quantidade = form.watch('quantidade')
  const produtoId = form.watch('produto_id')
  const selectedProduto = produtos.find((p) => p.id === produtoId)

  useEffect(() => {
    if (tipoSaida === 'parcial' && quantidade) {
      form.setValue('quantidade_devolver', quantidade)
    }
  }, [tipoSaida, quantidade, form])

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    const selectedProduto = produtos.find((p) => p.id === values.produto_id)
    if (selectedProduto && selectedProduto.quantidade_estoque < values.quantidade) {
      toast({
        title: 'Estoque insuficiente',
        description: `O produto possui apenas ${selectedProduto.quantidade_estoque} itens em estoque.`,
        variant: 'destructive',
      })
      return
    }

    setLoading(true)

    const { data: saida, error } = await supabase
      .from('saida_produtos')
      .insert({
        produto_id: values.produto_id,
        quantidade: values.quantidade,
        tipo_saida: values.tipo_saida,
        quantidade_devolver: values.tipo_saida === 'parcial' ? values.quantidade_devolver : null,
        descricao: values.descricao,
        observacoes: values.observacoes,
        usuario_id: user?.id,
      } as any)
      .select('id')
      .single()

    if (error) {
      setLoading(false)
      toast({
        title: 'Erro ao registrar saída',
        description: error.message,
        variant: 'destructive',
      })
      return
    }

    // registra PARA QUEM foi entregue — é o que permite o relatório de consumo
    try {
      await registrarEntrega({
        saida_id: (saida as any)?.id ?? null,
        produto_id: values.produto_id,
        quantidade: values.quantidade,
        valor_unitario: Number(selectedProduto?.custo_unitario ?? 0),
        entregue_por: user?.id ?? null,
        entregue_por_nome: (user as any)?.user_metadata?.name || user?.email || null,
        recebedor_id: values.recebedor_id || null,
        recebedor_nome: values.recebedor_nome,
        recebedor_setor: values.recebedor_setor || null,
        recebedor_cargo: values.recebedor_cargo || null,
        observacoes: values.observacoes || null,
      })
    } catch (e: any) {
      setLoading(false)
      toast({
        title: 'Saída registrada, mas a entrega não foi documentada',
        description: e?.message ?? 'Registre novamente a entrega para o consumo aparecer.',
        variant: 'destructive',
      })
      onSuccess()
      return
    }

    setLoading(false)
    toast({
      title: 'Saída registrada com sucesso',
      description: `Entregue para ${values.recebedor_nome}. O estoque foi atualizado.`,
    })
    form.reset()
    onSuccess()
    onOpenChange(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) form.reset()
        onOpenChange(val)
      }}
    >
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageMinus className="w-5 h-5 text-amber-500" />
            Nova Saída de Produto
          </DialogTitle>
          <DialogDescription>
            Registre a saída de um produto e atualize o estoque automaticamente.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="produto_id"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Produto *</FormLabel>
                  <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            'justify-between font-normal border-slate-300 w-full',
                            !field.value && 'text-slate-500',
                          )}
                        >
                          {field.value
                            ? (() => {
                                const p = produtos.find((p) => p.id === field.value)
                                return p
                                  ? `${p.nome} ${formatProdutoVariacoes(p) ? `- ${formatProdutoVariacoes(p)}` : ''}`
                                  : 'Produto não encontrado'
                              })()
                            : 'Buscar produto por nome ou marca...'}
                          <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0" align="start">
                      <Command
                        filter={(value, search) => {
                          if (!search) return 1
                          const normalize = (str: string) =>
                            str
                              .normalize('NFD')
                              .replace(/[\u0300-\u036f]/g, '')
                              .toLowerCase()
                          const searchNormalized = normalize(search)
                          const valueNormalized = normalize(value)
                          const searchTerms = searchNormalized.split(/\s+/).filter(Boolean)
                          const isMatch = searchTerms.every((term) =>
                            valueNormalized.includes(term),
                          )
                          return isMatch ? 1 : 0
                        }}
                      >
                        <CommandInput placeholder="Buscar produto..." />
                        <CommandList>
                          <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
                          <CommandGroup>
                            {produtos.map((produto) => (
                              <CommandItem
                                key={produto.id}
                                value={`${produto.nome} ${produto.marca || ''} ${formatProdutoVariacoes(produto)} ${camposDinamicos?.[produto.id]?.tamanho || ''} ${camposDinamicos?.[produto.id]?.diametro || ''} ${produto.id}`}
                                onSelect={() => {
                                  form.setValue('produto_id', produto.id, { shouldValidate: true })
                                  setOpenCombobox(false)
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4 text-amber-500',
                                    produto.id === field.value ? 'opacity-100' : 'opacity-0',
                                  )}
                                />
                                <div className="flex flex-col">
                                  <span className="font-medium">
                                    {produto.nome}{' '}
                                    {formatProdutoVariacoes(produto)
                                      ? ` - ${formatProdutoVariacoes(produto)}`
                                      : ''}
                                  </span>
                                  {produto.marca && (
                                    <span className="text-xs text-slate-500">{produto.marca}</span>
                                  )}
                                </div>
                                <span className="ml-auto text-xs font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded">
                                  Estoque: {produto.quantidade_estoque}
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="quantidade"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Quantidade a Sair{' '}
                      {selectedProduto?.referencia_consumo === 'itens_embalagem'
                        ? '(Itens)'
                        : selectedProduto?.referencia_consumo === 'qtd_comprada'
                          ? '(Embalagens/Qtd Comprada)'
                          : ''}{' '}
                      *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="numeric"
                        className="border-slate-300"
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tipo_saida"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Tipo de Saída *</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-2"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="definitiva" className="text-amber-500" />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer text-sm">
                            Saída Definitiva
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="parcial" className="text-amber-500" />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer text-sm">
                            Baixa Parcial
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {tipoSaida === 'parcial' && (
              <FormField
                control={form.control}
                name="quantidade_devolver"
                render={({ field }) => (
                  <FormItem className="animate-fade-in-down bg-amber-50 p-3 rounded-lg border border-amber-100">
                    <FormLabel className="text-amber-900 font-semibold">
                      Quantidade a Devolver{' '}
                      {selectedProduto?.referencia_consumo === 'itens_embalagem'
                        ? '(Itens)'
                        : selectedProduto?.referencia_consumo === 'qtd_comprada'
                          ? '(Embalagens/Qtd Comprada)'
                          : ''}{' '}
                      *
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="numeric"
                        className="bg-white border-amber-200 focus-visible:ring-amber-500"
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* ---------- etiqueta de entrega ---------- */}
            <div className="rounded-lg border-2 border-amber-300 bg-amber-50/60 p-3 space-y-3">
              <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wide text-amber-900">
                <UserCheck className="size-4" /> para quem você está entregando
              </div>

              <div className="flex items-center gap-1.5 rounded-md bg-white/70 px-2 py-1.5 text-[11.5px] text-slate-600">
                <Lock className="size-3 shrink-0" />
                <span>
                  Saindo do estoque:{' '}
                  <strong className="text-slate-900">
                    {(user as any)?.user_metadata?.name || user?.email || '—'}
                  </strong>
                </span>
              </div>

              <FormField
                control={form.control}
                name="recebedor_nome"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quem recebe *</FormLabel>
                    <FormControl>
                      <Input
                        className="border-amber-300 bg-white"
                        placeholder="Nome de quem está levando o item"
                        list="recebedores-sugeridos"
                        {...field}
                        onChange={(e) => {
                          field.onChange(e)
                          const f = funcionarios.find(
                            (x) => x.nome.toLowerCase() === e.target.value.toLowerCase(),
                          )
                          if (f) {
                            form.setValue('recebedor_id', f.id)
                            form.setValue('recebedor_setor', f.cargo?.setor ?? '')
                            form.setValue('recebedor_cargo', f.cargo?.nome ?? '')
                          } else {
                            form.setValue('recebedor_id', '')
                          }
                        }}
                      />
                    </FormControl>
                    <datalist id="recebedores-sugeridos">
                      {funcionarios.map((f) => (
                        <option key={f.id} value={f.nome}>
                          {f.cargo?.nome}
                          {f.cargo?.setor ? ` · ${f.cargo.setor}` : ''}
                        </option>
                      ))}
                    </datalist>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-2">
                <FormField
                  control={form.control}
                  name="recebedor_setor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11.5px]">Setor</FormLabel>
                      <FormControl>
                        <Input
                          className="border-amber-200 bg-white"
                          placeholder="Preenchido ao escolher a pessoa"
                          {...field}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="recebedor_cargo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11.5px]">Cargo</FormLabel>
                      <FormControl>
                        <Input className="border-amber-200 bg-white" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição {tipoSaida === 'parcial' && '*'}</FormLabel>
                  <FormControl>
                    <Input
                      className="border-slate-300"
                      placeholder="Motivo ou destino da saída..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="observacoes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Informações adicionais (opcional)..."
                      className="resize-none h-20 border-slate-300"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar Saída
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
