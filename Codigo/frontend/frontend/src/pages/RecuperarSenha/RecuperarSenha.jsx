import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { redefinirSenha } from '../../services/auth'
import { apenasDigitos, cpfValido } from '../../utils/format'
import './RecuperarSenha.css'

const ETAPAS = [
  { id: 'email', rotulo: 'E-mail' },
  { id: 'cpf', rotulo: 'CPF' },
  { id: 'senha', rotulo: 'Nova senha' },
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TAMANHO_MIN_SENHA = 6

// Campo do backend (RedefinirSenhaRequestDTO) -> campo do formulario.
const CAMPO_DO_BACKEND = { email: 'email', documento: 'cpf', novaSenha: 'senha' }
const ETAPA_DO_CAMPO = { email: 0, cpf: 1, senha: 2 }

function mascaraCpf(valor) {
  return apenasDigitos(valor)
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
}

function forcaSenha(senha) {
  if (!senha) return { nivel: 0, rotulo: '' }
  let pontos = 0
  if (senha.length >= TAMANHO_MIN_SENHA) pontos++
  if (senha.length >= 10) pontos++
  if (/[a-z]/.test(senha) && /[A-Z]/.test(senha)) pontos++
  if (/\d/.test(senha) && /[^A-Za-z0-9]/.test(senha)) pontos++
  if (senha.length < TAMANHO_MIN_SENHA) return { nivel: 1, rotulo: 'Muito curta' }
  const rotulos = ['', 'Fraca', 'Razoável', 'Boa', 'Forte']
  const nivel = Math.max(1, pontos)
  return { nivel, rotulo: rotulos[nivel] }
}

function validar(etapa, form) {
  const erros = {}
  if (etapa === 0) {
    if (!form.email.trim()) erros.email = 'Informe o e-mail da sua conta.'
    else if (!EMAIL_REGEX.test(form.email.trim())) erros.email = 'Esse e-mail não parece válido.'
  }
  if (etapa === 1) {
    if (!form.cpf.trim()) erros.cpf = 'Informe o CPF do cadastro.'
    else if (!cpfValido(form.cpf)) erros.cpf = 'Esse CPF não parece válido. Confira os números.'
  }
  if (etapa === 2) {
    if (!form.senha) erros.senha = 'Crie uma nova senha.'
    else if (form.senha.length < TAMANHO_MIN_SENHA)
      erros.senha = `A senha deve ter no mínimo ${TAMANHO_MIN_SENHA} caracteres.`
    if (!form.confirmar) erros.confirmar = 'Repita a senha para confirmar.'
    else if (form.confirmar !== form.senha) erros.confirmar = 'As senhas não coincidem.'
  }
  return erros
}

function Icone({ nome }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }
  switch (nome) {
    case 'email':
      return (
        <svg {...props}>
          <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      )
    case 'cpf':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="11" r="2" />
          <path d="M6 16c.6-1.4 1.8-2 3-2s2.4.6 3 2M14.5 10h3.5M14.5 13.5H18" />
        </svg>
      )
    case 'cadeado':
      return (
        <svg {...props}>
          <rect x="5" y="10.5" width="14" height="9.5" rx="1.8" />
          <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" />
        </svg>
      )
    case 'olho':
      return (
        <svg {...props}>
          <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )
    case 'olho-fechado':
      return (
        <svg {...props}>
          <path d="M3 3l18 18M10.6 6.2A9.7 9.7 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 7.6A17 17 0 0 0 2 12s3.6 6 10 6c1.6 0 3-.4 4.3-1" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
      )
    case 'check':
      return (
        <svg {...props} strokeWidth={2.4}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )
    case 'alerta':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5M12 16.2v.1" />
        </svg>
      )
    default:
      return null
  }
}

function Stepper({ etapa }) {
  return (
    <ol className="rs-stepper" aria-label="Progresso da recuperação de senha">
      {ETAPAS.map((e, i) => {
        const estado = i < etapa ? 'is-done' : i === etapa ? 'is-active' : ''
        return (
          <li
            key={e.id}
            className={`rs-stepper__item ${estado}`}
            aria-current={i === etapa ? 'step' : undefined}
          >
            <span className="rs-stepper__bolha">
              {i < etapa ? <Icone nome="check" /> : i + 1}
            </span>
            <span className="rs-stepper__rotulo">{e.rotulo}</span>
          </li>
        )
      })}
    </ol>
  )
}

function Campo({ id, rotulo, icone, erro, valido, children, extra }) {
  return (
    <div className={`rs-field${erro ? ' rs-field--erro' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <div className="rs-input">
        {children}
        <span className="rs-input__icone">
          <Icone nome={icone} />
        </span>
        {valido && !erro && (
          <span className="rs-input__ok" aria-hidden="true">
            <Icone nome="check" />
          </span>
        )}
        {extra}
      </div>
      {erro && (
        <span className="rs-field__erro" id={`erro-${id}`} role="alert">
          {erro}
        </span>
      )}
    </div>
  )
}

function Sucesso({ email }) {
  return (
    <div className="rs-sucesso">
      <svg className="rs-sucesso__selo" viewBox="0 0 80 80" aria-hidden="true">
        <circle className="rs-sucesso__circulo" cx="40" cy="40" r="35" fill="none" strokeWidth="4" />
        <path className="rs-sucesso__tique" d="M25 41l10 10 21-22" fill="none" strokeWidth="5" />
      </svg>
      <h1>Senha redefinida!</h1>
      <p className="rs-lead">Tudo certo. Agora é só entrar com sua nova senha.</p>
      <Link
        to="/login"
        state={{ senhaRedefinida: true, email }}
        className="btn btn--primary rs-btn-bloco"
      >
        Ir para o login
      </Link>
    </div>
  )
}

function RecuperarSenha() {
  const location = useLocation()
  const [etapa, setEtapa] = useState(0)
  const [direcao, setDirecao] = useState('avancar')
  const [form, setForm] = useState({
    email: location.state?.email ?? '',
    cpf: '',
    senha: '',
    confirmar: '',
  })
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [concluido, setConcluido] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const alterar = (campo, mascara) => (event) => {
    const valor = mascara ? mascara(event.target.value) : event.target.value
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
    setAviso('')
  }

  const irParaEtapa = (destino) => {
    setDirecao(destino > etapa ? 'avancar' : 'voltar')
    setEtapa(destino)
  }

  const enviar = async () => {
    setEnviando(true)
    setAviso('')
    try {
      await redefinirSenha(form.email.trim(), apenasDigitos(form.cpf), form.senha)
      setConcluido(true)
    } catch (erro) {
      const campo = CAMPO_DO_BACKEND[erro.campo]
      if (campo) {
        setErros({ [campo]: erro.message })
        irParaEtapa(ETAPA_DO_CAMPO[campo])
      } else if (erro.status) {
        // Dados que nao conferem ou bloqueio temporario: volta ao inicio com o aviso.
        setAviso(erro.message)
        irParaEtapa(0)
      } else {
        // Falha de rede: mantem a etapa para o cliente tentar de novo.
        setAviso(erro.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  const avancar = (event) => {
    event.preventDefault()
    const errosEncontrados = validar(etapa, form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }
    setErros({})
    if (etapa < ETAPAS.length - 1) {
      irParaEtapa(etapa + 1)
    } else {
      enviar()
    }
  }

  const voltar = () => {
    setErros({})
    setAviso('')
    irParaEtapa(etapa - 1)
  }

  const forca = forcaSenha(form.senha)
  const senhasIguais = form.confirmar.length > 0 && form.confirmar === form.senha
  const titulos = [
    ['Esqueceu a senha?', 'Informe o e-mail da sua conta para começarmos.'],
    ['Confirme sua identidade', 'Digite o CPF que você usou no cadastro.'],
    ['Crie uma nova senha', 'Escolha uma senha que você consiga lembrar.'],
  ]

  return (
    <main className="rs-page">
      <div className="rs-grid">
        <aside className="rs-hero">
          <img
            src="https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=1100&q=80"
            alt=""
          />
          <div className="rs-hero__overlay" aria-hidden="true" />
          <Link to="/login" className="rs-hero__voltar">
            <span aria-hidden="true">&larr;</span> Voltar para o login
          </Link>
          <div className="rs-hero__texto">
            <h2>Recupere seu acesso em menos de um minuto.</h2>
            <p>Sem e-mail, sem espera: você confirma seus dados e já define a nova senha.</p>
          </div>
        </aside>

        <section className="rs-lado-form">
          <div className="rs-card">
            {concluido ? (
              <Sucesso email={form.email.trim()} />
            ) : (
              <>
                <Stepper etapa={etapa} />

                {aviso && (
                  <p className="rs-aviso" role="alert">
                    <Icone nome="alerta" />
                    <span>{aviso}</span>
                  </p>
                )}

                <form
                  key={etapa}
                  className={`rs-etapa rs-etapa--${direcao}`}
                  onSubmit={avancar}
                  noValidate
                >
                  <h1>{titulos[etapa][0]}</h1>
                  <p className="rs-lead">{titulos[etapa][1]}</p>

                  {etapa === 0 && (
                    <Campo id="email" rotulo="E-mail" icone="email" erro={erros.email}>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="voce@email.com"
                        value={form.email}
                        onChange={alterar('email')}
                        aria-invalid={Boolean(erros.email)}
                        aria-describedby={erros.email ? 'erro-email' : undefined}
                        autoFocus
                      />
                    </Campo>
                  )}

                  {etapa === 1 && (
                    <>
                      <Campo
                        id="cpf"
                        rotulo="CPF"
                        icone="cpf"
                        erro={erros.cpf}
                        valido={cpfValido(form.cpf)}
                      >
                        <input
                          id="cpf"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="000.000.000-00"
                          value={form.cpf}
                          onChange={alterar('cpf', mascaraCpf)}
                          aria-invalid={Boolean(erros.cpf)}
                          aria-describedby={erros.cpf ? 'erro-cpf' : undefined}
                          autoFocus
                        />
                      </Campo>
                      <p className="rs-dica">
                        Não cadastrou CPF? Fale com a nossa equipe para redefinir sua senha.
                      </p>
                    </>
                  )}

                  {etapa === 2 && (
                    <>
                      <Campo
                        id="senha"
                        rotulo="Nova senha"
                        icone="cadeado"
                        erro={erros.senha}
                        extra={
                          <button
                            type="button"
                            className="rs-input__olho"
                            onClick={() => setMostrarSenha((v) => !v)}
                            aria-label={mostrarSenha ? 'Ocultar senhas' : 'Mostrar senhas'}
                            aria-pressed={mostrarSenha}
                          >
                            <Icone nome={mostrarSenha ? 'olho-fechado' : 'olho'} />
                          </button>
                        }
                      >
                        <input
                          id="senha"
                          type={mostrarSenha ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Mínimo de 6 caracteres"
                          value={form.senha}
                          onChange={alterar('senha')}
                          aria-invalid={Boolean(erros.senha)}
                          aria-describedby={erros.senha ? 'erro-senha' : undefined}
                          autoFocus
                        />
                      </Campo>

                      <div className="rs-forca" aria-live="polite">
                        <div className={`rs-forca__barras rs-forca--n${forca.nivel}`}>
                          <span />
                          <span />
                          <span />
                          <span />
                        </div>
                        <span className="rs-forca__rotulo">{forca.rotulo}</span>
                      </div>

                      <Campo
                        id="confirmar"
                        rotulo="Repita a nova senha"
                        icone="cadeado"
                        erro={erros.confirmar}
                        valido={senhasIguais}
                      >
                        <input
                          id="confirmar"
                          type={mostrarSenha ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Digite a senha novamente"
                          value={form.confirmar}
                          onChange={alterar('confirmar')}
                          aria-invalid={Boolean(erros.confirmar)}
                          aria-describedby={erros.confirmar ? 'erro-confirmar' : undefined}
                        />
                      </Campo>
                    </>
                  )}

                  <div className="rs-acoes">
                    {etapa > 0 && (
                      <button type="button" className="rs-voltar" onClick={voltar} disabled={enviando}>
                        Voltar
                      </button>
                    )}
                    <button type="submit" className="btn btn--primary rs-continuar" disabled={enviando}>
                      {etapa < ETAPAS.length - 1
                        ? 'Continuar'
                        : enviando
                          ? 'Salvando...'
                          : 'Redefinir senha'}
                    </button>
                  </div>
                </form>

                <p className="rs-rodape">
                  Lembrou a senha? <Link to="/login">Voltar ao login</Link>
                </p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}

export default RecuperarSenha