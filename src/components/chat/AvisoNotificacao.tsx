import { useMemo } from 'react'
import { Bell, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  estadoNotificacao,
  pedirPermissaoNotificacao,
  tutorialNotificacao,
  type EstadoNotificacao,
} from '@/lib/chat-alerta'

/**
 * Faixa que ensina a autorizar as notificações — modelo Slack.
 * Só aparece quando o navegador ainda não foi autorizado; depois de
 * concedido, some sozinha e não incomoda mais.
 */
export function AvisoNotificacao({
  estado,
  onMudou,
  onDispensar,
}: {
  estado: EstadoNotificacao
  onMudou: (e: EstadoNotificacao) => void
  onDispensar: () => void
}) {
  const tutorial = useMemo(() => tutorialNotificacao(), [])

  if (estado === 'concedida' || estado === 'indisponivel') return null

  const negada = estado === 'negada'

  return (
    <div className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-amber-500/20">
          <Bell className="size-4 text-amber-700" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-amber-900">
            {negada
              ? 'Notificações bloqueadas neste navegador'
              : 'Ative as notificações para não perder mensagens'}
          </p>
          <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
            {negada
              ? `Você bloqueou as notificações. Para reativar no ${tutorial.navegador}:`
              : 'Com a permissão liberada, o sistema avisa mesmo quando você está em outra tela ou com esta aba minimizada.'}
          </p>

          <ol className="mt-1.5 space-y-0.5 pl-4 text-[11.5px] text-amber-900">
            {tutorial.passos.map((p, i) => (
              <li key={i} className="list-decimal">
                {p}
              </li>
            ))}
          </ol>
          <p className="mt-1 text-[10.5px] leading-snug text-amber-800/80">{tutorial.dica}</p>

          {!negada && (
            <Button
              size="sm"
              className="mt-2 h-7 bg-amber-600 text-white hover:bg-amber-700"
              onClick={async () => {
                const r = await pedirPermissaoNotificacao()
                onMudou(r)
              }}
            >
              <Bell className="mr-1.5 size-3.5" /> Permitir notificações
            </Button>
          )}
        </div>
        <button
          onClick={onDispensar}
          title="Dispensar"
          className="shrink-0 rounded p-1 text-amber-700/60 hover:bg-amber-500/20 hover:text-amber-800"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

/** selo discreto quando já está tudo certo — confirma que o aviso funciona */
export function SeloNotificacaoAtiva() {
  if (estadoNotificacao() !== 'concedida') return null
  return (
    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-emerald-700">
      <ShieldCheck className="size-2.5" /> notificações ativas
    </span>
  )
}
