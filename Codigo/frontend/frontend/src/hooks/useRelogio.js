import { useEffect, useState } from 'react'

/** Data/hora atual que se atualiza sozinha (padrão: a cada segundo). Usada nos relógios dos dashboards. */
export function useRelogio(intervaloMs = 1000) {
  const [agora, setAgora] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])

  return agora
}
