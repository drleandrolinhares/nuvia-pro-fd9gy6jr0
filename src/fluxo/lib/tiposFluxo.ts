// Tipo compartilhado do snapshot protegido (vem de /backend/v1/fluxo).

export type Titulo = { venc: string; dias: number; valor: number; desc: string; id: string }

export type Credor = {
  nome: string
  total: number
  qtd: number
  maiorAtraso: number
  titulos: Titulo[]
}

export type Duo = { ref: string; receber: number; pagar: number }

export type Item = { nome: string; valor: number }

export type Snapshot = {
  posicao: string
  semanas: Duo[]
  meses: Duo[]
  categorias: Item[]
  fornecedores: Item[]
  credores: Credor[]
  resumo: { totalVencido: number; titulos: number; credores: number }
  contasAzul: {
    titulosAbertos: number
    totalAberto: number
    vencido: number
    hoje: number
    novembro: number
  }
  atual: { ini: string; realizado: number; aReceber: number; aPagar: number }
}

export type Usuario = { id: string; email: string; nome: string; podeBaixar: boolean }
