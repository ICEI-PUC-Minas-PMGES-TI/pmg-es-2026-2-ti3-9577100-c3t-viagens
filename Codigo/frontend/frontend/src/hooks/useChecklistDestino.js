import { useCallback, useState } from 'react'
import { alternarConferido, chaveChecklist } from '../utils/guiaDestino'

function ler(destino) {
  try {
    const lista = JSON.parse(localStorage.getItem(chaveChecklist(destino)) ?? '[]')
    return Array.isArray(lista) ? lista.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

function gravar(destino, lista) {
  try {
    if (lista.length === 0) localStorage.removeItem(chaveChecklist(destino))
    else localStorage.setItem(chaveChecklist(destino), JSON.stringify(lista))
  } catch {
    // Armazenamento bloqueado (aba anônima, por exemplo): a marca vale só até fechar o guia.
  }
}

/**
 * Checklist de documentos do destino. O cliente marca o que já separou e a marca fica guardada neste
 * navegador (nada vai para o servidor). Os itens são identificados pelo texto, então a marca de um
 * item que o admin removeu depois simplesmente deixa de ser contada.
 *
 * Retorna { conferidos, alternar(item), limpar() }.
 */
export function useChecklistDestino(destino) {
  const [estado, setEstado] = useState(() => ({ destino, lista: ler(destino) }))
  // Se o guia passar a mostrar outro destino sem desmontar, a lista dele é lida do armazenamento.
  const conferidos = estado.destino === destino ? estado.lista : ler(destino)

  const alternar = useCallback(
    (item) => {
      setEstado((anterior) => {
        const base = anterior.destino === destino ? anterior.lista : ler(destino)
        const lista = alternarConferido(base, item)
        gravar(destino, lista)
        return { destino, lista }
      })
    },
    [destino],
  )

  const limpar = useCallback(() => {
    gravar(destino, [])
    setEstado({ destino, lista: [] })
  }, [destino])

  return { conferidos, alternar, limpar }
}
