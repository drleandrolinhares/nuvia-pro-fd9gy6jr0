/**
 * Tomadores dos demais cenarios (3 a 6).
 *
 * Sem listas embutidas: o conteudo chega de carregarFiscal() pela rota
 * autenticada /backend/v1/fiscal. Os quatro `let` usam binding vivo do ES
 * module, entao quem importou ve o valor novo assim que ele e atribuido.
 */

export let amaior = ''
export let ok = ''
export let anterior = ''
export let semvenda = ''

export type Tom = { doc: string; nome: string; venda: number; nota: number; n: number }

export function definirResto(p: {
  amaior?: string
  ok?: string
  anterior?: string
  semvenda?: string
}) {
  amaior = p.amaior || ''
  ok = p.ok || ''
  anterior = p.anterior || ''
  semvenda = p.semvenda || ''
}

export function parse(s: string): Tom[] {
  const c = (s || '').split('|')
  const out: Tom[] = []
  for (let i = 0; i + 4 < c.length; i += 5) {
    out.push({
      doc: c[i],
      nome: c[i + 1] || '',
      venda: Number(c[i + 2]) || 0,
      nota: Number(c[i + 3]) || 0,
      n: Number(c[i + 4]) || 0,
    })
  }
  return out
}
