import { descreverFiltros, linhasDeRanking, nomeArquivoRelatorio } from './relatorios.js'
import { formatCurrencyCents, formatDateTime, formatNumber, formatPercent } from './format.js'

const COR = {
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

const LARGURA = 297
const ALTURA = 210
const MARGEM = 14
const ALTURA_LINHA = 6.5
const ALTURA_CABECALHO_TABELA = 8
const LIMITE_Y = ALTURA - 16
const LINHAS_POR_PAGINA = 24

function limpar(texto) {
  return String(texto ?? '')
    .replace(/[  ]/g, ' ')
    .replace(/[^ -~ -ÿ–—‘’“”•…€]/g, '?')
}

function reais(valor) {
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
  doc.text('RELATÓRIO GERENCIAL E DE MARKETING', MARGEM, 25)
  doc.setCharSpace(0)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.text(`Gerado em ${limpar(formatDateTime(geradoEm))}`, LARGURA - MARGEM, 17, { align: 'right' })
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
  doc.text('RELATÓRIO GERENCIAL', LARGURA - MARGEM - 56, 9.5)
  doc.setCharSpace(0)
}

function novaPagina(doc) {
  doc.addPage()
  cabecalhoDemaisPaginas(doc)
  return 22
}

function titulo(doc, texto, x, y) {
  cor(doc, 'text', COR.navy900)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10.5)
  doc.text(limpar(texto), x, y)
}

function nota(doc, texto, x, y, largura) {
  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text(ajustar(doc, texto, largura), x, y)
}

function blocoKpis(doc, kpis, y) {
  const itens = [
    { rotulo: 'Solicitações', valor: formatNumber(kpis.solicitacoes), nota: `${formatNumber(kpis.solicitacoesConfirmadas)} confirmadas` },
    { rotulo: 'Viagens contratadas', valor: formatNumber(kpis.viagensContratadas), nota: `Total ${reais(kpis.totalVendas)}` },
    { rotulo: 'Conversão', valor: formatPercent(kpis.conversaoPercentual), nota: 'confirmadas / solicitações' },
    { rotulo: 'Ticket médio', valor: reais(kpis.ticketMedio), nota: 'por viagem contratada' },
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
    doc.text(limpar(item.rotulo).toUpperCase(), x + 4, y + 6)
    doc.setCharSpace(0)
    cor(doc, 'text', COR.blue700)
    doc.setFontSize(12.5)
    doc.text(limpar(item.valor), x + 4, y + 13.5)
    cor(doc, 'text', COR.slate)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.text(ajustar(doc, item.nota, largura - 4), x + 4, y + 17.5)
  })
}

function cabecalhoTabela(doc, colunas, x0, y) {
  const largura = colunas.reduce((soma, coluna) => soma + coluna.largura, 0)
  cor(doc, 'fill', COR.blue100)
  doc.rect(x0, y, largura, ALTURA_CABECALHO_TABELA, 'F')
  cor(doc, 'text', COR.navy900)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  let x = x0
  for (const coluna of colunas) {
    const posicao = coluna.align === 'right' ? x + coluna.largura - 2 : x + 2
    doc.text(coluna.rotulo, posicao, y + 5.4, { align: coluna.align })
    x += coluna.largura
  }
  return y + ALTURA_CABECALHO_TABELA
}

function linhaTabela(doc, colunas, celulas, x0, y, zebra) {
  const largura = colunas.reduce((soma, coluna) => soma + coluna.largura, 0)
  if (zebra) {
    cor(doc, 'fill', COR.paper)
    doc.rect(x0, y, largura, ALTURA_LINHA, 'F')
  }
  cor(doc, 'text', COR.ink)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  let x = x0
  colunas.forEach((coluna, indice) => {
    const posicao = coluna.align === 'right' ? x + coluna.largura - 2 : x + 2
    doc.text(ajustar(doc, celulas[indice], coluna.largura), posicao, y + 4.5, { align: coluna.align })
    x += coluna.largura
  })
  cor(doc, 'draw', COR.line)
  doc.setLineWidth(0.15)
  doc.line(x0, y + ALTURA_LINHA, x0 + largura, y + ALTURA_LINHA)
  return y + ALTURA_LINHA
}

function tabelaCompleta(doc, colunas, linhas, x0, yInicial, vazio) {
  let y = cabecalhoTabela(doc, colunas, x0, yInicial)
  if (linhas.length === 0) {
    nota(doc, vazio, x0 + 2, y + 5, 90)
    return y + ALTURA_LINHA
  }
  linhas.forEach((celulas, indice) => {
    y = linhaTabela(doc, colunas, celulas, x0, y, indice % 2 === 1)
  })
  return y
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

export async function montarRelatorioPdf(relatorio) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' })
  doc.setProperties({
    title: 'Relatório gerencial - C3T Viagens',
    subject: 'Indicadores de demanda, vendas e perfil dos clientes',
    author: 'C3T Viagens',
    creator: 'C3T Viagens',
  })

  const { origemDados: origem, kpis, perfilClientes: perfil } = relatorio
  const meia = (LARGURA - MARGEM * 2 - 10) / 2
  const xDireita = MARGEM + meia + 10

  cabecalhoPrimeiraPagina(doc, origem.geradoEm)
  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(ajustar(doc, descreverFiltros(origem), LARGURA - MARGEM * 2), MARGEM, 40)
  blocoKpis(doc, kpis, 44)

  titulo(doc, 'Demanda por destino', MARGEM, 76)
  nota(doc, 'Baseado em solicitações, não em vendas contratadas', MARGEM, 80.5, meia)
  const colunasDemanda = [
    { rotulo: 'Destino', largura: meia - 60, align: 'left' },
    { rotulo: 'Solicitações', largura: 30, align: 'right' },
    { rotulo: 'Participação', largura: 30, align: 'right' },
  ]
  const demanda = linhasDeRanking(relatorio.demandaPorDestino, kpis.solicitacoes).map((linha) => [
    linha.rotulo,
    formatNumber(linha.valor),
    formatPercent(linha.participacao),
  ])
  tabelaCompleta(doc, colunasDemanda, demanda, MARGEM, 84, 'Nenhuma solicitação no período.')

  titulo(doc, 'Perfil dos clientes', xDireita, 76)
  nota(doc, `${formatNumber(perfil.totalClientes)} cliente(s) com compra no período, sem dados pessoais`, xDireita, 80.5, meia)
  const colunasPerfil = [
    { rotulo: 'Faixa de valor gasto', largura: meia - 30, align: 'left' },
    { rotulo: 'Clientes', largura: 30, align: 'right' },
  ]
  const yFaixas = tabelaCompleta(
    doc,
    colunasPerfil,
    perfil.faixasDeValor.map((item) => [item.rotulo, formatNumber(item.valor)]),
    xDireita,
    84,
  )
  tabelaCompleta(
    doc,
    [{ ...colunasPerfil[0], rotulo: 'Recorrência' }, colunasPerfil[1]],
    perfil.recorrencia.map((item) => [item.rotulo, formatNumber(item.valor)]),
    xDireita,
    yFaixas + 6,
  )

  let y = novaPagina(doc)
  titulo(doc, 'Vendas por mês', MARGEM, y + 2)
  nota(doc, 'Viagens contratadas no mês de cadastro; valor contratado, não recebido', MARGEM, y + 6.5, 200)
  y += 10
  const colunasVendas = [
    { rotulo: 'Mês', largura: 50, align: 'left' },
    { rotulo: 'Viagens', largura: 40, align: 'right' },
    { rotulo: 'Valor', largura: 60, align: 'right' },
  ]
  const vendas = (relatorio.vendasPorMes ?? []).map((mes) => [mes.rotulo, formatNumber(mes.viagens), reais(mes.valor)])
  for (let inicio = 0; inicio < Math.max(vendas.length, 1); inicio += LINHAS_POR_PAGINA) {
    if (inicio > 0) y = novaPagina(doc)
    y = tabelaCompleta(doc, colunasVendas, vendas.slice(inicio, inicio + LINHAS_POR_PAGINA), MARGEM, y, 'Sem vendas no período.')
  }

  const limitacoes = (origem.limitacoes ?? []).flatMap((texto) => doc.splitTextToSize(`• ${limpar(texto)}`, LARGURA - MARGEM * 2))
  const alturaLimitacoes = 12 + limitacoes.length * 4.4
  y += 10
  if (y + alturaLimitacoes > LIMITE_Y) y = novaPagina(doc) + 2
  titulo(doc, 'Origem dos dados e limitações', MARGEM, y)
  cor(doc, 'text', COR.slate)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  limitacoes.forEach((linha, indice) => {
    doc.text(linha, MARGEM, y + 7 + indice * 4.4)
  })

  const total = doc.getNumberOfPages()
  for (let pagina = 1; pagina <= total; pagina += 1) {
    doc.setPage(pagina)
    rodape(doc, pagina, total)
  }

  return doc
}

export async function baixarRelatorioPdf(relatorio) {
  const doc = await montarRelatorioPdf(relatorio)
  doc.save(nomeArquivoRelatorio(relatorio.origemDados, 'pdf'))
}
