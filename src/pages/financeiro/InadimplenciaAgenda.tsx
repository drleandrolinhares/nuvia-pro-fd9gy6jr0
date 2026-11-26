/**
 * Agenda de cobrança dentro do NUVIA PRO.
 *
 * Mesma tela do painel antigo (/agenda do projeto 73551), agora em
 * /financeiro/inadimplencia/agenda. A permissão é a mesma do painel:
 * "Ver Inadimplencia".
 */
import Agenda from '@/components/inadimplencia/Agenda'

export default function InadimplenciaAgenda() {
  return <Agenda linkPainel="/financeiro/inadimplencia" />
}
