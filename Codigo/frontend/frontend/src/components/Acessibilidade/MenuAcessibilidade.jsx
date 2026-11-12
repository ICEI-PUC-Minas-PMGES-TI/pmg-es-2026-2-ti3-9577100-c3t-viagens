import { useEffect, useId, useRef, useState } from 'react'
import useAcessibilidade from '../../hooks/useAcessibilidade'
import { NIVEL_FONTE_MAXIMO, percentualDaFonte } from '../../utils/acessibilidade'
import './MenuAcessibilidade.css'

const OPCOES_TEMA = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
  { valor: 'sistema', rotulo: 'Sistema' },
]

function IconeAcessibilidade() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
      <circle cx="12" cy="4.5" r="2" fill="currentColor" />
      <path
        d="M5 8.5l7 1.5 7-1.5M12 10v4.5m0 0l-3 6m3-6l3 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function MenuAcessibilidade() {
  const {
    tema,
    contraste,
    fonte,
    definirTema,
    definirContraste,
    aumentarFonte,
    diminuirFonte,
    restaurar,
  } = useAcessibilidade()

  const [aberto, setAberto] = useState(false)
  const raizRef = useRef(null)
  const botaoRef = useRef(null)
  const painelRef = useRef(null)
  const idPainel = useId()
  const idTitulo = useId()

  const contrasteAlto = contraste === 'alto'
  const percentual = percentualDaFonte(fonte)

  // Fecha com Esc (devolvendo o foco ao botão) e ao clicar fora.
  useEffect(() => {
    if (!aberto) return undefined

    const aoTeclar = (evento) => {
      if (evento.key === 'Escape') {
        setAberto(false)
        botaoRef.current?.focus()
      }
    }
    const aoClicarFora = (evento) => {
      if (raizRef.current && !raizRef.current.contains(evento.target)) setAberto(false)
    }

    document.addEventListener('keydown', aoTeclar)
    document.addEventListener('pointerdown', aoClicarFora)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.removeEventListener('pointerdown', aoClicarFora)
    }
  }, [aberto])

  // Ao abrir, move o foco para o painel (leitores de tela anunciam o título).
  useEffect(() => {
    if (aberto) painelRef.current?.focus()
  }, [aberto])

  return (
    <div className={`a11y${aberto ? ' is-open' : ''}`} ref={raizRef}>
      {aberto && (
        <div
          id={idPainel}
          ref={painelRef}
          className="a11y__painel"
          role="dialog"
          aria-labelledby={idTitulo}
          tabIndex={-1}
        >
          <h2 id={idTitulo} className="a11y__titulo">
            Acessibilidade
          </h2>

          <section className="a11y__grupo" aria-labelledby={`${idTitulo}-tema`}>
            <h3 id={`${idTitulo}-tema`} className="a11y__rotulo">
              Aparência
            </h3>
            <div className="a11y__segmentos" role="radiogroup" aria-labelledby={`${idTitulo}-tema`}>
              {OPCOES_TEMA.map((opcao) => (
                <button
                  key={opcao.valor}
                  type="button"
                  role="radio"
                  aria-checked={tema === opcao.valor}
                  className={`a11y__segmento${tema === opcao.valor ? ' is-ativo' : ''}`}
                  onClick={() => definirTema(opcao.valor)}
                >
                  {opcao.rotulo}
                </button>
              ))}
            </div>
          </section>

          <section className="a11y__grupo">
            <div className="a11y__linha">
              <span id={`${idTitulo}-contraste`} className="a11y__rotulo">
                Alto contraste
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={contrasteAlto}
                aria-labelledby={`${idTitulo}-contraste`}
                className={`a11y__switch${contrasteAlto ? ' is-ativo' : ''}`}
                onClick={() => definirContraste(contrasteAlto ? 'normal' : 'alto')}
              >
                <span className="a11y__switch-bola" aria-hidden="true" />
                <span className="a11y__switch-texto" aria-hidden="true">
                  {contrasteAlto ? 'Ligado' : 'Desligado'}
                </span>
              </button>
            </div>
          </section>

          <section className="a11y__grupo" aria-labelledby={`${idTitulo}-fonte`}>
            <h3 id={`${idTitulo}-fonte`} className="a11y__rotulo">
              Tamanho do texto
            </h3>
            <div className="a11y__fonte">
              <button
                type="button"
                className="a11y__fonte-btn"
                onClick={diminuirFonte}
                disabled={fonte === 0}
                aria-label="Diminuir tamanho do texto"
              >
                <span aria-hidden="true">A−</span>
              </button>
              <output className="a11y__fonte-valor" aria-live="polite">
                {percentual}
              </output>
              <button
                type="button"
                className="a11y__fonte-btn a11y__fonte-btn--mais"
                onClick={aumentarFonte}
                disabled={fonte === NIVEL_FONTE_MAXIMO}
                aria-label="Aumentar tamanho do texto"
              >
                <span aria-hidden="true">A+</span>
              </button>
            </div>
          </section>

          <button type="button" className="a11y__restaurar" onClick={restaurar}>
            Restaurar padrão
          </button>
        </div>
      )}

      <button
        ref={botaoRef}
        type="button"
        className="a11y__botao"
        aria-expanded={aberto}
        aria-controls={aberto ? idPainel : undefined}
        aria-label="Opções de acessibilidade"
        title="Acessibilidade"
        onClick={() => setAberto((valor) => !valor)}
      >
        <IconeAcessibilidade />
      </button>
    </div>
  )
}

export default MenuAcessibilidade
