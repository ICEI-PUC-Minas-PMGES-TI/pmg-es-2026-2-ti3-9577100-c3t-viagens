import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import './AbasDeslizantes.css'

/**
 * Abas com um "marcador" que desliza até a aba ativa (em vez de trocar o fundo de uma vez).
 * Mantém a semântica ARIA de tablist (setas do teclado, aria-selected, aria-controls) para
 * que a página continue acessível. `abas`: [{ key, label, icon }] — `icon` é um path SVG 24x24.
 */
function AbasDeslizantes({ abas, ativa, aoSelecionar, rotulo }) {
  const lista = useRef(null)
  const botoes = useRef({})
  const [marcador, setMarcador] = useState({ x: 0, largura: 0, pronto: false })

  const medir = useCallback(() => {
    const botao = botoes.current[ativa]
    if (!botao) return
    setMarcador({ x: botao.offsetLeft, largura: botao.offsetWidth, pronto: true })
  }, [ativa])

  useLayoutEffect(() => {
    medir()
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (observador && lista.current) observador.observe(lista.current)
    window.addEventListener('resize', medir)
    // As fontes da página podem carregar depois do primeiro desenho e mudar a largura das abas.
    document.fonts?.ready?.then(medir)
    return () => {
      observador?.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [medir])

  const aoTeclar = (evento) => {
    const indice = abas.findIndex((aba) => aba.key === ativa)
    const destino = { ArrowRight: indice + 1, ArrowLeft: indice - 1, Home: 0, End: abas.length - 1 }[evento.key]
    if (destino === undefined) return
    evento.preventDefault()
    const proxima = abas[(destino + abas.length) % abas.length]
    aoSelecionar(proxima.key)
    botoes.current[proxima.key]?.focus()
  }

  return (
    <div className="abas" role="tablist" aria-label={rotulo} ref={lista} onKeyDown={aoTeclar}>
      <span
        className={`abas__marcador${marcador.pronto ? ' is-pronto' : ''}`}
        aria-hidden="true"
        style={{ width: marcador.largura, transform: `translateX(${marcador.x}px)` }}
      />
      {abas.map((aba) => (
        <button
          key={aba.key}
          ref={(el) => {
            botoes.current[aba.key] = el
          }}
          id={`aba-${aba.key}`}
          type="button"
          role="tab"
          tabIndex={ativa === aba.key ? 0 : -1}
          aria-selected={ativa === aba.key}
          aria-controls={`painel-${aba.key}`}
          className={`abas__aba${ativa === aba.key ? ' is-active' : ''}`}
          onClick={() => aoSelecionar(aba.key)}
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={aba.icon} />
          </svg>
          {aba.label}
        </button>
      ))}
    </div>
  )
}

export default AbasDeslizantes