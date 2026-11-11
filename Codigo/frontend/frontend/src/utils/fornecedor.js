import { apenasDigitos } from './format.js'

export const MAX_NOME = 150
export const MAX_EMAIL = 150
export const PERCENTUAL_MINIMO = 0
export const PERCENTUAL_MAXIMO = 100

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const TIPOS = [
  { value: 'FORNECEDOR', label: 'Fornecedor' },
  { value: 'CONSOLIDADORA', label: 'Consolidadora' },
]

export const TIPO_LABEL = Object.fromEntries(TIPOS.map((tipo) => [tipo.value, tipo.label]))

export const MODALIDADES_PAGAMENTO = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CARTAO', label: 'Cartão' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'TRANSFERENCIA', label: 'Transferência' },
]

export const MODALIDADE_PAGAMENTO_LABEL = Object.fromEntries(
  MODALIDADES_PAGAMENTO.map((modalidade) => [modalidade.value, modalidade.label]),
)

export const FILTROS_SITUACAO = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'ATIVO', label: 'Ativos' },
  { value: 'INATIVO', label: 'Inativos' },
]

export function formFornecedorVazio() {
  return {
    nome: '',
    cnpj: '',
    tipo: '',
    percentualComissao: '',
    emailSuporte: '',
    telefoneSuporte: '',
    modalidadesPagamento: [],
    ativo: true,
  }
}

export function cnpjValido(valor) {
  const cnpj = apenasDigitos(valor)
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false

  const digito = (quantidade) => {
    let peso = quantidade - 7
    let soma = 0
    for (let i = 0; i < quantidade; i++) {
      soma += Number(cnpj[i]) * peso
      peso = peso === 2 ? 9 : peso - 1
    }
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }

  return digito(12) === Number(cnpj[12]) && digito(13) === Number(cnpj[13])
}

export function mascaraCnpj(valor) {
  return apenasDigitos(valor)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
}

export function formatCnpj(valor) {
  const digitos = apenasDigitos(valor)
  return digitos.length === 14 ? mascaraCnpj(digitos) : String(valor ?? '')
}

export function lerPercentual(entrada) {
  const texto = String(entrada ?? '').trim().replace(',', '.')
  if (!texto) return { erro: 'Informe o percentual de comissão.' }
  if (!/^-?\d+(?:\.\d+)?$/.test(texto)) return { erro: 'Informe um percentual válido. Ex.: 12,5' }

  const [, fracao = ''] = texto.split('.')
  if (fracao.replace(/0+$/, '').length > 2) return { erro: 'O percentual deve ter no máximo duas casas decimais.' }

  const valor = Number(texto)
  if (valor < PERCENTUAL_MINIMO || valor > PERCENTUAL_MAXIMO) {
    return { erro: `O percentual deve estar entre ${PERCENTUAL_MINIMO} e ${PERCENTUAL_MAXIMO}.` }
  }
  return { valor }
}

export function formatarPercentual(valor) {
  const numero = Number(valor ?? 0)
  const texto = Number.isInteger(numero) ? String(numero) : numero.toFixed(2).replace(/0+$/, '')
  return `${texto.replace('.', ',')}%`
}

export function validarFornecedor(form) {
  const erros = {}
  const nome = (form.nome ?? '').trim()
  const email = (form.emailSuporte ?? '').trim()
  const telefone = apenasDigitos(form.telefoneSuporte ?? '')
  const modalidades = form.modalidadesPagamento ?? []

  if (!nome) erros.nome = 'Informe o nome da empresa.'
  else if (nome.length > MAX_NOME) erros.nome = `O nome deve ter no máximo ${MAX_NOME} caracteres.`

  if (!apenasDigitos(form.cnpj ?? '')) erros.cnpj = 'Informe o CNPJ.'
  else if (!cnpjValido(form.cnpj)) erros.cnpj = 'Informe um CNPJ válido.'

  if (!TIPOS.some((tipo) => tipo.value === form.tipo)) erros.tipo = 'Selecione o tipo do parceiro.'

  const percentual = lerPercentual(form.percentualComissao)
  if (percentual.erro) erros.percentualComissao = percentual.erro

  if (email && email.length > MAX_EMAIL) erros.emailSuporte = `O e-mail deve ter no máximo ${MAX_EMAIL} caracteres.`
  else if (email && !EMAIL_REGEX.test(email)) erros.emailSuporte = 'Informe um e-mail válido.'

  if (telefone && telefone.length !== 10 && telefone.length !== 11) {
    erros.telefoneSuporte = 'Informe o telefone com DDD (10 ou 11 dígitos).'
  }

  const conhecidas = modalidades.filter((item) => MODALIDADE_PAGAMENTO_LABEL[item])
  if (conhecidas.length === 0) erros.modalidadesPagamento = 'Selecione ao menos uma modalidade de pagamento.'

  return erros
}

export function montarFornecedor(form) {
  const email = (form.emailSuporte ?? '').trim()
  const telefone = (form.telefoneSuporte ?? '').trim()
  const modalidades = MODALIDADES_PAGAMENTO.map((item) => item.value).filter((valor) =>
    (form.modalidadesPagamento ?? []).includes(valor),
  )
  return {
    nome: (form.nome ?? '').trim(),
    cnpj: apenasDigitos(form.cnpj ?? ''),
    tipo: form.tipo,
    percentualComissao: lerPercentual(form.percentualComissao).valor,
    emailSuporte: email || null,
    telefoneSuporte: telefone || null,
    modalidadesPagamento: modalidades,
    ativo: Boolean(form.ativo),
  }
}

export function formDoFornecedor(fornecedor) {
  return {
    nome: fornecedor.nome ?? '',
    cnpj: mascaraCnpj(fornecedor.cnpj ?? ''),
    tipo: fornecedor.tipo ?? '',
    percentualComissao:
      fornecedor.percentualComissao != null ? String(fornecedor.percentualComissao).replace('.', ',') : '',
    emailSuporte: fornecedor.emailSuporte ?? '',
    telefoneSuporte: fornecedor.telefoneSuporte ?? '',
    modalidadesPagamento: [...(fornecedor.modalidadesPagamento ?? [])],
    ativo: fornecedor.ativo !== false,
  }
}

function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function filtrarFornecedores(lista, { busca = '', situacao = 'TODOS' } = {}) {
  const termo = normalizar(busca)
  const digitos = apenasDigitos(busca)
  return (lista ?? []).filter((fornecedor) => {
    if (situacao === 'ATIVO' && !fornecedor.ativo) return false
    if (situacao === 'INATIVO' && fornecedor.ativo) return false
    if (!termo) return true
    if (normalizar(fornecedor.nome).includes(termo)) return true
    return digitos.length > 0 && apenasDigitos(fornecedor.cnpj).includes(digitos)
  })
}

export function resumirModalidades(modalidades) {
  return (modalidades ?? []).map((item) => MODALIDADE_PAGAMENTO_LABEL[item] ?? item).join(', ')
}

export function opcoesDeFornecedor(fornecedores, fornecedorIdAtual = null) {
  const atual = fornecedorIdAtual == null || fornecedorIdAtual === '' ? null : Number(fornecedorIdAtual)
  return (fornecedores ?? [])
    .filter((fornecedor) => fornecedor.ativo || fornecedor.id === atual)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function acharFornecedorPorNome(fornecedores, nome) {
  const alvo = normalizar(nome)
  if (!alvo) return null
  return (fornecedores ?? []).find((fornecedor) => fornecedor.ativo && normalizar(fornecedor.nome) === alvo) ?? null
}
