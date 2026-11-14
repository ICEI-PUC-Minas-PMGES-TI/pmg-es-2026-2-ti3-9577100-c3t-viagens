import { useEffect, useState } from 'react'

/** Devolve true (e para de observar) assim que o elemento entra na tela. */
export function useInView(ref, { threshold = 0.4 } = {}) {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (!('IntersectionObserver' in window)) {
      setVisivel(true)
      return undefined
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true)
          observador.disconnect()
        }
      },
      { threshold },
    )
    observador.observe(el)
    return () => observador.disconnect()
  }, [ref, threshold])

  return visivel
}