import { supabase } from '@/lib/supabase/client'

/* ========================================================================== */
/*  CONTROLE DE PONTO — leitura, cálculo e sincronização                      */
/* ========================================================================== */

export type Escala = {
  id: string
  nome: string
  setor: string | null
  hora_entrada: string
  hora_saida: string
  intervalo_min: number
  dias_semana: number[]
  tolerancia_min: number
  antecedencia_esperada_min: number
  carga_diaria_min: number
  ativo: boolean
  padrao: boolean
}

export type Colaborador = {
  id: string
  nome: string
  cpf: string | null
  setor: string | null
  cargo?: string | null
  admissao?: string | null
  escala_id: string | null
  ativo: boolean
}

export type Jornada = {
  id: string
  colaborador_id: string
  data: string
  marcacoes: string[]
  entrada: string | null
  saida: string | null
  entrada_prevista: string | null
  saida_prevista: string | null
  intervalo_min: number | null
  minutos_esperados: number
  minutos_trabalhados: number
  saldo_min: number
  antecedencia_min: number | null
  atraso_min: number
  saida_antes_min: number
  extra_min: number
  qtd_marcacoes: number
  tem_marcacao: boolean
  marcacoes_impares: boolean
  status: string
}

export type Sincronizacao = {
  id: string
  iniciado_em: string
  concluido_em: string | null
  status: string
  disparo: string
  periodo_ini: string | null
  periodo_fim: string | null
  colaboradores_lidos: number
  marcacoes_lidas: number
  jornadas_gravadas: number
  mensagem: string | null
  detalhe: any
}

/** Converte minutos em hh:mm, com sinal. */
export function fmtHoras(min: number | null | undefined): string {
  if (min === null || min === undefined) return '—'
  const sinal = min < 0 ? '-' : ''
  const a = Math.abs(Math.round(min))
  return `${sinal}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
}

/** Minutos em texto curto: "3h20". */
export function fmtHorasCurto(min: number | null | undefined): string {
  if (min === null || min === undefined || min === 0) return '—'
  const sinal = min < 0 ? '-' : ''
  const a = Math.abs(Math.round(min))
  const h = Math.floor(a / 60)
  const m = a % 60
  if (h === 0) return `${sinal}${m}min`
  return `${sinal}${h}h${String(m).padStart(2, '0')}`
}

export function fmtData(iso: string): string {
  if (!iso) return '—'
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export const ROTULO_STATUS: Record<string, string> = {
  ok: 'Em ordem',
  atraso: 'Atraso',
  saida_antes: 'Saiu antes',
  atraso_e_saida: 'Atraso e saída antes',
  extra: 'Hora extra',
  debito: 'Devendo horas',
  sem_marcacao: 'Não bateu',
  marcacao_impar: 'Marcação ímpar',
  inconsistencia: 'Inconsistência',
  folga: 'Folga',
  feriado: 'Feriado',
  fora_escala: 'Fora da escala',
}

export const COR_STATUS: Record<string, string> = {
  ok: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  atraso: 'bg-amber-100 text-amber-900 border-amber-200',
  saida_antes: 'bg-amber-100 text-amber-900 border-amber-200',
  atraso_e_saida: 'bg-orange-100 text-orange-900 border-orange-200',
  extra: 'bg-sky-100 text-sky-800 border-sky-200',
  debito: 'bg-orange-100 text-orange-900 border-orange-200',
  sem_marcacao: 'bg-red-100 text-red-800 border-red-200',
  marcacao_impar: 'bg-red-100 text-red-800 border-red-200',
  inconsistencia: 'bg-amber-100 text-amber-900 border-amber-200',
  folga: 'bg-muted text-muted-foreground border-border',
  feriado: 'bg-violet-100 text-violet-800 border-violet-200',
  fora_escala: 'bg-violet-100 text-violet-800 border-violet-200',
}

/* ------------------------------------------------------------- leitura */

export async function listarEscalas(): Promise<Escala[]> {
  const { data, error } = await supabase
    .from('ponto_escalas')
    .select('*')
    .order('padrao', { ascending: false })
    .order('nome')
  if (error) throw error
  return (data || []) as Escala[]
}

export async function salvarEscala(e: Partial<Escala>): Promise<void> {
  const campos = {
    nome: e.nome,
    setor: e.setor || null,
    hora_entrada: e.hora_entrada,
    hora_saida: e.hora_saida,
    intervalo_min: Number(e.intervalo_min ?? 60),
    dias_semana: e.dias_semana || [1, 2, 3, 4, 5],
    tolerancia_min: Number(e.tolerancia_min ?? 10),
    antecedencia_esperada_min: Number(e.antecedencia_esperada_min ?? 5),
    carga_diaria_min: Number(e.carga_diaria_min ?? 480),
    ativo: e.ativo ?? true,
  }
  if (e.id) {
    const { error } = await supabase
      .from('ponto_escalas')
      .update({ ...campos, atualizado_em: new Date().toISOString() })
      .eq('id', e.id)
    if (error) throw error
  } else {
    const { error } = await supabase.from('ponto_escalas').insert(campos)
    if (error) throw error
  }
}

export async function listarColaboradores(): Promise<Colaborador[]> {
  const { data, error } = await supabase.from('ponto_colaboradores').select('*').order('nome')
  if (error) throw error
  return (data || []) as Colaborador[]
}

export async function salvarColaborador(c: Partial<Colaborador>): Promise<void> {
  const campos = {
    nome: c.nome,
    cpf: c.cpf || null,
    setor: c.setor || null,
    escala_id: c.escala_id || null,
    ativo: c.ativo ?? true,
    atualizado_em: new Date().toISOString(),
  }
  if (c.id) {
    const { error } = await supabase.from('ponto_colaboradores').update(campos).eq('id', c.id)
    if (error) throw error
  } else {
    const { error } = await supabase.from('ponto_colaboradores').insert(campos)
    if (error) throw error
  }
}

export async function listarJornadas(ini: string, fim: string): Promise<Jornada[]> {
  const { data, error } = await supabase
    .from('ponto_jornadas')
    .select('*')
    .gte('data', ini)
    .lte('data', fim)
    .order('data', { ascending: false })
  if (error) throw error
  return (data || []) as Jornada[]
}

export async function ultimaSincronizacao(): Promise<Sincronizacao | null> {
  const { data, error } = await supabase
    .from('ponto_sincronizacoes')
    .select('*')
    .order('iniciado_em', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) return null
  return (data || null) as Sincronizacao | null
}

export async function listarSincronizacoes(limite = 10): Promise<Sincronizacao[]> {
  const { data, error } = await supabase
    .from('ponto_sincronizacoes')
    .select('*')
    .order('iniciado_em', { ascending: false })
    .limit(limite)
  if (error) return []
  return (data || []) as Sincronizacao[]
}

/** Estado da conexão — nunca devolve a senha. */
export async function estadoConexao(): Promise<{
  configurada: boolean
  usuario: string | null
  ativo: boolean
  ultimoTeste: string | null
  ultimoTesteOk: boolean | null
  ultimoErro: string | null
}> {
  const { data } = await supabase
    .from('ponto_integracoes')
    .select('usuario, ativo, ultimo_teste, ultimo_teste_ok, ultimo_erro')
    .eq('provedor', 'genyo')
    .maybeSingle()
  return {
    configurada: !!data?.usuario,
    usuario: data?.usuario || null,
    ativo: !!data?.ativo,
    ultimoTeste: data?.ultimo_teste || null,
    ultimoTesteOk: data?.ultimo_teste_ok ?? null,
    ultimoErro: data?.ultimo_erro || null,
  }
}

/** Grava a chave de API do Genyo (tabela sem política de leitura). */
export async function salvarCredencial(usuario: string, senha: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('ponto-credencial', {
    body: { usuario: 'api-key', senha },
  })
  if (error) throw new Error((data as any)?.error || error.message)
  if ((data as any)?.error) throw new Error((data as any).error)
}

/** Meses disponíveis para os filtros (últimos 12). */
export function opcoesDeMes(qtd = 12): { valor: string; rotulo: string }[] {
  const agora = new Date()
  const lista: { valor: string; rotulo: string }[] = []
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  for (let i = 0; i < qtd; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1)
    const valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    lista.push({ valor, rotulo: `${nomes[d.getMonth()]}/${d.getFullYear()}` })
  }
  return lista
}

/** Primeiro e último dia do mês informado. */
export function limitesDoMes(mes: string): { ini: string; fim: string } {
  const [ano, m] = mes.split('-').map(Number)
  const ini = `${mes}-01`
  const ultimo = new Date(Date.UTC(ano, m, 0)).getUTCDate()
  return { ini, fim: `${mes}-${String(ultimo).padStart(2, '0')}` }
}

/** Dispara a sincronização. */
export async function sincronizar(ini: string, fim: string): Promise<any> {
  const { data, error } = await supabase.functions.invoke('ponto-sync', {
    body: { acao: 'sincronizar', ini, fim, disparo: 'manual' },
  })
  if (error) throw new Error((data as any)?.error || error.message)
  if ((data as any)?.error) throw new Error((data as any).error)
  return data
}

/** Testa a conexão e devolve o diagnóstico da página de exportação. */
export async function testarConexao(): Promise<any> {
  const { data, error } = await supabase.functions.invoke('ponto-sync', {
    body: { acao: 'testar' },
  })
  if (error) throw new Error((data as any)?.error || error.message)
  return data
}

/**
 * Importa o arquivo de ponto (AFD/AFDT/ACJEF ou planilha) escolhido na tela.
 * É o caminho que funciona sempre: não depende do captcha do Genyo.
 */
export async function importarArquivo(arquivo: File): Promise<any> {
  const conteudo = await arquivo.text()
  const { data, error } = await supabase.functions.invoke('ponto-importar', {
    body: { conteudo, nome: arquivo.name },
  })
  if (error) throw new Error((data as any)?.error || error.message)
  if ((data as any)?.error) throw new Error((data as any).error)
  return data
}

/* ---------------------------------------------------------- agregações */

export type ResumoColaborador = {
  colaborador: Colaborador
  dias_uteis: number
  dias_bateu: number
  faltas: number
  minutos_trabalhados: number
  saldo_min: number
  saldo_confiavel: boolean
  extra_min: number
  atraso_qtd: number
  atraso_medio: number
  marcacoes_impares: number
  antecedencia_media: number | null
  antecedencia_ok: number
  antecedencia_fora: number
}

export function resumirPorColaborador(
  colaboradores: Colaborador[],
  jornadas: Jornada[],
): ResumoColaborador[] {
  const porColab = new Map<string, Jornada[]>()
  for (const j of jornadas) {
    const lista = porColab.get(j.colaborador_id) || []
    lista.push(j)
    porColab.set(j.colaborador_id, lista)
  }

  return colaboradores.map((c) => {
    const lista = porColab.get(c.id) || []
    const comAdmissao = (j: Jornada) => !c.admissao || j.data >= c.admissao.slice(0, 10)
    // "Falta" só pode contar dia que a pessoa já estava na empresa. Antes da
    // admissão o Genyo devolve isAbsent e o número vira mentira (Eduarda: 33).
    const faltas = lista.filter((j) => j.status === 'sem_marcacao' && comAdmissao(j)).length
    // Cobertura: dias úteis em que a pessoa já estava admitida. É o denominador
    // honesto — não adianta dividir por dias de quem não trabalhava ainda.
    const uteis = lista.filter((j) => j.minutos_esperados > 0 && comAdmissao(j))
    const comMarcacao = lista.filter((j) => j.tem_marcacao)
    const trabalhado = lista.reduce((s, j) => s + j.minutos_trabalhados, 0)
    // Só soma o saldo de dias completos: quando falta uma batida, a Genyo
    // projeta o dia até a meia-noite e o número mentiria.
    const saldo = uteis
      .filter((j) => (j as any).saldo_confiavel !== false)
      .reduce((s, j) => s + j.saldo_min, 0)
    const extra = lista.reduce((s, j) => s + j.extra_min, 0)
    const atrasos = lista.filter((j) => j.atraso_min > 0)
    const antecedencias = comMarcacao
      .filter((j) => j.antecedencia_min !== null)
      .map((j) => j.antecedencia_min as number)
    const media = antecedencias.length
      ? Math.round(antecedencias.reduce((s, v) => s + v, 0) / antecedencias.length)
      : null

    return {
      colaborador: c,
      dias_uteis: uteis.length,
      dias_bateu: comMarcacao.length,
      faltas,
      minutos_trabalhados: trabalhado,
      saldo_min: saldo,
      saldo_confiavel: uteis.some((j) => (j as any).saldo_confiavel !== false),
      extra_min: extra,
      atraso_qtd: atrasos.length,
      atraso_medio: atrasos.length
        ? Math.round(atrasos.reduce((s, j) => s + j.atraso_min, 0) / atrasos.length)
        : 0,
      marcacoes_impares: lista.filter((j) => j.marcacoes_impares).length,
      antecedencia_media: media,
      antecedencia_ok: comMarcacao.filter(
        (j) => j.antecedencia_min !== null && (j.antecedencia_min as number) >= 5,
      ).length,
      antecedencia_fora: comMarcacao.filter(
        (j) => j.antecedencia_min !== null && (j.antecedencia_min as number) < 5,
      ).length,
    }
  })
}
