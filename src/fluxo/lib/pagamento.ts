// Formas de pagamento e contas financeiras — API OFICIAL do Conta Azul (OAuth 2.0)
// Fonte: GET /v1/conta-financeira e enum MetodoDePagamento do OpenAPI oficial
// (validado contra a conta real em 08/11/2026). Os códigos são os que a API
// aceita em POST /v1/financeiro/baixas — enviar em MAIÚSCULAS.

export type ContaFinanceira = { id: string; nome: string; tipo?: string }

export type FormaPagamento = { code: string; label: string }

/** 22 métodos oficiais, na ordem do enum do Conta Azul. */
export const FORMAS_PAGAMENTO: FormaPagamento[] = [
  { code: 'BOLETO_BANCARIO', label: 'Boleto bancário' },
  { code: 'CASHBACK', label: 'Cashback' },
  { code: 'CARTAO_CREDITO_VIA_LINK', label: 'Cartão de crédito (via link)' },
  { code: 'CHEQUE', label: 'Cheque' },
  { code: 'CARTAO_CREDITO', label: 'Cartão de Crédito' },
  { code: 'CARTAO_DEBITO', label: 'Cartão de Débito' },
  { code: 'CARTEIRA_DIGITAL', label: 'Carteira Digital' },
  { code: 'CREDITO_LOJA', label: 'Crédito da Loja' },
  { code: 'CREDITO_VIRTUAL', label: 'Crédito Virtual' },
  { code: 'DEBITO_AUTOMATICO', label: 'Débito Automático' },
  { code: 'DEPOSITO_BANCARIO', label: 'Depósito Bancário' },
  { code: 'DINHEIRO', label: 'Dinheiro' },
  { code: 'OUTRO', label: 'Outros' },
  { code: 'PIX_COBRANCA', label: 'Pix' },
  { code: 'PIX_PAGAMENTO_INSTANTANEO', label: 'Pix - Pagamento Instantâneo' },
  { code: 'PROGRAMA_FIDELIDADE', label: 'Programa de Fidelidade' },
  { code: 'SEM_PAGAMENTO', label: 'Sem Pagamento' },
  { code: 'TRANSFERENCIA_BANCARIA', label: 'Transferência Bancária' },
  { code: 'VALE_ALIMENTACAO', label: 'Vale Alimentação' },
  { code: 'VALE_COMBUSTIVEL', label: 'Vale Combustível' },
  { code: 'VALE_PRESENTE', label: 'Vale Presente' },
  { code: 'VALE_REFEICAO', label: 'Vale Refeição' },
]

export const labelForma = (code: string) =>
  FORMAS_PAGAMENTO.find((f) => f.code === code)?.label ?? code

/** Contas reais lidas por GET /v1/conta-financeira (ids verdadeiros). */
export const contasFallback: ContaFinanceira[] = [
  { id: 'a2035f42-dbfa-45a3-9e3f-21ea43b8dcb0', nome: 'Caixa Dinheiro', tipo: 'CAIXINHA' },
  { id: 'c757eef6-be60-423a-8736-b05dac1864aa', nome: 'Clinicorrp', tipo: 'MEIOS_RECEBIMENTO' },
  { id: '76b97ddf-297f-492c-9b2a-89c9e65490e5', nome: 'GetNet', tipo: 'MEIOS_RECEBIMENTO' },
  { id: 'ce345d4f-c85c-431f-838a-8daffc4bf971', nome: 'Ifood', tipo: 'CONTA_CORRENTE' },
  {
    id: 'fa4ac81b-2bca-43f8-a6e8-e3f750e9d8fe',
    nome: 'Santander (PJ) - Instituto Vitali',
    tipo: 'CONTA_CORRENTE',
  },
  {
    id: '01a1660f-fe99-770e-8640-ca8b57c1e83d',
    nome: 'Santander Souza Filho',
    tipo: 'CONTA_CORRENTE',
  },
  {
    id: '50af6da0-988a-4845-913a-69149f5a0f18',
    nome: 'Sicoob (PF) - Leandro',
    tipo: 'CONTA_CORRENTE',
  },
  {
    id: '76dd4a12-adb2-4ca3-9a09-019d68185d83',
    nome: 'Sicoob (PJ) - Souza Filho',
    tipo: 'CONTA_CORRENTE',
  },
]

export type Baixa = {
  installment_id: string
  credor: string
  descricao: string
  vencimento: string
  valor_parcela: number
  valor_pago: number
  juros: number
  multa: number
  desconto: number
  total_pago: number
  data_pagamento: string
  forma_pagamento: string
  forma_pagamento_label: string
  conta_id: string
  conta_nome: string
  observacao?: string
  nsu?: string
  status: 'pendente' | 'processando' | 'efetivada' | 'erro' | 'cancelada'
  erro?: string
  acquittance_id?: string
  tentativas?: number
  solicitado_por?: string
  efetivado_em?: string
  recibo?: boolean
}
