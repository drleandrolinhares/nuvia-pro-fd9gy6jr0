/**
 * Busca sem acento em todo o sistema.
 *
 * Regra do usuário: "algodão" tem de ser encontrado digitando "algodao",
 * e "acido" tem de ser encontrado digitando "ácido". Acento, cedilha e
 * caixa não podem separar o que a pessoa digitou do que está cadastrado.
 */

/** remove acentos/cedilha do texto (NFD + remove marcas combinantes) */
export const semAcento = (texto: unknown): string =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u00e7/gi, 'c')
    // variações que o NFD não cobre
    .replace(/[øØ]/g, 'o')
    .replace(/[æÆ]/g, 'ae')
    .replace(/[đĐ]/g, 'd')
    .replace(/[łŁ]/g, 'l')
    .replace(/[ñÑ]/g, 'n')

/** normaliza para comparação: sem acento, minúsculo, espaços colapsados */
export const normalizarBusca = (texto: unknown): string =>
  semAcento(texto).toLowerCase().replace(/\s+/g, ' ').trim()

/** todos os termos digitados aparecem no texto (ordem livre)? */
export const contemBusca = (texto: unknown, termo: string): boolean => {
  const alvo = normalizarBusca(texto)
  const termos = normalizarBusca(termo).split(' ').filter(Boolean)
  if (termos.length === 0) return true
  return termos.every((t) => alvo.includes(t))
}

/** filtra uma lista por várias colunas, ignorando acento */
export const filtrarPorBusca = <T>(
  lista: T[],
  termo: string,
  colunas: (item: T) => unknown[],
): T[] => {
  if (!termo.trim()) return lista
  return lista.filter((item) => {
    const textos = colunas(item).filter((v) => v != null && v !== '')
    return textos.some((v) => contemBusca(v, termo))
  })
}

/**
 * Filtro para o cmdk (Command) — usado por todos os seletores de busca do
 * sistema. Devolve a nota de match; 0 = escondido.
 */
export const filtroCmdk = (value: string, search: string, keywords?: string[]): number => {
  const termos = normalizarBusca(search).split(' ').filter(Boolean)
  if (termos.length === 0) return 1
  const alvo = normalizarBusca([value, ...(keywords ?? [])].join(' '))
  if (!termos.every((t) => alvo.includes(t))) return 0
  // prioriza quem começa com o termo
  const primeiro = termos[0]
  return alvo.startsWith(primeiro) ? 2 : 1
}
