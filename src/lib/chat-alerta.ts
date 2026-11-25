/**
 * Alerta de mensagem nova — Skype + Slack.
 *
 * 1) SOM: bipe curto gerado na hora (sem arquivo, sem rede).
 *    O navegador só libera áudio depois de uma interação do usuário;
 *    por isso "armamos" o áudio no primeiro clique/tecla da sessão.
 *
 * 2) TÍTULO PISCANDO: quando a aba está em segundo plano, o título
 *    alterna entre "(N) Nova mensagem" e o título original.
 *
 * 3) NOTIFICAÇÃO PUSH do navegador: aparece no canto do Windows mesmo
 *    com a aba minimizada ou em outra tela. Exige que a pessoa autorize;
 *    quando não autoriza, o sistema ensina o caminho.
 */

let audioCtx: AudioContext | null = null
let armado = false

/** chamar uma vez: libera o áudio na primeira interação */
export function armarAudio() {
  if (armado) return
  const despertar = () => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (Ctx && !audioCtx) audioCtx = new Ctx()
      if (audioCtx?.state === 'suspended') audioCtx.resume()
      armado = true
    } catch {
      /* sem áudio: segue sem som */
    }
    window.removeEventListener('pointerdown', despertar)
    window.removeEventListener('keydown', despertar)
  }
  window.addEventListener('pointerdown', despertar)
  window.addEventListener('keydown', despertar)
}

/** bipe de mensagem (dois tons curtos, tipo Skype) */
export function tocarAlerta() {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) return
      audioCtx = new Ctx()
    }
    if (audioCtx.state === 'suspended') audioCtx.resume()
    const agora = audioCtx.currentTime
    const notas = [
      { f: 880, t: 0 },
      { f: 1174, t: 0.12 },
    ]
    notas.forEach(({ f, t }) => {
      const osc = audioCtx!.createOscillator()
      const gain = audioCtx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.0001, agora + t)
      gain.gain.exponentialRampToValueAtTime(0.18, agora + t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, agora + t + 0.18)
      osc.connect(gain)
      gain.connect(audioCtx!.destination)
      osc.start(agora + t)
      osc.stop(agora + t + 0.2)
    })
  } catch {
    /* sem áudio: não quebra o chat */
  }
}

let piscando: number | null = null
let tituloOriginal = ''

/** título da aba piscando enquanto houver não lidas e a aba estiver oculta */
export function atualizarAlertaAba(naoLidas: number) {
  if (typeof document === 'undefined') return
  if (!tituloOriginal) tituloOriginal = document.title

  const parar = () => {
    if (piscando !== null) {
      clearInterval(piscando)
      piscando = null
      document.title = tituloOriginal
    }
  }

  if (naoLidas <= 0) {
    parar()
    document.title = tituloOriginal
    return
  }

  const rotulo = `(${naoLidas}) Nova${naoLidas > 1 ? 's' : ''} mensage${naoLidas > 1 ? 'ns' : 'm'}`

  if (document.hidden && piscando === null) {
    let visivel = true
    piscando = window.setInterval(() => {
      document.title = visivel ? rotulo : tituloOriginal
      visivel = !visivel
    }, 1000) as unknown as number
  } else if (!document.hidden) {
    parar()
    document.title = rotulo
  }
}

/** restaura o título quando a aba volta ao foco */
export function pararAlertaAba() {
  if (piscando !== null) {
    clearInterval(piscando)
    piscando = null
  }
  if (tituloOriginal) document.title = tituloOriginal
}

/* ==================================================================
   NOTIFICAÇÃO PUSH DO NAVEGADOR
   ================================================================== */

/**
 * Detecta se a página está rodando DENTRO do editor da plataforma (iframe).
 * Dentro do editor o navegador não deixa pedir permissão de notificação:
 * a origem é a do editor e não do sistema. Nesse caso ensino o caminho real
 * — abrir o endereço numa aba normal.
 */
export function dentroDeEditor(): boolean {
  if (typeof window === 'undefined') return false
  try {
    if (window.self !== window.top) return true
  } catch {
    return true
  }
  return /goskip\.dev|builder/i.test(window.location.href)
}

export type EstadoNotificacao = 'indisponivel' | 'padrao' | 'concedida' | 'negada'

export function suportaNotificacao(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function estadoNotificacao(): EstadoNotificacao {
  if (!suportaNotificacao()) return 'indisponivel'
  return Notification.permission as EstadoNotificacao
}

/** pede a autorização (precisa vir de um clique do usuário) */
export async function pedirPermissaoNotificacao(): Promise<EstadoNotificacao> {
  if (!suportaNotificacao()) return 'indisponivel'
  if (Notification.permission === 'granted') return 'concedida'
  try {
    const r = await Notification.requestPermission()
    return r as EstadoNotificacao
  } catch {
    return 'negada'
  }
}

const ICONE = '/favicon.ico'

/**
 * Com várias abas abertas, TODAS recebem o mesmo evento e cada uma
 * mostraria a mesma notificação — o Windows empilha 5 avisos iguais.
 * Aqui só a primeira aba a chegar notifica; as outras desistem.
 * Funciona entre abas porque o localStorage é compartilhado por origem.
 */
function souAbaQueNotifica(chave: string): boolean {
  if (typeof localStorage === 'undefined') return true
  try {
    const agora = Date.now()
    const anterior = Number(localStorage.getItem(`chat_notif_lock:${chave}`) || 0)
    if (agora - anterior < 2000) return false
    localStorage.setItem(`chat_notif_lock:${chave}`, String(agora))
    return true
  } catch {
    return true
  }
}

/** mostra a notificação no canto do sistema — mesmo em outra tela */
export function notificarNavegador(titulo: string, corpo: string, conversaId?: string) {
  if (!suportaNotificacao() || Notification.permission !== 'granted') return
  if (!souAbaQueNotifica(conversaId || 'geral')) return
  try {
    const n = new Notification(titulo, {
      body: corpo,
      icon: ICONE,
      badge: ICONE,
      tag: conversaId ? `chat-${conversaId}` : 'chat',
      renotify: true,
    } as NotificationOptions)
    n.onclick = () => {
      window.focus()
      if (conversaId) {
        window.location.hash = ''
        window.dispatchEvent(new CustomEvent('abrir_conversa', { detail: { conversaId } }))
      }
      n.close()
    }
    // fecha sozinha em 8s para não acumular
    setTimeout(() => n.close(), 8000)
  } catch {
    /* sem notificação: o som e o título continuam funcionando */
  }
}

/* ==================================================================
   TUTORIAL — como autorizar as notificações
   ================================================================== */

export function tutorialNotificacao(): { navegador: string; passos: string[]; dica: string } {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  // Chrome/Edge modernos informam a marca em userAgentData (o UA string é reduzido)
  const marcas: string = (() => {
    try {
      const d = (navigator as any).userAgentData
      return d?.brands ? d.brands.map((b: any) => b.brand).join(' ') : ''
    } catch {
      return ''
    }
  })()
  const isEdge = /Edg(e|A|iOS)?\//.test(ua) || /Microsoft Edge/.test(marcas)
  const isOpera = /OPR\/|Opera/.test(ua)
  // Chromium/HeadlessChrome também são Chrome para efeito do caminho a seguir
  const isChrome = !isEdge && !isOpera && /Chrome\/|Chromium\/|CriOS\//.test(ua)
  const isFirefox = /Firefox\/|FxiOS\//.test(ua)
  const isSafari = /Safari\//.test(ua) && !isChrome && !isEdge && !isOpera && !isFirefox
  // navegador baseado em Chromium (Brave, Vivaldi, Opera, Edge, Chrome) usa o mesmo caminho
  const isChromiumBase = isChrome || isEdge || isOpera

  if (isEdge) {
    return {
      navegador: 'Microsoft Edge',
      passos: [
        'Clique no ícone de cadeado 🔒 ao lado do endereço do site',
        'Em "Notificações", escolha "Permitir"',
        'Recarregue a página (F5)',
      ],
      dica: 'Se o cadeado não aparecer, vá em Configurações → Cookies e permissões do site → Notificações e remova este site da lista de bloqueados.',
    }
  }
  if (isChrome) {
    return {
      navegador: 'Google Chrome',
      passos: [
        'Clique no ícone de controle deslizante ⚙️ à esquerda do endereço',
        'Ligue a opção "Notificações"',
        'Recarregue a página (F5)',
      ],
      dica: 'Ou clique no cadeado 🔒 → Notificações → Permitir. Se aparecer um cadeado com "x", o site está bloqueado: abra Configurações do site → Notificações → Permitir.',
    }
  }
  if (isFirefox) {
    return {
      navegador: 'Mozilla Firefox',
      passos: [
        'Clique no ícone de escudo 🛡️ ou no cadeado ao lado do endereço',
        'Clique em "Desativar bloqueio de notificações" ou "Permitir"',
        'Recarregue a página (F5)',
      ],
      dica: 'Se não resolver: Configurações → Privacidade e segurança → Permissões → Notificações → Permitir para este site.',
    }
  }
  if (isSafari) {
    return {
      navegador: 'Safari',
      passos: [
        'No menu Safari, abra "Ajustes para Este Site"',
        'Em "Notificações", escolha "Permitir"',
        'Recarregue a página',
      ],
      dica: 'No Mac, confira também Ajustes do Sistema → Notificações → Safari → Permitir notificações.',
    }
  }
  if (isChromiumBase) {
    return {
      navegador: 'navegador Chromium',
      passos: [
        'Clique no ícone de controle deslizante ⚙️ à esquerda do endereço',
        'Ligue a opção "Notificações"',
        'Recarregue a página (F5)',
      ],
      dica: 'Ou clique no cadeado 🔒 → Notificações → Permitir.',
    }
  }
  return {
    navegador: 'seu navegador',
    passos: [
      'Clique no cadeado 🔒 ao lado do endereço do site',
      'Procure "Notificações" e escolha "Permitir"',
      'Recarregue a página (F5)',
    ],
    dica: 'Se preferir, abra as configurações do navegador, busque "Notificações" e permita para este site.',
  }
}
