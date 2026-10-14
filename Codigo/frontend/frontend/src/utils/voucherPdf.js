import { formatCurrencyCents, formatDate, formatDateTime } from './format'
import { MODAL_LABEL } from './viagem'

/**
 * Geração do PDF do voucher (UC06), 100% no navegador, a partir dos dados que a API já devolve
 * (voucher + viagem) e do nome do cliente da sessão.
 *
 * Segue a paleta de src/styles/tokens.css. Mantém as mesmas regras do voucher HTML do backend:
 * só dados estáticos da reserva, sem status de voo (RNF1), sem fornecedor (dado interno da
 * agência) e sem CPF.
 *
 * O jsPDF é carregado sob demanda (import dinâmico), para não pesar o bundle inicial.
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
}

// A4 retrato, em milímetros.
const LARGURA = 210
const ALTURA = 297
const MARGEM = 18

/** Os separadores do Intl usam espaço não separável; troca por espaço comum para o PDF. */
function limpar(texto) {
  return String(texto ?? '').replace(/[  ]/g, ' ')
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

/** Texto de um campo (rótulo pequeno em maiúsculas + valor), com quebra de linha. */
function campo(doc, { x, y, largura, rotulo, valor, destaque = false }) {
  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setCharSpace(0.6)
  doc.text(rotulo.toUpperCase(), x, y)
  doc.setCharSpace(0)

  cor(doc, 'text', destaque ? COR.blue700 : COR.navy900)
  doc.setFont(destaque ? 'times' : 'helvetica', destaque ? 'bold' : 'bold')
  doc.setFontSize(destaque ? 17 : 11.5)
  const linhas = doc.splitTextToSize(limpar(valor), largura).slice(0, 2)
  doc.text(linhas, x, y + 6.5)
  return y + 6.5 + (linhas.length - 1) * 5.2
}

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

  doc.setProperties({
    title: `Voucher ${voucher.codigo}`,
    subject: `Voucher de viagem para ${viagem.destino}`,
    author: 'C3T Viagens',
    creator: 'C3T Viagens',
  })

  // ---- Fundo da página ----
  cor(doc, 'fill', COR.paper)
  doc.rect(0, 0, LARGURA, ALTURA, 'F')

  // ---- Cabeçalho navy ----
  const alturaCabecalho = 62
  cor(doc, 'fill', COR.navy900)
  doc.rect(0, 0, LARGURA, alturaCabecalho, 'F')
  // Faixa mais escura na base do cabeçalho + filete azul de acento.
  cor(doc, 'fill', COR.navy950)
  doc.rect(0, alturaCabecalho - 9, LARGURA, 9, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(0, alturaCabecalho, LARGURA, 1.6, 'F')

  // Marca
  cor(doc, 'text', COR.white)
  doc.setFont('times', 'bold')
  doc.setFontSize(26)
  doc.text('C3T', MARGEM, 27)
  const larguraMarca = doc.getTextWidth('C3T')
  doc.setFont('times', 'normal')
  doc.text('Viagens', MARGEM + larguraMarca + 2.5, 27)

  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setCharSpace(1.4)
  doc.text('VOUCHER DE VIAGEM', MARGEM, 36)
  doc.setCharSpace(0)

  // Código do voucher, à direita
  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setCharSpace(1)
  doc.text('CÓDIGO', LARGURA - MARGEM, 20, { align: 'right' })
  doc.setCharSpace(0)
  cor(doc, 'text', COR.white)
  doc.setFont('courier', 'bold')
  doc.setFontSize(17)
  doc.text(limpar(voucher.codigo), LARGURA - MARGEM, 28.5, { align: 'right' })

  // Texto da faixa escura
  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text('Apresente este documento no embarque e nos serviços contratados.', MARGEM, alturaCabecalho - 3.2)

  // ---- Cartão branco principal ----
  const cartaoX = MARGEM
  const cartaoY = alturaCabecalho + 14
  const cartaoL = LARGURA - MARGEM * 2
  const cartaoA = 150

  // Sombra suave (duas camadas bem leves) e cartão
  cor(doc, 'fill', [232, 234, 236])
  doc.roundedRect(cartaoX + 0.6, cartaoY + 1.2, cartaoL, cartaoA, 2, 2, 'F')
  cor(doc, 'fill', COR.white)
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.3)
  doc.roundedRect(cartaoX, cartaoY, cartaoL, cartaoA, 2, 2, 'FD')

  const px = cartaoX + 12
  const largInterna = cartaoL - 24

  // Destino
  cor(doc, 'text', COR.blue700)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setCharSpace(1.2)
  doc.text('DESTINO', px, cartaoY + 14)
  doc.setCharSpace(0)

  cor(doc, 'text', COR.navy900)
  doc.setFont('times', 'bold')
  let tamanho = 32
  doc.setFontSize(tamanho)
  const destino = limpar(viagem.destino)
  while (tamanho > 18 && doc.getTextWidth(destino) > largInterna) {
    tamanho -= 2
    doc.setFontSize(tamanho)
  }
  const linhasDestino = doc.splitTextToSize(destino, largInterna).slice(0, 2)
  doc.text(linhasDestino, px, cartaoY + 27)
  const fimDestino = cartaoY + 27 + (linhasDestino.length - 1) * (tamanho * 0.42)

  // Painel de datas (azul claro): Ida | Volta
  const painelY = fimDestino + 9
  const painelA = 30
  cor(doc, 'fill', COR.blue100)
  doc.roundedRect(px, painelY, largInterna, painelA, 1.5, 1.5, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(px, painelY + 3, 1.2, painelA - 6, 'F')

  const metade = largInterna / 2
  campo(doc, {
    x: px + 9,
    y: painelY + 10,
    largura: metade - 12,
    rotulo: 'Ida',
    valor: formatDate(viagem.dataIda),
    destaque: true,
  })
  cor(doc, 'draw', [196, 210, 222])
  doc.setLineWidth(0.3)
  doc.line(px + metade, painelY + 6, px + metade, painelY + painelA - 6)
  campo(doc, {
    x: px + metade + 9,
    y: painelY + 10,
    largura: metade - 12,
    rotulo: 'Volta',
    valor: viagem.dataVolta ? formatDate(viagem.dataVolta) : 'Somente ida',
    destaque: true,
  })

  // Divisor
  let y = painelY + painelA + 12
  cor(doc, 'draw', COR.line)
  doc.line(px, y - 5, px + largInterna, y - 5)

  // Grade de detalhes 2 x 2
  const colunaB = px + metade
  const linha1 = y + 3
  campo(doc, {
    x: px,
    y: linha1,
    largura: metade - 8,
    rotulo: 'Passageiro',
    valor: passageiro || '—',
  })
  campo(doc, {
    x: colunaB,
    y: linha1,
    largura: metade - 2,
    rotulo: 'Modal de transporte',
    valor: MODAL_LABEL[viagem.modalTransporte] ?? viagem.modalTransporte ?? '—',
  })

  const linha2 = linha1 + 22
  campo(doc, {
    x: px,
    y: linha2,
    largura: metade - 8,
    rotulo: 'Companhia',
    valor: viagem.companhia || '—',
  })
  campo(doc, {
    x: colunaB,
    y: linha2,
    largura: metade - 2,
    rotulo: 'Valor da reserva',
    valor: viagem.valor == null ? '—' : formatCurrencyCents(viagem.valor),
  })

  // Rodapé do cartão: emissão
  const rodapeY = cartaoY + cartaoA - 14
  cor(doc, 'draw', COR.line)
  doc.setLineDashPattern([1.2, 1.2], 0)
  doc.line(px, rodapeY - 5, px + largInterna, rodapeY - 5)
  doc.setLineDashPattern([], 0)

  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(`Emitido em ${limpar(formatDateTime(voucher.geradoEm))}`, px, rodapeY + 2)
  doc.setFont('helvetica', 'bold')
  cor(doc, 'text', COR.blue700)
  doc.text('Reserva confirmada', px + largInterna, rodapeY + 2, { align: 'right' })

  // ---- Observações ----
  const obsY = cartaoY + cartaoA + 12
  cor(doc, 'text', COR.navy900)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setCharSpace(1)
  doc.text('INFORMAÇÕES IMPORTANTES', cartaoX, obsY)
  doc.setCharSpace(0)

  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const observacoes = [
    'Leve um documento oficial com foto, compatível com o nome do passageiro.',
    'Confira os horários e as regras de embarque diretamente com a companhia.',
    'Em caso de dúvida, fale com a C3T Viagens pelos canais de atendimento da agência.',
  ]
  let oy = obsY + 6.5
  observacoes.forEach((texto) => {
    cor(doc, 'fill', COR.blue600)
    doc.circle(cartaoX + 1, oy - 1, 0.7, 'F')
    const linhas = doc.splitTextToSize(texto, cartaoL - 6)
    doc.text(linhas, cartaoX + 5, oy)
    oy += linhas.length * 4.6 + 1.6
  })

  // ---- Rodapé da página ----
  cor(doc, 'fill', COR.navy900)
  doc.rect(0, ALTURA - 14, LARGURA, 14, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(0, ALTURA - 14, LARGURA, 0.8, 'F')
  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('C3T Viagens', MARGEM, ALTURA - 5.6)
  doc.text(`Voucher ${limpar(voucher.codigo)}`, LARGURA - MARGEM, ALTURA - 5.6, { align: 'right' })

  return doc
}

/** Gera o PDF e dispara o download no navegador. */
export async function baixarVoucherPdf(dados) {
  const doc = await montarPdf(dados)
  doc.save(nomeDoArquivo(dados.voucher.codigo))
}