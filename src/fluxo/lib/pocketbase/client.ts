import PocketBase from 'pocketbase'

/**
 * Cliente do backend do FLUXO DE CAIXA (projeto Skip 74164).
 *
 * Caminho espelhado: `src/fluxo/lib/pocketbase/client.ts`, para o código
 * portado continuar importando `./pocketbase/client` sem alteração.
 *
 * Usar o host INTERNO: o domínio público devolve 405 no preflight OPTIONS.
 */
const pbFluxo = new PocketBase(
  import.meta.env.VITE_FLUXO_URL || 'https://fluxo-de-caixa-nuvia-dd822.shrd01.internal.goskip.dev',
)
pbFluxo.autoCancellation(false)

export default pbFluxo
