/**
 * Tomadores do cenario "2. Nota a menor".
 *
 * Sem lista embutida: o conteudo chega de carregarFiscal() pela rota
 * autenticada /backend/v1/fiscal. `regs` usa binding vivo do ES module.
 */

export const cen = 'NOTA_A_MENOR'

export let regs = ''

export function definirRegs(v: string) {
  regs = v || ''
}
