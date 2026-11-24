import { formatDate, formatDateTime } from './format.js'
import { dataValida } from './viagem.js'

export const MAX_DIAS_PERIODO = 731

export const MODALIDADES_FILTRO = [
  { value: '', label: 'Todas' },
  { value: 'AEREO', label: 'Aéreo' },
  { value: 'RODOVIARIO', label: 'Rodoviário' },
  { value: 'MARITIMO', label: 'Marítimo' },
  { value: 'OUTRO', label: 'Outro' },
]

export const ROTULO_MODALIDADE = Object.fromEntries(
  MODALIDADES_FILTRO.filter((item) => item.value).map((item) => [item.value, item.label]),
)

export const FILTROS_VAZIOS = { inicio: '', fim: '', destino: '', fornecedor: '', modalidade: '' }

function doisDigitos(numero) {
  return String(numero).padStart(2, '0')
}

export function periodoPadrao(dataHoje) {
  const [ano, mes] = dataHoje.split('-').map(Number)
  const indice = ano * 12 + (mes - 1) - 5
  const anoInicio = Math.floor(indice / 12)
  const mesInicio = (indice % 12) + 1
  return { inicio: `${anoInicio}-${doisDigitos(mesInicio)}-01`, fim: dataHoje }
}

export function filtrosPadrao(dataHoje) {
  return { ...FILTROS_VAZIOS, ...periodoPadrao(dataHoje) }
}

export function diasEntre(inicio, fim) {
  const [anoA, mesA, diaA] = inicio.split('-').map(Number)
  const [anoB, mesB, diaB] = fim.split('-').map(Number)
  return Math.round((Date.UTC(anoB, mesB - 1, diaB) - Date.UTC(anoA, mesA - 1, diaA)) / 86400000)
}

export function validarFiltros(filtros) {
  const erros = {}

  if (!filtros.inicio) erros.inicio = 'Informe a data inicial.'
  else if (!dataValida(filtros.inicio)) erros.inicio = 'Informe uma data inicial válida.'

  if (!filtros.fim) erros.fim = 'Informe a data final.'
  else if (!dataValida(filtros.fim)) erros.fim = 'Informe uma data final válida.'

  if (!erros.inicio && !erros.fim) {
    if (filtros.fim < filtros.inicio) {
      erros.fim = 'A data final não pode ser anterior à data inicial.'
    } else if (diasEntre(filtros.inicio, filtros.fim) + 1 > MAX_DIAS_PERIODO) {
      erros.fim = 'O período deve ter no máximo 731 dias (2 anos).'
    }
  }

  return erros
}

export function montarConsulta(filtros) {
  const partes = []
  for (const chave of ['inicio', 'fim', 'destino', 'fornecedor', 'modalidade']) {
    const valor = String(filtros[chave] ?? '').trim()
    if (valor) partes.push(`${chave}=${encodeURIComponent(valor)}`)
  }
  return partes.length ? `?${partes.join('&')}` : ''
}

export function descreverFiltros(origem) {
  const periodo = `${formatDate(origem.inicio)} a ${formatDate(origem.fim)}`
  const destino = origem.destino || 'Todos'
  const fornecedor = origem.fornecedor || 'Todos'
  const modalidade = origem.modalidade ? (ROTULO_MODALIDADE[origem.modalidade] ?? origem.modalidade) : 'Todas'
  return `Período: ${periodo} · Destino: ${destino} · Fornecedor: ${fornecedor} · Modalidade: ${modalidade}`
}

export function semResultados(relatorio) {
  return !relatorio || relatorio.semResultados === true
}

export function paraSerieDemanda(ranking) {
  return (ranking ?? []).map((item) => ({ label: item.rotulo, value: Number(item.valor ?? 0) }))
}

export function paraSerieVendas(vendasPorMes) {
  return (vendasPorMes ?? []).map((mes) => ({ label: mes.rotulo, value: Number(mes.valor ?? 0) }))
}

export function participacao(valor, total) {
  if (!total || total <= 0) return 0
  return (Number(valor ?? 0) / total) * 100
}

export function linhasDeRanking(ranking, total) {
  return (ranking ?? []).map((item, indice) => ({
    id: indice,
    rotulo: item.rotulo,
    valor: Number(item.valor ?? 0),
    participacao: participacao(item.valor, total),
  }))
}

function numeroCsv(valor) {
  return String(Number(valor ?? 0)).replace('.', ',')
}

function moedaCsv(valor) {
  return Number(valor ?? 0).toFixed(2).replace('.', ',')
}

export function celulaCsv(valor) {
  if (valor === null || valor === undefined) return ''
  let texto = String(valor)
  if (typeof valor === 'string' && /^(?:[\t\r]|\s*[=+\-@])/.test(texto)) texto = `'${texto}`
  if (/[;"\r\n]/.test(texto)) texto = `"${texto.replace(/"/g, '""')}"`
  return texto
}

export function linhaCsv(celulas) {
  return celulas.map(celulaCsv).join(';')
}

export function gerarCsv(relatorio) {
  const { origemDados: origem, kpis, perfilClientes: perfil } = relatorio
  const linhas = [
    ['Relatório gerencial e de marketing - C3T Viagens'],
    ['Período', `${formatDate(origem.inicio)} a ${formatDate(origem.fim)}`],
    ['Destino', origem.destino || 'Todos'],
    ['Fornecedor', origem.fornecedor || 'Todos'],
    ['Modalidade', origem.modalidade ? (ROTULO_MODALIDADE[origem.modalidade] ?? origem.modalidade) : 'Todas'],
    ['Gerado em', formatDateTime(origem.geradoEm)],
    [],
    ['Indicadores'],
    ['Solicitações', numeroCsv(kpis.solicitacoes)],
    ['Solicitações confirmadas', numeroCsv(kpis.solicitacoesConfirmadas)],
    ['Viagens contratadas', numeroCsv(kpis.viagensContratadas)],
    ['Conversão (%)', numeroCsv(kpis.conversaoPercentual)],
    ['Total vendido (R$)', moedaCsv(kpis.totalVendas)],
    ['Ticket médio (R$)', moedaCsv(kpis.ticketMedio)],
    [],
    ['Demanda por destino (solicitações)'],
    ['Destino', 'Solicitações'],
    ...(relatorio.demandaPorDestino ?? []).map((item) => [item.rotulo, numeroCsv(item.valor)]),
    [],
    ['Vendas por mês'],
    ['Mês', 'Viagens', 'Valor (R$)'],
    ...(relatorio.vendasPorMes ?? []).map((mes) => [mes.rotulo, numeroCsv(mes.viagens), moedaCsv(mes.valor)]),
    [],
    ['Perfil dos clientes (agregado, sem dados pessoais)'],
    ['Clientes com compra no período', numeroCsv(perfil.totalClientes)],
    ['Faixa de valor gasto', 'Clientes'],
    ...perfil.faixasDeValor.map((item) => [item.rotulo, numeroCsv(item.valor)]),
    ['Recorrência', 'Clientes'],
    ...perfil.recorrencia.map((item) => [item.rotulo, numeroCsv(item.valor)]),
    [],
    ['Limitações dos dados'],
    ...(origem.limitacoes ?? []).map((texto) => [texto]),
  ]
  return `﻿${linhas.map(linhaCsv).join('\r\n')}\r\n`
}

export function nomeArquivoRelatorio(origem, extensao) {
  return `relatorio-gerencial-${origem.inicio}-a-${origem.fim}.${extensao}`
}

export function baixarCsvRelatorio(relatorio) {
  const blob = new Blob([gerarCsv(relatorio)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivoRelatorio(relatorio.origemDados, 'csv')
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
