import PocketBase from 'pocketbase'

/**
 * Cliente do backend da EXECUÇÃO DE TRATAMENTOS (projeto Skip 73808).
 *
 * Caminho espelhado: `src/execucao/lib/pocketbase/client.ts`, para o código
 * portado continuar importando `./pocketbase/client` sem alteração.
 *
 * Usar o host INTERNO: o domínio público devolve 405 no preflight OPTIONS.
 */
const pbExecucao = new PocketBase(
  import.meta.env.VITE_EXECUCAO_URL ||
    'https://execucao-de-tratamentos-nuvia-3d044.shrd01.internal.goskip.dev',
)
pbExecucao.autoCancellation(false)

export default pbExecucao
