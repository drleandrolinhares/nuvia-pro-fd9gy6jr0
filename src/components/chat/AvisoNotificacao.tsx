import { useMemo, useState, useEffect } from 'react'
import { Bell, BellRing, ExternalLink, ShieldCheck, X, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  estadoNotificacao,
  pedirPermissaoNotificacao,
  tutorialNotificacao,
  origemInstavel,
  urlEstavel,
  testarNotificacao,
  type EstadoNotificacao,
} from '@/lib/chat-alerta'

/**
 * Faixa que ensina a autorizar as notificações.
 *
 * Duas regras aprendidas na prática:
 * 1) o navegador só mostra a janelinha UMA vez por endereço; depois disso o
 *    clique não abre nada e a tela tem de devolver outra coisa;
 * 2) o navegador guarda a permissão por ORIGEM. Dentro do editor (iframe) ou
 *    no preview, ele nunca guarda — a pessoa autoriza, recarrega e ele pede
 *    de novo. Nesse caso o caminho certo é abrir o endereço de produção.
 */
export function AvisoNotificacao({
  estado,
  onMudou,
  onDispensar,
}: {
  estado: EstadoNotificacao
  onMudou: (e: EstadoNotificacao) => void
  onDispensar?: () => void
}) {
  const tutorial = useMemo(() => tutorialNotificacao(), [])
  const instavel = useMemo(() => origemInstavel(), [])
  const [tentou, setTentou] = useState(false)
  const [clicando, setClicando] = useState(false)
  const [recado, setRecado] = useState<string | null>(null)

  // se a pessoa liberar no cadeado, o aviso some sozinho sem clique nenhum
  useEffect(() => {
    if (estado === 'concedida' || estado === 'indisponivel') return
    const aoFocar = () => onMudou(estadoNotificacao())
    window.addEventListener('focus', aoFocar)
    const relogio = window.setInterval(aoFocar, 4000)
    return () => {
      window.removeEventListener('focus', aoFocar)
      window.clearInterval(relogio)
    }
  }, [estado, onMudou])

  if (estado === 'concedida' || estado === 'indisponivel') return null

  const negada = estado === 'negada'
  // bloqueio do navegador ou endereço que não guarda permissão -> passo a passo
  const precisaManual = negada || instavel.sim || tentou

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
                : instavel.sim
                  ? 'Este endereço não guarda a autorização — abra o endereço definitivo'
                  : 'Ative as notificações para ser avisado de mensagens novas'}
            </p>
            <span className="rounded bg-amber-600/15 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-wide text-amber-800">
              {tutorial.navegador}
            </span>
          </div>

          {/* ---------- endereço que nunca guarda a permissão ---------- */}
          {instavel.sim ? (
            <>
              <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
                {instavel.motivo === 'iframe'
                  ? 'Você está vendo o sistema dentro do editor. O navegador não guarda autorização para páginas embutidas — por isso ele pede de novo a cada recarga.'
                  : 'Você está na prévia (preview). O navegador trata este endereço como outro site, então a autorização nunca é guardada.'}{' '}
                Abra o endereço definitivo e autorize lá <strong>uma única vez</strong>:
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <a
                  href={urlEstavel()}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-7 items-center gap-1.5 rounded-md bg-amber-600 px-2.5 text-[11.5px] font-semibold text-white hover:bg-amber-700"
                >
                  <ExternalLink className="size-3.5" /> Abrir o sistema no endereço definitivo
                </a>
                {onDispensar && (
                  <button
                    onClick={onDispensar}
                    className="text-[11px] text-amber-800/70 underline hover:text-amber-900"
                  >
                    Fechar
                  </button>
                )}
              </div>
              <p className="mt-1 text-[10.5px] leading-snug text-amber-800/80">{urlEstavel()}</p>
            </>
          ) : !precisaManual ? (
            /* ---------- caminho curto: um clique ---------- */
            <>
              <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
                Clique no botão e escolha <strong>Permitir</strong> na janelinha do navegador.
                Depois disso ele <strong>não pergunta mais</strong> neste endereço.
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
                    if (r === 'negada')
                      setRecado('O navegador marcou como bloqueado. Use o passo a passo abaixo.')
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
            /* ---------- caminho manual: passos numerados ---------- */
            <>
              <p className="mt-0.5 text-[11.5px] leading-snug text-amber-800">
                {negada
                  ? 'O navegador já tem uma escolha guardada como "bloqueado". Libere no cadeado:'
                  : 'O navegador não abre mais a janelinha sozinho porque a escolha já foi feita. Libere assim:'}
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
              {recado && (
                <p className="mt-1 text-[10.5px] font-semibold text-amber-900">{recado}</p>
              )}
              <div className="mt-1.5 flex items-center gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 border-amber-600/50 text-[11.5px] text-amber-900 hover:bg-amber-100"
                  onClick={() => {
                    const r = estadoNotificacao()
                    onMudou(r)
                    setRecado(
                      r === 'concedida'
                        ? 'Autorização reconhecida!'
                        : 'Ainda consta como não autorizado — refaça os passos acima.',
                    )
                  }}
                >
                  <BellRing className="mr-1.5 size-3.5" /> Já liberei, verificar
                </Button>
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

/** Sino fixo: a opção nunca se perde, e mostra o estado real */
export function SinoNotificacao({ estado }: { estado: EstadoNotificacao }) {
  const [aberto, setAberto] = useState(false)
  const [estadoAtual, setEstadoAtual] = useState(estado)
  const [teste, setTeste] = useState<{ ok: boolean; motivo: string } | null>(null)

  useEffect(() => {
    setEstadoAtual(estado)
  }, [estado])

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
          <div className="absolute right-0 top-9 z-50 w-[330px] overflow-hidden rounded-lg border border-border bg-card shadow-xl">
            {ativa ? (
              <div className="px-4 py-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-emerald-700">
                  <ShieldCheck className="size-4" /> Notificações ativas
                </p>
                <p className="mt-1 text-[11.5px] leading-snug text-muted-foreground">
                  O aviso chega mesmo em outra tela ou com a aba minimizada.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 h-7 text-[11.5px]"
                  onClick={() => setTeste(testarNotificacao())}
                >
                  <Send className="mr-1.5 size-3.5" /> Enviar notificação de teste
                </Button>
                {teste && (
                  <p
                    className={
                      teste.ok
                        ? 'mt-1.5 text-[11px] font-semibold text-emerald-700'
                        : 'mt-1.5 text-[11px] font-semibold text-red-600'
                    }
                  >
                    {teste.motivo}
                  </p>
                )}
              </div>
            ) : (
              <AvisoNotificacao
                estado={estadoAtual}
                onMudou={(e) => {
                  setEstadoAtual(e)
                  if (e === 'concedida') setAberto(false)
                }}
                onDispensar={() => setAberto(false)}
              />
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
