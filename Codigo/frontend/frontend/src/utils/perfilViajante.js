/**
 * Regras da tela "Meu perfil" (Passaporte do Viajante).
 *
 * Tudo aqui é função pura (sem React, sem rede): recebe os dados que o backend já
 * entrega (cliente + viagens do cliente) e devolve o que a tela precisa desenhar —
 * nível, estatísticas, carimbos, "DNA de viagem" e conquistas. Por isso é testável
 * em tests/perfilViajante.test.js sem abrir o navegador.
 */

import { MAX_PREFERENCIAS } from './cliente.js'

const MS_DIA = 86_400_000

export function semAcentos(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Iniciais do nome para o avatar (primeira e última palavra). */
export function iniciaisDe(nome) {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return ''
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

/** Medidor de força de senha (mesma regra do cadastro). */
export function forcaSenha(senha) {
  if (!senha) return { nivel: 0, rotulo: '' }
  let pontos = 0
  if (senha.length >= 6) pontos++
  if (senha.length >= 10) pontos++
  if (/[a-z]/.test(senha) && /[A-Z]/.test(senha)) pontos++
  if (/\d/.test(senha)) pontos++
  if (/[^A-Za-z0-9]/.test(senha)) pontos++
  if (senha.length < 6) return { nivel: 1, rotulo: 'Muito curta' }
  if (pontos <= 2) return { nivel: 2, rotulo: 'Razoável' }
  if (pontos === 3) return { nivel: 3, rotulo: 'Boa' }
  return { nivel: 4, rotulo: 'Forte' }
}

/* ------------------------------------------------------------------ */
/* Completude do cadastro                                              */
/* ------------------------------------------------------------------ */

/** Itens opcionais que contam para o "passaporte completo" (nome e e-mail são sempre obrigatórios). */
const ITENS_COMPLETUDE = [
  { rotulo: 'telefone', ok: (c) => Boolean(c.telefone) },
  { rotulo: 'CPF', ok: (c) => Boolean(c.documentoMascarado) },
  { rotulo: 'preferências', ok: (c) => Boolean(c.preferencias) },
]

export function completudeDe(cliente) {
  const faltando = ITENS_COMPLETUDE.filter((item) => !item.ok(cliente)).map((item) => item.rotulo)
  const total = 2 + ITENS_COMPLETUDE.length
  const preenchidos = total - faltando.length
  return { pct: Math.round((preenchidos / total) * 100), faltando }
}

/* ------------------------------------------------------------------ */
/* Identidade do passaporte                                            */
/* ------------------------------------------------------------------ */

/** Número do passaporte, derivado do id do cliente (ex.: 42 -> "C3T-000042"). */
export function numeroPassaporte(id) {
  return `C3T-${String(Number(id) || 0).padStart(6, '0')}`
}

function paraMrz(texto) {
  return semAcentos(texto)
    .toUpperCase()
    .replace(/[^A-Z\s]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

/** Completa/trunca com "<" até 44 caracteres, como a zona legível por máquina de um passaporte real. */
function linhaMrz(texto) {
  return texto.padEnd(44, '<').slice(0, 44)
}

/** As duas linhas "P<C3T…" do rodapé do passaporte (puramente decorativas). */
export function zonaMrz({ id, nome, dataCadastro }) {
  const partes = paraMrz(nome)
  const sobrenome = partes.length > 1 ? partes[partes.length - 1] : (partes[0] ?? '')
  const nomes = partes.length > 1 ? partes.slice(0, -1) : []
  const linha1 = linhaMrz(`P<C3T${sobrenome}<<${nomes.join('<')}`)

  const data = new Date(dataCadastro)
  const yymmdd = Number.isNaN(data.getTime())
    ? '000000'
    : `${String(data.getFullYear()).slice(-2)}${String(data.getMonth() + 1).padStart(2, '0')}${String(data.getDate()).padStart(2, '0')}`
  const linha2 = linhaMrz(`${numeroPassaporte(id).replace('-', '')}<0BRA${yymmdd}<<`)
  return [linha1, linha2]
}

/* ------------------------------------------------------------------ */
/* Níveis                                                              */
/* ------------------------------------------------------------------ */

export const NIVEIS = [
  { id: 'explorador', nome: 'Explorador', minimo: 0, lema: 'Seu mapa ainda está em branco, e isso é um convite.' },
  { id: 'viajante', nome: 'Viajante', minimo: 1, lema: 'A primeira viagem abriu o caminho.' },
  { id: 'aventureiro', nome: 'Aventureiro', minimo: 3, lema: 'Malas sempre meio prontas.' },
  { id: 'desbravador', nome: 'Desbravador', minimo: 6, lema: 'Já conhece o caminho das nuvens.' },
  { id: 'cidadao', nome: 'Cidadão do mundo', minimo: 10, lema: 'O mundo inteiro é a sua casa.' },
]

/** Nível pelo total de viagens (não canceladas) e quanto falta para o próximo. */
export function nivelDe(totalViagens) {
  const total = Math.max(0, Math.floor(Number(totalViagens) || 0))
  let indice = 0
  NIVEIS.forEach((nivel, i) => {
    if (total >= nivel.minimo) indice = i
  })
  const atual = NIVEIS[indice]
  const proximo = NIVEIS[indice + 1] ?? null
  if (!proximo) return { indice, atual, proximo: null, faltam: 0, pct: 100 }
  const faixa = proximo.minimo - atual.minimo
  return {
    indice,
    atual,
    proximo,
    faltam: proximo.minimo - total,
    pct: Math.round(((total - atual.minimo) / faixa) * 100),
  }
}

/* ------------------------------------------------------------------ */
/* Viagens: estatísticas e carimbos                                    */
/* ------------------------------------------------------------------ */

function diasEntre(inicio, fim) {
  const [a1, m1, d1] = String(inicio).split('-').map(Number)
  const [a2, m2, d2] = String(fim).split('-').map(Number)
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / MS_DIA)
}

function viagensAtivas(viagens) {
  return (Array.isArray(viagens) ? viagens : []).filter((v) => v && v.status !== 'CANCELADA' && v.dataIda)
}

/** "Paris, França", "PARIS" e "paris" são o mesmo destino: compara só o nome antes do separador. */
function chaveDestino(destino) {
  return semAcentos(String(destino ?? '').split(/[,(–-]/)[0]).trim().toLowerCase()
}

/**
 * Números do cartão de estatísticas. `hoje` é "yyyy-mm-dd" (o mesmo dia comercial do backend).
 * "Realizada" = a volta (ou a ida, se for só ida) já passou.
 */
export function estatisticasDe(viagens, hoje) {
  const ativas = viagensAtivas(viagens)
  const fim = (v) => v.dataVolta || v.dataIda
  const realizadas = ativas.filter((v) => fim(v) < hoje)
  const futuras = ativas.filter((v) => v.dataIda >= hoje).sort((a, b) => a.dataIda.localeCompare(b.dataIda))

  const destinos = new Set(ativas.map((v) => chaveDestino(v.destino)).filter(Boolean))
  const diasViajados = realizadas.reduce((soma, v) => soma + (v.dataVolta ? diasEntre(v.dataIda, v.dataVolta) + 1 : 1), 0)

  const proxima = futuras[0] ?? null
  return {
    total: ativas.length,
    realizadas: realizadas.length,
    destinos: destinos.size,
    diasViajados,
    proxima,
    diasParaProxima: proxima ? Math.max(0, diasEntre(hoje, proxima.dataIda)) : null,
  }
}

/** Nome curto do destino para caber no carimbo ("Paris, França" -> "PARIS"). */
export function rotuloCarimbo(destino, limite = 16) {
  const base = String(destino ?? '').split(/[,(–-]/)[0].trim().toUpperCase()
  return base.length > limite ? `${base.slice(0, limite - 1).trimEnd()}…` : base
}

/**
 * Um carimbo por destino (a viagem mais recente de cada um). Viagens que ainda vão acontecer
 * viram carimbos "em breve" (tracejados). Ordem: mais recente primeiro.
 */
export function carimbosDe(viagens, hoje) {
  const porDestino = new Map()
  for (const viagem of viagensAtivas(viagens)) {
    const chave = chaveDestino(viagem.destino)
    if (!chave) continue
    const existente = porDestino.get(chave)
    if (!existente || viagem.dataIda > existente.dataIda) porDestino.set(chave, viagem)
  }
  return [...porDestino.values()]
    .sort((a, b) => b.dataIda.localeCompare(a.dataIda))
    .map((v) => ({
      chave: `${v.id ?? v.destino}-${v.dataIda}`,
      destino: v.destino,
      rotulo: rotuloCarimbo(v.destino),
      data: v.dataIda,
      modal: v.modalTransporte ?? 'OUTRO',
      futuro: v.dataIda >= hoje,
    }))
}

/* ------------------------------------------------------------------ */
/* Preferências e "DNA de viagem"                                      */
/* ------------------------------------------------------------------ */

export const EIXOS_DNA = [
  { id: 'aventura', rotulo: 'Aventura', titulo: 'Espírito aventureiro' },
  { id: 'relax', rotulo: 'Relax', titulo: 'Alma tranquila' },
  { id: 'cultura', rotulo: 'Cultura', titulo: 'Curioso cultural' },
  { id: 'conforto', rotulo: 'Conforto', titulo: 'Viajante premium' },
  { id: 'social', rotulo: 'Social', titulo: 'Companhia de ouro' },
]

/** Catálogo de sugestões. `pesos` diz quanto cada escolha empurra cada eixo do DNA. */
export const CATALOGO_PREFERENCIAS = [
  {
    grupo: 'Cenário',
    itens: [
      { nome: 'Praia', pesos: { relax: 2, social: 0.5 } },
      { nome: 'Montanha', pesos: { aventura: 2, relax: 0.5 } },
      { nome: 'Cidade grande', pesos: { cultura: 1.5, social: 1 } },
      { nome: 'Natureza', pesos: { aventura: 1.5, relax: 1 } },
      { nome: 'Neve', pesos: { aventura: 1, conforto: 0.5, social: 0.5 } },
    ],
  },
  {
    grupo: 'O que me move',
    itens: [
      { nome: 'Cultura e museus', pesos: { cultura: 2 } },
      { nome: 'Gastronomia', pesos: { cultura: 1, social: 1, conforto: 0.5 } },
      { nome: 'Aventura', pesos: { aventura: 2.5 } },
      { nome: 'Spa e descanso', pesos: { relax: 2, conforto: 1.5 } },
      { nome: 'Vida noturna', pesos: { social: 2 } },
    ],
  },
  {
    grupo: 'Com quem',
    itens: [
      { nome: 'Romântica', pesos: { relax: 1, conforto: 1 } },
      { nome: 'Em família', pesos: { social: 1.5, relax: 1 } },
      { nome: 'Com amigos', pesos: { social: 2, aventura: 0.5 } },
      { nome: 'Solo', pesos: { aventura: 1, cultura: 1 } },
      { nome: 'Pet friendly', pesos: { social: 0.5 } },
    ],
  },
  {
    grupo: 'Conforto',
    itens: [
      { nome: 'Econômico', pesos: { aventura: 1 } },
      { nome: 'Custo-benefício', pesos: { conforto: 0.5 } },
      { nome: 'Luxo', pesos: { conforto: 2.5 } },
      { nome: 'Voo direto', pesos: { conforto: 1 } },
      { nome: 'Assento na janela', pesos: { relax: 0.5, conforto: 0.5 } },
    ],
  },
]

const SUGESTOES_PLANAS = CATALOGO_PREFERENCIAS.flatMap((grupo) => grupo.itens)

export function chavePreferencia(texto) {
  return semAcentos(texto).trim().toLowerCase()
}

/** "Praia, Luxo" -> ["Praia", "Luxo"] (sem repetidos, ignorando maiúsculas e acentos). */
export function preferenciasEmLista(texto) {
  const vistos = new Set()
  const lista = []
  for (const bruto of String(texto ?? '').split(',')) {
    const item = bruto.trim()
    const chave = chavePreferencia(item)
    if (!chave || vistos.has(chave)) continue
    vistos.add(chave)
    lista.push(item)
  }
  return lista
}

export function listaEmPreferencias(lista) {
  return (lista ?? []).join(', ')
}

/** Cabe no limite do backend (500 caracteres, contando o ", " entre os itens)? */
export function cabeNoLimite(lista, limite = MAX_PREFERENCIAS) {
  return listaEmPreferencias(lista).length <= limite
}

/** Sugestão do catálogo equivalente ao texto digitado (ignora maiúsculas/acentos), ou undefined. */
export function sugestaoDoCatalogo(texto) {
  const chave = chavePreferencia(texto)
  return SUGESTOES_PLANAS.find((item) => chavePreferencia(item.nome) === chave)
}

export const PISO_DNA = 0.14

/**
 * Valores (0 a 1) de cada eixo do radar, na ordem de EIXOS_DNA. Preferências digitadas à mão
 * (fora do catálogo) aparecem como chips, mas não pesam no radar.
 */
export function dnaDe(lista) {
  const bruto = Object.fromEntries(EIXOS_DNA.map((eixo) => [eixo.id, 0]))
  let reconhecidas = 0
  for (const item of lista ?? []) {
    const sugestao = sugestaoDoCatalogo(item)
    if (!sugestao) continue
    reconhecidas += 1
    for (const [eixo, peso] of Object.entries(sugestao.pesos)) bruto[eixo] += peso
  }
  const maximo = Math.max(3, ...Object.values(bruto))
  const valores = EIXOS_DNA.map((eixo) => PISO_DNA + (1 - PISO_DNA) * (bruto[eixo.id] / maximo))

  let dominante = null
  if (reconhecidas > 0) {
    const melhor = EIXOS_DNA.reduce((a, b) => (bruto[b.id] > bruto[a.id] ? b : a))
    if (bruto[melhor.id] > 0) dominante = melhor
  }
  return { valores, dominante, reconhecidas }
}

/* ------------------------------------------------------------------ */
/* Conquistas                                                          */
/* ------------------------------------------------------------------ */

/** Selos do passaporte. `ok` é calculado só com dados reais do cliente. */
export function conquistasDe({ cliente, stats, completo, preferencias, hoje }) {
  const cadastro = cliente?.dataCadastro ? new Date(cliente.dataCadastro) : null
  const [a, m, d] = String(hoje).split('-').map(Number)
  const dias = cadastro && !Number.isNaN(cadastro.getTime()) ? Math.floor((Date.UTC(a, m - 1, d) - cadastro.getTime()) / MS_DIA) : 0

  return [
    { id: 'decolagem', icone: 'plane', titulo: 'Decolagem', descricao: 'Tenha a primeira viagem registrada.', ok: stats.total >= 1 },
    { id: 'tres-carimbos', icone: 'stamp', titulo: 'Três carimbos', descricao: 'Conheça 3 destinos diferentes.', ok: stats.destinos >= 3 },
    { id: 'embarque-marcado', icone: 'flag', titulo: 'Embarque marcado', descricao: 'Tenha uma viagem programada para os próximos 30 dias.', ok: stats.diasParaProxima !== null && stats.diasParaProxima <= 30 },
    { id: 'dna', icone: 'sparkles', titulo: 'DNA definido', descricao: 'Escolha 3 ou mais preferências de viagem.', ok: (preferencias ?? []).length >= 3 },
    { id: 'completo', icone: 'shield', titulo: 'Passaporte completo', descricao: 'Preencha telefone, CPF e preferências.', ok: Boolean(completo) },
    { id: 'fiel', icone: 'medal', titulo: 'Cliente fiel', descricao: 'Esteja com a C3T há mais de 1 ano.', ok: dias >= 365 },
  ]
}