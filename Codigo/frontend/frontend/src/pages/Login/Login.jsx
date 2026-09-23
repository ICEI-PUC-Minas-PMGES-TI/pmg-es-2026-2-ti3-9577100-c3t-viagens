import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Header from '../../components/Header/Header'
import Footer from '../../components/Footer/Footer'
import { login } from '../../services/auth'
import { iniciarSessao } from '../../services/sessao'
import './Login.css'

function Login() {
  const [form, setForm] = useState({ email: '', senha: '' })
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const cadastroConcluido = location.state?.cadastroConcluido

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  const enviar = async (event) => {
    event.preventDefault()
    setErroEnvio('')

    const errosEncontrados = {}
    if (!form.email.trim()) errosEncontrados.email = 'Informe o e-mail.'
    if (!form.senha) errosEncontrados.senha = 'Informe a senha.'
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    setEnviando(true)
    try {
      const sessao = await login(form.email.trim(), form.senha)
      iniciarSessao(sessao)
      const destino = location.state?.from ?? '/area'
      navigate(destino, { replace: true })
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
            <div className="auth__card auth__card--narrow">
              <span className="auth__eyebrow">Entrar</span>
              <h1>Acesse sua conta</h1>
              <p className="auth__lead">Acompanhe suas solicitações de reserva e o atendimento da C3T.</p>

              {cadastroConcluido && (
                <p className="auth__notice">Conta criada com sucesso! Faça login para continuar.</p>
              )}

              <form className="auth__form" onSubmit={enviar} noValidate>
                <div className="auth__field">
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="voce@email.com"
                    value={form.email}
                    onChange={alterarCampo('email')}
                    aria-invalid={Boolean(erros.email)}
                    aria-describedby={erros.email ? 'erro-email' : undefined}
                    autoFocus
                  />
                  {erros.email && (
                    <span className="auth__error" id="erro-email">
                      {erros.email}
                    </span>
                  )}
                </div>

                <div className="auth__field">
                  <label htmlFor="senha">Senha</label>
                  <input
                    id="senha"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Sua senha"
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

                <div className="auth__actions">
                  <button type="submit" className="btn btn--primary" disabled={enviando}>
                    {enviando ? 'Entrando...' : 'Entrar'}
                  </button>
                  {erroEnvio && (
                    <span className="auth__error auth__error--form" role="alert">
                      {erroEnvio}
                    </span>
                  )}
                </div>
              </form>

              <p className="auth__switch">
                Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default Login