/**
 * Soluções PARCIAIS de um caso fiscal.
 *
 * Por que existe: um caso raramente fecha numa decisão só. O caso do Marcos
 * Roberto (R$ 15.478,00) é duas vendas com entrada + boletos, e se resolve em
 * partes: R$ 5.478,00 por Pix no Souza Filho (falta emitir nota) e R$ 10.000,00
 * por Pix em pessoa física (já tem recibo do Receita Saúde).
 *
 * Cada linha aqui é uma fatia resolvida ou pendente. O caso só fecha quando a
 * soma das parciais cobre o valor que falta — e enquanto não fecha, ele continua
 * no radar com o saldo visível.
 */
import pb from './pocketbase/fiscal'

export type TipoParcial =
  | 'NOTA_EMITIDA'
  | 'RECIBO_PF'
  | 'TRANSFERENCIA_PF'
  | 'VENDA_CANCELADA'
  | 'DUPLICIDADE'
  | 'EM_ANALISE'
  | 'OUTRO'

/** Um evento do log: quem fez o quê, dia e hora. Append-only. */
/**
 * Um evento do log: quem fez o quê, dia e hora. Append-only.
 *
 * O backend guarda `antes_decisao`/`depois_decisao` como TEXTO simples, e não
 * como objeto aninhado: o valor lido de um campo json neste runtime não volta
 * serializável, e gravar o objeto derrubava o save com
 * "historico: Must be a valid json value".
 */
export type EventoHistorico = {
  quando: string
  acao: 'CRIADO' | 'EDITADO' | 'REVERTIDO' | 'RESOLVIDO' | 'STATUS'
  por: string
  por_id?: string
  campos?: string[]
  antes_decisao?: string
  depois_decisao?: string
  nota?: string
}

export type SolucaoParcial = {
  id: string
  chave_natural: string
  tipo: TipoParcial
  valor: number
  descricao: string
  referencia?: string
  data_fato?: string
  status: 'RESOLVIDA' | 'PENDENTE' | 'REVERTIDA'
  autor?: string
  autor_id?: string
  /** log de todas as ações sobre este card */
  historico?: EventoHistorico[]
  editado_em?: string
  editado_por?: string
  n_edicoes?: number
  created: string
  updated: string
}

const COL = 'solucoes_parciais'

export const TIPOS_PARCIAL: {
  valor: TipoParcial
  rotulo: string
  cor: string
  ajuda: string
  padraoStatus: 'RESOLVIDA' | 'PENDENTE'
}[] = [
  {
    valor: 'NOTA_EMITIDA',
    rotulo: 'Nota emitida para esta parte',
    cor: 'emerald',
    ajuda: 'Você emitiu a NFS-e daquela fatia. Documento existe a partir de agora.',
    padraoStatus: 'RESOLVIDA',
  },
  {
    valor: 'RECIBO_PF',
    rotulo: 'Já tem recibo do Receita Saúde',
    cor: 'teal',
    ajuda: 'A parte paga em pessoa física está documentada no Carnê-Leão.',
    padraoStatus: 'RESOLVIDA',
  },
  {
    valor: 'TRANSFERENCIA_PF',
    rotulo: 'Pago em PF — falta regularizar',
    cor: 'amber',
    ajuda: 'Recebeu como pessoa física e ainda não há documento. Fica pendente.',
    padraoStatus: 'PENDENTE',
  },
  {
    valor: 'VENDA_CANCELADA',
    rotulo: 'Parte da venda cancelada',
    cor: 'slate',
    ajuda: 'Aquele valor não deve gerar nota. Deixa de contar como pendência.',
    padraoStatus: 'RESOLVIDA',
  },
  {
    valor: 'DUPLICIDADE',
    rotulo: 'Estava contado em dobro',
    cor: 'slate',
    ajuda: 'O mesmo valor apareceu duas vezes na leitura.',
    padraoStatus: 'RESOLVIDA',
  },
  {
    valor: 'EM_ANALISE',
    rotulo: 'Ainda em análise',
    cor: 'violet',
    ajuda: 'Você sabe que existe mas ainda não decidiu o caminho.',
    padraoStatus: 'PENDENTE',
  },
  {
    valor: 'OUTRO',
    rotulo: 'Outro (descreva)',
    cor: 'slate',
    ajuda: 'Caso que não se encaixa nos anteriores.',
    padraoStatus: 'PENDENTE',
  },
]

function tokenFiscal(): Promise<string> {
  return import('./fiscalAuth').then(async ({ supa }) => {
    const { data } = await supa.auth.getSession()
    return data.session?.access_token || ''
  })
}

export const parciaisApi = {
  async listarTodas(): Promise<SolucaoParcial[]> {
    return pb.collection(COL).getFullList<SolucaoParcial>({ sort: '-created' })
  },

  /** As parciais de um caso (mesma chave usada em baixas_fiscais). */
  async listarDaChave(chave: string): Promise<SolucaoParcial[]> {
    return pb.collection(COL).getFullList<SolucaoParcial>({
      filter: `chave_natural = "${chave}" && status != "REVERTIDA"`,
      sort: 'created',
    })
  },

  /**
   * Cria pela rota própria do backend.
   *
   * Não dá para usar `pb.collection().create()`: o hook `onRecordCreateRequest`
   * não recebe `e.request` neste runtime (quebrava com "Cannot read property
   * 'header' of undefined"). A rota `/backend/v1/parciais/registrar` valida o
   * token e grava com `$app` — mesmo padrão já usado na publicação do snapshot.
   */
  async criar(dados: Partial<SolucaoParcial>): Promise<{ ok: boolean; id: string }> {
    const tk = await tokenFiscal()
    const resp = await fetch(
      (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/parciais/registrar',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
        body: JSON.stringify(dados),
      },
    )
    if (!resp.ok) {
      let msg = 'não foi possível salvar'
      try {
        const j = await resp.json()
        msg = j.error || msg
      } catch {
        /* corpo não-JSON */
      }
      throw new Error(msg)
    }
    return resp.json()
  },

  async reverter(id: string): Promise<{ ok: boolean }> {
    const tk = await tokenFiscal()
    const resp = await fetch(
      (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/parciais/reverter',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
        body: JSON.stringify({ id }),
      },
    )
    if (!resp.ok) throw new Error('não foi possível reverter')
    return resp.json()
  },

  /**
   * Edita uma parcial já gravada.
   *
   * Existe porque um card ficou salvo com a descrição "TESTE" durante os erros
   * de gravação e não havia como corrigir pelo painel. O backend registra a
   * alteração no histórico (quem, quando, o que mudou) — nada é sobrescrito em
   * silêncio.
   */
  async editar(
    id: string,
    dados: {
      descricao?: string
      valor?: number
      referencia?: string
      data_fato?: string
      tipo?: TipoParcial
      status?: 'RESOLVIDA' | 'PENDENTE' | 'REVERTIDA'
      nota?: string
    },
  ): Promise<{ ok: boolean; mudou: boolean }> {
    const tk = await tokenFiscal()
    if (!tk) throw new Error('Sessão expirada. Entre novamente para editar.')
    const resp = await fetch(
      (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/parciais/editar',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Fiscal-Token': tk },
        body: JSON.stringify({ id, ...dados }),
      },
    )
    if (!resp.ok) {
      let msg = 'não foi possível salvar a edição'
      try {
        const j = await resp.json()
        msg = j.error || msg
      } catch {
        /* corpo não-JSON */
      }
      throw new Error(msg)
    }
    return resp.json()
  },

  /** Soma por caso — é o que diz se o caso fechou. */
  resumo(parciais: SolucaoParcial[]) {
    const ativas = parciais.filter((p) => p.status !== 'REVERTIDA')
    const resolvido = ativas
      .filter((p) => p.status === 'RESOLVIDA')
      .reduce((s, p) => s + (p.valor || 0), 0)
    const pendente = ativas
      .filter((p) => p.status === 'PENDENTE')
      .reduce((s, p) => s + (p.valor || 0), 0)
    return { resolvido, pendente, total: resolvido + pendente, itens: ativas.length }
  },
}
