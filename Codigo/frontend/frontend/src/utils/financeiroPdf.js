import {
  ROTULO_FORMA,
  ROTULO_SITUACAO,
  centavosParaReais,
  descreverFiltros,
  distribuirEmPaginas,
  nomeArquivoRelatorio,
  situacaoDe,
} from './financeiro.js'
import { formatCurrencyCents, formatDate } from './format.js'
import { hoje } from './viagem.js'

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
  negative: [179, 38, 30],
}

const LARGURA = 297
const ALTURA = 210
const MARGEM = 14
const ALTURA_LINHA = 7
const ALTURA_CABECALHO_TABELA = 8

const COLUNAS = [
  { chave: 'cliente', rotulo: 'Cliente', largura: 55, align: 'left' },
  { chave: 'destino', rotulo: 'Destino', largura: 45, align: 'left' },
  { chave: 'ida', rotulo: 'Ida', largura: 24, align: 'left' },
  { chave: 'valorViagem', rotulo: 'Valor da viagem', largura: 32, align: 'right' },
  { chave: 'valorFinal', rotulo: 'Valor final', largura: 32, align: 'right' },
  { chave: 'forma', rotulo: 'Forma', largura: 22, align: 'left' },
  { chave: 'vencimento', rotulo: 'Vencimento', largura: 25, align: 'left' },
  { chave: 'situacao', rotulo: 'Situação', largura: 34, align: 'left' },
]

function limpar(texto) {
  return String(texto ?? '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[^\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac]/g, '?')
}

function reais(centavos) {
  return limpar(formatCurrencyCents(centavosParaReais(centavos)))
}

function reaisDe(valor) {
  return limpar(formatCurrencyCents(Number(valor ?? 0)))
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

function dataHora(data) {
  return limpar(
    new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(data),
  )
}

function marca(doc, x, y, tamanho) {
  cor(doc, 'text', COR.white)
  doc.setFont('times', 'bold')
  doc.setFontSize(tamanho)
  doc.text('C3T', x, y)
  const larguraMarca = doc.getTextWidth('C3T')
  doc.setFont('times', 'normal')
  doc.text('Viagens', x + larguraMarca + 2, y)
}

function cabecalhoPrimeiraPagina(doc, geradoEm) {
  cor(doc, 'fill', COR.navy900)
  doc.rect(0, 0, LARGURA, 30, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(0, 30, LARGURA, 1.4, 'F')

  marca(doc, MARGEM, 17, 24)

  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setCharSpace(1.4)
  doc.text('RELATÓRIO FINANCEIRO', MARGEM, 25)
  doc.setCharSpace(0)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(`Gerado em ${dataHora(geradoEm)}`, LARGURA - MARGEM, 17, { align: 'right' })
  doc.text('Documento interno da agência', LARGURA - MARGEM, 23, { align: 'right' })
}

function cabecalhoDemaisPaginas(doc) {
  cor(doc, 'fill', COR.navy900)
  doc.rect(0, 0, LARGURA, 14, 'F')
  cor(doc, 'fill', COR.blue600)
  doc.rect(0, 14, LARGURA, 0.9, 'F')
  marca(doc, MARGEM, 10, 13)
  cor(doc, 'text', [157, 190, 214])
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.setCharSpace(1.2)
  doc.text('RELATÓRIO FINANCEIRO', LARGURA - MARGEM, 9.5, { align: 'right' })
  doc.setCharSpace(0)
}

function blocoResumo(doc, resumo, y) {
  const itens = [
    { rotulo: 'A receber', dado: resumo.PENDENTE, destaque: COR.blue700, nota: 'inclui vencido' },
    { rotulo: 'Recebido', dado: resumo.PAGO, destaque: COR.navy900 },
    { rotulo: 'Vencido', dado: resumo.VENCIDO, destaque: COR.negative },
    { rotulo: 'Cancelado', dado: resumo.CANCELADO, destaque: COR.slate },
    { rotulo: 'Sem lançamento', dado: resumo.SEM_LANCAMENTO, destaque: COR.slate },
  ]
  const espaco = 4
  const largura = (LARGURA - MARGEM * 2 - espaco * (itens.length - 1)) / itens.length
  itens.forEach((item, indice) => {
    const x = MARGEM + indice * (largura + espaco)
    cor(doc, 'fill', COR.paper)
    cor(doc, 'draw', COR.line)
    doc.setLineWidth(0.25)
    doc.roundedRect(x, y, largura, 20, 1.5, 1.5, 'FD')
    cor(doc, 'text', COR.slate)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setCharSpace(0.5)
    doc.text(item.rotulo.toUpperCase(), x + 4, y + 6)
    doc.setCharSpace(0)
    cor(doc, 'text', item.destaque)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12.5)
    doc.text(reais(item.dado.centavos), x + 4, y + 13.5)
    cor(doc, 'text', COR.slate)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    const quantidade = item.dado.quantidade
    const nota = item.nota ? ` · ${item.nota}` : ''
    doc.text(`${quantidade} ${quantidade === 1 ? 'lançamento' : 'lançamentos'}${nota}`, x + 4, y + 17.5)
  })
}

function cabecalhoTabela(doc, y) {
  cor(doc, 'fill', COR.blue100)
  doc.rect(MARGEM, y, LARGURA - MARGEM * 2, ALTURA_CABECALHO_TABELA, 'F')
  cor(doc, 'text', COR.navy900)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  let x = MARGEM
  for (const coluna of COLUNAS) {
    const posicao = coluna.align === 'right' ? x + coluna.largura - 2 : x + 2
    doc.text(coluna.rotulo, posicao, y + 5.4, { align: coluna.align })
    x += coluna.largura
  }
}

function celulasDa(linha) {
  const pagamento = linha.pagamento
  const situacao = situacaoDe(linha)
  return {
    cliente: linha.cliente,
    destino: linha.destino,
    ida: formatDate(linha.dataIda),
    valorViagem: reaisDe(linha.valorViagem),
    valorFinal: pagamento ? reaisDe(pagamento.valorFinal) : '—',
    forma: pagamento ? (ROTULO_FORMA[pagamento.formaPagamento] ?? pagamento.formaPagamento) : '—',
    vencimento: pagamento ? formatDate(pagamento.dataVencimento) : '—',
    situacao: ROTULO_SITUACAO[situacao] ?? situacao,
    situacaoChave: situacao,
  }
}

function desenharLinha(doc, linha, y, zebra) {
  if (zebra) {
    cor(doc, 'fill', COR.paper)
    doc.rect(MARGEM, y, LARGURA - MARGEM * 2, ALTURA_LINHA, 'F')
  }
  const celulas = celulasDa(linha)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  let x = MARGEM
  for (const coluna of COLUNAS) {
    const emVencido = coluna.chave === 'situacao' && celulas.situacaoChave === 'VENCIDO'
    cor(doc, 'text', emVencido ? COR.negative : COR.ink)
    doc.setFont('helvetica', emVencido ? 'bold' : 'normal')
    const texto = ajustar(doc, celulas[coluna.chave], coluna.largura)
    const posicao = coluna.align === 'right' ? x + coluna.largura - 2 : x + 2
    doc.text(texto, posicao, y + 4.8, { align: coluna.align })
    x += coluna.largura
  }
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.15)
  doc.line(MARGEM, y + ALTURA_LINHA, LARGURA - MARGEM, y + ALTURA_LINHA)
}

function rodape(doc, pagina, total) {
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.25)
  doc.line(MARGEM, ALTURA - 12, LARGURA - MARGEM, ALTURA - 12)
  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text('C3T Viagens · Documento interno da agência', MARGEM, ALTURA - 6.5)
  doc.text(`Página ${pagina} de ${total}`, LARGURA - MARGEM, ALTURA - 6.5, { align: 'right' })
}

export async function montarRelatorioPdf({ linhas, resumo, filtros = {}, geradoEm = new Date() }) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' })
  doc.setProperties({
    title: 'Relatório financeiro - C3T Viagens',
    subject: 'Lançamentos financeiros das viagens',
    author: 'C3T Viagens',
    creator: 'C3T Viagens',
  })

  const paginas = distribuirEmPaginas(linhas)

  paginas.forEach((linhasDaPagina, indice) => {
    if (indice > 0) doc.addPage()

    let yTabela
    if (indice === 0) {
      cabecalhoPrimeiraPagina(doc, geradoEm)
      cor(doc, 'text', COR.slate)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.text(ajustar(doc, `Filtro aplicado: ${descreverFiltros(filtros)}`, LARGURA - MARGEM * 2), MARGEM, 40)
      blocoResumo(doc, resumo, 44)
      yTabela = 70
    } else {
      cabecalhoDemaisPaginas(doc)
      yTabela = 22
    }

    cabecalhoTabela(doc, yTabela)
    let y = yTabela + ALTURA_CABECALHO_TABELA
    linhasDaPagina.forEach((linha, posicao) => {
      desenharLinha(doc, linha, y, posicao % 2 === 1)
      y += ALTURA_LINHA
    })

    if (linhas.length === 0) {
      cor(doc, 'text', COR.slate)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.text('Nenhum lançamento para os filtros aplicados.', LARGURA / 2, y + 14, { align: 'center' })
    }
  })

  const total = doc.getNumberOfPages()
  for (let pagina = 1; pagina <= total; pagina += 1) {
    doc.setPage(pagina)
    rodape(doc, pagina, total)
  }

  return doc
}

export async function baixarRelatorioFinanceiroPdf(dados) {
  const geradoEm = dados.geradoEm ?? new Date()
  const doc = await montarRelatorioPdf({ ...dados, geradoEm })
  doc.save(nomeArquivoRelatorio(hoje(geradoEm)))
}
