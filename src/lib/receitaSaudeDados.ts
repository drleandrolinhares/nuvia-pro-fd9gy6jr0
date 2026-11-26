/**
 * Recibos do Receita Saude (pessoa fisica) — dados de runtime.
 *
 * Nada embutido: chega no payload de /backend/v1/fiscal e e distribuido por
 * carregarFiscal(). A aba le por `getRecibos()` no momento do render.
 */
export type ItemRecibo = { d: string; v: number; r: string }
export type PacienteRecibo = {
  nome: string
  cpf: string
  n: number
  valor: number
  itens: ItemRecibo[]
}
export type ReceitaSaudePayload = {
  ano: number
  recibos_ativos: number
  valor_total: number
  pacientes: number
  cancelados: number
  valor_cancelado: number
  com_nome: number
  pacientes_lista: PacienteRecibo[]
}

let DADOS: ReceitaSaudePayload | null = null

export function definirRecibos(v: ReceitaSaudePayload | null) {
  DADOS = v && Array.isArray(v.pacientes_lista) ? v : null
}

export const getRecibos = () => DADOS
