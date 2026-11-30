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

export async function listarColaboradores(
  unidade: Unidade = 'nuvia',
  incluirInativos = false,
): Promise<Colaborador[]> {
  let q = supabase.from('ponto_colaboradores').select('*').eq('unidade', unidade)
  if (!incluirInativos) q = q.eq('ativo', true)
  const { data, error } = await q.order('nome')
  if (error) throw error
  return (data || []) as Colaborador[]
}

/** Liga/desliga um colaborador. Inativo sai da pagina e do Genyo. */
export async function definirAtivo(id: string, ativo: boolean): Promise<void> {
  const { error } = await supabase
    .from('ponto_colaboradores')
    .update({ ativo, atualizado_em: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

/** Troca a unidade de um colaborador (ex.: mover para o Vitali Lab). */
export async function definirUnidade(id: string, unidade: Unidade): Promise<void> {
  const { error } = await supabase
    .from('ponto_colaboradores')
    .update({ unidade, atualizado_em: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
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
  // Piso: nada antes de outubro/2026 (nao existe ponto oficial antes disso).
  const inicio = `${PONTO_INICIO}-01`
  const de = ini && ini < inicio ? inicio : ini
  const { data, error } = await supabase
    .from('ponto_jornadas')
    .select('*')
    .gte('data', de)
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
  // A tabela guarda a chave de API e por isso o cliente NAO pode ler dela:
  // a RPC responde so o estado, nunca o segredo.
  const { data, error } = await supabase.rpc('ponto_estado_conexao')
  if (error || !data) {
    return {
      configurada: false,
      usuario: null,
      ativo: false,
      ultimoTeste: null,
      ultimoTesteOk: null,
      ultimoErro: error?.message || null,
    }
  }
  const d = data as any
  return {
    configurada: !!d.configurada,
    usuario: d.usuario || null,
    ativo: !!d.ativo,
    ultimoTeste: d.ultimoTeste || null,
    ultimoTesteOk: d.ultimoTesteOk ?? null,
    ultimoErro: d.ultimoErro || null,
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

/**
 * Primeiro mes com dados oficiais. O ponto comeca em outubro/2026: nada antes
 * disso existe e nao deve ser lido nem mostrado.
 */
export const PONTO_INICIO = '2026-10'

/** Meses disponíveis para os filtros: de outubro/2026 até o mês atual. */
export function opcoesDeMes(): { valor: string; rotulo: string }[] {
  const agora = new Date()
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const lista: { valor: string; rotulo: string }[] = []
  const [anoIni, mesIni] = PONTO_INICIO.split('-').map(Number)
  let ano = agora.getFullYear()
  let mes = agora.getMonth() + 1
  while (ano > anoIni || (ano === anoIni && mes >= mesIni)) {
    const valor = `${ano}-${String(mes).padStart(2, '0')}`
    lista.push({ valor, rotulo: `${nomes[mes - 1]}/${ano}` })
    mes -= 1
    if (mes === 0) {
      mes = 12
      ano -= 1
    }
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

/* -------------------------------------------------- relatório de um dia */

/** Um dos 4 momentos oficiais do dia (horarios vem do Genyo). */
export type Momento = {
  i: number
  nome: string
  previsto: string
  marca: string | null
  dif: number | null
  farol: 'verde' | 'amarelo' | 'vermelho' | 'nao_bateu'
}

export type LinhaDia = {
  colaborador: string
  setor: string | null
  status: string
  bateu: boolean
  farol_dia: 'verde' | 'amarelo' | 'vermelho' | 'folga' | null
  momentos: Momento[]
  marcacoes: string[]
  /** tipo de cada marcação, na mesma ordem: 'IN' (entrada) / 'OUT' (saída) */
  tipos?: (string | null)[] | null
  previstos: string[] | null
  minutos_trabalhados: number
  sem_jornada: boolean
}

/** Contagem de cores de UM momento, somada entre as pessoas. */
export type ResumoMomento = {
  i: number
  nome: string
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  total: number
}

export type RelatorioDia = {
  data: string
  /** quando o ponto foi sincronizado pela última vez (carimbo do dado) */
  sincronizado_em?: string | null
  resumo: {
    esperados: number
    bateram: number
    nao_bateram: number
    folga: number
    sem_jornada: number
  }
  por_momento: ResumoMomento[]
  linhas: LinhaDia[]
}

/** Unidades de controle do ponto (o Genyo e uma conta so). */
export type Unidade = 'nuvia' | 'vitali'

export const UNIDADES: { id: Unidade; nome: string; curto: string; desc: string }[] = [
  { id: 'nuvia', nome: 'NUVIA', curto: 'NUVIA', desc: 'Clínica — abrir sempre aqui' },
  {
    id: 'vitali',
    nome: 'VITALI LAB',
    curto: 'VITALI',
    desc: 'Laboratório interno — apenas Karina e Leonardo',
  },
]

/** Unidade escolhida por ultimo (cada pessoa tem a sua). */
const CHAVE_UNIDADE = 'nuvia_ponto_unidade'
export function lerUnidade(): Unidade {
  const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CHAVE_UNIDADE) : null
  return v === 'vitali' ? 'vitali' : 'nuvia'
}
export function guardarUnidade(u: Unidade) {
  try {
    localStorage.setItem(CHAVE_UNIDADE, u)
  } catch {
    /* ignora navegador sem storage */
  }
}

/** Como foi UM dia: quem bateu, quem faltou, quem atrasou, quem chegou cedo. */
export async function relatorioDoDia(
  data: string,
  unidade: Unidade = 'nuvia',
): Promise<RelatorioDia | null> {
  const { data: r, error } = await supabase.rpc('ponto_relatorio_dia', {
    p_data: data,
    p_unidade: unidade,
  })
  if (error) throw error
  const rel = (r as unknown as RelatorioDia) || null
  if (!rel) return null

  /**
   * Carimbo do dado (LEANDRO, 30/11/2026).
   * A RPC não devolve quando o ponto foi sincronizado, e era exatamente aí
   * que a inconsistência aparecia: a pessoa batia a entrada da tarde, o Genyo
   * tinha o registro, mas a tela mostrava dado da sincronização anterior.
   * Aqui a gente anexa o carimbo e, se a leitura for de hoje, informa a hora
   * do último sync para a tela poder avisar (e oferecer atualizar).
   */
  const ultima = await ultimaSincronizacao()

  /**
   * A RPC `ponto_relatorio_dia` NÃO devolve o tipo de cada marcação
   * (`tipos`), e sem ele a tela só podia adivinhar pela posição — foi
   * exatamente o que gerou a leitura trocada da Jandy (30/11/2026).
   * A tabela `ponto_jornadas` guarda `tipos` (IN/OUT) por pessoa e dia,
   * então buscamos lá e casamos pelo nome do colaborador.
   */
  let comTipos = rel
  try {
    const [jorn, cols] = await Promise.all([
      supabase.from('ponto_jornadas').select('colaborador_id, marcacoes, tipos').eq('data', data),
      supabase.from('ponto_colaboradores').select('id, nome').eq('unidade', unidade),
    ])
    const nomePorId = new Map<string, string>()
    for (const c of (cols.data ?? []) as any[]) {
      nomePorId.set(
        c.id,
        String(c.nome ?? '')
          .trim()
          .toUpperCase(),
      )
    }
    const tiposPorNome = new Map<string, (string | null)[] | null>()
    for (const j of (jorn.data ?? []) as any[]) {
      const nome = nomePorId.get(j.colaborador_id)
      if (nome) tiposPorNome.set(nome, j.tipos ?? null)
    }
    comTipos = {
      ...rel,
      linhas: rel.linhas.map((l) => {
        const chave = String(l.colaborador ?? '')
          .trim()
          .toUpperCase()
        const t = tiposPorNome.get(chave)
        return t ? { ...l, tipos: t } : l
      }),
    }
  } catch {
    /* se a leitura falhar, segue sem tipos (a tela cai no posicional) */
  }

  return { ...comTipos, sincronizado_em: ultima?.concluido_em ?? ultima?.iniciado_em ?? null }
}

/** Resumo do periodo por colaborador, dentro da unidade (so ativos). */
export async function resumoDaUnidade(
  ini: string,
  fim: string,
  unidade: Unidade = 'nuvia',
): Promise<any[]> {
  const { data, error } = await supabase.rpc('ponto_resumo_unidade', {
    p_ini: ini,
    p_fim: fim,
    p_unidade: unidade,
  })
  if (error) throw error
  return (data || []) as any[]
}

/* ------------------------------------------------------------- ranking */

export type LinhaRanking = {
  id: string
  nome: string
  setor: string | null
  /** false quando o periodo tem poucos dias: fica fora da disputa. */
  amostra_ok: boolean
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  momentos: number
  dias_considerados: number
  dias_bateu: number
  faltas: number
  pontos: number
  pct: number | null
}

/**
 * Ranking de pontualidade do periodo: verde=2, amarelo=1, vermelho/nao bateu=0.
 * Só entram dias que valiam ponto (útil, após admissão, com jornada prevista).
 */
export async function rankingDoPeriodo(
  ini: string,
  fim: string,
  unidade: Unidade = 'nuvia',
): Promise<LinhaRanking[]> {
  const { data, error } = await supabase.rpc('ponto_ranking', {
    p_ini: ini,
    p_fim: fim,
    p_unidade: unidade,
  })
  if (error) throw error
  return (data || []) as LinhaRanking[]
}

export type SerieDia = {
  data: string
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  total: number
  pct: number | null
}

export type SerieMomento = {
  momento: string
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  total: number
  pct: number | null
  pct_batido: number | null
}

export type SerieSemana = {
  inicio: string
  fim: string
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  pct: number | null
}

export type MapaCalor = {
  id: string
  nome: string
  data: string
  verde: number
  amarelo: number
  vermelho: number
  nao_bateu: number
  total: number
  pct: number | null
}

export type RankingSerie = {
  dias: SerieDia[]
  momentos: SerieMomento[]
  semanas: SerieSemana[]
  mapa: MapaCalor[]
}

/** Série do período: por dia, por momento do dia, por semana e mapa pessoa × dia. */
export async function serieDoPeriodo(
  ini: string,
  fim: string,
  unidade: Unidade = 'nuvia',
): Promise<RankingSerie> {
  const { data, error } = await supabase.rpc('ponto_ranking_serie', {
    p_ini: ini,
    p_fim: fim,
    p_unidade: unidade,
  })
  if (error) throw error
  const vazio: RankingSerie = { dias: [], momentos: [], semanas: [], mapa: [] }
  return (data || vazio) as RankingSerie
}

/** Segunda a domingo da semana de uma data (segunda = inicio). */
export function semanaDe(iso: string): { ini: string; fim: string; rotulo: string } {
  const [a, m, d] = iso.split('-').map(Number)
  const base = new Date(Date.UTC(a, m - 1, d))
  const dow = base.getUTCDay() // 0=domingo
  const volta = dow === 0 ? 6 : dow - 1
  const ini = new Date(base)
  ini.setUTCDate(base.getUTCDate() - volta)
  const fim = new Date(ini)
  fim.setUTCDate(ini.getUTCDate() + 6)
  const f = (x: Date) => x.toISOString().slice(0, 10)
  const br = (x: Date) =>
    `${String(x.getUTCDate()).padStart(2, '0')}/${String(x.getUTCMonth() + 1).padStart(2, '0')}`
  return { ini: f(ini), fim: f(fim), rotulo: `${br(ini)} a ${br(fim)}` }
}

/** Dias com algum registro, para o seletor de data. */
export async function diasComMovimento(limite = 90): Promise<string[]> {
  const { data, error } = await supabase
    .from('ponto_jornadas')
    .select('data')
    .order('data', { ascending: false })
    .limit(limite * 8)
  if (error) return []
  const unicos = Array.from(new Set((data || []).map((d: any) => d.data as string)))
  return unicos.slice(0, limite)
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
