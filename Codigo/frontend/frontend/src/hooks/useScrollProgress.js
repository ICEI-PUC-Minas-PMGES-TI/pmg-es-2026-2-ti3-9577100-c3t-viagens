import { useEffect } from 'react'

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Escreve em `ref.current` a variável CSS `--p` (0 a 1) com o quanto o elemento já "percorreu" a tela,
 * sem re-renderizar o React (só `style.setProperty`, limitado a um quadro por rAF).
 *
 *  - p = 0 quando o topo do elemento está em `start` (fração da altura da janela, a partir do topo);
 *  - p = 1 quando a base do elemento chega em `end`.
 *
 * Com `prefers-reduced-motion`, fixa p = 1 (tudo já "revelado"), sem animar nada.
 * `onProgress(p)` é opcional, para quem precisa reagir ao valor (ex.: marcar etapas alcançadas).
 */
export function useScrollProgress(ref, { start = 0.85, end = 0.5, onProgress } = {}) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    if (prefereMovimentoReduzido()) {
      el.style.setProperty('--p', '1')
      onProgress?.(1)
      return undefined
    }

    let quadro = 0
    const atualizar = () => {
      quadro = 0
      const caixa = el.getBoundingClientRect()
      const altura = window.innerHeight
      const total = altura * (start - end) + caixa.height
      const p = Math.min(1, Math.max(0, (altura * start - caixa.top) / total))
      el.style.setProperty('--p', p.toFixed(4))
      onProgress?.(p)
    }
    const agendar = () => {
      if (!quadro) quadro = requestAnimationFrame(atualizar)
    }

    atualizar()
    window.addEventListener('scroll', agendar, { passive: true })
    window.addEventListener('resize', agendar)
    return () => {
      cancelAnimationFrame(quadro)
      window.removeEventListener('scroll', agendar)
      window.removeEventListener('resize', agendar)
    }
    // onProgress costuma ser recriado a cada render; só start/end reiniciam o efeito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, start, end])
}