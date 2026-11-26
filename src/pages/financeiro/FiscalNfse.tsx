/**
 * GESTÃO FISCAL — auditoria NFS-e (prefeitura) × vendas (Clinicorp).
 *
 * Este painel era o sistema separado Skip 73899. Agora vive aqui, dentro do
 * NUVIA PRO, com o mesmo login e o mesmo endereço do sistema.
 *
 * Diferenças em relação ao original (todas para caber no sistema):
 *  - a barra de navegação escura do projeto antigo foi removida: a página já
 *    tem a sidebar e o cabeçalho do NUVIA PRO;
 *  - não há tela de login: quem chega aqui já passou pelo ProtectedRoute com a
 *    permissão "Acessar Gestão Fiscal";
 *  - o padding vem do layout do sistema.
 *
 * O CONTEÚDO é o Index portado, sem cortes: KPIs, 6 cenários, mês × empresa,
 * por cenário, Receita Saúde, Conciliar, Método, baixas e soluções parciais.
 */
import { useEffect, useRef } from 'react'
import PainelFiscal from '@/components/fiscal/PainelFiscal'

export default function FiscalNfse() {
  const ref = useRef<HTMLDivElement>(null)

  /**
   * O painel portado usa `min-h-screen` e `bg-slate-50`, o que duplicaria o
   * fundo e a altura do layout do sistema. Em vez de reescrever as classes do
   * componente (o que exigiria editar o arquivo portado), ajustamos o container
   * uma vez: sem altura mínima, fundo transparente.
   */
  useEffect(() => {
    const el = ref.current?.firstElementChild as HTMLElement | null
    if (!el) return
    el.style.minHeight = '0'
    el.style.background = 'transparent'
  }, [])

  return (
    <div ref={ref} className="-m-4 sm:-m-6">
      <PainelFiscal />
    </div>
  )
}
