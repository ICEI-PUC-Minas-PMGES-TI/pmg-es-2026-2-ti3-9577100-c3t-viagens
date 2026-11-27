/*
 * Regras puras usadas pelos dashboards (cliente e administrador).
 * Ficam fora dos componentes para serem testadas sem o navegador (ver tests/dashboard.test.js).
 */

/** Período do dia a partir da hora local: define o céu do dashboard do cliente. */
export function periodoDoDia(hora) {
  if (hora >= 5 && hora < 11) return 'manha'
  if (hora >= 11 && hora < 17) return 'tarde'
  if (hora >= 17 && hora < 19) return 'entardecer'
  return 'noite'
}

export function saudacaoDoDia(hora) {
  if (hora >= 5 && hora < 12) return 'Bom dia'
  if (hora >= 12 && hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

/**
 * Posição do sol/lua no céu (0 a 1 no eixo x, 0 = baixo e 1 = topo no eixo y).
 * O astro "viaja" entre 6h e 18h (sol) e entre 18h e 6h (lua), descrevendo um arco.
 */
export function posicaoDoAstro(hora, minutos = 0) {
  const h = hora + minutos / 60
  const dia = h >= 6 && h < 18
  const progresso = dia ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12)
  return { dia, x: progresso, y: Math.sin(Math.PI * progresso) }
}

/** Tempo restante até 00:00 da data "yyyy-mm-dd" (fuso local), separado em dias/horas/minutos/segundos. */
export function tempoAte(data, agora = new Date()) {
  const [ano, mes, dia] = String(data).split('-').map(Number)
  const alvo = new Date(ano, mes - 1, dia, 0, 0, 0)
  const total = Math.max(0, Math.floor((alvo - agora) / 1000))
  return {
    total,
    dias: Math.floor(total / 86400),
    horas: Math.floor((total % 86400) / 3600),
    minutos: Math.floor((total % 3600) / 60),
    segundos: total % 60,
  }
}

/** Posição (0 a 1) do avião na rota conforme a etapa da solicitação. */
export function progressoDaSolicitacao(status) {
  if (status === 'CONFIRMADA') return 1
  if (status === 'EM_ANALISE') return 0.5
  if (status === 'PENDENTE') return 0
  return 0
}

/** Código decorativo de 3 letras do destino (ex.: "Paris" -> "PAR"), só para o visual do bilhete. */
export function codigoDecorativo(destino) {
  const letras = String(destino ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
  return (letras + 'XXX').slice(0, 3)
}

/** Barras determinísticas para o código de barras decorativo do bilhete (mesmo id = mesmo desenho). */
export function barrasDoCodigo(semente, quantidade = 38) {
  let estado = (Number(semente) || 7) * 2654435761 >>> 0
  const barras = []
  for (let i = 0; i < quantidade; i += 1) {
    estado = (estado * 1664525 + 1013904223) >>> 0
    barras.push(1 + (estado % 4))
  }
  return barras
}

/**
 * "Pulso da operação": nota de 0 a 100 que resume a saúde do atendimento.
 *  - Atendimento (40 pts): cotações pendentes que NÃO estão há 5+ dias esperando.
 *  - Cobrança (30 pts): pagamentos em aberto que NÃO estão vencidos.
 *  - Conversão (30 pts): taxa de conversão em relação à meta de 40% (sem base de dados = pontuação cheia).
 * Todos os insumos vêm do resumo real do backend; a fórmula é exibida na própria tela.
 */
export const META_CONVERSAO = 40

export function calcularPulso({ pendentes = 0, urgentes = 0, pagamentosAbertos = 0, pagamentosVencidos = 0, conversao = null }) {
  const razao = (parte, todo) => (todo > 0 ? Math.min(1, Math.max(0, parte / todo)) : 0)

  const atendimento = 40 * (1 - razao(urgentes, pendentes))
  const cobranca = 30 * (1 - razao(pagamentosVencidos, pagamentosAbertos))
  const resultadoConversao = conversao == null ? 30 : 30 * Math.min(1, Math.max(0, conversao / META_CONVERSAO))

  const nota = Math.round(atendimento + cobranca + resultadoConversao)
  const faixa = nota >= 80 ? 'otimo' : nota >= 60 ? 'estavel' : nota >= 40 ? 'atencao' : 'critico'
  const rotulos = { otimo: 'Voo de cruzeiro', estavel: 'Estável', atencao: 'Pede atenção', critico: 'Turbulência' }

  return {
    nota,
    faixa,
    rotulo: rotulos[faixa],
    partes: [
      { chave: 'atendimento', rotulo: 'Atendimento', pontos: Math.round(atendimento), maximo: 40 },
      { chave: 'cobranca', rotulo: 'Cobrança', pontos: Math.round(cobranca), maximo: 30 },
      { chave: 'conversao', rotulo: 'Conversão', pontos: Math.round(resultadoConversao), maximo: 30 },
    ],
  }
}

/** Agrupa viagens pelo nº de dias restantes para a linha do tempo de embarques. */
export function agruparEmbarques(viagens) {
  const grupos = new Map()
  for (const viagem of viagens) {
    const lista = grupos.get(viagem.diasRestantes) ?? []
    lista.push(viagem)
    grupos.set(viagem.diasRestantes, lista)
  }
  return [...grupos.entries()].sort((a, b) => a[0] - b[0]).map(([dias, itens]) => ({ dias, itens }))
}