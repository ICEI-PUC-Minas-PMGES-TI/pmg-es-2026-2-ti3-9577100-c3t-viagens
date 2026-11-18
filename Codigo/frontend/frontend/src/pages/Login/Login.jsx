import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { entrar } from '../../services/auth'
import { iniciarSessao, iniciarSessaoAdmin } from '../../services/sessao'
import logoC3T from '../../assets/logo-c3t.png'
import './Login.css'

const destinos = [
  {
    nome: 'Paris',
    local: 'Paris, França',
    imagem:
      'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?q=80&w=900&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Fernando de Noronha',
    local: 'Pernambuco, Brasil',
    imagem: 'https://images.unsplash.com/photo-1583212292454-1fe6229603b7?auto=format&fit=crop&w=1200&q=80',
  },
  {
    nome: 'Porto de Galinhas',
    local: 'Pernambuco, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1597259847845-d4737f7e8e46?q=80&w=1000&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Lençóis Maranhenses',
    local: 'Maranhão, Brasil',
    imagem:
      'https://images.unsplash.com/photo-1672271688662-3a03bbb75ec9?q=80&w=900&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D',
  },
  {
    nome: 'Jalapão',
    local: 'Tocantins, Brasil',
    imagem: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=1200&q=80',
  },
]

const DURACAO_MS = 6000

const prefereMovimentoReduzido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/* ---------- Ícones (tamanho também em atributos: nunca "estouram" se o CSS falhar) ---------- */

const Icone = ({ children, tamanho = 18, ...resto }) => (
  <svg
    viewBox="0 0 24 24"
    width={tamanho}
    height={tamanho}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...resto}
  >
    {children}
  </svg>
)

const Aviao = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
  </svg>
)


const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const aleatoria = () => ALFABETO[Math.floor(Math.random() * ALFABETO.length)]

/**
 * Quadro de partidas: cada letra gira por algumas letras aleatórias antes de "assentar" na final,
 * em cascata da esquerda para a direita. Com movimento reduzido mostra o texto direto.
 * O nome completo é exposto por aria-label; as letras animadas ficam escondidas dos leitores de tela.
 */
function QuadroPartidas({ texto }) {
  const alvo = useMemo(() => [...texto.toUpperCase()], [texto])
  const [letras, setLetras] = useState(alvo)

  useEffect(() => {
    if (prefereMovimentoReduzido()) {
      setLetras(alvo)
      return undefined
    }
    let passo = 0
    const id = setInterval(() => {
      passo += 1
      const proximas = alvo.map((c, i) => (c === ' ' || passo >= 5 + i * 2 ? c : aleatoria()))
      setLetras(proximas)
      if (alvo.every((_, i) => passo >= 5 + i * 2)) clearInterval(id)
    }, 55)
    return () => clearInterval(id)
  }, [alvo])

  // agrupa por palavra: quebra de linha só entre palavras
  const palavras = []
  let atual = []
  letras.forEach((c, i) => {
    if (alvo[i] === ' ') {
      palavras.push(atual)
      atual = []
    } else {
      atual.push({ c, i })
    }
  })
  palavras.push(atual)

  return (
    <h2 className="lg-flap" aria-label={texto}>
      {palavras.map((grupo, g) => (
        <span className="lg-flap__word" key={g} aria-hidden="true">
          {grupo.map(({ c, i }) => (
            <span className="lg-flap__tile" key={`${i}-${c}`}>
              {c}
            </span>
          ))}
        </span>
      ))}
    </h2>
  )
}

/* ---------- Semente estável (usada no código do passageiro) ---------- */

const semente = (texto) => {
  let h = 2166136261
  for (const c of texto) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/* ---------- Rota de voo ao vivo: o avião avança conforme o formulário é preenchido ---------- */

// curva quadrática (origem -> controle -> destino) no viewBox 260x72
const P0 = [16, 58]
const P1 = [130, -18]
const P2 = [244, 58]
const CURVA = `M${P0[0]} ${P0[1]} Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`

const pontoNaCurva = (t) => {
  const u = 1 - t
  const x = u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0]
  const y = u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]
  const dx = 2 * u * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0])
  const dy = 2 * u * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])
  return { x, y, angulo: (Math.atan2(dy, dx) * 180) / Math.PI + 90 }
}

const statusDaRota = (p, negado) => {
  if (negado) return 'Rota recusada'
  if (p >= 1) return 'Decolando'
  if (p >= 0.75) return 'Pronto para decolar'
  if (p >= 0.35) return 'Check-in em andamento'
  if (p > 0) return 'Check-in iniciado'
  return 'Aguardando dados'
}

function RotaVoo({ progresso, negado }) {
  const [t, setT] = useState(() => (prefereMovimentoReduzido() ? progresso : 0))
  const alvo = useRef(progresso)
  const quadro = useRef(0)

  // suaviza o deslocamento do avião até o ponto-alvo
  useEffect(() => {
    alvo.current = progresso
    if (prefereMovimentoReduzido()) {
      setT(progresso)
      return undefined
    }
    const passo = () => {
      let terminou = false
      setT((atual) => {
        const diff = alvo.current - atual
        if (Math.abs(diff) < 0.002) {
          terminou = true
          return alvo.current
        }
        return atual + diff * 0.09
      })
      if (!terminou) quadro.current = requestAnimationFrame(passo)
    }
    cancelAnimationFrame(quadro.current)
    quadro.current = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro.current)
  }, [progresso])

  const { x, y, angulo } = pontoNaCurva(t)
  const porcento = Math.round(progresso * 100)
  const decolando = progresso >= 1

  return (
    <div
      className={`lg-route2${negado ? ' is-denied' : ''}${decolando ? ' is-takeoff' : ''}`}
      aria-hidden="true"
    >
      <div className="lg-route2__ends">
        <span>Origem</span>
        <span>Destinos</span>
      </div>

      <svg className="lg-route2__svg" viewBox="0 0 260 72" preserveAspectRatio="xMidYMid meet" focusable="false">
        <g className="lg-route2__cloud lg-route2__cloud--a">
          <circle cx="40" cy="22" r="5" />
          <circle cx="47" cy="19" r="6.5" />
          <circle cx="55" cy="22" r="5" />
        </g>
        <g className="lg-route2__cloud lg-route2__cloud--b">
          <circle cx="170" cy="40" r="4" />
          <circle cx="176" cy="37" r="5.5" />
          <circle cx="183" cy="40" r="4" />
        </g>

        <path className="lg-route2__base" d={CURVA} pathLength="1" />
        <path className="lg-route2__trail" d={CURVA} pathLength="1" strokeDasharray={`${t} 2`} />

        {[0.25, 0.5, 0.75].map((m) => {
          const ponto = pontoNaCurva(m)
          return (
            <circle
              key={m}
              className={`lg-route2__wp${t >= m ? ' is-on' : ''}`}
              cx={ponto.x}
              cy={ponto.y}
              r="2.6"
            />
          )
        })}

        <circle className="lg-route2__origin" cx={P0[0]} cy={P0[1]} r="4.2" />
        <g className={`lg-route2__target${t >= 0.98 ? ' is-on' : ''}`}>
          <circle cx={P2[0]} cy={P2[1]} r="4.2" />
          <circle className="lg-route2__ping" cx={P2[0]} cy={P2[1]} r="4.2" />
        </g>

        <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angulo.toFixed(1)})`}>
          <g className="lg-route2__plane">
            <path
              transform="translate(-10 -10) scale(0.83)"
              d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"
            />
          </g>
        </g>
      </svg>

      <div className="lg-route2__foot">
        <span className="lg-route2__status">
          <i />
          {statusDaRota(progresso, negado)}
        </span>
        <span className="lg-route2__pct">{String(porcento).padStart(3, '0')}%</span>
      </div>
    </div>
  )
}

/**
 * Painel de destinos. A troca de slide é guiada pela própria animação da "rota" (o avião percorre
 * o trecho até o próximo destino; ao terminar, avança). Assim, pausar (mouse, foco ou botão) congela
 * o avião exatamente no ponto em que está. Com prefers-reduced-motion começa pausado.
 */
function PainelDestinos() {
  const [indice, setIndice] = useState(0)
  const [interagindo, setInteragindo] = useState(false)
  const [pausaManual, setPausaManual] = useState(prefereMovimentoReduzido)
  const painel = useRef(null)
  const total = destinos.length
  const atual = destinos[indice]
  const parado = interagindo || pausaManual

  const irPara = (i) => setIndice(((i % total) + total) % total)

  // Paralaxe leve da foto conforme o mouse (desligada com movimento reduzido).
  useEffect(() => {
    const el = painel.current
    if (!el || prefereMovimentoReduzido()) return undefined
    let quadro = 0
    const mover = (event) => {
      if (quadro) return
      quadro = requestAnimationFrame(() => {
        quadro = 0
        const caixa = el.getBoundingClientRect()
        el.style.setProperty('--mx', ((event.clientX - caixa.left) / caixa.width - 0.5).toFixed(3))
        el.style.setProperty('--my', ((event.clientY - caixa.top) / caixa.height - 0.5).toFixed(3))
      })
    }
    el.addEventListener('pointermove', mover)
    return () => {
      cancelAnimationFrame(quadro)
      el.removeEventListener('pointermove', mover)
    }
  }, [])

  const ultimo = indice === total - 1
  const segmento = 100 / (total - 1)

  return (
    <aside
      ref={painel}
      className="lg-panel"
      aria-label="Destinos em destaque"
      onMouseEnter={() => setInteragindo(true)}
      onMouseLeave={() => setInteragindo(false)}
      onFocus={() => setInteragindo(true)}
      onBlur={() => setInteragindo(false)}
    >
      <div className="lg-panel__slides">
        {destinos.map((d, i) => (
          <figure key={d.nome} className={`lg-slide${i === indice ? ' is-active' : ''}`} aria-hidden={i !== indice}>
            <img src={d.imagem} alt={`${d.nome}, ${d.local}`} loading={i === 0 ? 'eager' : 'lazy'} />
          </figure>
        ))}
        <div className="lg-panel__veil" aria-hidden="true" />
        <div className="lg-panel__grain" aria-hidden="true" />
      </div>

      {/* arco de voo decorativo com um avião que o percorre continuamente */}
      <div className="lg-arc" aria-hidden="true">
        <svg viewBox="0 0 320 300" width="320" height="300" fill="none">
          <path d="M6 280 C 70 40, 230 10, 314 120" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 7" />
        </svg>
        <span className="lg-arc__plane">
          <Aviao />
        </span>
      </div>

      <header className="lg-panel__top">
        <Link to="/" className="lg-brand">
          <img src={logoC3T} alt="" width="40" height="44" className="brand-logo" />
          <span>
            C3T <i>Viagens</i>
          </span>
        </Link>
        <Link to="/" className="lg-back">
          <span className="lg-back__dot" aria-hidden="true" />
          Voltar para a home
        </Link>
      </header>

      <div className="lg-panel__bottom">
        <p className="lg-eyebrow">
          <span className="lg-live" aria-hidden="true" />
          Check-in aberto · Destino em destaque
        </p>

        <div className="lg-dest">
          <QuadroPartidas texto={atual.nome} />
          <p className="lg-dest__place" key={atual.local}>
            {atual.local}
          </p>
        </div>

        <div className="lg-controls">
          {/* rota: cada parada é um destino; o avião percorre o trecho até a próxima */}
          <div className="lg-route" style={{ '--seg': `${segmento}%`, '--i': indice, '--dur': `${DURACAO_MS}ms` }}>
            <span className="lg-route__track" aria-hidden="true" />
            <span className="lg-route__done" aria-hidden="true" style={{ width: `calc(${indice} * var(--seg))` }} />
            <span
              key={indice}
              className={`lg-route__run${ultimo ? ' is-last' : ''}${parado ? ' is-paused' : ''}`}
              style={{ left: `calc(${indice} * var(--seg))` }}
              onAnimationEnd={(event) => event.target === event.currentTarget && irPara(indice + 1)}
              aria-hidden="true"
            >
              <span className="lg-route__plane">
                <Aviao />
              </span>
            </span>
            <ol className="lg-route__stops">
              {destinos.map((d, i) => (
                <li key={d.nome} style={{ left: `calc(${i} * var(--seg))` }}>
                  <button
                    type="button"
                    className={`lg-stop${i === indice ? ' is-active' : i < indice ? ' is-past' : ''}`}
                    onClick={() => irPara(i)}
                    aria-label={`Ver ${d.nome}`}
                    aria-current={i === indice ? 'true' : undefined}
                  />
                </li>
              ))}
            </ol>
          </div>

          <div className="lg-controls__row">
            <span className="lg-count" aria-hidden="true">
              {String(indice + 1).padStart(2, '0')} <i>/</i> {String(total).padStart(2, '0')}
            </span>
            <div className="lg-controls__btns">
              <button type="button" onClick={() => irPara(indice - 1)} aria-label="Destino anterior">
                <Icone tamanho={18} strokeWidth="2">
                  <path d="M15 6l-6 6 6 6" />
                </Icone>
              </button>
              <button
                type="button"
                onClick={() => setPausaManual((p) => !p)}
                aria-pressed={pausaManual}
                aria-label={pausaManual ? 'Retomar troca automática' : 'Pausar troca automática'}
              >
                <Icone tamanho={16} strokeWidth="2">
                  {pausaManual ? <path d="M8 5.5v13l11-6.5z" /> : <path d="M9 6v12M15 6v12" />}
                </Icone>
              </button>
              <button type="button" onClick={() => irPara(indice + 1)} aria-label="Próximo destino">
                <Icone tamanho={18} strokeWidth="2">
                  <path d="M9 6l6 6-6 6" />
                </Icone>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

function Login() {
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email ?? '', senha: '' })
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [tremer, setTremer] = useState(false)
  const [carimbo, setCarimbo] = useState(null) // null | 'negado' | 'ok'
  const [inclinacao, setInclinacao] = useState({ x: 0, y: 0 })
  const navigate = useNavigate()
  const temporizadores = useRef([])

  useEffect(() => {
    const lista = temporizadores.current
    return () => lista.forEach(clearTimeout)
  }, [])

  const agendar = (fn, ms) => temporizadores.current.push(setTimeout(fn, ms))

  const inclinar = (event) => {
    if (event.pointerType !== 'mouse' || prefereMovimentoReduzido()) return
    const caixa = event.currentTarget.getBoundingClientRect()
    setInclinacao({
      x: (event.clientX - caixa.left) / caixa.width - 0.5,
      y: (event.clientY - caixa.top) / caixa.height - 0.5,
    })
  }

  const passageiro = form.email.split('@')[0].replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 18)
  const codigo = `C3T-${semente(form.email.trim().toLowerCase()).toString(36).toUpperCase().slice(0, 6).padEnd(6, '0')}`

  const emailValido = /\S+@\S+\.\S+/.test(form.email.trim())
  const progresso =
    carimbo === 'ok' || enviando
      ? 1
      : Math.min(
          0.85,
          (form.email ? 0.1 : 0) + (emailValido ? 0.3 : 0) + (form.senha ? 0.25 + Math.min(form.senha.length, 10) * 0.02 : 0),
        )

  const cadastroConcluido = location.state?.cadastroConcluido
  const senhaRedefinida = location.state?.senhaRedefinida

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  const detectarCapsLock = (event) => setCapsLock(Boolean(event.getModifierState?.('CapsLock')))

  const enviar = async (event) => {
    event.preventDefault()
    setErroEnvio('')

    const errosEncontrados = {}
    if (!form.email.trim()) errosEncontrados.email = 'Informe o e-mail.'
    if (!form.senha) errosEncontrados.senha = 'Informe a senha.'
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      setTremer(true)
      return
    }

    setEnviando(true)
    try {
      const { perfil, sessao } = await entrar(form.email.trim(), form.senha)
      const origem = location.state?.from
      const origemEhAdmin = origem?.startsWith('/admin')

      let destino
      if (perfil === 'admin') {
        iniciarSessaoAdmin(sessao)
        destino = origemEhAdmin ? origem : '/admin'
      } else {
        iniciarSessao(sessao)
        destino = origem && !origemEhAdmin ? origem : '/area'
      }

      // Sequência de "embarque liberado": carimbo, canhoto destacado e avião cruzando a tela.
      // Com movimento reduzido, navega na hora.
      if (prefereMovimentoReduzido()) {
        navigate(destino, { replace: true })
      } else {
        setCarimbo('ok')
        agendar(() => navigate(destino, { replace: true }), 1500)
      }
    } catch (erro) {
      setTremer(true)
      setCarimbo('negado')
      agendar(() => setCarimbo((c) => (c === 'negado' ? null : c)), 2400)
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
    <main className="lg-page">
      <div className="lg-grid">
        <PainelDestinos />

        <section
          className="lg-side"
          onPointerMove={inclinar}
          onPointerLeave={() => setInclinacao({ x: 0, y: 0 })}
        >
          <div className="lg-blob lg-blob--a" aria-hidden="true" />
          <div className="lg-blob lg-blob--b" aria-hidden="true" />
          {carimbo === 'ok' && (
            <div className="lg-flyby" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="34" height="34">
                <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
              </svg>
            </div>
          )}

          <div className="lg-tilt" style={{ '--tx': inclinacao.x, '--ty': inclinacao.y }}>
            <div
              className={`lg-pass${tremer ? ' is-shaking' : ''}`}
              onAnimationEnd={(e) => e.animationName === 'lg-shake' && setTremer(false)}
            >
              <form className="lg-pass__form" onSubmit={enviar} noValidate>
                <div className="lg-pass__main">
                  <span className="lg-pass__bar" aria-hidden="true" />

                  <div className="lg-strip lg-in" style={{ '--i': 0 }} aria-hidden="true">
                    <span>Cartão de embarque</span>
                    <span>C3T Viagens</span>
                  </div>

                  <p className="lg-eyebrow lg-eyebrow--light lg-in" style={{ '--i': 1 }}>
                    Bem-vindo de volta
                  </p>
                  <h1 className="lg-in" style={{ '--i': 2 }}>
                    Acesse sua <em>conta</em>
                  </h1>
                  <p className="lg-lead lg-in" style={{ '--i': 3 }}>
                    Entre com seus dados para continuar.
                  </p>

                  {cadastroConcluido && (
                    <p className="lg-notice" role="status">
                      Conta criada com sucesso! Faça login para continuar.
                    </p>
                  )}

                  {senhaRedefinida && (
                    <p className="lg-notice" role="status">
                      Senha redefinida com sucesso! Entre com a nova senha.
                    </p>
                  )}

                  <div className="lg-fields">
                    <div className="lg-field lg-in" style={{ '--i': 4 }}>
                      <label htmlFor="email">E-mail</label>
                      <div className="lg-input">
                        <Icone className="lg-input__icon">
                          <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z" />
                          <path d="m4 7 8 6 8-6" />
                        </Icone>
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          placeholder="voce@email.com"
                          value={form.email}
                          onChange={alterarCampo('email')}
                          aria-invalid={Boolean(erros.email)}
                          aria-describedby={erros.email ? 'erro-email' : undefined}
                          autoFocus={!form.email}
                        />
                      </div>
                      {erros.email && (
                        <span className="lg-error" id="erro-email">
                          {erros.email}
                        </span>
                      )}
                    </div>

                    <div className="lg-field lg-in" style={{ '--i': 5 }}>
                      <div className="lg-label-row">
                        <label htmlFor="senha">Senha</label>
                        <Link to="/recuperar-senha" state={{ email: form.email.trim() }} className="lg-forgot">
                          Esqueci minha senha
                        </Link>
                      </div>
                      <div className="lg-input">
                        <Icone className="lg-input__icon">
                          <rect x="5" y="10.5" width="14" height="9.5" rx="1.8" />
                          <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" />
                        </Icone>
                        <input
                          id="senha"
                          type={mostrarSenha ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Sua senha"
                          value={form.senha}
                          onChange={alterarCampo('senha')}
                          onKeyUp={detectarCapsLock}
                          onKeyDown={detectarCapsLock}
                          onBlur={() => setCapsLock(false)}
                          aria-invalid={Boolean(erros.senha)}
                          aria-describedby={
                            [erros.senha && 'erro-senha', capsLock && 'aviso-caps'].filter(Boolean).join(' ') || undefined
                          }
                        />
                        <button
                          type="button"
                          className="lg-input__toggle"
                          onClick={() => setMostrarSenha((v) => !v)}
                          aria-pressed={mostrarSenha}
                          aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                        >
                          {mostrarSenha ? (
                            <Icone>
                              <path d="M3 3l18 18" />
                              <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6a11.6 11.6 0 0 1-2.6 3.2M6.5 7.6A11.4 11.4 0 0 0 2.5 12c1 1.8 4.5 6 9.5 6a9.6 9.6 0 0 0 4-.9" />
                              <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                            </Icone>
                          ) : (
                            <Icone>
                              <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6S3.5 13.8 2.5 12Z" />
                              <circle cx="12" cy="12" r="3" />
                            </Icone>
                          )}
                        </button>
                      </div>
                      {capsLock && (
                        <span className="lg-hint" id="aviso-caps" role="status">
                          Caps Lock está ativado.
                        </span>
                      )}
                      {erros.senha && (
                        <span className="lg-error" id="erro-senha">
                          {erros.senha}
                        </span>
                      )}
                    </div>
                  </div>

                  {carimbo && (
                    <div className={`lg-stamp lg-stamp--${carimbo}`} aria-hidden="true">
                      {carimbo === 'ok' ? 'Embarque liberado' : 'Dados não conferem'}
                    </div>
                  )}
                </div>

                {/* canhoto: destaca-se do cartão quando o acesso é liberado */}
                <div className={`lg-pass__stub${carimbo === 'ok' ? ' is-torn' : ''}`}>
                  <div className="lg-stub__meta" aria-hidden="true">
                    <div>
                      <span>Passageiro</span>
                      <b>{passageiro || 'A confirmar'}</b>
                    </div>
                    <div>
                      <span>Código</span>
                      <b>{codigo}</b>
                    </div>
                  </div>
                  <RotaVoo progresso={progresso} negado={carimbo === 'negado'} />

                  <div className="lg-actions lg-in" style={{ '--i': 6 }}>
                    <button
                      type="submit"
                      className={`lg-submit${enviando ? ' is-loading' : ''}`}
                      disabled={enviando || carimbo === 'ok'}
                    >
                      <span className="lg-submit__label">
                        {carimbo === 'ok' ? 'Embarcando...' : enviando ? 'Entrando...' : 'Entrar'}
                      </span>
                      <span className="lg-submit__badge" aria-hidden="true">
                        <span className="lg-submit__plane">
                          <Aviao />
                          <Aviao />
                        </span>
                      </span>
                    </button>
                    {erroEnvio && (
                      <span className="lg-error lg-error--form" role="alert">
                        {erroEnvio}
                      </span>
                    )}
                  </div>
                </div>
              </form>
            </div>

            <p className="lg-switch lg-in" style={{ '--i': 7 }}>
              Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

export default Login