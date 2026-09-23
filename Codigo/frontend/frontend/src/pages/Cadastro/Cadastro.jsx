import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../../components/Header/Header'
import Footer from '../../components/Footer/Footer'
import { cadastrarCliente } from '../../services/clientes'
import { login } from '../../services/auth'
import { iniciarSessao } from '../../services/sessao'
import './Cadastro.css'

const FORM_INICIAL = { nome: '', email: '', senha: '', confirmarSenha: '', telefone: '' }
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validar(form) {
  const erros = {}

  if (!form.nome.trim()) {
    erros.nome = 'Informe o nome completo.'
  } else if (form.nome.trim().length > 150) {
    erros.nome = 'O nome deve ter no máximo 150 caracteres.'
  }

  if (!form.email.trim()) {
    erros.email = 'Informe o e-mail.'
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    erros.email = 'Informe um e-mail válido.'
  }

  if (!form.senha) {
    erros.senha = 'Informe uma senha.'
  } else if (form.senha.length < 6) {
    erros.senha = 'A senha deve ter no mínimo 6 caracteres.'
  }

  if (form.confirmarSenha !== form.senha) {
    erros.confirmarSenha = 'As senhas não coincidem.'
  }

  return erros
}

function Cadastro() {
  const [form, setForm] = useState(FORM_INICIAL)
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const navigate = useNavigate()

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  const enviar = async (event) => {
    event.preventDefault()
    setErroEnvio('')

    const errosEncontrados = validar(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    setEnviando(true)
    try {
      await cadastrarCliente({
        nome: form.nome.trim(),
        email: form.email.trim(),
        senha: form.senha,
        telefone: form.telefone.trim() || null,
      })

      // Cadastro concluido: autentica automaticamente para levar o cliente
      // direto para a area dele, reaproveitando o endpoint de login.
      try {
        const sessao = await login(form.email.trim(), form.senha)
        iniciarSessao(sessao)
        navigate('/area', { state: { boasVindas: true }, replace: true })
      } catch {
        navigate('/login', { state: { cadastroConcluido: true }, replace: true })
      }
    } catch (erro) {
      if (erro.campo) {
        setErros({ [erro.campo]: erro.message })
      } else {
        setErroEnvio(erro.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Header />
      <main className="auth-page">
        <div className="auth-page__top">
          <div className="container auth-page__nav">
            <Link to="/" className="auth-page__back">
              <span aria-hidden="true">&larr;</span> Voltar para a home
            </Link>
          </div>
        </div>

        <section className="auth">
          <div className="container auth__container">
            <div className="auth__card">
              <span className="auth__eyebrow">Criar conta</span>
              <h1>Cadastre-se na C3T Viagens</h1>
              <p className="auth__lead">
                Crie sua conta para acompanhar as suas solicitações de reserva e agilizar o atendimento.
              </p>

              <form className="auth__form" onSubmit={enviar} noValidate>
                <div className="auth__field">
                  <label htmlFor="nome">Nome completo</label>
                  <input
                    id="nome"
                    type="text"
                    maxLength={150}
                    placeholder="Seu nome"
                    value={form.nome}
                    onChange={alterarCampo('nome')}
                    aria-invalid={Boolean(erros.nome)}
                    aria-describedby={erros.nome ? 'erro-nome' : undefined}
                  />
                  {erros.nome && (
                    <span className="auth__error" id="erro-nome">
                      {erros.nome}
                    </span>
                  )}
                </div>

                <div className="auth__field">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    maxLength={150}
                    placeholder="voce@email.com"
                    value={form.email}
                    onChange={alterarCampo('email')}
                    aria-invalid={Boolean(erros.email)}
                    aria-describedby={erros.email ? 'erro-email' : undefined}
                  />
                  {erros.email && (
                    <span className="auth__error" id="erro-email">
                      {erros.email}
                    </span>
                  )}
                </div>

                <div className="auth__field">
                  <label htmlFor="telefone">
                    Telefone <span className="auth__optional">(opcional)</span>
                  </label>
                  <input
                    id="telefone"
                    type="tel"
                    maxLength={20}
                    placeholder="(11) 90000-0000"
                    value={form.telefone}
                    onChange={alterarCampo('telefone')}
                  />
                </div>

                <div className="auth__row">
                  <div className="auth__field">
                    <label htmlFor="senha">Senha</label>
                    <input
                      id="senha"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Mínimo de 6 caracteres"
                      value={form.senha}
                      onChange={alterarCampo('senha')}
                      aria-invalid={Boolean(erros.senha)}
                      aria-describedby={erros.senha ? 'erro-senha' : undefined}
                    />
                    {erros.senha && (
                      <span className="auth__error" id="erro-senha">
                        {erros.senha}
                      </span>
                    )}
                  </div>

                  <div className="auth__field">
                    <label htmlFor="confirmarSenha">Confirmar senha</label>
                    <input
                      id="confirmarSenha"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repita a senha"
                      value={form.confirmarSenha}
                      onChange={alterarCampo('confirmarSenha')}
                      aria-invalid={Boolean(erros.confirmarSenha)}
                      aria-describedby={erros.confirmarSenha ? 'erro-confirmarSenha' : undefined}
                    />
                    {erros.confirmarSenha && (
                      <span className="auth__error" id="erro-confirmarSenha">
                        {erros.confirmarSenha}
                      </span>
                    )}
                  </div>
                </div>

                <div className="auth__actions">
                  <button type="submit" className="btn btn--primary" disabled={enviando}>
                    {enviando ? 'Criando conta...' : 'Criar conta'}
                  </button>
                  {erroEnvio && (
                    <span className="auth__error auth__error--form" role="alert">
                      {erroEnvio}
                    </span>
                  )}
                </div>
              </form>

              <p className="auth__switch">
                Já tem uma conta? <Link to="/login">Entrar</Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default Cadastro