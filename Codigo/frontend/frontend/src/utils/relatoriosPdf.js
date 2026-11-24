import { descreverFiltros, diasEntre, linhasDeRanking, nomeArquivoRelatorio, ROTULO_MODALIDADE } from './relatorios.js'
import { formatCurrency, formatCurrencyCents, formatDate, formatDateTime, formatNumber, formatPercent } from './format.js'

/**
 * PDF do relatório gerencial e de marketing, 100% no navegador (jsPDF carregado sob demanda).
 *
 * Direção visual: mesma família do voucher (azul-marinho, serifa nos títulos, avião sobre arco
 * tracejado), mas em formato de relatório executivo, A4 paisagem:
 *  1. Capa + resumo: o período vira uma "viagem" (início e fim como ida e volta), ao lado do total
 *     vendido, dos indicadores, do anel de conversão e de destaques escritos a partir dos dados.
 *  2. Demanda e clientes: ranking de destinos em barras, rosca de faixas de valor e barra de recorrência.
 *  3. Vendas por mês: gráfico de colunas com média e melhor mês, e a tabela mês a mês.
 *  4. Leitura e metodologia: glossário dos indicadores e limitações dos dados.
 *
 * Só desenha o que a API já devolve (sem dados pessoais). Só caracteres do WinAnsi (fontes padrão
 * do PDF): por isso o avião, os anéis e os ícones são desenhados, não escritos.
 */

/* ---------------------------------------------------------------------------------------------
 * Paleta e medidas (espelham src/styles/tokens.css; o âmbar é o único acento quente)
 * ------------------------------------------------------------------------------------------- */

const COR = {
  navy950: [7, 22, 39],
  navy900: [11, 37, 69],
  blue700: [20, 84, 126],
  blue600: [28, 106, 156],
  blue100: [231, 238, 244],
  paper: [245, 246, 244],
  white: [255, 255, 255],
  ink: [17, 28, 41],
  slate: [86, 97, 109],
  line: [221, 225, 231],
  // tons derivados da paleta
  sobreNavy: [157, 190, 214],
  anel: [20, 51, 88],
  divisoriaNavy: [36, 72, 110],
  sombraSuave: [236, 238, 240],
  sombra: [225, 228, 231],
  azulMedio: [102, 160, 204],
  azulClaro: [183, 208, 226],
  trilho: [228, 234, 240],
  ambar: [200, 146, 52],
  ambarEscuro: [138, 90, 0],
}

const RAMPA = [COR.navy900, COR.blue600, COR.azulMedio, COR.azulClaro]

const LARGURA = 297
const ALTURA = 210
const MARGEM = 14
const LIMITE_Y = ALTURA - 16
const CONTEUDO = LARGURA - MARGEM * 2
const TOPO_CONTEUDO = 48
const PAINEL_CAPA = 112
const MAX_MESES_NA_PAGINA_DO_GRAFICO = 6

const AVIAO = [
  [0, -7],
  [0.9, -5],
  [1.0, -1.6],
  [8.4, 2.8],
  [8.4, 4.4],
  [1.0, 2.5],
  [0.8, 6.0],
  [3.5, 8.0],
  [3.5, 9.2],
  [0, 8.4],
]

const GLOSSARIO = [
  ['Solicitações', 'Pedidos de reserva feitos pelos clientes no período. Servem de base para a demanda por destino e para a conversão.'],
  ['Conversão', 'Solicitações confirmadas divididas pelas solicitações do período, em percentual.'],
  ['Viagens contratadas', 'Viagens cadastradas no período, sem as canceladas. Cada uma é contada no mês em que foi cadastrada.'],
  ['Total vendido', 'Soma do valor contratado das viagens contratadas. É valor contratado, não valor recebido.'],
  ['Ticket médio', 'Total vendido dividido pelo número de viagens contratadas.'],
  ['Perfil dos clientes', 'Clientes com compra no período, agrupados por valor gasto e por número de viagens. Sem dados pessoais.'],
]

/* ---------------------------------------------------------------------------------------------
 * Utilidades de texto e cor
 * ------------------------------------------------------------------------------------------- */

function limpar(texto) {
  return String(texto ?? '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '?')
}

function reais(valor) {
  return limpar(formatCurrencyCents(Number(valor ?? 0)))
}

/** Reais sem centavos, para os destaques ("R$ 284.751"). */
function reaisInteiros(valor) {
  return limpar(formatCurrency(Number(valor ?? 0)))
}

function numero(valor) {
  return limpar(formatNumber(Number(valor ?? 0)))
}

function plural(quantidade, singular, pluralTexto) {
  return `${numero(quantidade)} ${Number(quantidade) === 1 ? singular : pluralTexto}`
}

/** Valores compactos para eixos e rótulos de barra: "R$ 68,9 mil", "R$ 1,25 mi". */
function moedaCompacta(valor) {
  const v = Number(valor ?? 0)
  const abs = Math.abs(v)
  const fmt = (n, casas) => n.toFixed(casas).replace('.', ',').replace(/,0+$/, '')
  if (abs >= 1_000_000) return `R$ ${fmt(v / 1_000_000, 2).replace(/(,\d)0$/, '$1')} mi`
  if (abs >= 1_000) return `R$ ${fmt(v / 1_000, abs >= 100_000 ? 0 : 1)} mil`
  return `R$ ${fmt(v, 0)}`
}

function cor(doc, tipo, rgb) {
  if (tipo === 'fill') doc.setFillColor(...rgb)
  else if (tipo === 'draw') doc.setDrawColor(...rgb)
  else doc.setTextColor(...rgb)
}

function ajustar(doc, texto, largura) {
  const limite = largura - 3
  const original = limpar(texto)
  if (doc.getTextWidth(original) <= limite) return original
  const caracteres = Array.from(original)
  while (caracteres.length > 1 && doc.getTextWidth(`${caracteres.join('')}...`) > limite) {
    caracteres.pop()
  }
  return `${caracteres.join('').trimEnd()}...`
}

/** Escreve um texto já com fonte, corpo e cor. */
function texto(doc, conteudo, x, y, { fonte = 'helvetica', estilo = 'normal', tamanho = 9, rgb = COR.ink, align, max } = {}) {
  cor(doc, 'text', rgb)
  doc.setFont(fonte, estilo)
  doc.setFontSize(tamanho)
  doc.text(max ? ajustar(doc, conteudo, max) : limpar(conteudo), x, y, align ? { align } : undefined)
}

/** Rótulo pequeno em caixa-alta com espaçamento entre letras. */
function micro(doc, conteudo, x, y, { rgb = COR.slate, tamanho = 7, espaco = 0.9, align = 'left' } = {}) {
  cor(doc, 'text', rgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(tamanho)
  const t = limpar(conteudo).toUpperCase()
  // mede com o espaçamento zerado (conforme a versão, o jsPDF já o embute na medida) e soma à mão
  doc.setCharSpace(0)
  const largura = doc.getTextWidth(t) + espaco * Math.max(t.length - 1, 0)
  let px = x
  if (align === 'right') px = x - largura
  else if (align === 'center') px = x - largura / 2
  doc.setCharSpace(espaco)
  doc.text(t, px, y)
  doc.setCharSpace(0)
  return largura
}

/** Maior corpo de fonte (entre `max` e `min`) em que o texto cabe em `larguraMax`. */
function tamanhoQueCabe(doc, conteudo, larguraMax, max, min) {
  let tamanho = max
  doc.setFontSize(tamanho)
  while (tamanho > min && doc.getTextWidth(conteudo) > larguraMax) {
    tamanho -= 0.5
    doc.setFontSize(tamanho)
  }
  return tamanho
}

function linhasQuebradas(doc, conteudo, largura) {
  return doc.splitTextToSize(limpar(conteudo), largura)
}

/* ---------------------------------------------------------------------------------------------
 * Desenho: cartões, avião, rota, anéis
 * ------------------------------------------------------------------------------------------- */

function fundoPagina(doc) {
  cor(doc, 'fill', COR.paper)
  doc.rect(0, 0, LARGURA, ALTURA, 'F')
}

/** Cartão branco com sombra em duas camadas. */
function cartao(doc, x, y, w, h, raio = 2.2) {
  cor(doc, 'fill', COR.sombraSuave)
  doc.roundedRect(x + 0.4, y + 1.2, w, h, raio, raio, 'F')
  cor(doc, 'fill', COR.sombra)
  doc.roundedRect(x + 0.2, y + 0.6, w, h, raio, raio, 'F')
  cor(doc, 'fill', COR.white)
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.2)
  doc.roundedRect(x, y, w, h, raio, raio, 'FD')
}

function aviao(doc, cx, cy, rad, escala, rgb) {
  const esquerda = AVIAO.slice(1, -1)
    .map(([x, y]) => [-x, y])
    .reverse()
  const pontos = [...AVIAO, ...esquerda]
  const alfa = rad + Math.PI / 2
  const cos = Math.cos(alfa)
  const sin = Math.sin(alfa)
  const abs = pontos.map(([x, y]) => [cx + (x * cos - y * sin) * escala, cy + (x * sin + y * cos) * escala])
  const deltas = abs.slice(1).map(([x, y], i) => [x - abs[i][0], y - abs[i][1]])
  cor(doc, 'fill', rgb)
  doc.lines(deltas, abs[0][0], abs[0][1], [1, 1], 'F', true)
}

function pontoBezier(p0, p1, p2, p3, t) {
  const u = 1 - t
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ]
}

function tangenteBezier(p0, p1, p2, p3, t) {
  const u = 1 - t
  return [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ]
}

/** Rota tracejada de (x0, y) a (x1, y) com o avião a meio caminho. */
function rota(doc, x0, x1, y, altura, fundo) {
  const p0 = [x0, y]
  const p1 = [x0 + (x1 - x0) * 0.28, y - altura]
  const p2 = [x0 + (x1 - x0) * 0.72, y - altura]
  const p3 = [x1, y]

  doc.setLineWidth(0.55)
  cor(doc, 'draw', COR.sobreNavy)
  doc.setLineCap('round')
  doc.setLineDashPattern([0.1, 1.9], 0)
  doc.lines([[p1[0] - p0[0], p1[1] - p0[1], p2[0] - p0[0], p2[1] - p0[1], p3[0] - p0[0], p3[1] - p0[1]]], p0[0], p0[1], [1, 1], 'S')
  doc.setLineDashPattern([], 0)
  doc.setLineCap('butt')

  cor(doc, 'fill', COR.white)
  doc.circle(p0[0], p0[1], 1.8, 'F')
  cor(doc, 'fill', fundo)
  cor(doc, 'draw', COR.white)
  doc.setLineWidth(0.7)
  doc.circle(p3[0], p3[1], 2.7, 'FD')
  cor(doc, 'fill', COR.ambar)
  doc.circle(p3[0], p3[1], 1.05, 'F')

  const t = 0.56
  const [ax, ay] = pontoBezier(p0, p1, p2, p3, t)
  const [tx, ty] = tangenteBezier(p0, p1, p2, p3, t)
  cor(doc, 'fill', fundo)
  doc.circle(ax, ay, 5.6, 'F')
  aviao(doc, ax, ay, Math.atan2(ty, tx), 0.86, COR.white)
}

/** Anéis finos concêntricos recortados em `recorte` ([x, y, w, h, raio]). */
function aneis(doc, cx, cy, raios, rgb, recorte) {
  doc.saveGraphicsState()
  doc.roundedRect(recorte[0], recorte[1], recorte[2], recorte[3], recorte[4] ?? 0, recorte[4] ?? 0, null)
  doc.clip()
  doc.discardPath()
  cor(doc, 'draw', rgb)
  doc.setLineWidth(0.25)
  raios.forEach((r) => doc.circle(cx, cy, r, 'S'))
  doc.restoreGraphicsState()
}

/** Setor de anel (rosca) entre os ângulos a0 e a1, em radianos (0 = direita, cresce no sentido horário). */
function setorAnel(doc, cx, cy, rExterno, rInterno, a0, a1, rgb, borda) {
  const passos = Math.max(2, Math.ceil((Math.abs(a1 - a0) * 180) / Math.PI / 3))
  const pontos = []
  for (let i = 0; i <= passos; i += 1) {
    const a = a0 + ((a1 - a0) * i) / passos
    pontos.push([cx + rExterno * Math.cos(a), cy + rExterno * Math.sin(a)])
  }
  for (let i = passos; i >= 0; i -= 1) {
    const a = a0 + ((a1 - a0) * i) / passos
    pontos.push([cx + rInterno * Math.cos(a), cy + rInterno * Math.sin(a)])
  }
  const deltas = pontos.slice(1).map(([x, y], i) => [x - pontos[i][0], y - pontos[i][1]])
  cor(doc, 'fill', rgb)
  if (borda) {
    cor(doc, 'draw', borda)
    doc.setLineWidth(0.7)
    doc.lines(deltas, pontos[0][0], pontos[0][1], [1, 1], 'FD', true)
  } else {
    doc.lines(deltas, pontos[0][0], pontos[0][1], [1, 1], 'F', true)
  }
}

const INICIO_ANEL = -Math.PI / 2

/** Rosca com um setor por item (cores da RAMPA). Sem dados, desenha o anel vazio. */
function rosca(doc, cx, cy, rExterno, rInterno, valores) {
  const total = valores.reduce((soma, v) => soma + v, 0)
  if (total <= 0) {
    setorAnel(doc, cx, cy, rExterno, rInterno, 0, Math.PI * 2, COR.trilho)
    return
  }
  let angulo = INICIO_ANEL
  valores.forEach((valor, indice) => {
    if (valor <= 0) return
    const fim = angulo + (Math.PI * 2 * valor) / total
    setorAnel(doc, cx, cy, rExterno, rInterno, angulo, fim, RAMPA[indice % RAMPA.length], COR.white)
    angulo = fim
  })
}

function barraArredondada(doc, x, y, largura, altura, rgb) {
  if (largura <= 0) return
  cor(doc, 'fill', rgb)
  const raio = Math.min(altura / 2, largura / 2)
  doc.roundedRect(x, y, largura, altura, raio, raio, 'F')
}

function mensagemVazia(doc, mensagem, cx, cy) {
  cor(doc, 'draw', COR.azulClaro)
  doc.setLineWidth(0.5)
  doc.setLineDashPattern([1.2, 1.4], 0)
  doc.circle(cx, cy - 7, 7, 'S')
  doc.setLineDashPattern([], 0)
  aviao(doc, cx, cy - 7, -Math.PI / 4, 0.5, COR.azulMedio)
  texto(doc, mensagem, cx, cy + 6, { tamanho: 9, rgb: COR.slate, align: 'center' })
}

/* ---------------------------------------------------------------------------------------------
 * Marca, cabeçalhos e rodapé
 * ------------------------------------------------------------------------------------------- */

function marca(doc, x, y, tamanho, rgb = COR.white, destaque = COR.sobreNavy) {
  cor(doc, 'text', rgb)
  doc.setFont('times', 'bold')
  doc.setFontSize(tamanho)
  doc.text('C3T', x, y)
  const larguraMarca = doc.getTextWidth('C3T')
  cor(doc, 'text', destaque)
  doc.setFont('times', 'normal')
  doc.text('Viagens', x + larguraMarca + tamanho * 0.09, y)
}

function cabecalhoInterno(doc, secao, periodo) {
  cor(doc, 'fill', COR.navy900)
  doc.rect(0, 0, LARGURA, 13, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(0, 13, LARGURA, 0.9, 'F')
  cor(doc, 'fill', COR.ambar)
  doc.rect(0, 13, 34, 0.9, 'F')
  marca(doc, MARGEM, 9, 13, COR.white, COR.white)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  const larguraPeriodo = doc.getTextWidth(limpar(periodo))
  texto(doc, periodo, LARGURA - MARGEM, 8.4, { tamanho: 7.5, rgb: COR.sobreNavy, align: 'right' })
  cor(doc, 'draw', COR.divisoriaNavy)
  doc.setLineWidth(0.3)
  doc.line(LARGURA - MARGEM - larguraPeriodo - 4, 4.6, LARGURA - MARGEM - larguraPeriodo - 4, 9.4)
  micro(doc, secao, LARGURA - MARGEM - larguraPeriodo - 8, 8.4, { rgb: COR.white, tamanho: 6.8, espaco: 1.1, align: 'right' })
}

function tituloDePagina(doc, kicker, titulo, nota) {
  cor(doc, 'fill', COR.ambar)
  doc.rect(MARGEM, 23.6, 7, 1.1, 'F')
  micro(doc, kicker, MARGEM + 10, 25, { rgb: COR.blue600, tamanho: 7, espaco: 1.3 })
  texto(doc, titulo, MARGEM, 35.5, { fonte: 'times', estilo: 'bold', tamanho: 22, rgb: COR.navy900 })
  if (nota) texto(doc, nota, MARGEM, 42, { tamanho: 8.5, rgb: COR.slate, max: CONTEUDO })
}

function rodape(doc, pagina, total, x0 = MARGEM, x1 = LARGURA - MARGEM) {
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.25)
  doc.line(x0, ALTURA - 12, x1, ALTURA - 12)
  texto(doc, 'C3T Viagens \u00b7 Documento interno da agência', x0, ALTURA - 6.5, { tamanho: 8, rgb: COR.slate })
  texto(doc, `Página ${pagina} de ${total}`, x1, ALTURA - 6.5, { tamanho: 8, rgb: COR.slate, align: 'right' })
}

/* ---------------------------------------------------------------------------------------------
 * Análises simples sobre os dados (usadas nos destaques e no gráfico)
 * ------------------------------------------------------------------------------------------- */

function resumoDeVendas(vendas) {
  const valores = vendas.map((mes) => Number(mes.valor ?? 0))
  const total = valores.reduce((soma, v) => soma + v, 0)
  const viagens = vendas.reduce((soma, mes) => soma + Number(mes.viagens ?? 0), 0)
  const maximo = valores.reduce((m, v) => Math.max(m, v), 0)
  const indiceMelhor = maximo > 0 ? valores.indexOf(maximo) : -1
  return {
    total,
    viagens,
    maximo,
    indiceMelhor,
    melhor: indiceMelhor >= 0 ? vendas[indiceMelhor] : null,
    media: vendas.length ? total / vendas.length : 0,
  }
}

function destaques(relatorio, resumoVendas) {
  const { kpis, perfilClientes: perfil } = relatorio
  const itens = []

  const topo = linhasDeRanking(relatorio.demandaPorDestino, kpis.solicitacoes)[0]
  if (topo && topo.valor > 0) {
    itens.push({
      rotulo: 'Destino mais procurado',
      texto: `${topo.rotulo} lidera a demanda, com ${plural(topo.valor, 'solicitação', 'solicitações')} (${formatPercent(topo.participacao)} do total).`,
    })
  }

  if (resumoVendas.melhor) {
    const mes = resumoVendas.melhor
    itens.push({
      rotulo: 'Melhor mês de vendas',
      texto: `${mes.rotulo} foi o mês de maior venda: ${reais(mes.valor)} contratados em ${plural(mes.viagens, 'viagem', 'viagens')}.`,
    })
  }

  if (Number(kpis.solicitacoes) > 0) {
    itens.push({
      rotulo: 'Conversão de solicitações',
      texto: `${numero(kpis.solicitacoesConfirmadas)} de ${plural(kpis.solicitacoes, 'solicitação', 'solicitações')} foram confirmadas (${formatPercent(kpis.conversaoPercentual)}).`,
    })
  }

  const totalClientes = Number(perfil.totalClientes ?? 0)
  if (totalClientes > 0) {
    const recorrentes = (perfil.recorrencia ?? []).slice(1).reduce((soma, item) => soma + Number(item.valor ?? 0), 0)
    itens.push({
      rotulo: 'Clientes que voltam',
      texto: `${numero(recorrentes)} de ${plural(totalClientes, 'cliente', 'clientes')} (${formatPercent((recorrentes / totalClientes) * 100)}) compraram mais de uma viagem no período.`,
    })
  }

  return itens
}

function textoPeriodo(origem) {
  return `${formatDate(origem.inicio)} a ${formatDate(origem.fim)}`
}

function dataIsoValida(data) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(data ?? ''))
}

/* ---------------------------------------------------------------------------------------------
 * Página 1: capa e resumo executivo
 * ------------------------------------------------------------------------------------------- */

function painelDaCapa(doc, origem) {
  const larguraUtil = PAINEL_CAPA - MARGEM * 2

  cor(doc, 'fill', COR.navy900)
  doc.rect(0, 0, PAINEL_CAPA, ALTURA, 'F')
  aneis(doc, PAINEL_CAPA - 4, 34, [16, 26, 36, 46, 56, 66, 76, 86], COR.anel, [0, 0, PAINEL_CAPA, ALTURA, 0])
  cor(doc, 'fill', COR.ambar)
  doc.rect(0, 0, 3, ALTURA, 'F')

  marca(doc, MARGEM, 22, 22)
  micro(doc, 'Documento interno da agência', MARGEM, 29, { rgb: COR.sobreNavy, tamanho: 6.5, espaco: 1.2 })

  texto(doc, 'Relatório', MARGEM, 78, { fonte: 'times', estilo: 'bold', tamanho: 40, rgb: COR.white })
  texto(doc, 'gerencial', MARGEM, 94, { fonte: 'times', estilo: 'italic', tamanho: 40, rgb: COR.sobreNavy })
  cor(doc, 'fill', COR.ambar)
  doc.rect(MARGEM, 103.4, 9, 0.9, 'F')
  micro(doc, 'e de marketing', MARGEM + 13, 104.7, { rgb: COR.white, tamanho: 8, espaco: 2.2 })

  // período como uma viagem: início e fim são a ida e a volta
  const baseRota = 150
  const x0 = MARGEM + 2
  const x1 = PAINEL_CAPA - MARGEM - 2
  rota(doc, x0, x1, baseRota, 25, COR.navy900)

  micro(doc, 'Início', MARGEM, baseRota + 11, { rgb: COR.sobreNavy, tamanho: 6.5, espaco: 1.3 })
  texto(doc, formatDate(origem.inicio), MARGEM, baseRota + 19, { fonte: 'times', estilo: 'bold', tamanho: 15.5, rgb: COR.white })
  micro(doc, 'Fim', PAINEL_CAPA - MARGEM, baseRota + 11, { rgb: COR.sobreNavy, tamanho: 6.5, espaco: 1.3, align: 'right' })
  texto(doc, formatDate(origem.fim), PAINEL_CAPA - MARGEM, baseRota + 19, { fonte: 'times', estilo: 'bold', tamanho: 15.5, rgb: COR.white, align: 'right' })

  if (dataIsoValida(origem.inicio) && dataIsoValida(origem.fim)) {
    const dias = diasEntre(origem.inicio, origem.fim) + 1
    micro(doc, `${numero(dias)} ${dias === 1 ? 'dia' : 'dias'}`, PAINEL_CAPA / 2, baseRota + 18.4, { rgb: COR.ambar, tamanho: 7, espaco: 1.2, align: 'center' })
  }

  // filtros aplicados
  const modalidade = origem.modalidade ? (ROTULO_MODALIDADE[origem.modalidade] ?? origem.modalidade) : 'Todas'
  const filtros = [
    ['Destino', origem.destino || 'Todos'],
    ['Fornecedor', origem.fornecedor || 'Todos'],
    ['Modalidade', modalidade],
  ]
  const yFiltros = 181
  filtros.forEach(([rotulo, valor], indice) => {
    const y = yFiltros + indice * 7.2
    cor(doc, 'draw', COR.divisoriaNavy)
    doc.setLineWidth(0.2)
    doc.line(MARGEM, y - 4.2, PAINEL_CAPA - MARGEM, y - 4.2)
    micro(doc, rotulo, MARGEM, y, { rgb: COR.sobreNavy, tamanho: 6.2, espaco: 1.1 })
    texto(doc, valor, MARGEM + 30, y, { estilo: 'bold', tamanho: 8.5, rgb: COR.white, max: larguraUtil - 30 })
  })
}

function cartaoKpi(doc, x, y, largura, altura, { rotulo, valor, nota, anel }) {
  cartao(doc, x, y, largura, altura)
  cor(doc, 'fill', COR.blue600)
  doc.rect(x, y + 5, 1.1, 6, 'F')
  micro(doc, rotulo, x + 5, y + 8, { rgb: COR.slate, tamanho: 6.5, espaco: 0.9 })
  if (anel !== undefined) {
    const cx = x + 12.5
    const cy = y + 19.8
    setorAnel(doc, cx, cy, 7.4, 4.9, 0, Math.PI * 2, COR.trilho)
    const parte = Math.max(0, Math.min(100, anel)) / 100
    if (parte > 0) setorAnel(doc, cx, cy, 7.4, 4.9, INICIO_ANEL, INICIO_ANEL + Math.PI * 2 * Math.min(parte, 0.9999), COR.ambar)
    doc.setFont('times', 'bold')
    const tamanho = tamanhoQueCabe(doc, valor, largura - 28, 20, 12)
    texto(doc, valor, x + 24, y + 22.4, { fonte: 'times', estilo: 'bold', tamanho, rgb: COR.navy900 })
  } else {
    doc.setFont('times', 'bold')
    const tamanho = tamanhoQueCabe(doc, valor, largura - 10, 24, 13)
    texto(doc, valor, x + 5, y + 22.2, { fonte: 'times', estilo: 'bold', tamanho, rgb: COR.navy900 })
  }
  texto(doc, nota, x + 5, y + altura - 4.5, { tamanho: 7.3, rgb: COR.slate, max: largura - 8 })
}

function resumoDaCapa(doc, relatorio, resumoVendas, geradoEm) {
  const { kpis } = relatorio
  const x0 = PAINEL_CAPA + 16
  const x1 = LARGURA - MARGEM
  const largura = x1 - x0

  micro(doc, 'Resumo executivo', x0, 20, { rgb: COR.blue600, tamanho: 7, espaco: 1.4 })
  texto(doc, `Gerado em ${formatDateTime(geradoEm)}`, x1, 20, { tamanho: 7.8, rgb: COR.slate, align: 'right' })
  texto(doc, 'Visão geral do período', x0, 31, { fonte: 'times', estilo: 'bold', tamanho: 22, rgb: COR.navy900 })

  // herói: total vendido
  const yHeroi = 38
  const alturaHeroi = 34
  cor(doc, 'fill', COR.sombra)
  doc.roundedRect(x0 + 0.2, yHeroi + 0.8, largura, alturaHeroi, 2.2, 2.2, 'F')
  cor(doc, 'fill', COR.navy900)
  doc.roundedRect(x0, yHeroi, largura, alturaHeroi, 2.2, 2.2, 'F')
  aneis(doc, x1 - 6, yHeroi + 6, [10, 18, 26, 34, 42, 50], COR.anel, [x0, yHeroi, largura, alturaHeroi, 2.2])
  cor(doc, 'fill', COR.ambar)
  doc.rect(x0 + 6, yHeroi + 7, 6, 0.9, 'F')

  const larguraEsquerda = largura * 0.6
  micro(doc, 'Total vendido no período', x0 + 6, yHeroi + 6.3, { rgb: COR.sobreNavy, tamanho: 6.8, espaco: 1.2 })
  const totalTexto = reais(kpis.totalVendas)
  doc.setFont('times', 'bold')
  const tamanhoTotal = tamanhoQueCabe(doc, totalTexto, larguraEsquerda - 12, 31, 18)
  texto(doc, totalTexto, x0 + 6, yHeroi + 21.5, { fonte: 'times', estilo: 'bold', tamanho: tamanhoTotal, rgb: COR.white })
  texto(doc, 'Valor contratado, não valor recebido', x0 + 6, yHeroi + 28.6, { tamanho: 7.5, rgb: COR.sobreNavy })

  cor(doc, 'draw', COR.divisoriaNavy)
  doc.setLineWidth(0.25)
  doc.line(x0 + larguraEsquerda, yHeroi + 7, x0 + larguraEsquerda, yHeroi + alturaHeroi - 7)
  const xDireita = x0 + larguraEsquerda + 8
  micro(doc, 'Viagens contratadas', xDireita, yHeroi + 6.3, { rgb: COR.sobreNavy, tamanho: 6.4, espaco: 0.9 })
  texto(doc, numero(kpis.viagensContratadas), xDireita, yHeroi + 21.5, { fonte: 'times', estilo: 'bold', tamanho: 28, rgb: COR.white })
  texto(doc, 'sem as canceladas', xDireita, yHeroi + 28.6, { tamanho: 7.5, rgb: COR.sobreNavy })

  // três indicadores
  const yKpis = yHeroi + alturaHeroi + 6
  const alturaKpi = 36
  const espaco = 5
  const larguraKpi = (largura - espaco * 2) / 3
  const kpisCartoes = [
    { rotulo: 'Solicitações', valor: numero(kpis.solicitacoes), nota: `${numero(kpis.solicitacoesConfirmadas)} confirmadas` },
    { rotulo: 'Conversão', valor: formatPercent(kpis.conversaoPercentual), nota: 'confirmadas \u00f7 solicitações', anel: Number(kpis.conversaoPercentual ?? 0) },
    { rotulo: 'Ticket médio', valor: reais(kpis.ticketMedio), nota: 'por viagem contratada' },
  ]
  kpisCartoes.forEach((item, indice) => cartaoKpi(doc, x0 + indice * (larguraKpi + espaco), yKpis, larguraKpi, alturaKpi, item))

  // destaques escritos a partir dos dados
  let y = yKpis + alturaKpi + 11
  texto(doc, 'Destaques do período', x0, y, { fonte: 'times', estilo: 'bold', tamanho: 14, rgb: COR.navy900 })
  cor(doc, 'fill', COR.ambar)
  doc.rect(x0, y + 2.6, 7, 0.9, 'F')
  y += 10

  const itens = destaques(relatorio, resumoVendas)
  if (itens.length === 0) {
    texto(doc, 'Sem dados no período selecionado. Ajuste o período ou os filtros e gere o relatório novamente.', x0, y + 2, { tamanho: 9, rgb: COR.slate })
    return
  }
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.4)
  itens.forEach((item, indice) => {
    const linhas = linhasQuebradas(doc, item.texto, largura - 10)
    const altura = 5.4 + linhas.length * 4.5 + 3.8
    if (y + altura > LIMITE_Y + 2) return
    cor(doc, 'fill', indice === 0 ? COR.ambar : COR.blue600)
    doc.circle(x0 + 2, y - 0.2, 1.3, 'F')
    micro(doc, item.rotulo, x0 + 8, y, { rgb: COR.blue700, tamanho: 6.6, espaco: 1 })
    texto(doc, linhas[0], x0 + 8, y + 5, { tamanho: 9.4, rgb: COR.ink })
    linhas.slice(1).forEach((linha, i) => doc.text(linha, x0 + 8, y + 5 + (i + 1) * 4.5))
    y += altura
    if (indice < itens.length - 1) {
      cor(doc, 'draw', COR.line)
      doc.setLineWidth(0.2)
      doc.line(x0 + 8, y - 3.4, x1, y - 3.4)
    }
  })
}

/* ---------------------------------------------------------------------------------------------
 * Página 2: demanda por destino e perfil dos clientes
 * ------------------------------------------------------------------------------------------- */

function cabecalhoDeCartao(doc, x, y, titulo, nota, largura) {
  texto(doc, titulo, x + 8, y + 12, { fonte: 'times', estilo: 'bold', tamanho: 14, rgb: COR.navy900 })
  texto(doc, nota, x + 8, y + 17.6, { tamanho: 7.6, rgb: COR.slate, max: largura - 16 })
}

function cartaoDemanda(doc, relatorio, x, y, w, h) {
  const { kpis } = relatorio
  cartao(doc, x, y, w, h)
  cabecalhoDeCartao(doc, x, y, 'Demanda por destino', 'Baseada em solicitações, não em vendas contratadas', w)

  const linhas = linhasDeRanking(relatorio.demandaPorDestino, kpis.solicitacoes)
  if (linhas.length === 0) {
    mensagemVazia(doc, 'Nenhuma solicitação no período.', x + w / 2, y + h / 2)
    return
  }

  const topo = y + 26
  const alturaLinha = Math.min(17, (h - 26 - 8) / linhas.length)
  const maximo = linhas.reduce((m, linha) => Math.max(m, linha.valor), 0)
  const xBarra = x + 22
  const larguraBarra = w - 30

  linhas.forEach((linha, indice) => {
    const ly = topo + indice * alturaLinha
    texto(doc, String(indice + 1).padStart(2, '0'), x + 8, ly + 6.6, {
      fonte: 'times',
      estilo: 'bold',
      tamanho: 15,
      rgb: indice === 0 ? COR.ambar : COR.azulMedio,
    })
    texto(doc, linha.rotulo, xBarra, ly + 4.2, { estilo: 'bold', tamanho: 9.6, rgb: COR.ink, max: larguraBarra - 40 })

    const valor = numero(linha.valor)
    const percentual = formatPercent(linha.participacao)
    texto(doc, percentual, x + w - 8, ly + 4.2, { tamanho: 8.4, rgb: COR.slate, align: 'right' })
    const larguraPercentual = doc.getTextWidth(percentual)
    texto(doc, valor, x + w - 8 - larguraPercentual - 3.2, ly + 4.2, { estilo: 'bold', tamanho: 10, rgb: COR.navy900, align: 'right' })

    barraArredondada(doc, xBarra, ly + 7.2, larguraBarra, 3.4, COR.trilho)
    const proporcao = maximo > 0 ? linha.valor / maximo : 0
    if (linha.valor > 0) barraArredondada(doc, xBarra, ly + 7.2, Math.max(3.4, larguraBarra * proporcao), 3.4, indice === 0 ? COR.navy900 : COR.blue600)
  })
}

function legendaRosca(doc, itens, valores, x, y, largura, passo) {
  const total = valores.reduce((soma, v) => soma + v, 0)
  itens.forEach((item, indice) => {
    const ly = y + indice * passo
    cor(doc, 'fill', RAMPA[indice % RAMPA.length])
    doc.roundedRect(x, ly - 2.8, 3.4, 3.4, 0.8, 0.8, 'F')
    const partePercentual = total > 0 ? formatPercent((valores[indice] / total) * 100) : formatPercent(0)
    const direita = `${numero(valores[indice])}`
    texto(doc, partePercentual, x + largura, ly, { tamanho: 7.6, rgb: COR.slate, align: 'right' })
    const larguraPct = doc.getTextWidth(partePercentual)
    texto(doc, direita, x + largura - larguraPct - 3, ly, { estilo: 'bold', tamanho: 9, rgb: COR.navy900, align: 'right' })
    const reservado = larguraPct + doc.getTextWidth(direita) + 7
    texto(doc, item.rotulo, x + 6, ly, { tamanho: 7.9, rgb: COR.ink, max: largura - reservado - 6 })
  })
}

function cartaoPerfil(doc, relatorio, x, y, w, h) {
  const perfil = relatorio.perfilClientes
  cartao(doc, x, y, w, h)
  cabecalhoDeCartao(
    doc,
    x,
    y,
    'Perfil dos clientes',
    `${plural(perfil.totalClientes, 'cliente', 'clientes')} com compra no período, sem dados pessoais`,
    w,
  )

  // faixa de valor gasto: rosca + legenda
  micro(doc, 'Faixa de valor gasto', x + 8, y + 29, { rgb: COR.blue600, tamanho: 6.8, espaco: 1.1 })
  const faixas = perfil.faixasDeValor ?? []
  const valoresFaixas = faixas.map((item) => Number(item.valor ?? 0))
  const cx = x + 30
  const cy = y + 56
  rosca(doc, cx, cy, 21, 13, valoresFaixas)
  texto(doc, numero(perfil.totalClientes), cx, cy + 1.8, { fonte: 'times', estilo: 'bold', tamanho: 17, rgb: COR.navy900, align: 'center' })
  micro(doc, 'clientes', cx, cy + 6.6, { rgb: COR.slate, tamanho: 5.8, espaco: 1, align: 'center' })
  legendaRosca(doc, faixas, valoresFaixas, x + 58, y + 42, w - 58 - 8, 10.5)

  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.2)
  doc.line(x + 8, y + 86, x + w - 8, y + 86)

  // recorrência: barra empilhada
  micro(doc, 'Recorrência de compra', x + 8, y + 97, { rgb: COR.blue600, tamanho: 6.8, espaco: 1.1 })
  const recorrencia = perfil.recorrencia ?? []
  const valoresRecorrencia = recorrencia.map((item) => Number(item.valor ?? 0))
  const totalRecorrencia = valoresRecorrencia.reduce((soma, v) => soma + v, 0)
  const xBarra = x + 8
  const larguraBarra = w - 16
  const yBarra = y + 103
  const alturaBarra = 11

  doc.saveGraphicsState()
  doc.roundedRect(xBarra, yBarra, larguraBarra, alturaBarra, 2, 2, null)
  doc.clip()
  doc.discardPath()
  cor(doc, 'fill', COR.trilho)
  doc.rect(xBarra, yBarra, larguraBarra, alturaBarra, 'F')
  let cursor = xBarra
  valoresRecorrencia.forEach((valor, indice) => {
    if (totalRecorrencia <= 0 || valor <= 0) return
    const parte = (larguraBarra * valor) / totalRecorrencia
    cor(doc, 'fill', RAMPA[indice % RAMPA.length])
    doc.rect(cursor, yBarra, parte, alturaBarra, 'F')
    if (parte >= 13) {
      const claro = indice >= 2
      texto(doc, formatPercent((valor / totalRecorrencia) * 100, 0), cursor + parte / 2, yBarra + 7, {
        estilo: 'bold',
        tamanho: 8,
        rgb: claro ? COR.navy900 : COR.white,
        align: 'center',
      })
    }
    cursor += parte
  })
  doc.restoreGraphicsState()
  if (totalRecorrencia > 0) {
    cor(doc, 'draw', COR.white)
    doc.setLineWidth(0.7)
    let corte = xBarra
    valoresRecorrencia.slice(0, -1).forEach((valor) => {
      corte += (larguraBarra * valor) / totalRecorrencia
      if (valor > 0 && corte < xBarra + larguraBarra - 0.5) doc.line(corte, yBarra, corte, yBarra + alturaBarra)
    })
  }

  const colunas = Math.max(recorrencia.length, 1)
  const larguraColuna = larguraBarra / colunas
  recorrencia.forEach((item, indice) => {
    const lx = xBarra + indice * larguraColuna
    cor(doc, 'fill', RAMPA[indice % RAMPA.length])
    doc.roundedRect(lx, yBarra + alturaBarra + 6.4, 3.4, 3.4, 0.8, 0.8, 'F')
    texto(doc, item.rotulo, lx + 5.4, yBarra + alturaBarra + 9.2, { tamanho: 8, rgb: COR.slate, max: larguraColuna - 8 })
    texto(doc, `${numero(item.valor)} ${Number(item.valor) === 1 ? 'cliente' : 'clientes'}`, lx + 5.4, yBarra + alturaBarra + 14.2, {
      estilo: 'bold',
      tamanho: 9,
      rgb: COR.navy900,
    })
  })
}

/* ---------------------------------------------------------------------------------------------
 * Página 3: vendas por mês (gráfico + tabela)
 * ------------------------------------------------------------------------------------------- */

function escalaDoEixo(maximo) {
  if (!(maximo > 0)) return { topo: 1000, passo: 250 }
  const bruto = maximo / 4
  const ordem = 10 ** Math.floor(Math.log10(bruto))
  const fracao = bruto / ordem
  const passo = (fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 2.5 ? 2.5 : fracao <= 5 ? 5 : 10) * ordem
  return { topo: passo * Math.ceil(maximo / passo - 1e-9), passo }
}

function estatisticasDeVendas(doc, resumo, x, y, quantidadeMeses) {
  const itens = [
    ['Total contratado', reaisInteiros(resumo.total)],
    ['Melhor mês', resumo.melhor ? resumo.melhor.rotulo : '\u2014'],
    ['Média mensal', quantidadeMeses ? reaisInteiros(resumo.media) : '\u2014'],
  ]
  const largura = 40
  itens.forEach(([rotulo, valor], indice) => {
    const ix = x + indice * (largura + 4)
    cor(doc, 'draw', COR.line)
    doc.setLineWidth(0.25)
    doc.line(ix, y - 1, ix, y + 15)
    micro(doc, rotulo, ix + 4, y + 3, { rgb: COR.slate, tamanho: 6, espaco: 0.9 })
    doc.setFont('times', 'bold')
    const tamanho = tamanhoQueCabe(doc, valor, largura - 6, 16, 10)
    texto(doc, valor, ix + 4, y + 12, { fonte: 'times', estilo: 'bold', tamanho, rgb: indice === 1 ? COR.ambarEscuro : COR.navy900 })
  })
}

function graficoDeVendas(doc, vendas, resumo, x, y, w, h) {
  cartao(doc, x, y, w, h)

  // legenda
  const ly = y + 9
  let lx = x + w - 8
  const legenda = [
    { rotulo: 'Média mensal', tipo: 'linha' },
    { rotulo: 'Melhor mês', tipo: 'ambar' },
    { rotulo: 'Valor contratado no mês', tipo: 'azul' },
  ]
  legenda.forEach((item) => {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.6)
    const largura = doc.getTextWidth(item.rotulo)
    texto(doc, item.rotulo, lx, ly, { tamanho: 7.6, rgb: COR.slate, align: 'right' })
    const sx = lx - largura - 5
    if (item.tipo === 'linha') {
      cor(doc, 'draw', COR.ambarEscuro)
      doc.setLineWidth(0.4)
      doc.setLineDashPattern([1.2, 1], 0)
      doc.line(sx - 2, ly - 1.2, sx + 2.4, ly - 1.2)
      doc.setLineDashPattern([], 0)
    } else {
      cor(doc, 'fill', item.tipo === 'ambar' ? COR.ambar : COR.blue600)
      doc.roundedRect(sx - 1.2, ly - 3, 3.6, 3.6, 0.8, 0.8, 'F')
    }
    lx = sx - 8
  })
  texto(doc, 'Valor contratado por mês', x + 8, ly, { fonte: 'times', estilo: 'bold', tamanho: 12.5, rgb: COR.navy900 })

  if (vendas.length === 0) {
    mensagemVazia(doc, 'Sem vendas no período.', x + w / 2, y + h / 2 + 4)
    return
  }

  const quantidade = vendas.length
  const comDetalhes = quantidade <= 12
  const larguraEixo = 22
  const comMedia = quantidade >= 2 && resumo.media > 0
  const margemMedia = comMedia ? 26 : 0
  const px = x + 8 + larguraEixo
  const pw = w - 16 - larguraEixo - margemMedia
  const py = y + 20
  const baseExtra = comDetalhes ? 15 : 9
  const ph = h - 20 - baseExtra - 4
  const { topo, passo } = escalaDoEixo(resumo.maximo)
  const yDe = (valor) => py + ph - (Math.max(valor, 0) / topo) * ph

  // grade e eixo vertical
  for (let tick = 0; tick <= topo + passo / 1000; tick += passo) {
    const ty = yDe(tick)
    cor(doc, 'draw', tick === 0 ? COR.slate : COR.line)
    doc.setLineWidth(tick === 0 ? 0.35 : 0.18)
    if (tick > 0) doc.setLineDashPattern([0.8, 0.9], 0)
    doc.line(px, ty, px + pw, ty)
    doc.setLineDashPattern([], 0)
    texto(doc, moedaCompacta(tick), px - 3, ty + 1, { tamanho: 7, rgb: COR.slate, align: 'right' })
  }

  // linha da média mensal (atrás das colunas), com o valor escrito à direita
  if (comMedia) {
    const my = yDe(resumo.media)
    cor(doc, 'draw', COR.ambarEscuro)
    doc.setLineWidth(0.4)
    doc.setLineDashPattern([1.6, 1.2], 0)
    doc.line(px, my, px + pw + 2, my)
    doc.setLineDashPattern([], 0)
    micro(doc, 'média mensal', px + pw + 4, my - 0.4, { rgb: COR.ambarEscuro, tamanho: 5.6, espaco: 0.5 })
    texto(doc, moedaCompacta(resumo.media), px + pw + 4, my + 3.8, { estilo: 'bold', tamanho: 7.8, rgb: COR.ambarEscuro })
  }

  // colunas
  const faixa = pw / quantidade
  const larguraColuna = Math.min(faixa * 0.58, 22)
  const maxRotulos = Math.max(1, Math.floor(pw / 11))
  const salto = Math.ceil(quantidade / maxRotulos)
  // com muitos meses, só alguns rótulos aparecem; o do melhor mês sempre, e seus vizinhos próximos saem
  const rotuloVisivel = (indice) => {
    if (indice === resumo.indiceMelhor) return true
    if (resumo.indiceMelhor >= 0 && Math.abs(indice - resumo.indiceMelhor) < salto) return false
    return indice % salto === 0
  }
  vendas.forEach((mes, indice) => {
    const valor = Number(mes.valor ?? 0)
    const cx = px + faixa * indice + faixa / 2
    const melhor = indice === resumo.indiceMelhor
    const altura = (valor / topo) * ph
    if (valor > 0) {
      cor(doc, 'fill', melhor ? COR.ambar : COR.blue600)
      doc.roundedRect(cx - larguraColuna / 2, yDe(valor), larguraColuna, Math.max(altura, 0.8), Math.min(1, larguraColuna / 4), Math.min(1, larguraColuna / 4), 'F')
      cor(doc, 'fill', COR.white)
      if (altura > 5 && comDetalhes) {
        // brilho sutil na lateral esquerda da coluna
        doc.setGState(new doc.GState({ opacity: 0.16 }))
        doc.rect(cx - larguraColuna / 2 + 0.8, yDe(valor) + 1.6, 1.1, Math.max(altura - 3, 0), 'F')
        doc.setGState(new doc.GState({ opacity: 1 }))
      }
    } else {
      cor(doc, 'fill', COR.azulClaro)
      doc.rect(cx - larguraColuna / 2, py + ph - 0.7, larguraColuna, 0.7, 'F')
    }
    if ((comDetalhes || melhor) && valor > 0) {
      const rotuloValor = moedaCompacta(valor)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(7.6)
      const larguraValor = doc.getTextWidth(rotuloValor)
      cor(doc, 'fill', COR.white)
      doc.roundedRect(cx - larguraValor / 2 - 1.2, yDe(valor) - 6.1, larguraValor + 2.4, 4.6, 1, 1, 'F')
      texto(doc, rotuloValor, cx, yDe(valor) - 2.7, { estilo: 'bold', tamanho: 7.6, rgb: melhor ? COR.ambarEscuro : COR.navy900, align: 'center' })
    }
    if (rotuloVisivel(indice)) {
      texto(doc, mes.rotulo, cx, py + ph + 5.4, { estilo: melhor ? 'bold' : 'normal', tamanho: 7.6, rgb: melhor ? COR.ambarEscuro : COR.slate, align: 'center' })
    }
    if (comDetalhes) {
      texto(doc, plural(mes.viagens, 'viagem', 'viagens'), cx, py + ph + 10.4, { tamanho: 6.6, rgb: COR.slate, align: 'center' })
    }
  })

}

function tabelaDeVendas(doc, vendas, resumo, x, y, w, alturaLinha, { total = true } = {}) {
  const fracoes = [0.19, 0.13, 0.22, 0.22, 0.24]
  const larguras = fracoes.map((f) => w * f)
  let acumulado = 0
  const posicoes = larguras.map((largura) => {
    const inicio = acumulado
    acumulado += largura
    return inicio
  })
  const colunaX = (i) => x + posicoes[i]
  const rotulos = ['Mês', 'Viagens', 'Valor contratado', 'Ticket médio', 'Participação']

  // cabeçalho
  micro(doc, rotulos[0], colunaX(0) + 3, y + 5, { rgb: COR.slate, tamanho: 6.3, espaco: 0.9 })
  ;[1, 2, 3].forEach((i) => micro(doc, rotulos[i], colunaX(i) + larguras[i] - 3, y + 5, { rgb: COR.slate, tamanho: 6.3, espaco: 0.9, align: 'right' }))
  micro(doc, rotulos[4], colunaX(4) + 8, y + 5, { rgb: COR.slate, tamanho: 6.3, espaco: 0.9 })
  cor(doc, 'draw', COR.navy900)
  doc.setLineWidth(0.4)
  doc.line(x, y + 7, x + w, y + 7)
  let cursor = y + 7

  vendas.forEach((mes, indice) => {
    const valor = Number(mes.valor ?? 0)
    const viagens = Number(mes.viagens ?? 0)
    const melhor = resumo.vendasOriginais ? resumo.vendasOriginais[resumo.indiceMelhor] === mes : false
    if (indice % 2 === 1) {
      cor(doc, 'fill', COR.paper)
      doc.rect(x, cursor, w, alturaLinha, 'F')
    }
    const base = cursor + alturaLinha / 2 + 1.1
    if (melhor) {
      cor(doc, 'fill', COR.ambar)
      doc.circle(colunaX(0) + 3.2, base - 1, 1.1, 'F')
    }
    texto(doc, mes.rotulo, colunaX(0) + (melhor ? 6.4 : 3), base, { estilo: melhor ? 'bold' : 'normal', tamanho: 8.6, rgb: COR.ink })
    texto(doc, numero(viagens), colunaX(1) + larguras[1] - 3, base, { tamanho: 8.6, rgb: COR.ink, align: 'right' })
    texto(doc, reais(valor), colunaX(2) + larguras[2] - 3, base, { estilo: 'bold', tamanho: 8.6, rgb: COR.navy900, align: 'right' })
    texto(doc, viagens > 0 ? reais(valor / viagens) : '\u2014', colunaX(3) + larguras[3] - 3, base, { tamanho: 8.6, rgb: COR.slate, align: 'right' })

    const participacaoMes = resumo.total > 0 ? (valor / resumo.total) * 100 : 0
    const larguraBarra = larguras[4] - 8 - 22
    barraArredondada(doc, colunaX(4) + 8, base - 2.6, larguraBarra, 2.6, COR.trilho)
    if (valor > 0 && resumo.maximo > 0) {
      barraArredondada(doc, colunaX(4) + 8, base - 2.6, Math.max(2.6, larguraBarra * (valor / resumo.maximo)), 2.6, melhor ? COR.ambar : COR.blue600)
    }
    texto(doc, formatPercent(participacaoMes), colunaX(4) + larguras[4] - 3, base, { tamanho: 8, rgb: COR.slate, align: 'right' })
    cursor += alturaLinha
  })

  if (total) {
    const alturaTotal = alturaLinha + 1
    cor(doc, 'fill', COR.blue100)
    doc.roundedRect(x, cursor + 0.8, w, alturaTotal, 1, 1, 'F')
    const base = cursor + 0.8 + alturaTotal / 2 + 1.2
    texto(doc, 'Total do período', colunaX(0) + 3, base, { estilo: 'bold', tamanho: 8.6, rgb: COR.navy900 })
    texto(doc, numero(resumo.viagens), colunaX(1) + larguras[1] - 3, base, { estilo: 'bold', tamanho: 8.6, rgb: COR.navy900, align: 'right' })
    texto(doc, reais(resumo.total), colunaX(2) + larguras[2] - 3, base, { estilo: 'bold', tamanho: 8.6, rgb: COR.navy900, align: 'right' })
    texto(doc, resumo.viagens > 0 ? reais(resumo.total / resumo.viagens) : '\u2014', colunaX(3) + larguras[3] - 3, base, { estilo: 'bold', tamanho: 8.6, rgb: COR.navy900, align: 'right' })
    texto(doc, formatPercent(resumo.total > 0 ? 100 : 0), colunaX(4) + larguras[4] - 3, base, { estilo: 'bold', tamanho: 8, rgb: COR.navy900, align: 'right' })
  }
}

/* ---------------------------------------------------------------------------------------------
 * Página final: glossário e limitações
 * ------------------------------------------------------------------------------------------- */

function medirGlossario(doc, w) {
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.3)
  const itens = GLOSSARIO.map(([termo, definicao]) => ({ termo, linhas: linhasQuebradas(doc, definicao, w - 19.5) }))
  const alturas = itens.map((item) => 5.6 + item.linhas.length * 4 + 4.4)
  return { itens, alturas, altura: 22 + alturas.reduce((soma, v) => soma + v, 0) - 2 }
}

function cartaoGlossario(doc, x, y, w, alturaMinima = 0) {
  const { itens, alturas, altura: alturaConteudo } = medirGlossario(doc, w)
  const altura = Math.max(alturaConteudo, alturaMinima)
  cartao(doc, x, y, w, altura)
  texto(doc, 'Glossário dos indicadores', x + 8, y + 12, { fonte: 'times', estilo: 'bold', tamanho: 14, rgb: COR.navy900 })
  let cursor = y + 24
  itens.forEach((item, indice) => {
    cor(doc, 'fill', COR.ambar)
    doc.rect(x + 8, cursor - 3.1, 1.1, 3.6, 'F')
    texto(doc, item.termo, x + 11.5, cursor, { fonte: 'times', estilo: 'bold', tamanho: 10.5, rgb: COR.navy900 })
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.3)
    cor(doc, 'text', COR.slate)
    item.linhas.forEach((linha, i) => doc.text(linha, x + 11.5, cursor + 4.6 + i * 4))
    cursor += alturas[indice]
    if (indice < itens.length - 1) {
      cor(doc, 'draw', COR.line)
      doc.setLineWidth(0.18)
      doc.line(x + 8, cursor - 6.4, x + w - 8, cursor - 6.4)
    }
  })
  return altura
}

function medirLimitacoes(doc, notas, w) {
  const larguraTexto = w - 8 - 17 - 8
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.8)
  return notas.map((nota) => {
    const linhas = linhasQuebradas(doc, nota, larguraTexto)
    return { linhas, altura: Math.max(12, linhas.length * 4.3 + 6.4) }
  })
}

/** Desenha as limitações em cartão(ões); devolve o y do fim do último cartão. */
function limitacoesEmCartoes(doc, notas, x, yInicial, w, novaPaginaFn, alturaMinima = 0) {
  const itens = medirLimitacoes(doc, notas, w)

  let indice = 0
  let y = yInicial
  let primeira = true
  let fimDoCartao = yInicial
  while (indice < itens.length) {
    const cabecalho = primeira ? 20 : 8
    const disponivel = LIMITE_Y - y - cabecalho - 4
    let soma = 0
    let fim = indice
    while (fim < itens.length && soma + itens[fim].altura <= disponivel) {
      soma += itens[fim].altura
      fim += 1
    }
    if (fim === indice) fim = indice + 1
    const alturaConteudo = cabecalho + itens.slice(indice, fim).reduce((s, item) => s + item.altura, 0) + 4
    const altura = primeira && fim >= itens.length ? Math.max(alturaConteudo, alturaMinima) : alturaConteudo
    fimDoCartao = y + altura
    cartao(doc, x, y, w, altura)
    if (primeira) {
      texto(doc, 'Origem dos dados e limitações', x + 8, y + 12, { fonte: 'times', estilo: 'bold', tamanho: 14, rgb: COR.navy900 })
    }
    let cursor = y + cabecalho
    for (let i = indice; i < fim; i += 1) {
      const item = itens[i]
      texto(doc, String(i + 1).padStart(2, '0'), x + 8, cursor + 4.4, { fonte: 'times', estilo: 'bold', tamanho: 15, rgb: COR.ambar })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.8)
      cor(doc, 'text', COR.ink)
      item.linhas.forEach((linha, l) => doc.text(linha, x + 8 + 17, cursor + 3.4 + l * 4.3))
      cursor += item.altura
      if (i < fim - 1) {
        cor(doc, 'draw', COR.line)
        doc.setLineWidth(0.18)
        doc.line(x + 8, cursor - 1.6, x + w - 8, cursor - 1.6)
      }
    }
    indice = fim
    primeira = false
    if (indice < itens.length) y = novaPaginaFn()
  }
  return fimDoCartao
}

/** Faixa final com os parâmetros da consulta: dá rastreabilidade e ecoa a capa. */
function faixaDeParametros(doc, origem, y) {
  const altura = 14
  cor(doc, 'fill', COR.navy900)
  doc.roundedRect(MARGEM, y, CONTEUDO, altura, 2.2, 2.2, 'F')
  aneis(doc, LARGURA - MARGEM - 4, y + 7, [8, 14, 20, 26, 32, 38], COR.anel, [MARGEM, y, CONTEUDO, altura, 2.2])
  cor(doc, 'fill', COR.ambar)
  doc.rect(MARGEM + 6, y + 3.4, 1, 7.2, 'F')
  micro(doc, 'Parâmetros da consulta', MARGEM + 11, y + 5.6, { rgb: COR.sobreNavy, tamanho: 6, espaco: 1.1 })
  texto(doc, descreverFiltros(origem), MARGEM + 11, y + 10.2, { tamanho: 8.2, rgb: COR.white, max: CONTEUDO * 0.7 })
  micro(doc, 'Gerado em', LARGURA - MARGEM - 8, y + 5.6, { rgb: COR.sobreNavy, tamanho: 6, espaco: 1.1, align: 'right' })
  texto(doc, formatDateTime(origem.geradoEm), LARGURA - MARGEM - 8, y + 10.2, { estilo: 'bold', tamanho: 8.2, rgb: COR.white, align: 'right' })
}

/* ---------------------------------------------------------------------------------------------
 * Montagem
 * ------------------------------------------------------------------------------------------- */

export async function montarRelatorioPdf(relatorio) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' })
  doc.setProperties({
    title: 'Relatório gerencial - C3T Viagens',
    subject: 'Indicadores de demanda, vendas e perfil dos clientes',
    author: 'C3T Viagens',
    creator: 'C3T Viagens',
  })

  const { origemDados: origem, perfilClientes: perfil } = relatorio
  const periodo = textoPeriodo(origem)
  const vendas = relatorio.vendasPorMes ?? []
  const resumoVendas = { ...resumoDeVendas(vendas), vendasOriginais: vendas }

  const paginaInterna = (secao) => {
    doc.addPage()
    fundoPagina(doc)
    cabecalhoInterno(doc, secao, periodo)
  }

  // 1. capa e resumo
  fundoPagina(doc)
  painelDaCapa(doc, origem)
  resumoDaCapa(doc, relatorio, resumoVendas, origem.geradoEm)

  // 2. demanda e clientes
  paginaInterna('Demanda e clientes')
  tituloDePagina(doc, 'Quem procura e quem compra', 'Demanda e clientes', 'A demanda conta solicitações; o perfil considera só clientes com compra no período, sem dados pessoais.')
  const alturaCartoes = LIMITE_Y - TOPO_CONTEUDO - 2
  const larguraMeia = (CONTEUDO - 8) / 2
  cartaoDemanda(doc, relatorio, MARGEM, TOPO_CONTEUDO, larguraMeia, alturaCartoes)
  cartaoPerfil(doc, { ...relatorio, perfilClientes: perfil }, MARGEM + larguraMeia + 8, TOPO_CONTEUDO, larguraMeia, alturaCartoes)

  // 3. vendas por mês
  paginaInterna('Vendas por mês')
  tituloDePagina(doc, 'Desempenho comercial', 'Vendas por mês', 'Viagens contratadas no mês de cadastro; valor contratado, não valor recebido.')
  estatisticasDeVendas(doc, resumoVendas, LARGURA - MARGEM - 3 * 40 - 2 * 4, 22, vendas.length)
  const tabelaNaMesmaPagina = vendas.length <= MAX_MESES_NA_PAGINA_DO_GRAFICO
  const alturaGrafico = tabelaNaMesmaPagina ? 74 : LIMITE_Y - TOPO_CONTEUDO - 2
  graficoDeVendas(doc, vendas, resumoVendas, MARGEM, TOPO_CONTEUDO, CONTEUDO, alturaGrafico)

  if (vendas.length > 0 && tabelaNaMesmaPagina) {
    const yTabela = TOPO_CONTEUDO + alturaGrafico + 6
    const alturaLinha = 6
    const alturaCartaoTabela = 4 + 7 + vendas.length * alturaLinha + alturaLinha + 1 + 5
    cartao(doc, MARGEM, yTabela, CONTEUDO, alturaCartaoTabela)
    tabelaDeVendas(doc, vendas, resumoVendas, MARGEM + 8, yTabela + 4, CONTEUDO - 16, alturaLinha)
  } else if (vendas.length > 0) {
    const alturaLinha = 7
    let indice = 0
    let totalDesenhado = false
    paginaInterna('Vendas por mês')
    tituloDePagina(doc, 'Desempenho comercial', 'Vendas mês a mês', 'Detalhamento do período, com ticket médio e participação de cada mês no total.')
    let y = TOPO_CONTEUDO
    while (!totalDesenhado) {
      const capacidade = Math.max(1, Math.floor((LIMITE_Y - (y + 4 + 7 + 6)) / alturaLinha))
      const restantes = vendas.length - indice
      const cabeComTotal = restantes + 1 <= capacidade
      const quantidade = cabeComTotal ? restantes : Math.min(capacidade, restantes)
      const trecho = vendas.slice(indice, indice + quantidade)
      const alturaCartaoTabela = 4 + 7 + quantidade * alturaLinha + (cabeComTotal ? alturaLinha + 1 : 0) + 6
      cartao(doc, MARGEM, y, CONTEUDO, alturaCartaoTabela)
      tabelaDeVendas(doc, trecho, resumoVendas, MARGEM + 8, y + 4, CONTEUDO - 16, alturaLinha, { total: cabeComTotal })
      indice += quantidade
      totalDesenhado = cabeComTotal
      if (!totalDesenhado) {
        paginaInterna('Vendas por mês')
        tituloDePagina(doc, 'Desempenho comercial', 'Vendas mês a mês', 'Continuação do detalhamento do período.')
        y = TOPO_CONTEUDO
      }
    }
  }

  // 4. leitura e metodologia
  paginaInterna('Leitura e metodologia')
  tituloDePagina(doc, 'Como interpretar os números', 'Leitura e metodologia', 'Definições dos indicadores e limitações que valem para todos os números deste relatório.')
  const larguraGlossario = 118
  const xNotas = MARGEM + larguraGlossario + 8
  const larguraNotas = LARGURA - MARGEM - xNotas
  const notas = (origem.limitacoes ?? []).length ? origem.limitacoes : ['Nenhuma limitação informada pelo sistema para este período.']
  const alturaNotas = 24 + medirLimitacoes(doc, notas, larguraNotas).reduce((soma, item) => soma + item.altura, 0)
  const alturaComum = Math.max(medirGlossario(doc, larguraGlossario).altura, alturaNotas)
  cartaoGlossario(doc, MARGEM, TOPO_CONTEUDO, larguraGlossario, alturaComum)
  const fimNotas = limitacoesEmCartoes(
    doc,
    notas,
    xNotas,
    TOPO_CONTEUDO,
    larguraNotas,
    () => {
      paginaInterna('Leitura e metodologia')
      tituloDePagina(doc, 'Como interpretar os números', 'Limitações dos dados', 'Continuação.')
      return TOPO_CONTEUDO
    },
    alturaComum,
  )
  const yFaixa = LIMITE_Y - 14
  if (Math.max(fimNotas, TOPO_CONTEUDO + alturaComum) + 5 <= yFaixa) faixaDeParametros(doc, origem, yFaixa)

  // rodapés numerados
  const total = doc.getNumberOfPages()
  for (let pagina = 1; pagina <= total; pagina += 1) {
    doc.setPage(pagina)
    if (pagina === 1) rodape(doc, pagina, total, PAINEL_CAPA + 16, LARGURA - MARGEM)
    else rodape(doc, pagina, total)
  }

  return doc
}

export async function baixarRelatorioPdf(relatorio) {
  const doc = await montarRelatorioPdf(relatorio)
  doc.save(nomeArquivoRelatorio(relatorio.origemDados, 'pdf'))
}