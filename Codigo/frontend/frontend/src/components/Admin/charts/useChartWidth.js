import { useEffect, useRef, useState } from 'react'

/**
 * Mede a largura real do container para que o SVG seja desenhado em pixels reais
 * (círculos continuam círculos, textos nítidos e traço com espessura constante).
 */
export function useChartWidth(fallback = 640) {
  const ref = useRef(null)
  const [width, setWidth] = useState(fallback)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined

    const medir = () => {
      const w = Math.round(el.getBoundingClientRect().width)
      if (w > 0) setWidth(w)
    }

    medir()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(medir)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return [ref, width]
}
