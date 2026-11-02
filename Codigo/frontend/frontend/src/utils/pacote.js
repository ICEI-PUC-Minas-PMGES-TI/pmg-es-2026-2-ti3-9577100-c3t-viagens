import { formatDate } from './format.js'
import { MODALIDADES, dataValida, hoje, validarValor } from './viagem.js'
import { validarPassageiros } from './solicitacao.js'

/** Limites iguais aos do PacoteViagemService. */
export const MAX_NOME = 120
export const MAX_DESTINO = 120
export const MAX_COMPANHIA = 120
export const MAX_FORNECEDOR = 150
export const MAX_TEXTO = 2000
export const MIN_NOITES = 1
export const MAX_NOITES = 90

export { MODALIDADES }

export const FORM_PACOTE_INICIAL = {
  nome: '',
  destino: '',
  descricao: '',
  duracaoNoites: '',
  modalTransporte: '',
  companhia: '',
  fornecedorNome: '',
  valorPorPessoa: '',
  itensIncluidos: '',
  disponivelDe: '',
  disponivelAte: '',
  ativo: true,
}

export function validarNoites(entrada) {
  const texto = String(entrada ?? '').trim()
  if (!texto) return 'Informe a duração do pacote em noites.'
  const noites = Number(texto)
  if (!Number.isInteger(noites)) return 'Informe uma quantidade inteira de noites.'
  if (noites < MIN_NOITES || noites > MAX_NOITES) {
    return `A duração deve ficar entre ${MIN_NOITES} e ${MAX_NOITES} noites.`
  }
  return null
}

function validarValorPorPessoa(entrada) {
  const erro = validarValor(entrada)
  // Reaproveita as regras do valor da viagem, trocando só o texto para o campo do pacote.
  return erro ? erro.replace('valor da viagem', 'valor por pessoa') : null
}

function tamanho(valor) {
  return String(valor ?? '').trim().length
}

/** Mesmas regras do PacoteViagemService. Devolve { campo: mensagem } (vazio quando está tudo certo). */
export function validarPacote(form) {
  const erros = {}

  if (!tamanho(form.nome)) erros.nome = 'Informe o nome do pacote.'
  else if (tamanho(form.nome) > MAX_NOME) erros.nome = `O nome deve ter no máximo ${MAX_NOME} caracteres.`

  if (!tamanho(form.destino)) erros.destino = 'Informe o destino do pacote.'
  else if (tamanho(form.destino) > MAX_DESTINO) erros.destino = `O destino deve ter no máximo ${MAX_DESTINO} caracteres.`

  const erroNoites = validarNoites(form.duracaoNoites)
  if (erroNoites) erros.duracaoNoites = erroNoites

  if (!MODALIDADES.some((modal) => modal.value === form.modalTransporte)) {
    erros.modalTransporte = 'Selecione o modal de transporte.'
  }

  const erroValor = validarValorPorPessoa(form.valorPorPessoa)
  if (erroValor) erros.valorPorPessoa = erroValor

  if (tamanho(form.companhia) > MAX_COMPANHIA) erros.companhia = `A companhia deve ter no máximo ${MAX_COMPANHIA} caracteres.`
  if (tamanho(form.fornecedorNome) > MAX_FORNECEDOR) {
    erros.fornecedorNome = `O fornecedor deve ter no máximo ${MAX_FORNECEDOR} caracteres.`
  }
  if (tamanho(form.descricao) > MAX_TEXTO) erros.descricao = `A descrição deve ter no máximo ${MAX_TEXTO} caracteres.`
  if (tamanho(form.itensIncluidos) > MAX_TEXTO) {
    erros.itensIncluidos = `Os itens inclusos devem ter no máximo ${MAX_TEXTO} caracteres.`
  }

  if (form.disponivelDe && !dataValida(form.disponivelDe)) erros.disponivelDe = 'Informe uma data inicial válida.'
  if (form.disponivelAte && !dataValida(form.disponivelAte)) erros.disponivelAte = 'Informe uma data final válida.'
  if (!erros.disponivelDe && !erros.disponivelAte && form.disponivelDe && form.disponivelAte && form.disponivelAte < form.disponivelDe) {
    erros.disponivelAte = 'A data final de disponibilidade não pode ser anterior à inicial.'
  }

  return erros
}

/** Formulário -> corpo do POST/PUT (textos opcionais vazios viram null; números viram number). */
export function dadosDoPacote(form) {
  const opcional = (valor) => {
    const texto = String(valor ?? '').trim()
    return texto || null
  }
  return {
    nome: form.nome.trim(),
    destino: form.destino.trim(),
    descricao: opcional(form.descricao),
    duracaoNoites: Number(form.duracaoNoites),
    modalTransporte: form.modalTransporte,
    companhia: opcional(form.companhia),
    fornecedorNome: opcional(form.fornecedorNome),
    valorPorPessoa: Number(form.valorPorPessoa),
    itensIncluidos: opcional(form.itensIncluidos),
    disponivelDe: form.disponivelDe || null,
    disponivelAte: form.disponivelAte || null,
    ativo: Boolean(form.ativo),
  }
}

/** Pacote vindo da API -> formulário de edição (tudo como texto, como os inputs esperam). */
export function formDoPacote(pacote) {
  return {
    nome: pacote.nome ?? '',
    destino: pacote.destino ?? '',
    descricao: pacote.descricao ?? '',
    duracaoNoites: pacote.duracaoNoites != null ? String(pacote.duracaoNoites) : '',
    modalTransporte: pacote.modalTransporte ?? '',
    companhia: pacote.companhia ?? '',
    fornecedorNome: pacote.fornecedorNome ?? '',
    valorPorPessoa: pacote.valorPorPessoa != null ? String(pacote.valorPorPessoa) : '',
    itensIncluidos: pacote.itensIncluidos ?? '',
    disponivelDe: pacote.disponivelDe ?? '',
    disponivelAte: pacote.disponivelAte ?? '',
    ativo: pacote.ativo ?? true,
  }
}

/** Vencido: a data final de disponibilidade já passou (o backend deixa de oferecê-lo ao cliente). */
export function pacoteVencido(pacote, dataHoje = hoje()) {
  return Boolean(pacote.disponivelAte) && pacote.disponivelAte < dataHoje
}

/** Situação mostrada ao admin: 'VENCIDO', 'INATIVO' ou 'ATIVO' (vencido tem prioridade sobre inativo). */
export function situacaoDoPacote(pacote, dataHoje = hoje()) {
  if (pacoteVencido(pacote, dataHoje)) return 'VENCIDO'
  return pacote.ativo ? 'ATIVO' : 'INATIVO'
}

/** Texto da janela de saídas, ou null quando o pacote não tem limite de datas. */
export function descreverJanela(pacote) {
  const { disponivelDe: de, disponivelAte: ate } = pacote
  if (de && ate) return `Saídas de ${formatDate(de)} a ${formatDate(ate)}`
  if (de) return `Saídas a partir de ${formatDate(de)}`
  if (ate) return `Saídas até ${formatDate(ate)}`
  return null
}

/** Data de volta (ida + noites) no formato aaaa-MM-dd, ou '' se a ida for inválida. */
export function calcularVolta(dataIda, noites) {
  if (!dataValida(dataIda) || !Number.isInteger(Number(noites))) return ''
  const [ano, mes, dia] = dataIda.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, dia + Number(noites)))
  return data.toISOString().slice(0, 10)
}

/** Valor estimado: preço por pessoa x passageiros, em centavos para não acumular erro de ponto flutuante. */
export function valorEstimado(pacote, passageiros) {
  const quantidade = Number(passageiros)
  if (!Number.isInteger(quantidade) || quantidade < 1) return null
  return Math.round(Number(pacote.valorPorPessoa) * 100) * quantidade / 100
}

/** Menor data de ida que o cliente pode escolher para o pacote. */
export function menorDataDeIda(pacote, dataHoje = hoje()) {
  return pacote.disponivelDe && pacote.disponivelDe > dataHoje ? pacote.disponivelDe : dataHoje
}

/** Validação do pedido do cliente ({ dataIda, numPassageiros }) contra a janela do pacote. */
export function validarSolicitacaoPacote(form, pacote, dataHoje = hoje()) {
  const erros = {}

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (!dataValida(form.dataIda)) {
    erros.dataIda = 'Informe uma data de ida válida.'
  } else if (form.dataIda < dataHoje) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  } else if (pacote.disponivelDe && form.dataIda < pacote.disponivelDe) {
    erros.dataIda = `${descreverJanela(pacote)}.`
  } else if (pacote.disponivelAte && form.dataIda > pacote.disponivelAte) {
    erros.dataIda = `${descreverJanela(pacote)}.`
  }

  const erroPassageiros = validarPassageiros(form.numPassageiros)
  if (erroPassageiros) erros.numPassageiros = erroPassageiros

  if (String(form.observacoes ?? '').trim().length > 500) {
    erros.observacoes = 'As observações devem ter no máximo 500 caracteres.'
  }

  return erros
}

/** Itens inclusos: uma linha por item; ignora linhas vazias e marcadores no início ("-", "•", "*"). */
export function itensDaLista(texto) {
  return String(texto ?? '')
    .split(/\r?\n/)
    .map((linha) => linha.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean)
}