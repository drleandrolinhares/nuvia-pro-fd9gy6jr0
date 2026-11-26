import PocketBase from 'pocketbase'

/**
 * Cliente do backend da GESTÃO FISCAL (projeto Skip 73899).
 *
 * Existe porque o código do painel fiscal — portado sem alterações — chama
 * `pb.baseUrl` para montar as rotas /backend/v1/fiscal* e as coleções de
 * baixas/soluções. O NUVIA PRO não tem PocketBase próprio: este cliente aponta
 * para o backend onde a coleta publica o snapshot.
 *
 * NÃO confundir com `./client`, que é o backend da Inadimplência (outro
 * projeto). Cada painel tem o seu.
 *
 * Usar o host INTERNO: o domínio público devolve 405 no preflight OPTIONS e o
 * navegador bloquearia toda chamada.
 */
const pbFiscal = new PocketBase(
  import.meta.env.VITE_FISCAL_URL ||
    'https://auditoria-fiscal-nfs-e-clinicorp-2026-9109d.shrd01.internal.goskip.dev',
)
pbFiscal.autoCancellation(false)

export default pbFiscal
