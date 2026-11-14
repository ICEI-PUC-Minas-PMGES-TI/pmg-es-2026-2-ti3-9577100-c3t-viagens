import { useEffect, useState } from 'react'
import { SHOWCASE } from '../data/showcase'
import { buscarConteudoDestino, listarDestinosComConteudo, urlFotoDestino } from '../services/conteudoDestinos'

// A vitrine mostra no máximo estes destinos; a lista completa fica em /destinos.
const LIMITE_DESTINOS = 6
const TRECHO_MAX = 190

/** Encurta o texto cadastrado pelo admin, cortando numa palavra inteira. */
function resumir(texto) {
  const limpo = texto.replace(/\s+/g, ' ').trim()
  if (limpo.length <= TRECHO_MAX) return limpo
  const corte = limpo.lastIndexOf(' ', TRECHO_MAX)
  return `${limpo.slice(0, corte > 100 ? corte : TRECHO_MAX)}…`
}

/** Escolhe o texto mais convidativo do conteúdo do destino: dicas, depois vistos, depois documentos. */
function trechoDoConteudo(conteudo) {
  if (conteudo.dicas?.trim()) return { tag: 'Dicas para a viagem', texto: resumir(conteudo.dicas) }
  if (conteudo.vistos?.trim()) return { tag: 'Vistos e entrada', texto: resumir(conteudo.vistos) }
  if (conteudo.requisitosDocumentais?.trim()) {
    return { tag: 'Documentos necessários', texto: resumir(conteudo.requisitosDocumentais) }
  }
  return null
}

/** Lista da API -> itens da vitrine. Destinos com foto vêm primeiro. */
function itensDaApi(lista) {
  const itens = lista.map((destino) => ({
    key: `api-${destino.id}`,
    id: destino.id,
    place: destino.destino,
    img: urlFotoDestino(destino.fotoUrl),
    alt: `Foto de ${destino.destino}`,
  }))
  return [...itens.filter((i) => i.img), ...itens.filter((i) => !i.img)].slice(0, LIMITE_DESTINOS)
}

// Uma única requisição compartilhada entre o Hero (sugestões) e a Vitrine.
// Se falhar, o cache é descartado para uma nova tentativa na próxima montagem.
let promessaDestinos = null

function carregarDestinos() {
  if (!promessaDestinos) {
    promessaDestinos = listarDestinosComConteudo()
      .then((lista) =>
        lista?.length > 0
          ? { itens: itensDaApi(lista), daApi: true }
          : { itens: SHOWCASE.map((i) => ({ ...i, key: i.place })), daApi: false },
      )
      .catch(() => {
        promessaDestinos = null
        return { itens: SHOWCASE.map((i) => ({ ...i, key: i.place })), daApi: false }
      })
  }
  return promessaDestinos
}

/**
 * Destinos da vitrine da home.
 * Retorna `itens` (null enquanto carrega) e `daApi` (true = cadastrados pelo Administrador;
 * false = seleção editorial de data/showcase.js, usada se a API falhar ou estiver vazia).
 */
export function useVitrineDestinos() {
  const [estado, setEstado] = useState({ itens: null, daApi: false })

  useEffect(() => {
    let ativo = true
    carregarDestinos().then((resultado) => ativo && setEstado(resultado))
    return () => {
      ativo = false
    }
  }, [])

  return estado
}

// Trecho do conteúdo de cada destino, buscado só quando ele é aberto: id -> { tag, texto } | null.
const cacheTrechos = new Map()

/** Busca (uma vez) o trecho de conteúdo do destino ativo. `undefined` = carregando. */
export function useTrechoDestino(item, daApi) {
  const [, forcar] = useState(0)
  const id = item?.id

  useEffect(() => {
    if (!daApi || !item || cacheTrechos.has(id)) return undefined
    let ativo = true
    const guardar = (valor) => {
      cacheTrechos.set(id, valor)
      if (ativo) forcar((n) => n + 1)
    }

    buscarConteudoDestino(item.place)
      .then((conteudo) => guardar(trechoDoConteudo(conteudo)))
      .catch(() => guardar(null))

    return () => {
      ativo = false
    }
  }, [daApi, id, item])

  return daApi && item ? cacheTrechos.get(id) : null
}