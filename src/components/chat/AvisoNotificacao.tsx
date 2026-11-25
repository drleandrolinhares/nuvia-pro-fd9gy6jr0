import { useMemo, useState } from 'react'
import { Bell, BellRing, ExternalLink, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  estadoNotificacao,
  pedirPermissaoNotificacao,
  tutorialNotificacao,
  dentroDeEditor,
  type EstadoNotificacao,
} from '@/lib/chat-alerta'

/**
 * Faixa que ensina a autorizar as notificações.
 *
 * Regra aprendida na prática: o navegador só mostra a janelinha de permissão
 * UMA vez. Se a pessoa já negou antes (ou se a página está dentro do editor),
 * o clique não abre nada — então a tela precisa sempre devolver alguma coisa,
 * senão parece que o botão está quebrado.
 */
export function AvisoNotificacao({
  estado,
  onMudou,
  onDispensar,
  compacto = false,
}: {
  estado: EstadoNotificacao
  onMudou: (e: EstadoNotificacao) => void
  onDispensar?: () => void
  compacto?: boolean
}) {
  const tutorial = useMemo(() => tutorialNotificacao(), [])
  const [tentou, setTentou] = useState(false)
  const [clicando, setClicando] = useState(false)
  const noEditor = useMemo(() => dentroDeEditor(), [])

  if (estado === 'concedida' || estado === 'indisponivel') return null

  const negada = estado === 'negada'
  // quando já tentou e o navegador não abriu nada, mostramos o caminho manual
  const precisaManual = negada || tentou || noEditor

  return (
    <div className="border-b border-amber-500/40 bg-amber-50 px-4 py-2.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 text-amber-700">
          {precisaManual ? <BellRing className="size-4" /> : <Bell className="size-4" />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[13px] font-bold text-amber-900">
              {negada
                ? 'As notificações estão bloqueadas neste navegador'
                : 'Ative as notificações para ser avisado de mensagens novas'}
            </p>
            <span className="rounded bg-amber-600/15 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wide text-amber-800">
              {tutorial.navegador}
            </span>
          </div>

          {/* ---- caminho curto: um clique, quando o navegador ainda permite ---- */}
          {!precisaManual ? (
            <>
              <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
                Clique no botão e escolha <strong>Permitir</strong> na janelinha que o navegador
                abre. Você passa a receber o aviso mesmo em outra tela ou com a aba minimizada.
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <Button
                  size="sm"
                  disabled={clicando}
                  className="h-7 bg-amber-600 text-white hover:bg-amber-700"
                  onClick={async () => {
                    setClicando(true)
                    setTentou(true)
                    const r = await pedirPermissaoNotificacao()
                    onMudou(r)
                    setClicando(false)
                  }}
                >
                  <Bell className="mr-1.5 size-3.5" />
                  {clicando ? 'Abrindo…' : 'Permitir notificações'}
                </Button>
                {onDispensar && (
                  <button
                    onClick={onDispensar}
                    className="text-[11px] text-amber-800/70 underline hover:text-amber-900"
                  >
                    Depois
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* ---- caminho manual: passos numerados, linha por linha ---- */}
              <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
                {noEditor
                  ? 'Você está vendo o sistema dentro do editor, e o editor não pode pedir permissão. Abra o endereço do sistema numa aba normal e repita:'
                  : 'O navegador não abre mais a janelinha sozinho porque a escolha já foi feita antes. Faça assim:'}
              </p>
              <ol className="mt-1.5 space-y-1 text-[11.5px] leading-snug text-amber-900">
                {tutorial.passos.map((p, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span className="grid size-4 shrink-0 place-items-center rounded-full bg-amber-600 text-[9.5px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="min-w-0">{p}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-1.5 flex items-center gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-amber-600/50 text-[11.5px] text-amber-900 hover:bg-amber-100"
                  onClick={async () => {
                    const r = await pedirPermissaoNotificacao()
                    onMudou(r)
                    setTentou(true)
                  }}
                >
                  <BellRing className="mr-1.5 size-3.5" /> Já liberei, verificar
                </Button>
                {noEditor && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 underline"
                  >
                    <ExternalLink className="size-3" /> Abrir o sistema em outra aba
                  </a>
                )}
                {onDispensar && (
                  <button
                    onClick={onDispensar}
                    className="text-[11px] text-amber-800/70 underline hover:text-amber-900"
                  >
                    Fechar
                  </button>
                )}
              </div>
            </>
          )}

          {compacto && !precisaManual && null}
        </div>

        {onDispensar && (
          <button
            onClick={onDispensar}
            title="Dispensar"
            className="shrink-0 rounded p-1 text-amber-700/60 hover:bg-amber-500/20 hover:text-amber-800"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}

/** Sino fixo: garante que a opção esteja sempre a um clique de distância */
export function SinoNotificacao({ estado }: { estado: EstadoNotificacao }) {
  const [aberto, setAberto] = useState(false)
  const [estadoAtual, setEstadoAtual] = useState(estado)

  if (estadoAtual === 'indisponivel') return null

  const ativa = estadoAtual === 'concedida'

  return (
    <div className="relative">
      <button
        onClick={() => {
          setEstadoAtual(estadoNotificacao())
          setAberto((v) => !v)
        }}
        title={ativa ? 'Notificações ativas' : 'Ativar notificações'}
        className={
          ativa
            ? 'grid size-7 place-items-center rounded-full text-emerald-600 hover:bg-emerald-500/10'
            : 'relative grid size-7 place-items-center rounded-full text-amber-600 hover:bg-amber-500/15'
        }
      >
        {ativa ? <ShieldCheck className="size-4" /> : <Bell className="size-4" />}
        {!ativa && (
          <span className="absolute right-0 top-0 size-1.5 rounded-full bg-red-500 ring-1 ring-white" />
        )}
      </button>

      {aberto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAberto(false)} />
          <div className="absolute right-0 top-9 z-50 w-[320px] overflow-hidden rounded-lg border border-border bg-card shadow-xl">
            <AvisoNotificacao
              compacto
              estado={estadoAtual}
              onMudou={setEstadoAtual}
              onDispensar={() => setAberto(false)}
            />
            {estadoAtual === 'concedida' && (
              <p className="px-4 py-3 text-[11.5px] text-muted-foreground">
                Tudo certo — o aviso chega mesmo em outra tela.
              </p>
            )}
          </div>
        </>
      )}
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
