import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acharFornecedorPorNome,
  cnpjValido,
  filtrarFornecedores,
  formDoFornecedor,
  formFornecedorVazio,
  formatCnpj,
  formatarPercentual,
  lerPercentual,
  mascaraCnpj,
  montarFornecedor,
  opcoesDeFornecedor,
  resumirModalidades,
  validarFornecedor,
} from '../src/utils/fornecedor.js'

const CNPJ_A = '11.222.333/0001-81'
const CNPJ_B = '11.444.777/0001-61'

function formValido(sobrescrever = {}) {
  return {
    nome: 'Consolidadora Alfa',
    cnpj: CNPJ_A,
    tipo: 'CONSOLIDADORA',
    percentualComissao: '12,5',
    emailSuporte: 'suporte@alfa.com.br',
    telefoneSuporte: '(31) 98877-6655',
    modalidadesPagamento: ['PIX', 'CARTAO'],
    ativo: true,
    ...sobrescrever,
  }
}

test('cnpjValido aceita CNPJs válidos com e sem máscara', () => {
  assert.equal(cnpjValido(CNPJ_A), true)
  assert.equal(cnpjValido(CNPJ_B), true)
  assert.equal(cnpjValido('11222333000181'), true)
  assert.equal(cnpjValido('11444777000161'), true)
})

test('cnpjValido rejeita dígito errado, tamanho errado, repetidos e letras', () => {
  assert.equal(cnpjValido('11.222.333/0001-82'), false)
  assert.equal(cnpjValido('11.222.333/0001-91'), false)
  assert.equal(cnpjValido('11.222.333/0001-8'), false)
  assert.equal(cnpjValido('11.222.333/0001-811'), false)
  assert.equal(cnpjValido('00.000.000/0001-00'), false)
  assert.equal(cnpjValido('00000000000000'), false)
  assert.equal(cnpjValido('11111111111111'), false)
  assert.equal(cnpjValido('ab.cde.fgh/ijkl-mn'), false)
  assert.equal(cnpjValido(''), false)
  assert.equal(cnpjValido(null), false)
})

test('mascaraCnpj formata progressivamente e limita em 14 dígitos', () => {
  assert.equal(mascaraCnpj(''), '')
  assert.equal(mascaraCnpj('11'), '11')
  assert.equal(mascaraCnpj('112'), '11.2')
  assert.equal(mascaraCnpj('11222'), '11.222')
  assert.equal(mascaraCnpj('112223'), '11.222.3')
  assert.equal(mascaraCnpj('11222333'), '11.222.333')
  assert.equal(mascaraCnpj('112223330001'), '11.222.333/0001')
  assert.equal(mascaraCnpj('1122233300018'), '11.222.333/0001-8')
  assert.equal(mascaraCnpj('11222333000181'), CNPJ_A)
  assert.equal(mascaraCnpj('1122233300018199'), CNPJ_A)
  assert.equal(mascaraCnpj(CNPJ_A), CNPJ_A)
})

test('formatCnpj só formata quando há 14 dígitos', () => {
  assert.equal(formatCnpj('11222333000181'), CNPJ_A)
  assert.equal(formatCnpj('123'), '123')
  assert.equal(formatCnpj(null), '')
})

test('lerPercentual aceita vírgula, ponto e os limites 0 e 100', () => {
  assert.deepEqual(lerPercentual('12,5'), { valor: 12.5 })
  assert.deepEqual(lerPercentual('12.5'), { valor: 12.5 })
  assert.deepEqual(lerPercentual('0'), { valor: 0 })
  assert.deepEqual(lerPercentual('100'), { valor: 100 })
  assert.deepEqual(lerPercentual('100,00'), { valor: 100 })
  assert.deepEqual(lerPercentual(' 7,25 '), { valor: 7.25 })
  assert.deepEqual(lerPercentual('7,250'), { valor: 7.25 })
})

test('lerPercentual rejeita vazio, texto, fora da faixa e mais de duas casas', () => {
  for (const entrada of ['', '   ', null, undefined, 'abc', '12,5%', '1,2,3', '--1']) {
    assert.ok(lerPercentual(entrada).erro, String(entrada))
  }
  assert.equal(lerPercentual('-1').erro, 'O percentual deve estar entre 0 e 100.')
  assert.equal(lerPercentual('-0,01').erro, 'O percentual deve estar entre 0 e 100.')
  assert.equal(lerPercentual('100,01').erro, 'O percentual deve estar entre 0 e 100.')
  assert.equal(lerPercentual('101').erro, 'O percentual deve estar entre 0 e 100.')
  assert.equal(lerPercentual('12,345').erro, 'O percentual deve ter no máximo duas casas decimais.')
})

test('formatarPercentual usa vírgula e até duas casas', () => {
  assert.equal(formatarPercentual(12.5), '12,5%')
  assert.equal(formatarPercentual(10), '10%')
  assert.equal(formatarPercentual(7.25), '7,25%')
  assert.equal(formatarPercentual(0), '0%')
  assert.equal(formatarPercentual(null), '0%')
})

test('fornecedor: formulário completo e válido não tem erros', () => {
  assert.deepEqual(validarFornecedor(formValido()), {})
})

test('fornecedor: só nome, CNPJ, tipo, percentual e modalidade são obrigatórios', () => {
  assert.deepEqual(validarFornecedor(formValido({ emailSuporte: '', telefoneSuporte: '' })), {})
  assert.deepEqual(
    Object.keys(validarFornecedor(formFornecedorVazio())).sort(),
    ['cnpj', 'modalidadesPagamento', 'nome', 'percentualComissao', 'tipo'],
  )
})

test('fornecedor: nome em branco ou grande demais', () => {
  assert.ok(validarFornecedor(formValido({ nome: '   ' })).nome)
  assert.ok(validarFornecedor(formValido({ nome: 'x'.repeat(151) })).nome)
  assert.equal(validarFornecedor(formValido({ nome: 'x'.repeat(150) })).nome, undefined)
})

test('fornecedor: CNPJ ausente ou inválido', () => {
  assert.equal(validarFornecedor(formValido({ cnpj: '' })).cnpj, 'Informe o CNPJ.')
  assert.equal(validarFornecedor(formValido({ cnpj: '11.222.333/0001-82' })).cnpj, 'Informe um CNPJ válido.')
  assert.equal(validarFornecedor(formValido({ cnpj: '00.000.000/0001-00' })).cnpj, 'Informe um CNPJ válido.')
  assert.equal(validarFornecedor(formValido({ cnpj: CNPJ_B })).cnpj, undefined)
})

test('fornecedor: tipo precisa ser conhecido', () => {
  assert.ok(validarFornecedor(formValido({ tipo: '' })).tipo)
  assert.ok(validarFornecedor(formValido({ tipo: 'OUTRO' })).tipo)
  assert.equal(validarFornecedor(formValido({ tipo: 'FORNECEDOR' })).tipo, undefined)
})

test('fornecedor: percentual nos limites e fora deles', () => {
  for (const percentualComissao of ['0', '100', '0,01', '99,99']) {
    assert.equal(validarFornecedor(formValido({ percentualComissao })).percentualComissao, undefined, percentualComissao)
  }
  for (const percentualComissao of ['', '-0,01', '100,01', '12,345', 'abc']) {
    assert.ok(validarFornecedor(formValido({ percentualComissao })).percentualComissao, percentualComissao)
  }
})

test('fornecedor: e-mail e telefone opcionais, mas válidos quando informados', () => {
  for (const emailSuporte of ['suporte', 'suporte@', 'suporte@alfa', '@alfa.com', 'a b@alfa.com']) {
    assert.ok(validarFornecedor(formValido({ emailSuporte })).emailSuporte, emailSuporte)
  }
  assert.ok(validarFornecedor(formValido({ emailSuporte: `${'a'.repeat(150)}@x.com` })).emailSuporte)
  for (const telefoneSuporte of ['123', '(31) 9887-665', '319887766550']) {
    assert.ok(validarFornecedor(formValido({ telefoneSuporte })).telefoneSuporte, telefoneSuporte)
  }
  for (const telefoneSuporte of ['(31) 3333-4444', '(31) 98877-6655', '31988776655']) {
    assert.equal(validarFornecedor(formValido({ telefoneSuporte })).telefoneSuporte, undefined, telefoneSuporte)
  }
})

test('fornecedor: exige ao menos uma modalidade de pagamento conhecida', () => {
  assert.ok(validarFornecedor(formValido({ modalidadesPagamento: [] })).modalidadesPagamento)
  assert.ok(validarFornecedor(formValido({ modalidadesPagamento: ['DINHEIRO'] })).modalidadesPagamento)
  assert.ok(validarFornecedor(formValido({ modalidadesPagamento: undefined })).modalidadesPagamento)
  assert.equal(validarFornecedor(formValido({ modalidadesPagamento: ['TRANSFERENCIA'] })).modalidadesPagamento, undefined)
})

test('montarFornecedor envia CNPJ só com dígitos, percentual numérico e opcionais nulos', () => {
  assert.deepEqual(montarFornecedor(formValido({ nome: '  Alfa  ' })), {
    nome: 'Alfa',
    cnpj: '11222333000181',
    tipo: 'CONSOLIDADORA',
    percentualComissao: 12.5,
    emailSuporte: 'suporte@alfa.com.br',
    telefoneSuporte: '(31) 98877-6655',
    modalidadesPagamento: ['PIX', 'CARTAO'],
    ativo: true,
  })
  const minimo = montarFornecedor(formValido({ emailSuporte: '  ', telefoneSuporte: '', ativo: false }))
  assert.equal(minimo.emailSuporte, null)
  assert.equal(minimo.telefoneSuporte, null)
  assert.equal(minimo.ativo, false)
})

test('montarFornecedor ordena as modalidades e descarta desconhecidas', () => {
  const corpo = montarFornecedor(formValido({ modalidadesPagamento: ['TRANSFERENCIA', 'DINHEIRO', 'PIX'] }))
  assert.deepEqual(corpo.modalidadesPagamento, ['PIX', 'TRANSFERENCIA'])
})

test('formDoFornecedor converte a resposta da API em formulário editável', () => {
  const form = formDoFornecedor({
    id: 3,
    nome: 'Operadora Sol',
    cnpj: '11444777000161',
    tipo: 'FORNECEDOR',
    percentualComissao: 10,
    emailSuporte: null,
    telefoneSuporte: null,
    modalidadesPagamento: ['BOLETO'],
    ativo: false,
  })
  assert.deepEqual(form, {
    nome: 'Operadora Sol',
    cnpj: CNPJ_B,
    tipo: 'FORNECEDOR',
    percentualComissao: '10',
    emailSuporte: '',
    telefoneSuporte: '',
    modalidadesPagamento: ['BOLETO'],
    ativo: false,
  })
  assert.equal(formDoFornecedor({ percentualComissao: 12.5 }).percentualComissao, '12,5')
  assert.deepEqual(validarFornecedor(formDoFornecedor({ ...form, percentualComissao: 10 })), {})
})

const LISTA = [
  { id: 1, nome: 'Consolidadora Alfa', cnpj: '11222333000181', ativo: true },
  { id: 2, nome: 'Operadora Sol', cnpj: '11444777000161', ativo: true },
  { id: 3, nome: 'Viagens Beta', cnpj: '22333444000155', ativo: false },
]

test('filtrarFornecedores busca por nome sem acento e caixa e por CNPJ', () => {
  assert.deepEqual(filtrarFornecedores(LISTA, { busca: 'ALFA' }).map((item) => item.id), [1])
  assert.deepEqual(filtrarFornecedores(LISTA, { busca: 'consolidadora' }).map((item) => item.id), [1])
  assert.deepEqual(filtrarFornecedores(LISTA, { busca: '11.444.777' }).map((item) => item.id), [2])
  assert.deepEqual(filtrarFornecedores(LISTA, { busca: '22333444000155' }).map((item) => item.id), [3])
  assert.deepEqual(filtrarFornecedores(LISTA, { busca: 'zzz' }), [])
  assert.equal(filtrarFornecedores(LISTA, {}).length, 3)
  assert.equal(filtrarFornecedores(null, {}).length, 0)
})

test('filtrarFornecedores combina a situação com a busca', () => {
  assert.deepEqual(filtrarFornecedores(LISTA, { situacao: 'ATIVO' }).map((item) => item.id), [1, 2])
  assert.deepEqual(filtrarFornecedores(LISTA, { situacao: 'INATIVO' }).map((item) => item.id), [3])
  assert.deepEqual(filtrarFornecedores(LISTA, { situacao: 'ATIVO', busca: 'operadora' }).map((item) => item.id), [2])
  assert.deepEqual(filtrarFornecedores(LISTA, { situacao: 'INATIVO', busca: 'operadora' }), [])
})

test('resumirModalidades usa os rótulos em português', () => {
  assert.equal(resumirModalidades(['PIX', 'CARTAO', 'TRANSFERENCIA']), 'Pix, Cartão, Transferência')
  assert.equal(resumirModalidades([]), '')
  assert.equal(resumirModalidades(null), '')
})

test('opcoesDeFornecedor lista só ativos, mas mantém o inativo já vinculado', () => {
  assert.deepEqual(opcoesDeFornecedor(LISTA).map((item) => item.id), [1, 2])
  assert.deepEqual(opcoesDeFornecedor(LISTA, 3).map((item) => item.id), [1, 2, 3])
  assert.deepEqual(opcoesDeFornecedor(LISTA, '3').map((item) => item.id), [1, 2, 3])
  assert.deepEqual(opcoesDeFornecedor(LISTA, '').map((item) => item.id), [1, 2])
  assert.deepEqual(opcoesDeFornecedor(null), [])
})

test('acharFornecedorPorNome casa só fornecedores ativos, ignorando acento e caixa', () => {
  assert.equal(acharFornecedorPorNome(LISTA, 'operadora SOL')?.id, 2)
  assert.equal(acharFornecedorPorNome(LISTA, '  Consolidadora Alfa ')?.id, 1)
  assert.equal(acharFornecedorPorNome(LISTA, 'Viagens Beta'), null)
  assert.equal(acharFornecedorPorNome(LISTA, 'Outra'), null)
  assert.equal(acharFornecedorPorNome(LISTA, ''), null)
  assert.equal(acharFornecedorPorNome(LISTA, null), null)
})
