import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { entrar } from '../../services/auth'
import { iniciarSessao, iniciarSessaoAdmin } from '../../services/sessao'
import './Login.css'

const destinos = [
  {
    nome: 'Paris',
    local: 'Paris, França',
    imagem:
      'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Fernando de Noronha',
    local: 'Pernambuco, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=900&q=80',
  },
  {
    nome: 'Porto de Galinhas',
    local: 'Pernambuco, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1597259847845-d4737f7e8e46?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Lençóis Maranhenses',
    local: 'Maranhão, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1672271688662-3a03bbb75ec9?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Jalapão',
    local: 'Tocantins, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=900&q=80',
  },
]

function DestinosCarrossel() {
  const [indice, setIndice] = useState(0)
  const [pausado, setPausado] = useState(false)
  const total = destinos.length
  const temporizador = useRef(null)

  useEffect(() => {
    if (pausado) return undefined
    temporizador.current = setInterval(() => {
      setIndice((atual) => (atual + 1) % total)
    }, 5500)
    return () => clearInterval(temporizador.current)
  }, [pausado, total])

  const irPara = (i) => setIndice((i + total) % total)
  const destinoAtual = destinos[indice]

  return (
    <div
      className="destinos"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
    >
      <div className="destinos__viewport">
        {destinos.map((d, i) => (
          <figure
            key={d.nome}
            className={`destinos__slide${i === indice ? ' is-active' : ''}`}
            aria-hidden={i !== indice}
          >
            <img src={d.imagem} alt={`${d.nome}, ${d.local}`} loading={i === 0 ? 'eager' : 'lazy'} />
          </figure>
        ))}

        <div className="destinos__overlay" aria-hidden="true" />

        <div className="destinos__info" key={destinoAtual.nome}>
          <h3 className="destinos__nome">{destinoAtual.nome}</h3>
        </div>

        <button type="button" className="destinos__seta destinos__seta--voltar" onClick={() => irPara(indice - 1)} aria-label="Destino anterior">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button type="button" className="destinos__seta destinos__seta--avancar" onClick={() => irPara(indice + 1)} aria-label="Próximo destino">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="destinos__indicadores">
        {destinos.map((d, i) => (
          <button
            key={d.nome}
            type="button"
            className={`destinos__indicador${i === indice ? ' is-active' : ''}`}
            onClick={() => irPara(i)}
            aria-label={`Ver ${d.nome}`}
          />
        ))}
      </div>
    </div>
  )
}

function Login() {
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email ?? '', senha: '' })
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const navigate = useNavigate()

  const cadastroConcluido = location.state?.cadastroConcluido
  const senhaRedefinida = location.state?.senhaRedefinida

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
      const { perfil, sessao } = await entrar(form.email.trim(), form.senha)
      const origem = location.state?.from
      const origemEhAdmin = origem?.startsWith('/admin')

      if (perfil === 'admin') {
        iniciarSessaoAdmin(sessao)
        navigate(origemEhAdmin ? origem : '/admin', { replace: true })
      } else {
        iniciarSessao(sessao)
        navigate(origem && !origemEhAdmin ? origem : '/area', { replace: true })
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
    <main className="auth-page">
      <div className="auth-page__grid">
        <aside className="auth-page__panel">
          <nav className="auth-page__navbar" aria-label="Navegação">
            <Link to="/" className="auth-page__back">
              <span aria-hidden="true">&larr;</span> Voltar para a home
            </Link>
          </nav>
          <DestinosCarrossel />
        </aside>

        <section className="auth-page__form-side">
          <div className="auth__card">
            <h1>Acesse sua conta</h1>
            <p className="auth__lead">Entre com seus dados para continuar.</p>

            {cadastroConcluido && (
              <p className="auth__notice">Conta criada com sucesso! Faça login para continuar.</p>
            )}

            {senhaRedefinida && (
              <p className="auth__notice">Senha redefinida com sucesso! Entre com a nova senha.</p>
            )}

            <form className="auth__form" onSubmit={enviar} noValidate>
              <div className="auth__field">
                <label htmlFor="email">E-mail</label>
                <div className="auth__input-wrap">
                  <input
                    id="email"
                    type="email"
                    placeholder="voce@email.com"
                    value={form.email}
                    onChange={alterarCampo('email')}
                    aria-invalid={Boolean(erros.email)}
                    aria-describedby={erros.email ? 'erro-email' : undefined}
                    autoFocus={!form.email}
                  />
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="m4 7 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                {erros.email && (
                  <span className="auth__error" id="erro-email">
                    {erros.email}
                  </span>
                )}
              </div>

              <div className="auth__field">
                <div className="auth__label-row">
                  <label htmlFor="senha">Senha</label>
                  <Link to="/recuperar-senha" state={{ email: form.email.trim() }} className="auth__forgot">
                    Esqueci minha senha
                  </Link>
                </div>
                <div className="auth__input-wrap">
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
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="5" y="10.5" width="14" height="9.5" rx="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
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
        </section>
      </div>
    </main>
  )
}

export default Login