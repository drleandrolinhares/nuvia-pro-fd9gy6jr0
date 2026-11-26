import PocketBase from 'pocketbase'

/**
 * Cliente do backend do painel de inadimplência (projeto Skip 73551).
 *
 * Existe porque o código do painel portado chama `pb.baseUrl` para montar as
 * rotas /backend/v1/*. O NUVIA PRO não tem PocketBase próprio: este cliente
 * aponta para o backend onde as automações publicam o snapshot.
 */
const pb = new PocketBase(
  import.meta.env.VITE_INADIMPLENCIA_URL ||
    'https://dashboard-inadimplencia-nuvia-27be4.shrd01.internal.goskip.dev',
)
pb.autoCancellation(false)

export default pb
