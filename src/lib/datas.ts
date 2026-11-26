/**
 * Datas por tomador: venda no Clinicorp e emissao da NFS-e.
 *
 * Sem dado embutido: as quatro partes chegam de carregarFiscal() pela rota
 * autenticada /backend/v1/fiscal.
 *
 * `MAPA` e construido sob demanda por `datasDe()`, e nao no import, porque nao
 * existe mais conteudo estatico para ler naquele momento.
 */

export type Nota = { d: string; e: string; n: string; v: number }
export type Datas = { vendas: string[]; notas: Nota[] }

const EMP: Record<string, string> = { S: 'Souza Filho', V: 'Vitali', C: 'CPF Leandro' }

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

/** "DDMMAA" -> "DD/MM/AA" */
function ddmmaa(s: string): string {
  return s.length === 6 ? `${s.slice(0, 2)}/${s.slice(2, 4)}/${s.slice(4, 6)}` : s
}

/** "DDMMAA:E:numero:valorEmCentavos" */
function parseNota(chip: string): Nota | null {
  const p = chip.split(':')
  if (p.length < 4) return null
  return {
    d: ddmmaa(p[0]),
    e: EMP[p[1]] || p[1],
    n: p[2],
    v: Number(p[3]) / 100,
  }
}

function parseFonte(txt: string): Record<string, Datas> {
  const out: Record<string, Datas> = {}
  const b = (txt || '').split('|')
  for (let i = 0; i + 2 < b.length; i += 3) {
    const doc = b[i]
    if (!doc) continue
    out[doc] = {
      vendas: (b[i + 1] || '').split(',').filter(Boolean).map(ddmmaa),
      notas: (b[i + 2] || '')
        .split(',')
        .filter(Boolean)
        .map(parseNota)
        .filter((n): n is Nota => n !== null),
    }
  }
  return out
}

let PARTES: string[] = []
let MAPA: Record<string, Datas> | null = null

export function definirDatas(partes: string[]) {
  PARTES = Array.isArray(partes) ? partes : []
  MAPA = null
}

function mapa(): Record<string, Datas> {
  if (MAPA) return MAPA
  MAPA = {}
  for (const p of PARTES) Object.assign(MAPA, parseFonte(p))
  return MAPA
}

export function datasDe(doc: string): Datas {
  return mapa()[doc] || { vendas: [], notas: [] }
}

/** Total conferido das notas exibidas (soma dos valores de cada nota). */
export function totalNotas(doc: string): number {
  return datasDe(doc).notas.reduce((s, n) => s + n.v, 0)
}

export const totalDocs = () => Object.keys(mapa()).length
