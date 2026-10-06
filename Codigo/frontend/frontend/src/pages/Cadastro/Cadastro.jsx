import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cadastrarCliente } from '../../services/clientes'
import { login } from '../../services/auth'
import { iniciarSessao } from '../../services/sessao'
import { apenasDigitos, cpfValido } from '../../utils/format'
import './Cadastro.css'

const FORM_INICIAL = { nome: '', email: '', senha: '', confirmarSenha: '', telefone: '', documento: '', preferencias: '' }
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

  if (form.documento.trim() && !cpfValido(form.documento)) {
    erros.documento = 'Informe um CPF válido.'
  }

  if (form.preferencias.trim().length > 500) {
    erros.preferencias = 'As preferências devem ter no máximo 500 caracteres.'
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
        documento: apenasDigitos(form.documento) || null,
        preferencias: form.preferencias.trim() || null,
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
    <main className="auth-page">
      <div className="auth-page__grid">
        <aside className="auth-aside">
          <Link to="/" className="auth-aside__back">
            <span aria-hidden="true">&larr;</span> Voltar para a home
          </Link>

          <div className="auth-aside__body">
            <h1>Sua próxima viagem começa por aqui.</h1>
            <p className="auth-aside__lead">
              Crie sua conta para acompanhar solicitações de reserva e ter um atendimento mais rápido, do
              primeiro contato até a volta para casa.
            </p>

            <div className="auth-aside__route" aria-hidden="true">
              <svg viewBox="0 0 300 110" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M18 92 C 90 20, 210 20, 282 46"
                  stroke="rgba(255,255,255,0.32)"
                  strokeWidth="1.5"
                  strokeDasharray="1 8"
                  strokeLinecap="round"
                />
                <circle cx="18" cy="92" r="4" fill="rgba(255,255,255,0.85)" />
                <circle cx="282" cy="46" r="4" fill="var(--color-blue-600)" />
                <text x="8" y="108" fill="rgba(255,255,255,0.55)" fontSize="10">
                  Você
                </text>
                <text x="248" y="34" fill="rgba(255,255,255,0.55)" fontSize="10">
                  Destino
                </text>
                <g transform="translate(150 32) rotate(18)">
                  <path
                    d="M0 0 L16 3 L2 7 L-1 13 L-4 6 L-11 4 Z"
                    fill="var(--color-blue-600)"
                  />
                </g>
              </svg>
            </div>

            <ul className="auth-aside__benefits">
              <li className="auth-aside__benefit">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8.5L6.5 12L13 4.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Acompanhe suas solicitações de reserva em tempo real
              </li>
              <li className="auth-aside__benefit">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8.5L6.5 12L13 4.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Fale direto com nosso time de atendimento
              </li>
              <li className="auth-aside__benefit">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8.5L6.5 12L13 4.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Tenha o histórico das suas viagens salvo na conta
              </li>
            </ul>
          </div>

          <div className="auth-aside__foot">
            <span>C3T Viagens</span>
            <span>Reserve com confiança</span>
          </div>
        </aside>

        <div className="auth-main">
          <div className="auth__card">
            <span className="auth__eyebrow">Criar conta</span>
            <h1>Cadastre-se na C3T Viagens</h1>
            <p className="auth__lead">Preencha os campos abaixo para começar.</p>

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

              <div className="auth__row auth__row--2-1">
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
              </div>

              <div className="auth__row auth__row--2-1">
                <div className="auth__field">
                  <label htmlFor="preferencias">
                    Preferências de viagem <span className="auth__optional">(opcional)</span>
                  </label>
                  <input
                    id="preferencias"
                    type="text"
                    maxLength={500}
                    placeholder="Ex.: praia, assento na janela"
                    value={form.preferencias}
                    onChange={alterarCampo('preferencias')}
                    aria-invalid={Boolean(erros.preferencias)}
                    aria-describedby={erros.preferencias ? 'erro-preferencias' : undefined}
                  />
                  {erros.preferencias && (
                    <span className="auth__error" id="erro-preferencias">
                      {erros.preferencias}
                    </span>
                  )}
                </div>

                <div className="auth__field">
                  <label htmlFor="documento">
                    CPF <span className="auth__optional">(opcional)</span>
                  </label>
                  <input
                    id="documento"
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="000.000.000-00"
                    value={form.documento}
                    onChange={alterarCampo('documento')}
                    aria-invalid={Boolean(erros.documento)}
                    aria-describedby={erros.documento ? 'erro-documento' : undefined}
                  />
                  {erros.documento && (
                    <span className="auth__error" id="erro-documento">
                      {erros.documento}
                    </span>
                  )}
                </div>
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
      </div>
    </main>
  )
}

export default Cadastro