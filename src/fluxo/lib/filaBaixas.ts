// Fila durável de baixas de contas a pagar.
// O pagamento informado na tela é gravado no PocketBase e só depois efetivado
// no Conta Azul por um efetivador externo — assim nada se perde se a sessão
// do Conta Azul estiver expirada.

import pb from '@/fluxo/lib/pocketbase/client'
import type { Baixa } from '@/fluxo/lib/pagamento'

export type StatusBaixa = 'pendente' | 'processando' | 'efetivada' | 'erro' | 'cancelada'

/**
 * Grava a baixa na fila durável. Retorna o id do registro criado.
 * Nunca lança por falha de rede: devolve { ok:false } para a tela avisar.
 */
export async function criarBaixa(b: Partial<Baixa>) {
  try {
    const registro = await pb.collection('baixas_pagamento').create({
      installment_id: b.installment_id ?? 'a-resolver',
      credor: b.credor ?? '',
      descricao: b.descricao ?? '',
      vencimento: b.vencimento ?? '',
      valor_parcela: Number(b.valor_parcela ?? 0),
      valor_pago: Number(b.valor_pago ?? 0),
      juros: Number(b.juros ?? 0),
      multa: Number(b.multa ?? 0),
      desconto: Number(b.desconto ?? 0),
      total_pago: Number(b.total_pago ?? 0),
      data_pagamento: b.data_pagamento,
      forma_pagamento: b.forma_pagamento,
      forma_pagamento_label: b.forma_pagamento_label ?? '',
      conta_id: b.conta_id ?? '',
      conta_nome: b.conta_nome ?? '',
      observacao: b.observacao ?? '',
      nsu: b.nsu ?? '',
      status: 'pendente',
      recibo: Boolean(b.recibo),
      solicitado_por: b.solicitado_por ?? '',
      tentativas: 0,
    })
    return { ok: true as const, registro }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Falha ao registrar a baixa'
    return { ok: false as const, erro: msg }
  }
}

export async function listarBaixas() {
  try {
    const itens = await pb.collection('baixas_pagamento').getFullList({ sort: '-created' })
    return itens
  } catch {
    return []
  }
}

/** Marca como efetivada (usado pelo efetivador, não pela tela). */
export async function marcarEfetivada(id: string, acquittanceId: string) {
  return pb.collection('baixas_pagamento').update(id, {
    status: 'efetivada',
    acquittance_id: acquittanceId,
    efetivado_em: new Date().toISOString(),
  })
}

export async function marcarErro(id: string, erro: string, tentativas: number) {
  return pb.collection('baixas_pagamento').update(id, {
    status: 'erro',
    erro,
    tentativas,
  })
}
