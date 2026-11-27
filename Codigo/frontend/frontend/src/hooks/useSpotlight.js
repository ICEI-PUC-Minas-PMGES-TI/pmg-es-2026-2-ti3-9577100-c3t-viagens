import { useCallback } from 'react'

/**
 * Efeito "holofote": grava a posição do ponteiro em --mx/--my no elemento, e o CSS usa essas
 * variáveis para desenhar um brilho que acompanha o mouse. Não causa re-render do React.
 */
export function useSpotlight() {
  return useCallback((evento) => {
    if (evento.pointerType === 'touch') return
    const caixa = evento.currentTarget.getBoundingClientRect()
    evento.currentTarget.style.setProperty('--mx', `${evento.clientX - caixa.left}px`)
    evento.currentTarget.style.setProperty('--my', `${evento.clientY - caixa.top}px`)
  }, [])
}
