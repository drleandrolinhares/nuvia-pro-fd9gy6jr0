import { useEffect, useMemo, useState } from 'react'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Switch } from '@/components/ui/switch'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, AlertTriangle } from 'lucide-react'
import { saveColaborador, getColaboradorDetalhes } from '@/services/usuarios'
import { supabase } from '@/lib/supabase/client'
import { colaboradorSchema, ColaboradorFormData } from './colaborador-schema'
import {
  calcularJornada,
  avisosJornada as calcularAvisos,
  minutosParaHHMM,
  minutosParaTexto,
} from '@/lib/jornada'
import * as z from 'zod'

const Field = ({ label, error, children }: any) => (
  <div className="space-y-1">
    <Label className={error ? 'text-red-500' : ''}>{label}</Label>
    {children}
    {error && <p className="text-xs text-red-500">{error.message}</p>}
  </div>
)

export default function ColaboradorFormSheet({
  isOpen,
  onClose,
  cargos,
  usuario,
  onSuccess,
  isAdmin,
}: any) {
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('pessoal')
  const [showPassword, setShowPassword] = useState(false)
  const isEdit = !!usuario

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<z.input<typeof colaboradorSchema>>({
    resolver: zodResolver(colaboradorSchema) as any,
    defaultValues: {
      status: 'ativo',
      possui_carteira: true,
      exigir_rotina: true,
      obrigatorio_pp_pdm: false,
    },
  })

  const watchCargo = useWatch({ control, name: 'cargo_id' })

  /**
   * ============ PRÉVIA DA JORNADA (27/11/2026) ============
   *
   * Pedido do Leandro: "ao preencher a jornada de trabalho dos colaboradores, o
   * sistema já deve calcular automaticamente a quantidade de horas e min que se
   * acumulará… mas assim só sei depois que salvo, correndo risco de estar errado
   * e eu ter que ficar voltando para editar."
   *
   * Antes: a coluna TOTAL existia só na LISTA, depois de salvar. Aqui o mesmo
   * cálculo passa a rodar enquanto ele digita, mostrando o total por dia e por
   * semana. Se ficar errado, ele vê antes de salvar.
   *
   * `useWatch` (não `getValues`) é obrigatório: `getValues` não re-renderiza, e
   * a prévia ficaria congelada no primeiro valor.
   */
  const jornada = useWatch({
    control,
    name: [
      'dias_trabalho',
      'horario_entrada',
      'horario_saida',
      'inicio_lanche_manha',
      'fim_lanche_manha',
      'saida_almoco',
      'retorno_almoco',
      'inicio_lanche_tarde',
      'fim_lanche_tarde',
    ],
  })
  const dadosJornada = useMemo(
    () => ({
      dias_trabalho: jornada?.[0] as number[] | undefined,
      horario_entrada: jornada?.[1] as string | undefined,
      horario_saida: jornada?.[2] as string | undefined,
      inicio_lanche_manha: jornada?.[3] as string | undefined,
      fim_lanche_manha: jornada?.[4] as string | undefined,
      saida_almoco: jornada?.[5] as string | undefined,
      retorno_almoco: jornada?.[6] as string | undefined,
      inicio_lanche_tarde: jornada?.[7] as string | undefined,
      fim_lanche_tarde: jornada?.[8] as string | undefined,
    }),
    [jornada],
  )
  /** "07:52" ou "—" — para o detalhe dos cards da prévia */
  const horarioOuTraco = (t?: string | null) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(t ?? '').trim())
    if (!m) return '—'
    return `${m[1].padStart(2, '0')}:${m[2]}`
  }

  const resumoJornada = useMemo(() => calcularJornada(dadosJornada), [dadosJornada])
  const avisosJornada = useMemo(
    () => calcularAvisos(dadosJornada, resumoJornada),
    [dadosJornada, resumoJornada],
  )
  const selectedCargo = cargos?.find((c: any) => c.id === watchCargo)

  useEffect(() => {
    if (!isOpen) return
    setActiveTab('pessoal')
    if (isEdit) {
      setLoading(true)
      Promise.all([
        getColaboradorDetalhes(usuario.id),
        // salário não está mais em `usuarios`; vem da RPC restrita
        (async () => {
          const { data } = await supabase.rpc('get_salarios_equipe')
          return (data || []).find((s: any) => s.id === usuario.id)?.salario ?? null
        })().catch(() => null),
      ])
        .then(([det, salarioAtual]) => {
          let em = { nome: '', telefone: '', parentesco: '' }
          try {
            if (det?.beneficiario_emergencia) em = JSON.parse(det.beneficiario_emergencia)
          } catch {
            /* ignore */
          }
          reset({
            ...usuario,
            password: '',
            ...det,
            salario: salarioAtual ?? undefined,
            pode_realizar_lancamento: (usuario as any).pode_realizar_lancamento ?? false,
            possui_carteira: usuario.possui_carteira ?? true,
            exigir_rotina: usuario.exigir_rotina ?? true,
            obrigatorio_pp_pdm: usuario.obrigatorio_pp_pdm ?? false,
            elegivel_ferias: (usuario as any).elegivel_ferias ?? false,
            acesso_chat: (usuario as any).acesso_chat ?? true,
            dias_trabalho: (usuario as any).dias_trabalho ?? [1, 2, 3, 4, 5],
            emergencia_nome: em.nome,
            emergencia_telefone: em.telefone,
            emergencia_parentesco: em.parentesco,
          })
        })
        .finally(() => setLoading(false))
    } else {
      reset({
        status: 'ativo',
        possui_carteira: true,
        exigir_rotina: true,
        pode_realizar_lancamento: false,
      })
    }
  }, [isOpen, isEdit, usuario, reset])

  const onSubmit = async (data: any) => {
    try {
      setSaving(true)
      const payload = {
        id: usuario?.id,
        ...data,
        pode_realizar_lancamento:
          data.pode_realizar_lancamento !== undefined ? data.pode_realizar_lancamento : false,
        possui_carteira: data.possui_carteira !== undefined ? data.possui_carteira : true,
        exigir_rotina: data.exigir_rotina !== undefined ? data.exigir_rotina : true,
        obrigatorio_pp_pdm: data.obrigatorio_pp_pdm !== undefined ? data.obrigatorio_pp_pdm : false,
        elegivel_ferias: data.elegivel_ferias !== undefined ? data.elegivel_ferias : false,
        acesso_chat: data.acesso_chat !== undefined ? data.acesso_chat : true,
        horario_entrada: data.horario_entrada || null,
        inicio_lanche_manha: data.inicio_lanche_manha || null,
        fim_lanche_manha: data.fim_lanche_manha || null,
        saida_almoco: data.saida_almoco || null,
        retorno_almoco: data.retorno_almoco || null,
        inicio_lanche_tarde: data.inicio_lanche_tarde || null,
        fim_lanche_tarde: data.fim_lanche_tarde || null,
        horario_saida: data.horario_saida || null,
        beneficiario_emergencia: JSON.stringify({
          nome: data.emergencia_nome,
          telefone: data.emergencia_telefone,
          parentesco: data.emergencia_parentesco,
        }),
      }
      await saveColaborador(payload, isEdit, usuario?.email)

      if (isEdit && data.password && data.password.trim() !== '') {
        const { error: pwError } = await supabase.functions.invoke('update-user-password', {
          body: { userId: usuario.id, password: data.password },
        })
        if (pwError) throw new Error(pwError.message || 'Erro ao atualizar a senha')
      }

      toast.success(`Usuário ${isEdit ? 'atualizado' : 'cadastrado'} com sucesso!`)
      onSuccess()
      onClose()
    } catch (error: any) {
      toast.error(error.message || 'Erro ao salvar usuário')
    } finally {
      setSaving(false)
    }
  }

  const onError = (formErrors: any) => {
    const errorKeys = Object.keys(formErrors)
    if (errorKeys.length > 0) {
      toast.error('Existem campos com erros ou não preenchidos. Verifique o formulário.')

      const profFields = ['cargo_id', 'status', 'salario', 'data_admissao', 'cargo_secundario_id']
      const bancoFields = ['banco', 'agencia', 'conta', 'pix', 'ctps', 'pis']
      const emergFields = ['emergencia_nome', 'emergencia_telefone', 'emergencia_parentesco']
      const jornadaFields = [
        'horario_entrada',
        'horario_saida',
        'inicio_lanche_manha',
        'fim_lanche_manha',
        'saida_almoco',
        'retorno_almoco',
        'inicio_lanche_tarde',
        'fim_lanche_tarde',
      ]

      const firstError = errorKeys[0]
      if (profFields.includes(firstError)) {
        setActiveTab('prof')
      } else if (bancoFields.includes(firstError)) {
        setActiveTab('banco')
      } else if (emergFields.includes(firstError)) {
        setActiveTab('emerg')
      } else if (jornadaFields.includes(firstError)) {
        setActiveTab('jornada')
      } else {
        setActiveTab('pessoal')
      }
    }
  }

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-[600px] w-full overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle>{isEdit ? 'Editar' : 'Novo'} Usuário</SheetTitle>
          <SheetDescription>Preencha os dados do usuário abaixo.</SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="animate-spin w-8 h-8 text-primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit, onError)} className="space-y-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-5 h-auto">
                <TabsTrigger value="pessoal" className="text-xs px-1">
                  Pessoal
                </TabsTrigger>
                <TabsTrigger value="prof" className="text-xs px-1">
                  Profissional
                </TabsTrigger>
                <TabsTrigger value="jornada" className="text-xs px-1">
                  Jornada
                </TabsTrigger>
                <TabsTrigger value="banco" className="text-xs px-1">
                  Docs/Banco
                </TabsTrigger>
                <TabsTrigger value="emerg" className="text-xs px-1">
                  Emergência
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pessoal" className="space-y-4 mt-4">
                <Field label="Nome Completo *" error={errors.nome}>
                  <Input {...register('nome')} />
                </Field>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="E-mail *" error={errors.email}>
                    <Input type="email" disabled={isEdit && !isAdmin} {...register('email')} />
                  </Field>
                  <Field
                    label={isEdit ? 'Nova Senha (opcional)' : 'Senha Temporária *'}
                    error={errors.password}
                  >
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        {...register('password')}
                        placeholder={isEdit ? 'Digite para alterar a senha' : ''}
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </Field>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="CPF" error={errors.cpf}>
                    <Input placeholder="000.000.000-00" {...register('cpf')} />
                  </Field>
                  <Field label="Data de Nascimento" error={errors.data_nascimento}>
                    <Input type="date" {...register('data_nascimento')} />
                  </Field>
                </div>
                <Field label="Telefone" error={errors.telefone}>
                  <Input {...register('telefone')} />
                </Field>
                <Field label="Endereço" error={errors.endereco}>
                  <Input {...register('endereco')} />
                </Field>
              </TabsContent>

              <TabsContent value="prof" className="space-y-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Cargo Principal *" error={errors.cargo_id}>
                    <Controller
                      name="cargo_id"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o cargo" />
                          </SelectTrigger>
                          <SelectContent>
                            {cargos?.map((c: any) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                  <Field label="Cargo Secundário" error={errors.cargo_secundario_id}>
                    <Controller
                      name="cargo_secundario_id"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={field.value || 'none'}
                          onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione (opcional)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {cargos?.map((c: any) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Setor Principal">
                    <Input
                      value={selectedCargo?.setor || ''}
                      readOnly
                      className="bg-muted text-muted-foreground"
                      placeholder="Automático pelo cargo"
                    />
                  </Field>
                  <Field label="Data de Admissão" error={errors.data_admissao}>
                    <Input type="date" {...register('data_admissao')} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Status *" error={errors.status}>
                    <Controller
                      name="status"
                      control={control}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ativo">Ativo</SelectItem>
                            <SelectItem value="inativo">Inativo</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                  <Field label="Salário" error={errors.salario}>
                    <Input type="number" step="0.01" {...register('salario')} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Possui Carteira Digital?" error={errors.possui_carteira}>
                    <Controller
                      name="possui_carteira"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Habilitado)' : 'Não (Desabilitado)'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>
                  <Field label="Exigir Rotina Diária?" error={errors.exigir_rotina}>
                    <Controller
                      name="exigir_rotina"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Com rotina)' : 'Não (Sem rotina)'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Exigir PP e PDM?" error={errors.obrigatorio_pp_pdm}>
                    <Controller
                      name="obrigatorio_pp_pdm"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Obrigatório)' : 'Não (Opcional)'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>

                  <Field label="Elegível para Férias (CLT)?" error={errors.elegivel_ferias}>
                    <Controller
                      name="elegivel_ferias"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Monitorar Férias)' : 'Não'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>
                  <Field label="Acesso ao Chat Interno?" error={errors.acesso_chat}>
                    <Controller
                      name="acesso_chat"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Permitido)' : 'Não (Bloqueado)'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Field label="Pode lançar metas Google?" error={errors.pode_realizar_lancamento}>
                    <Controller
                      name="pode_realizar_lancamento"
                      control={control}
                      render={({ field }) => (
                        <div className="flex items-center space-x-2 mt-2">
                          <Switch checked={field.value} onCheckedChange={field.onChange} />
                          <span className="text-sm text-muted-foreground">
                            {field.value ? 'Sim (Permitido)' : 'Não'}
                          </span>
                        </div>
                      )}
                    />
                  </Field>
                </div>
              </TabsContent>

              <TabsContent value="jornada" className="space-y-4 mt-4">
                <Field label="Dias de Trabalho" error={errors.dias_trabalho}>
                  <Controller
                    name="dias_trabalho"
                    control={control}
                    render={({ field }) => (
                      <div className="flex gap-2 flex-wrap mt-1">
                        {[
                          { label: 'Dom', val: 0 },
                          { label: 'Seg', val: 1 },
                          { label: 'Ter', val: 2 },
                          { label: 'Qua', val: 3 },
                          { label: 'Qui', val: 4 },
                          { label: 'Sex', val: 5 },
                          { label: 'Sáb', val: 6 },
                        ].map((d) => {
                          const isSelected = field.value?.includes(d.val)
                          return (
                            <Badge
                              key={d.val}
                              variant={isSelected ? 'default' : 'outline'}
                              className="cursor-pointer px-3 py-1 hover:opacity-80 transition-opacity"
                              onClick={() => {
                                const curr = field.value || []
                                if (isSelected) {
                                  field.onChange(curr.filter((x: number) => x !== d.val))
                                } else {
                                  field.onChange([...curr, d.val])
                                }
                              }}
                            >
                              {d.label}
                            </Badge>
                          )
                        })}
                      </div>
                    )}
                  />
                </Field>
                {/* ===== EXPEDIENTE (27/11/2026) =====
                    Nova disposição pedida pelo Leandro: a jornada é lida como
                    dois blocos — manhã e tarde. O almoço deixou de ser campo:
                    ele é o intervalo entre "Saída da Manhã" e "Entrada Tarde",
                    e esse intervalo não entra na soma.

                    As COLUNAS do banco continuam com o nome antigo (ver o mapa
                    em `@/lib/jornada`):
                      horario_entrada -> Entrada Manhã
                      saida_almoco    -> Saída da Manhã
                      retorno_almoco  -> Entrada Tarde
                      horario_saida   -> Saída Tarde
                    Renomear o banco quebraria o Controle de Ponto, que lê
                    exatamente esses campos. */}
                <div className="rounded-lg border border-border p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      Expediente
                    </p>
                    <span className="h-px flex-1 bg-border" />
                    <span className="rounded border border-secondary/40 bg-secondary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-gold-ink">
                      conta na jornada
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Entrada Manhã" error={errors.horario_entrada}>
                      <Input type="time" {...register('horario_entrada')} />
                    </Field>
                    <Field label="Saída da Manhã" error={errors.saida_almoco}>
                      <Input type="time" {...register('saida_almoco')} />
                    </Field>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <Field label="Entrada Tarde" error={errors.retorno_almoco}>
                      <Input type="time" {...register('retorno_almoco')} />
                    </Field>
                    <Field label="Saída Tarde" error={errors.horario_saida}>
                      <Input type="time" {...register('horario_saida')} />
                    </Field>
                  </div>
                </div>

                {/* ===== LANCHES =====
                    Registro apenas: NÃO são descontados do total (decisão do
                    Leandro: "lanches não são descontados"). Ficam fora do bloco
                    do expediente justamente para o visual deixar isso claro. */}
                <div className="rounded-lg border border-border p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      Lanches
                    </p>
                    <span className="h-px flex-1 bg-border" />
                    <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                      não desconta
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Lanche da manhã · início" error={errors.inicio_lanche_manha}>
                      <Input type="time" {...register('inicio_lanche_manha')} />
                    </Field>
                    <Field label="Lanche da manhã · término" error={errors.fim_lanche_manha}>
                      <Input type="time" {...register('fim_lanche_manha')} />
                    </Field>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <Field label="Lanche da tarde · início" error={errors.inicio_lanche_tarde}>
                      <Input type="time" {...register('inicio_lanche_tarde')} />
                    </Field>
                    <Field label="Lanche da tarde · término" error={errors.fim_lanche_tarde}>
                      <Input type="time" {...register('fim_lanche_tarde')} />
                    </Field>
                  </div>
                </div>

                {/* ===== PRÉVIA DO TOTAL (27/11/2026) =====
                    Calcula enquanto ele digita. É a resposta ao pedido: "assim
                    só sei depois que salvo, correndo risco de estar errado e eu
                    ter que ficar voltando para editar". */}
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[10.5px] font-bold uppercase tracking-wide text-muted-foreground">
                      Total da jornada
                    </p>
                    {resumoJornada.liquido > 0 && (
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        {resumoJornada.dias} dia{resumoJornada.dias === 1 ? '' : 's'}/semana
                      </span>
                    )}
                  </div>

                  {!resumoJornada.preenchido ? (
                    <p className="text-[12px] text-muted-foreground">
                      Preencha entrada e saída para ver o total.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div className="rounded-md border border-border bg-card px-2.5 py-2">
                          <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                            Por dia
                          </p>
                          <p className="tabular text-[17px] font-bold leading-tight text-foreground">
                            {minutosParaHHMM(resumoJornada.liquido)}
                          </p>
                          <p className="text-[9.5px] text-muted-foreground">
                            {minutosParaTexto(resumoJornada.liquido)}
                          </p>
                        </div>
                        <div className="rounded-md border border-border bg-card px-2.5 py-2">
                          <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                            Por semana
                          </p>
                          <p className="tabular text-[17px] font-bold leading-tight text-foreground">
                            {minutosParaHHMM(resumoJornada.semanal)}
                          </p>
                          <p className="text-[9.5px] text-muted-foreground">
                            {minutosParaTexto(resumoJornada.semanal)}
                          </p>
                        </div>
                        <div className="rounded-md border border-border bg-card px-2.5 py-2">
                          <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                            Manhã
                          </p>
                          <p className="tabular text-[17px] font-bold leading-tight text-foreground">
                            {minutosParaHHMM(resumoJornada.manha)}
                          </p>
                          <p className="text-[9.5px] text-muted-foreground">
                            {horarioOuTraco(dadosJornada.horario_entrada)} →{' '}
                            {horarioOuTraco(dadosJornada.saida_almoco)}
                          </p>
                        </div>
                        <div className="rounded-md border border-border bg-card px-2.5 py-2">
                          <p className="text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">
                            Tarde
                          </p>
                          <p className="tabular text-[17px] font-bold leading-tight text-foreground">
                            {minutosParaHHMM(resumoJornada.tarde)}
                          </p>
                          <p className="text-[9.5px] text-muted-foreground">
                            {horarioOuTraco(dadosJornada.retorno_almoco)} →{' '}
                            {horarioOuTraco(dadosJornada.horario_saida)}
                          </p>
                        </div>
                      </div>

                      {/* A regra em uma frase — para ninguém perguntar depois
                          por que os lanches não alteram o número. */}
                      <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
                        Total = manhã + tarde. O intervalo do almoço fica entre um bloco e outro e
                        os lanches não são descontados.
                      </p>

                      {/* O que impede ou distorce a conta, ANTES de salvar */}
                      {avisosJornada.length > 0 && (
                        <ul className="mt-2 space-y-0.5">
                          {avisosJornada.map((a) => (
                            <li
                              key={a}
                              className="flex items-start gap-1.5 text-[11px] text-[#a16207]"
                            >
                              <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                              <span>{a}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="banco" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Banco" error={errors.banco}>
                    <Input {...register('banco')} />
                  </Field>
                  <Field label="Agência" error={errors.agencia}>
                    <Input {...register('agencia')} />
                  </Field>
                  <Field label="Conta" error={errors.conta}>
                    <Input {...register('conta')} />
                  </Field>
                  <Field label="PIX" error={errors.pix}>
                    <Input {...register('pix')} />
                  </Field>
                  <Field label="CTPS" error={errors.ctps}>
                    <Input {...register('ctps')} />
                  </Field>
                  <Field label="PIS" error={errors.pis}>
                    <Input {...register('pis')} />
                  </Field>
                </div>
              </TabsContent>

              <TabsContent value="emerg" className="space-y-4 mt-4">
                <Field label="Nome do Contato" error={errors.emergencia_nome}>
                  <Input {...register('emergencia_nome')} />
                </Field>
                <Field label="Telefone" error={errors.emergencia_telefone}>
                  <Input {...register('emergencia_telefone')} />
                </Field>
                <Field label="Parentesco" error={errors.emergencia_parentesco}>
                  <Input {...register('emergencia_parentesco')} />
                </Field>
              </TabsContent>
            </Tabs>

            <SheetFooter className="mt-6">
              <Button variant="outline" type="button" onClick={onClose} disabled={saving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}
