/**
 * Busca de lugares turisticos pela API Photon (https://photon.komoot.io).
 *
 * - Gratuita, sem chave de API e sem cadastro.
 * - Dados do OpenStreetMap (© colaboradores do OpenStreetMap, licenca ODbL).
 * - Uso justo: nao ha garantia de disponibilidade nem limite fixo publicado.
 *   Por isso o formulario sempre permite digitar o destino manualmente.
 *   Para uso em producao com muito trafego, hospede uma instancia propria
 *   e troque PHOTON_URL.
 */
const PHOTON_URL = 'https://photon.komoot.io/api/'

const RESULTADOS_PEDIDOS = 20 // pedimos mais porque parte dos resultados e descartada
const MAX_RESULTADOS = 6
const TAMANHO_MAX_DESTINO = 120 // mesmo limite validado pelo backend

/**
 * Tipos de lugar aceitos (chave e valor OSM -> rotulo exibido ao cliente).
 * Tudo que nao estiver aqui (ruas, lojas, hoteis, etc.) e ignorado.
 */
const TIPOS = {
  place: {
    city: 'Cidade',
    town: 'Cidade',
    village: 'Vila',
    island: 'Ilha',
    archipelago: 'Arquipélago',
    country: 'País',
    state: 'Estado',
    region: 'Região',
  },
  tourism: {
    attraction: 'Atração',
    museum: 'Museu',
    gallery: 'Galeria',
    viewpoint: 'Mirante',
    zoo: 'Zoológico',
    theme_park: 'Parque temático',
    aquarium: 'Aquário',
  },
  historic: {
    castle: 'Castelo',
    monument: 'Monumento',
    memorial: 'Memorial',
    ruins: 'Ruínas',
    archaeological_site: 'Sítio arqueológico',
    fort: 'Forte',
    citadel: 'Cidadela',
    palace: 'Palácio',
  },
  natural: {
    beach: 'Praia',
    peak: 'Pico',
    volcano: 'Vulcão',
    waterfall: 'Cachoeira',
    bay: 'Baía',
    glacier: 'Geleira',
    hot_spring: 'Fonte termal',
    cave_entrance: 'Caverna',
    cape: 'Cabo',
  },
  leisure: {
    nature_reserve: 'Reserva natural',
    water_park: 'Parque aquático',
  },
  boundary: {
    national_park: 'Parque nacional',
    protected_area: 'Área protegida',
  },
}

// Evita repetir a mesma consulta (ex.: ao voltar o foco para o campo).
const cache = new Map()

/**
 * Pesquisa lugares pelo nome.
 * Retorna [{ id, rotulo, tipo }] — `rotulo` e o texto que vira o destino
 * (ex.: "Machu Picchu, Peru"). Lanca erro se a API estiver indisponivel.
 */
export async function buscarLugares(texto, signal) {
  const chave = texto.trim().toLowerCase()
  if (cache.has(chave)) return cache.get(chave)

  const resposta = await fetch(
    `${PHOTON_URL}?q=${encodeURIComponent(texto.trim())}&limit=${RESULTADOS_PEDIDOS}`,
    { signal },
  )
  if (!resposta.ok) {
    throw new Error('Nao foi possivel buscar lugares.')
  }

  const { features = [] } = await resposta.json()
  const vistos = new Set()
  const lugares = []

  for (const { properties: p } of features) {
    const tipo = TIPOS[p.osm_key]?.[p.osm_value]
    if (!tipo || !p.name) continue

    // "Nome, cidade/estado, pais" sem repetir partes iguais.
    const partes = [p.name, p.city ?? p.state, p.country].filter(Boolean)
    const rotulo = [...new Set(partes)].join(', ').slice(0, TAMANHO_MAX_DESTINO)
    if (vistos.has(rotulo)) continue

    vistos.add(rotulo)
    lugares.push({ id: `${p.osm_type}${p.osm_id}`, rotulo, tipo })
    if (lugares.length === MAX_RESULTADOS) break
  }

  cache.set(chave, lugares)
  return lugares
}