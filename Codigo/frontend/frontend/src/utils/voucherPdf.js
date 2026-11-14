import { formatCurrencyCents, formatDate, formatDateTime } from './format'
import { MODAL_LABEL } from './viagem'

/**
 * Geração do PDF do voucher (UC06), 100% no navegador, a partir dos dados que a API já devolve
 * (voucher + viagem) e do nome do cliente da sessão.
 *
 * Direção visual: documento editorial de viagem, no formato de passagem.
 *  - o destino é a imagem principal, em tipografia serifada grande;
 *  - as datas viram uma rota (arco tracejado com avião) com a duração da viagem;
 *  - o passageiro e os dados da reserva ficam no corpo azul-marinho do "bilhete";
 *  - o canhoto traz o código do voucher em Code 128 (legível por leitor de código de barras)
 *    e o carimbo de reserva confirmada;
 *  - as orientações viram três notas numeradas, sem lista com marcadores.
 *
 * Segue a paleta de src/styles/tokens.css. Mantém as mesmas regras do voucher HTML do backend:
 * só dados estáticos da reserva, sem status de voo (RNF1), sem fornecedor (dado interno da
 * agência) e sem CPF.
 *
 * O jsPDF é carregado sob demanda (import dinâmico), para não pesar o bundle inicial.
 * Só caracteres do WinAnsi (fontes padrão do PDF): por isso as setas e o avião são desenhados.
 */

// Paleta (espelha tokens.css), em RGB.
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
  // tons derivados da paleta (misturas), para filetes e anéis sobre o azul-marinho
  sobreNavy: [157, 190, 214],
  anel: [22, 54, 92],
  divisoriaNavy: [36, 72, 110],
  sombra: [226, 229, 232],
}

// A4 retrato, em milímetros.
const LARGURA = 210
const ALTURA = 297
const MARGEM = 16
const PT = 0.3528 // 1 pt em mm

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** Os separadores do Intl usam espaço não separável; troca por espaço comum para o PDF. */
function limpar(texto) {
  return String(texto ?? '').replace(/[  ]/g, ' ')
}

/** Nome de arquivo seguro: "voucher-C3T-2026-0001.pdf". */
function nomeDoArquivo(codigo) {
  const seguro = String(codigo ?? 'voucher').replace(/[^A-Za-z0-9_-]/g, '')
  return `voucher-${seguro || 'viagem'}.pdf`
}

function cor(doc, tipo, rgb) {
  if (tipo === 'fill') doc.setFillColor(...rgb)
  else if (tipo === 'draw') doc.setDrawColor(...rgb)
  else doc.setTextColor(...rgb)
}

/* ---------------------------------------------------------------------------------------------
 * Datas
 * ------------------------------------------------------------------------------------------- */

function partesData(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''))
  return m ? { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) } : null
}

/** Número de noites entre ida e volta (null se alguma data for inválida). */
function noitesEntre(ida, volta) {
  const a = partesData(ida)
  const b = partesData(volta)
  if (!a || !b) return null
  const dias = Math.round((Date.UTC(b.ano, b.mes - 1, b.dia) - Date.UTC(a.ano, a.mes - 1, a.dia)) / 86400000)
  return dias >= 0 ? dias : null
}

function textoNoites(noites) {
  if (noites === null) return ''
  if (noites === 0) return 'Bate-volta'
  return noites === 1 ? '1 noite' : `${noites} noites`
}

/* ---------------------------------------------------------------------------------------------
 * Tipografia
 * ------------------------------------------------------------------------------------------- */

/** Rótulo pequeno em caixa-alta com espaçamento entre letras. */
function micro(doc, texto, x, y, { rgb = COR.slate, tamanho = 7, espaco = 0.9, align = 'left', angle = 0 } = {}) {
  cor(doc, 'text', rgb)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(tamanho)
  const t = texto.toUpperCase()
  // mede com o espaçamento zerado (conforme a versão, o jsPDF já o embute na medida) e soma à mão
  doc.setCharSpace(0)
  let px = x
  if (align !== 'left') {
    const largura = doc.getTextWidth(t) + espaco * (t.length - 1)
    px = align === 'right' ? x - largura : x - largura / 2
  }
  doc.setCharSpace(espaco)
  doc.text(t, px, y, angle ? { angle } : undefined)
  doc.setCharSpace(0)
}

function larguraTexto(doc, texto) {
  return doc.getTextWidth(texto)
}

/** Texto girado e centrado em (cx, cy) + deslocamento perpendicular `desloc` (mm). */
function textoGirado(doc, texto, cx, cy, graus, desloc = 0, espaco = 0) {
  const rad = (graus * Math.PI) / 180
  const dx = Math.cos(rad)
  const dy = -Math.sin(rad)
  const nx = Math.sin(rad)
  const ny = Math.cos(rad)
  const largura = doc.getTextWidth(texto) + espaco * (texto.length - 1)
  const x = cx + nx * desloc - (largura / 2) * dx
  const y = cy + ny * desloc - (largura / 2) * dy
  doc.setCharSpace(espaco)
  doc.text(texto, x, y, { angle: graus })
  doc.setCharSpace(0)
}

/** Ajusta o corpo da fonte até o texto caber em `larguraMax` (sem passar de `max`/`min`). */
function ajustarTamanho(doc, texto, larguraMax, max, min) {
  let tamanho = max
  doc.setFontSize(tamanho)
  while (tamanho > min && doc.getTextWidth(texto) > larguraMax) {
    tamanho -= 1
    doc.setFontSize(tamanho)
  }
  return tamanho
}

/** Data "grande": dia em serifa + mês/ano em caixa-alta pequena. `alinhar` = 'left' | 'right'. */
function dataGrande(doc, iso, x, y, alinhar = 'left', rgb = COR.navy900) {
  const p = partesData(iso)
  const dia = p ? String(p.dia).padStart(2, '0') : '—'
  const resto = p ? `${MESES[p.mes - 1]} ${p.ano}`.toUpperCase() : ''

  doc.setFont('times', 'bold')
  doc.setFontSize(30)
  const larguraDia = doc.getTextWidth(dia)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setCharSpace(0)
  const larguraResto = resto ? doc.getTextWidth(resto) + 0.9 * (resto.length - 1) : 0

  const total = larguraDia + (resto ? 2.6 + larguraResto : 0)
  const inicio = alinhar === 'right' ? x - total : x

  cor(doc, 'text', rgb)
  doc.setFont('times', 'bold')
  doc.setFontSize(30)
  doc.text(dia, inicio, y)
  if (resto) micro(doc, resto, inicio + larguraDia + 2.6, y, { rgb: COR.blue700, tamanho: 7.5, espaco: 0.9 })
}

/* ---------------------------------------------------------------------------------------------
 * Desenho: avião, rota, código de barras
 * ------------------------------------------------------------------------------------------- */

// Silhueta de avião vista de cima, nariz para cima (metade direita; a esquerda é o espelho).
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

/** Desenha o avião em (cx, cy), com o nariz apontando na direção do ângulo `rad` (rad, eixo x → y para baixo). */
function aviao(doc, cx, cy, rad, escala, rgb) {
  const direita = AVIAO
  const esquerda = AVIAO.slice(1, -1)
    .map(([x, y]) => [-x, y])
    .reverse()
  const pontos = [...direita, ...esquerda]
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

// Code 128: padrões (largura de barra/espaço alternadas) dos valores 0 a 106. Conferido com a tabela
// padrão da simbologia (cada padrão soma 11 módulos; o de parada, 13).
const CODE128 =
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(
    ' ',
  )

/** Padrão de barras do Code 128 (conjunto B) para `texto`; devolve a string de larguras em módulos. */
function codificarCode128(texto) {
  // conjunto B cobre ASCII 32-127; qualquer outro caractere vira hífen
  const ascii = [...String(texto)].map((c) => (c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126 ? c : '-'))
  const valores = [104] // Start B
  let soma = 104
  ascii.forEach((c, i) => {
    const v = c.charCodeAt(0) - 32
    valores.push(v)
    soma += v * (i + 1)
  })
  valores.push(soma % 103) // dígito verificador
  valores.push(106) // Stop
  return valores.map((v) => CODE128[v]).join('')
}

/** Desenha o código de barras com `x` à esquerda; devolve a largura total desenhada (mm). */
function codigoDeBarras(doc, texto, x, y, altura, larguraMax, rgb) {
  const padrao = codificarCode128(texto)
  const modulos = [...padrao].reduce((s, d) => s + Number(d), 0)
  const modulo = Math.min(0.42, larguraMax / modulos)
  cor(doc, 'fill', rgb)
  let cursor = x
  ;[...padrao].forEach((d, i) => {
    const largura = Number(d) * modulo
    if (i % 2 === 0) doc.rect(cursor, y, largura, altura, 'F')
    cursor += largura
  })
  return modulos * modulo
}

/* ---------------------------------------------------------------------------------------------
 * Montagem
 * ------------------------------------------------------------------------------------------- */

/**
 * Desenha o voucher e devolve a instância do jsPDF.
 *
 * @param {object} dados
 * @param {object} dados.voucher  VoucherResponseDTO: { codigo, geradoEm, ... }
 * @param {object} dados.viagem   ViagemResponseDTO: { destino, dataIda, dataVolta, modalTransporte, companhia, valor }
 * @param {string} dados.passageiro Nome do cliente.
 */
async function montarPdf({ voucher, viagem, passageiro }) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  const codigo = limpar(voucher.codigo)
  const largConteudo = LARGURA - MARGEM * 2

  doc.setProperties({
    title: `Voucher ${voucher.codigo}`,
    subject: `Voucher de viagem para ${viagem.destino}`,
    author: 'C3T Viagens',
    creator: 'C3T Viagens',
  })

  // ---- Fundo ----
  cor(doc, 'fill', COR.paper)
  doc.rect(0, 0, LARGURA, ALTURA, 'F')

  // Legenda vertical na margem esquerda (detalhe de edição impressa)
  micro(doc, `C3T Viagens  ·  Voucher ${codigo}`, 8.6, 214, {
    rgb: [168, 176, 186],
    tamanho: 6.2,
    espaco: 1.2,
    angle: 90,
  })

  // ---- Cabeçalho (masthead) ----
  cor(doc, 'text', COR.navy900)
  doc.setFont('times', 'bold')
  doc.setFontSize(22)
  doc.text('C3T', MARGEM, 20)
  const larguraMarca = larguraTexto(doc, 'C3T')
  doc.setFont('times', 'italic')
  doc.text('Viagens', MARGEM + larguraMarca + 2, 20)

  micro(doc, 'Voucher de viagem', LARGURA / 2 + 8, 19.4, { rgb: COR.blue700, tamanho: 7.5, espaco: 1.6, align: 'center' })

  cor(doc, 'text', COR.navy900)
  doc.setFont('courier', 'bold')
  doc.setFontSize(11)
  doc.text(codigo, LARGURA - MARGEM, 19.4, { align: 'right' })

  // Filete duplo
  cor(doc, 'fill', COR.navy900)
  doc.rect(MARGEM, 24, largConteudo, 0.9, 'F')
  doc.setLineWidth(0.2)
  cor(doc, 'draw', COR.navy900)
  doc.line(MARGEM, 26, LARGURA - MARGEM, 26)

  // ---- Destino ----
  micro(doc, 'Destino', MARGEM, 35, { rgb: COR.blue700, tamanho: 7.5, espaco: 1.6 })
  cor(doc, 'text', COR.slate)
  doc.setFont('times', 'italic')
  doc.setFontSize(9)
  doc.text('Apresente este documento no embarque e nos serviços contratados.', LARGURA - MARGEM, 35, {
    align: 'right',
  })

  // anéis finos atrás do destino: eco do guilhochê do bilhete
  cor(doc, 'draw', [222, 230, 237])
  doc.setLineWidth(0.25)
  for (let r = 6; r <= 26; r += 4) doc.circle(LARGURA - MARGEM - 24, 66, r, 'S')

  const destino = limpar(viagem.destino)
  cor(doc, 'text', COR.navy900)
  doc.setFont('times', 'bold')
  let tamanho = ajustarTamanho(doc, destino, largConteudo, 78, 46)
  let linhasDestino = [destino]
  if (doc.getTextWidth(destino) > largConteudo) {
    // nomes muito longos: duas linhas, no maior corpo em que caibam
    tamanho = 52
    doc.setFontSize(tamanho)
    while (tamanho > 26 && doc.splitTextToSize(destino, largConteudo).length > 2) {
      tamanho -= 2
      doc.setFontSize(tamanho)
    }
    linhasDestino = doc.splitTextToSize(destino, largConteudo).slice(0, 2)
  }
  const altLinha = tamanho * PT * 0.98
  const primeiraBase = 40 + tamanho * PT * 0.72
  linhasDestino.forEach((linha, i) => doc.text(linha, MARGEM - 0.6, primeiraBase + i * altLinha))
  const fimDestino = primeiraBase + (linhasDestino.length - 1) * altLinha
  // destino em duas linhas: enxuga os espaçamentos para tudo caber em uma página
  const compacto = linhasDestino.length > 1

  // ---- Rota (datas) ----
  const x0 = MARGEM + 2
  const x1 = LARGURA - MARGEM - 2
  const base = fimDestino + (compacto ? 33 : 41)
  const altArco = 34
  const p0 = [x0, base]
  const p1 = [x0 + (x1 - x0) * 0.28, base - altArco]
  const p2 = [x0 + (x1 - x0) * 0.72, base - altArco]
  const p3 = [x1, base]
  const temVolta = Boolean(viagem.dataVolta)

  // Linha-base fina e arco tracejado
  doc.setLineWidth(0.2)
  cor(doc, 'draw', COR.line)
  doc.line(MARGEM, base + 6.5, LARGURA - MARGEM, base + 6.5)

  doc.setLineWidth(0.5)
  cor(doc, 'draw', COR.blue600)
  doc.setLineCap('round')
  doc.setLineDashPattern([0.1, 1.9], 0)
  doc.lines(
    [[p1[0] - p0[0], p1[1] - p0[1], p2[0] - p0[0], p2[1] - p0[1], p3[0] - p0[0], p3[1] - p0[1]]],
    p0[0],
    p0[1],
    [1, 1],
    'S',
  )
  doc.setLineDashPattern([], 0)
  doc.setLineCap('butt')

  // Origem: ponto cheio. Destino: anel com miolo.
  cor(doc, 'fill', COR.navy900)
  doc.circle(p0[0], p0[1], 1.7, 'F')
  cor(doc, 'fill', COR.paper)
  cor(doc, 'draw', COR.navy900)
  doc.setLineWidth(0.7)
  doc.circle(p3[0], p3[1], 2.6, 'FD')
  cor(doc, 'fill', COR.blue600)
  doc.circle(p3[0], p3[1], 1, 'F')

  // Avião a ~56% do trajeto, apontando na tangente
  const tAviao = 0.56
  const [ax, ay] = pontoBezier(p0, p1, p2, p3, tAviao)
  const [tx, ty] = tangenteBezier(p0, p1, p2, p3, tAviao)
  // halo de papel para o avião "descolar" do tracejado
  cor(doc, 'fill', COR.paper)
  doc.circle(ax, ay, 5.4, 'F')
  aviao(doc, ax, ay, Math.atan2(ty, tx), 0.78, COR.navy900)

  // Rótulos de Ida e Volta
  micro(doc, 'Ida', x0 - 2, base + 13, { rgb: COR.slate, tamanho: 7, espaco: 1.4 })
  dataGrande(doc, viagem.dataIda, x0 - 2, base + 24, 'left')

  micro(doc, 'Volta', x1 + 2, base + 13, { rgb: COR.slate, tamanho: 7, espaco: 1.4, align: 'right' })
  if (temVolta) {
    dataGrande(doc, viagem.dataVolta, x1 + 2, base + 24, 'right')
  } else {
    cor(doc, 'text', COR.navy900)
    doc.setFont('times', 'italic')
    doc.setFontSize(20)
    doc.text('Somente ida', x1 + 2, base + 24, { align: 'right' })
  }

  // Duração, centralizada entre as duas datas
  const noites = temVolta ? textoNoites(noitesEntre(viagem.dataIda, viagem.dataVolta)) : ''
  if (noites) {
    doc.setFont('times', 'italic')
    doc.setFontSize(14)
    const l = doc.getTextWidth(noites)
    const cx = LARGURA / 2
    cor(doc, 'text', COR.blue700)
    doc.text(noites, cx, base + 22.5, { align: 'center' })
    cor(doc, 'draw', COR.blue600)
    doc.setLineWidth(0.25)
    doc.line(cx - l / 2 - 15, base + 21.4, cx - l / 2 - 3, base + 21.4)
    doc.line(cx + l / 2 + 3, base + 21.4, cx + l / 2 + 15, base + 21.4)
  }

  // ---- Bilhete ----
  const bx = MARGEM
  const bw = largConteudo
  const by = base + (compacto ? 31 : 34)
  const alturaCorpo = compacto ? 58 : 60
  const alturaCanhoto = compacto ? 31 : 33
  const perfuracaoY = by + alturaCorpo
  const fimBilhete = perfuracaoY + alturaCanhoto
  const raio = 3

  // sombra
  cor(doc, 'fill', COR.sombra)
  doc.roundedRect(bx + 0.8, by + 1.4, bw, alturaCorpo + alturaCanhoto, raio, raio, 'F')
  // corpo azul-marinho
  cor(doc, 'fill', COR.navy900)
  doc.roundedRect(bx, by, bw, alturaCorpo + 4, raio, raio, 'F')
  // canhoto claro (cobre o arredondado inferior do corpo)
  cor(doc, 'fill', COR.white)
  doc.roundedRect(bx, perfuracaoY, bw, alturaCanhoto, raio, raio, 'F')
  doc.rect(bx, perfuracaoY, bw, 6, 'F')

  // anéis guilhochê (decoração discreta, totalmente dentro do corpo)
  cor(doc, 'draw', COR.anel)
  doc.setLineWidth(0.25)
  const gx = bx + bw - 34
  const gy = by + 30
  for (let r = 7; r <= 27; r += 4) doc.circle(gx, gy, r, 'S')
  doc.setLineWidth(0.2)
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180
    doc.line(gx + Math.cos(rad) * 7, gy + Math.sin(rad) * 7, gx + Math.cos(rad) * 27, gy + Math.sin(rad) * 27)
  }

  const px = bx + 12
  const larguraInterna = bw - 24

  // Passageiro
  micro(doc, 'Passageiro', px, by + 13, { rgb: COR.sobreNavy, tamanho: 7, espaco: 1.4 })
  const nome = limpar(passageiro || '—')
  cor(doc, 'text', COR.white)
  doc.setFont('times', 'bold')
  const tamNome = ajustarTamanho(doc, nome, larguraInterna * 0.78, 28, 15)
  doc.setFontSize(tamNome)
  doc.text(nome, px, by + 25)

  // Dados da reserva em três colunas, separadas por filetes
  const gradeY = by + 42
  cor(doc, 'draw', COR.divisoriaNavy)
  doc.setLineWidth(0.3)
  doc.line(px, gradeY - 7, px + larguraInterna, gradeY - 7)

  const colunas = [
    {
      rotulo: 'Transporte',
      valor: MODAL_LABEL[viagem.modalTransporte] ?? viagem.modalTransporte ?? '—',
      largura: larguraInterna * 0.3,
    },
    { rotulo: 'Companhia', valor: viagem.companhia || '—', largura: larguraInterna * 0.36 },
    {
      rotulo: 'Valor da reserva',
      valor: viagem.valor == null ? '—' : formatCurrencyCents(viagem.valor),
      largura: larguraInterna * 0.34,
      serifa: true,
    },
  ]
  let cx = px
  colunas.forEach((c, i) => {
    if (i > 0) {
      cor(doc, 'draw', COR.divisoriaNavy)
      doc.line(cx - 4, gradeY - 3.5, cx - 4, gradeY + 10)
    }
    micro(doc, c.rotulo, cx, gradeY - 1, { rgb: COR.sobreNavy, tamanho: 6.6, espaco: 1.2 })
    cor(doc, 'text', c.serifa ? COR.sobreNavy : COR.white)
    doc.setFont(c.serifa ? 'times' : 'helvetica', 'bold')
    const alvo = c.largura - 8
    const t = ajustarTamanho(doc, limpar(c.valor), alvo, c.serifa ? 16 : 11.5, 7.5)
    doc.setFontSize(t)
    const linhas = doc.splitTextToSize(limpar(c.valor), alvo).slice(0, 2)
    doc.text(linhas, cx, gradeY + 6.2)
    cx += c.largura + (i === 0 ? 4 : 4)
  })

  // Picote: linha tracejada + recortes semicirculares nas laterais
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.3)
  doc.setLineDashPattern([1.3, 1.3], 0)
  doc.line(bx + 7, perfuracaoY, bx + bw - 7, perfuracaoY)
  doc.setLineDashPattern([], 0)
  cor(doc, 'fill', COR.paper)
  doc.circle(bx, perfuracaoY, 3.8, 'F')
  doc.circle(bx + bw, perfuracaoY, 3.8, 'F')

  // Canhoto: código de barras + código legível
  const barrasX = px
  const barrasY = perfuracaoY + 8
  const larguraBarras = codigoDeBarras(doc, codigo, barrasX, barrasY, 14, 78, COR.navy950)
  cor(doc, 'text', COR.navy900)
  doc.setFont('courier', 'bold')
  doc.setFontSize(8.5)
  doc.setCharSpace(1.6)
  doc.text(codigo, barrasX, barrasY + 14 + 5)
  doc.setCharSpace(0)

  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text(`Emitido em ${limpar(formatDateTime(voucher.geradoEm))}`, px + Math.max(larguraBarras, 60) + 10, barrasY + 4)

  // Carimbo: reserva confirmada
  const sx = bx + bw - 30
  const sy = perfuracaoY + alturaCanhoto / 2 + 1
  const giro = 11
  cor(doc, 'draw', COR.blue700)
  doc.setLineWidth(0.7)
  doc.circle(sx, sy, 12.5, 'S')
  doc.setLineWidth(0.25)
  doc.circle(sx, sy, 10.7, 'S')
  cor(doc, 'text', COR.blue700)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(5.4)
  textoGirado(doc, 'RESERVA', sx, sy, giro, -5.2, 1.1)
  doc.setFontSize(6.8)
  textoGirado(doc, 'CONFIRMADA', sx, sy, giro, 0.6, 0.5)
  doc.setFontSize(5.2)
  const emissao = partesData(voucher.geradoEm)
  const dataCarimbo = emissao
    ? `${String(emissao.dia).padStart(2, '0')}.${String(emissao.mes).padStart(2, '0')}.${emissao.ano}`
    : 'C3T VIAGENS'
  textoGirado(doc, dataCarimbo, sx, sy, giro, 5.1, 0.45)

  // ---- Antes de embarcar: três notas numeradas ----
  const notasY = fimBilhete + (compacto ? 10 : 12)
  micro(doc, 'Antes de embarcar', MARGEM, notasY, { rgb: COR.navy900, tamanho: 7.5, espaco: 1.6 })

  const notas = [
    'Leve um documento oficial com foto, compatível com o nome do passageiro.',
    'Confira os horários e as regras de embarque diretamente com a companhia.',
    'Em caso de dúvida, fale com a C3T Viagens pelos canais de atendimento da agência.',
  ]
  const gutter = 9
  const colunaL = (largConteudo - gutter * 2) / 3
  notas.forEach((texto, i) => {
    const nx = MARGEM + i * (colunaL + gutter)
    cor(doc, 'fill', COR.navy900)
    doc.rect(nx, notasY + 3, colunaL, 0.5, 'F')
    cor(doc, 'text', COR.blue600)
    doc.setFont('times', 'italic')
    doc.setFontSize(24)
    doc.text(String(i + 1).padStart(2, '0'), nx, notasY + 16)
    cor(doc, 'text', COR.slate)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.6)
    doc.text(doc.splitTextToSize(texto, colunaL - 2), nx, notasY + 22, { lineHeightFactor: 1.4 })
  })

  // ---- Rodapé ----
  const rodapeY = ALTURA - 12
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.25)
  doc.line(MARGEM, rodapeY - 5, LARGURA - MARGEM, rodapeY - 5)
  cor(doc, 'text', COR.navy900)
  doc.setFont('times', 'bold')
  doc.setFontSize(10)
  doc.text('C3T', MARGEM, rodapeY)
  const lm = larguraTexto(doc, 'C3T')
  doc.setFont('times', 'italic')
  doc.text('Viagens', MARGEM + lm + 1.4, rodapeY)

  micro(doc, 'Documento gerado eletronicamente', LARGURA / 2, rodapeY - 0.2, {
    rgb: COR.slate,
    tamanho: 6.4,
    espaco: 1.2,
    align: 'center',
  })

  cor(doc, 'text', COR.slate)
  doc.setFont('courier', 'bold')
  doc.setFontSize(8)
  doc.text(codigo, LARGURA - MARGEM, rodapeY, { align: 'right' })

  return doc
}

/** Gera o PDF e dispara o download no navegador. */
export async function baixarVoucherPdf(dados) {
  const doc = await montarPdf(dados)
  doc.save(nomeDoArquivo(dados.voucher.codigo))
}