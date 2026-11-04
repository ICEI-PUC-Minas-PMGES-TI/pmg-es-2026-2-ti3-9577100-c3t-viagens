import { useEffect, useRef, useState } from 'react'

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Anima um número até o valor-alvo (contagem crescente com desaceleração).
 * Quando o alvo muda (ex.: o admin alterou o status de uma solicitação), a contagem
 * continua do valor que está na tela, sem recomeçar do zero.
 * Respeita `prefers-reduced-motion`: nesse caso mostra o valor final direto.
 */
export function useContagem(alvo, duracao = 900) {
  const [valor, setValor] = useState(() => (prefereMovimentoReduzido() ? alvo : 0))
  const atual = useRef(valor)

  useEffect(() => {
    if (prefereMovimentoReduzido()) {
      atual.current = alvo
      setValor(alvo)
      return undefined
    }

    const inicio = atual.current
    if (inicio === alvo) return undefined

    const t0 = performance.now()
    let quadro = 0

    const passo = (agora) => {
      const progresso = Math.min(1, (agora - t0) / duracao)
      const suavizado = 1 - Math.pow(1 - progresso, 3)
      const proximo = Math.round(inicio + (alvo - inicio) * suavizado)
      atual.current = proximo
      setValor(proximo)
      if (progresso < 1) quadro = requestAnimationFrame(passo)
    }

    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [alvo, duracao])

  return valor
}