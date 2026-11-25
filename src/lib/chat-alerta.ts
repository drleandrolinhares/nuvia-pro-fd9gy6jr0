/**
 * Alerta de mensagem nova — igual Skype/WhatsApp Web.
 *
 * 1) SOM: um bipe curto gerado na hora (sem arquivo, sem rede).
 *    O navegador só libera áudio depois de uma interação do usuário;
 *    por isso "armamos" o áudio no primeiro clique/tecla da sessão.
 *
 * 2) TÍTULO PISCANDO: quando a aba está em segundo plano, o título
 *    alterna entre "(N) Nova mensagem" e o título original — é o que
 *    faz a barra da aba chamar atenção no Windows.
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
