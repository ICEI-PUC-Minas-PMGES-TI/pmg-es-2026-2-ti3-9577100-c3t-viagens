export const MAX_NOME = 150
export const MAX_EMAIL = 150
export const MIN_SENHA = 6
export const MAX_SENHA_BYTES = 72

export const PERFIS = [
  {
    value: 'ADMINISTRADOR',
    label: 'Administrador',
    descricao: 'Acesso total, inclusive usuários, fornecedores, financeiro e relatórios.',
  },
  {
    value: 'ATENDENTE',
    label: 'Atendente',
    descricao: 'Clientes, solicitações, viagens, vouchers, pacotes e destinos.',
  },
]

export const ROTULO_PERFIL = Object.fromEntries(PERFIS.map((perfil) => [perfil.value, perfil.label]))

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function formUsuarioVazio() {
  return { nome: '', email: '', tipo: '', senha: '', ativo: true }
}

export function formDoUsuario(usuario) {
  return {
    nome: usuario.nome ?? '',
    email: usuario.email ?? '',
    tipo: usuario.tipo ?? '',
    senha: '',
    ativo: usuario.ativo !== false,
  }
}

export function tamanhoEmBytes(texto) {
  return new TextEncoder().encode(texto ?? '').length
}

export function validarUsuario(form, { editando = false } = {}) {
  const erros = {}
  const nome = (form.nome ?? '').trim()
  const email = (form.email ?? '').trim()
  const senha = form.senha ?? ''

  if (!nome) {
    erros.nome = 'Informe o nome completo.'
  } else if (nome.length > MAX_NOME) {
    erros.nome = `O nome deve ter no máximo ${MAX_NOME} caracteres.`
  }

  if (!email) {
    erros.email = 'Informe o e-mail.'
  } else if (email.length > MAX_EMAIL) {
    erros.email = `O e-mail deve ter no máximo ${MAX_EMAIL} caracteres.`
  } else if (!EMAIL_REGEX.test(email)) {
    erros.email = 'Informe um e-mail válido.'
  }

  if (!PERFIS.some((perfil) => perfil.value === form.tipo)) {
    erros.tipo = 'Selecione o perfil do usuário.'
  }

  if (!senha.trim()) {
    if (!editando) erros.senha = 'Informe a senha inicial.'
  } else if (senha.length < MIN_SENHA) {
    erros.senha = `A senha deve ter pelo menos ${MIN_SENHA} caracteres.`
  } else if (tamanhoEmBytes(senha) > MAX_SENHA_BYTES) {
    erros.senha = 'A senha é longa demais. Use no máximo 72 bytes.'
  }

  return erros
}

export function montarUsuario(form, { editando = false } = {}) {
  const senha = form.senha ?? ''
  const dados = {
    nome: (form.nome ?? '').trim(),
    email: (form.email ?? '').trim().toLowerCase(),
    tipo: form.tipo,
    ativo: Boolean(form.ativo),
  }
  if (!editando || senha.trim()) {
    dados.senha = senha
  }
  return dados
}

function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function filtrarUsuarios(usuarios, { busca = '', perfil = '' } = {}) {
  const termo = normalizar(busca).trim()
  return usuarios.filter((usuario) => {
    if (perfil && usuario.tipo !== perfil) return false
    if (!termo) return true
    return normalizar(usuario.nome).includes(termo) || normalizar(usuario.email).includes(termo)
  })
}

export function contarAtivos(usuarios) {
  return usuarios.filter((usuario) => usuario.ativo !== false).length
}

export function iniciais(nome) {
  const partes = String(nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0].charAt(0)
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : ''
  return (primeira + ultima).toUpperCase()
}
