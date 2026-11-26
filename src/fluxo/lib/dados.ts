// Fluxo de caixa — receitas (Clinicorp) + despesas (Conta Azul)
// Posição 08/11/2026 · semana sábado → sexta

export type Duo = { ref: string; receber: number; pagar: number }
export type Item = { nome: string; valor: number }

// semana (sábado), a receber, a pagar
const SEM =
  '2026-11-07,8081.06,17033.26|2026-11-14,46624.88,9477.49|2026-11-21,38724.37,13242.08|2026-11-28,17744.20,23103.66|2026-12-05,37000.04,13232.53|2026-12-12,45365.66,7110.96|2026-12-19,41909.49,15726.79|2026-12-26,17901.74,18700.24|2027-01-02,33642.59,10005.34|2027-01-09,44353.94,15307.34|2027-01-16,39886.82,13314.47|2027-01-23,14436.34,12910.66|2027-01-30,3092.48,15919.59|2027-02-06,29788.97,10948.21|2027-02-13,38280.72,9457.64|2027-02-20,38605.99,20782.21|2027-02-27,12583.19,16461.91|2027-03-06,26937.41,10071.15'

// mês, a receber, a pagar
const MES =
  '2026-11,139061.05,66208.98|2026-12,142546.06,60874.89|2027-01,132319.69,60450.06|2027-02,109768.16,58392.00|2027-03,117330.00,56602.11|2027-04,95325.71,54117.04|2027-05,88194.27,49686.90|2027-06,73370.36,48900.59|2027-07,63578.17,41227.34|2027-08,56778.97,44997.87|2027-09,47674.27,41341.45|2027-10,39800.87,40797.87|2027-11,35899.52,40797.87|2027-12,11090.97,40797.87'

const CATS =
  'Materiais Aplicados:323193.32|Despesas a identificar:157591.31|Vale-Alimentação:78000.00|Aluguel:65000.00|INSS sobre Salários:31750.46|FGTS e Multa:27590.78|Marketing e Publicidade:24987.00|Honorários Contábeis:22950.00|Máquinas e Equipamentos:15216.30|Telefonia e Internet:14558.60'

const FORN =
  'Sem fornecedor:143500.00|JJGC NEODENT:139695.67|Eduardo Faroni Filho:65000.00|INFINITY CLINIC:62963.25|TESS CONTABILIDADE:52200.00|S.I.N. IMPLANT SYSTEM:52080.28|ALIGN TECHNOLOGY:45703.48|DENTAL CAPIXABA:43175.24|ICOM COMUNICAÇÃO:38262.45|KION - ITERO:22500.00'

const lin = (t: string) => t.split('|').map((l) => l.split(','))

export const semanas: Duo[] = lin(SEM).map((p) => ({
  ref: p[0],
  receber: Number(p[1]),
  pagar: Number(p[2]),
}))

export const meses: Duo[] = lin(MES).map((p) => ({
  ref: p[0],
  receber: Number(p[1]),
  pagar: Number(p[2]),
}))

const itens = (t: string): Item[] =>
  t.split('|').map((l) => {
    const i = l.lastIndexOf(':')
    return { nome: l.slice(0, i), valor: Number(l.slice(i + 1)) }
  })

export const categorias: Item[] = itens(CATS)
export const fornecedores: Item[] = itens(FORN)

// semana corrente: já recebido / a receber / a pagar
export const atual = {
  ini: '2026-11-07',
  realizado: 4575.21,
  aReceber: 3505.85,
  aPagar: 17033.26,
}

export const ficha = {
  posicao: '08/11/2026',
  contasAzul: {
    titulosAbertos: 1432,
    totalAberto: 1932586.28,
    vencido: 183129.42,
    hoje: 1597.36,
    novembro: 66208.98,
  },
  clinicorp: { meses12: 1105747.58, conferencia: 0 },
  regras: [
    {
      titulo: 'Receitas',
      texto: 'Clinicorp: boleto no vencimento, crédito em 30 dias, débito em 1 dia',
    },
    { titulo: 'Despesas', texto: 'Conta Azul: contas a pagar pela data de vencimento' },
    { titulo: 'Semana', texto: 'Sábado a sexta · sábado e domingo caem na segunda' },
    { titulo: 'Previsão', texto: 'Garantida — só o que está lançado, sem média' },
    { titulo: 'Saldo', texto: 'A receber menos a pagar na mesma janela' },
  ],
}
