/**
 * Carga dos dados fiscais a partir da rota autenticada.
 *
 * O payload nao esta mais no bundle. Ele vem de /backend/v1/fiscal, que valida
 * o token do NUVIA PRO e exige a permissao "Acessar Gestão Fiscal".
 *
 * `carregarFiscal()` distribui o payload nos modulos que a tela importa. Tem
 * que rodar antes de montar o painel — src/pages/Index.tsx so renderiza depois
 * que ela resolve.
 */
import pb from './pocketbase/fiscal'
import { supa } from './fiscalAuth'
import { carregarDados } from './dados'
import { definirRegs as definirSemNota } from './cen-semnota'
import { definirRegs as definirAMenor } from './cen-amenor'
import { definirResto } from './cen-resto'
import { definirDatas } from './datas'
import { definirRecibos } from './receitaSaudeDados'
import { definirCruzamentoPf } from './cruzamentoPf'
import { definirKpiLacuna, definirCobertura } from './kpiLacuna'
import { definirMapaUnificado } from './mapaUnificado'
import { definirDoisSentidos } from './conciliacaoDados'

export type PayloadFiscal = {
  dados: any
  cen: { semnota: string; amenor: string }
  resto: { amaior: string; ok: string; anterior: string; semvenda: string }
  nf: { RA: string; RB: string; RC: string; RD: string }
}

/**
 * Erro de sessao. A tela usa `.expirada` para voltar ao LOGIN em vez de mostrar
 * um beco sem saida: "tentar de novo" reaproveitaria o mesmo token invalido.
 */
export class ErroSessao extends Error {
  expirada = true
  constructor(msg: string) {
    super(msg)
    this.name = 'ErroSessao'
  }
}

/**
 * Access token valido para chamar o backend.
 *
 * `getSession()` devolve a sessao GUARDADA, cujo `access_token` pode estar
 * expirado. O refresh automatico do Supabase so roda no timer e quando a aba
 * volta a ficar visivel — com a aba pausada (ou o computador dormindo) ele nao
 * roda, o token vence e toda chamada passa a levar 401. Aqui o refresh e
 * FORCADO quando o token esta vencido ou perto disso.
 */
async function tokenValido(): Promise<string> {
  const { data } = await supa.auth.getSession()
  let sessao = data.session
  if (!sessao?.access_token) throw new ErroSessao('Sessão expirada. Entre novamente.')

  const expiraEm = (sessao.expires_at || 0) * 1000
  if (expiraEm <= Date.now() + 60000) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    sessao = r.data.session
  }
  return sessao.access_token
}

export async function buscarFiscal(): Promise<{ data: string; payload: PayloadFiscal }> {
  const url = (pb.baseUrl || '').replace(/\/$/, '') + '/backend/v1/fiscal'
  let tk = await tokenValido()

  let resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })

  // O token pode vencer ENTRE a checagem e a chamada: renova e repete UMA vez.
  if (resp.status === 401) {
    const r = await supa.auth.refreshSession()
    if (r.error || !r.data.session?.access_token) {
      throw new ErroSessao('Sessão expirada. Entre novamente.')
    }
    tk = r.data.session.access_token
    resp = await fetch(url, { headers: { 'X-Fiscal-Token': tk } })
  }

  if (resp.status === 401) throw new ErroSessao('Sessão expirada. Entre novamente.')
  if (resp.status === 403) throw new Error('Sua conta não tem permissão para ver este painel.')
  if (resp.status === 404) throw new Error('Ainda não há dados publicados para este painel.')
  if (!resp.ok) throw new Error('Não foi possível carregar os dados (erro ' + resp.status + ').')

  return resp.json()
}

/** Distribui o payload nos modulos que a tela consome. */
export function carregarFiscal(p: PayloadFiscal) {
  if (!p || !p.dados) throw new Error('Payload fiscal vazio.')
  // `recibos` (Receita Saude) nao cabe em `dados` — vai para um modulo proprio
  // para a aba conseguir ler sem passar por prop.
  definirRecibos((p as any).recibos || null)
  definirCruzamentoPf((p as any).pf || null, (p as any).pf_resumo || null)
  definirKpiLacuna((p as any).kpi_lacuna || null, (p as any).sem_documento || null)
  definirCobertura((p as any).cobertura || null)
  definirMapaUnificado((p as any).mapa_unificado || null)
  definirDoisSentidos((p as any).dois_sentidos || null)
  carregarDados(p.dados)
  definirSemNota(p.cen?.semnota || '')
  definirAMenor(p.cen?.amenor || '')
  definirResto(p.resto || {})
  definirDatas([p.nf?.RA || '', p.nf?.RB || '', p.nf?.RC || '', p.nf?.RD || ''])
}
