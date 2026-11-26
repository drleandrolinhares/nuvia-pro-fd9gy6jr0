/**
 * Tomadores do cenario "1. Sem nota emitida".
 *
 * Sem lista embutida: o conteudo chega de carregarFiscal() pela rota
 * autenticada /backend/v1/fiscal. `regs` usa binding vivo do ES module.
 */

export const cen = 'SEM_NOTA'

export let regs = ''

export function definirRegs(v: string) {
  regs = v || ''
}
