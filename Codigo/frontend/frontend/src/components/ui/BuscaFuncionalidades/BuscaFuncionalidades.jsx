import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buscarFuncionalidades } from '../../../utils/buscaFuncionalidades'
import './BuscaFuncionalidades.css'

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M15 15l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function IconArrow() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** True quando o foco está num campo de digitação (para não roubar a tecla "/"). */
function estaDigitando(alvo) {
  if (!alvo) return false
  const tag = alvo.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || alvo.isContentEditable
}

/**
 * Barra de pesquisa de funcionalidades do sistema.
 *
 * O usuário digita o que procura ("voucher", "senha", "comissão"...) e recebe
 * atalhos para as telas que o PERFIL DELE pode abrir. Funciona sem backend: usa
 * o catálogo de `data/funcionalidades.js`.
 *
 * Props
 * - perfil: 'ADMINISTRADOR' | 'ATENDENTE' | 'CLIENTE' | 'VISITANTE'
 * - placeholder: texto do campo (opcional)
 *
 * Teclado: "/" ou Ctrl/⌘ + K focam o campo; ↑ ↓ navegam; Enter abre; Esc fecha.
 * Segue o padrão ARIA "combobox com listbox" para leitores de tela.
 */
function BuscaFuncionalidades({ perfil, placeholder = 'Buscar funcionalidade…' }) {
  const navigate = useNavigate()
  const baseId = useId()
  const listaId = `${baseId}-lista`
  const statusId = `${baseId}-status`

  const raizRef = useRef(null)
  const inputRef = useRef(null)
  const listaRef = useRef(null)

  const [consulta, setConsulta] = useState('')
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(0)

  const resultados = useMemo(() => buscarFuncionalidades(perfil, consulta), [perfil, consulta])
  const temConsulta = consulta.trim().length > 0
  const indiceAtivo = Math.min(ativo, Math.max(resultados.length - 1, 0))
  const idOpcao = (indice) => `${baseId}-opcao-${indice}`

  // Atalhos globais: "/" e Ctrl/⌘+K.
  useEffect(() => {
    const aoTeclar = (event) => {
      const atalhoCtrl = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k'
      const atalhoBarra = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !estaDigitando(event.target)
      if (!atalhoCtrl && !atalhoBarra) return
      event.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
      setAberto(true)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [])

  // Fecha ao clicar/tocar fora.
  useEffect(() => {
    if (!aberto) return undefined
    const aoClicarFora = (event) => {
      if (!raizRef.current?.contains(event.target)) setAberto(false)
    }
    document.addEventListener('pointerdown', aoClicarFora)
    return () => document.removeEventListener('pointerdown', aoClicarFora)
  }, [aberto])

  // Mantém a opção ativa visível na lista rolável.
  useEffect(() => {
    if (!aberto) return
    listaRef.current?.querySelector(`[data-indice="${indiceAtivo}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [aberto, indiceAtivo])

  const abrirItem = (item) => {
    if (!item) return
    setAberto(false)
    setConsulta('')
    setAtivo(0)
    inputRef.current?.blur()
    navigate(item.to)
  }

  const aoMudarTexto = (event) => {
    setConsulta(event.target.value)
    setAtivo(0)
    setAberto(true)
  }

  const aoTeclarNoCampo = (event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (!aberto) setAberto(true)
        else setAtivo((indice) => (resultados.length ? (indice + 1) % resultados.length : 0))
        break
      case 'ArrowUp':
        event.preventDefault()
        if (!aberto) setAberto(true)
        else setAtivo((indice) => (resultados.length ? (indice - 1 + resultados.length) % resultados.length : 0))
        break
      case 'Home':
        if (aberto && resultados.length) {
          event.preventDefault()
          setAtivo(0)
        }
        break
      case 'End':
        if (aberto && resultados.length) {
          event.preventDefault()
          setAtivo(resultados.length - 1)
        }
        break
      case 'Enter':
        if (aberto && resultados[indiceAtivo]) {
          event.preventDefault()
          abrirItem(resultados[indiceAtivo])
        }
        break
      case 'Escape':
        if (aberto) {
          event.preventDefault()
          setAberto(false)
        } else if (consulta) {
          event.preventDefault()
          setConsulta('')
        } else {
          inputRef.current?.blur()
        }
        break
      default:
    }
  }

  const mensagemStatus = !aberto
    ? ''
    : resultados.length === 0
      ? 'Nenhuma funcionalidade encontrada.'
      : `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}. Use as setas para navegar e Enter para abrir.`

  return (
    <div className="busca-func" ref={raizRef}>
      <div className={`busca-func__campo${aberto ? ' is-open' : ''}`}>
        <span className="busca-func__icone">
          <IconSearch />
        </span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          className="busca-func__input"
          value={consulta}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          aria-label="Buscar funcionalidade do sistema"
          aria-autocomplete="list"
          aria-expanded={aberto}
          aria-controls={listaId}
          aria-activedescendant={aberto && resultados.length ? idOpcao(indiceAtivo) : undefined}
          aria-describedby={statusId}
          onChange={aoMudarTexto}
          onFocus={() => setAberto(true)}
          onKeyDown={aoTeclarNoCampo}
        />
        <kbd className="busca-func__atalho" aria-hidden="true">
          /
        </kbd>
      </div>

      <span id={statusId} className="busca-func__sr" role="status" aria-live="polite">
        {mensagemStatus}
      </span>

      {aberto && (
        <div className="busca-func__painel">
          {resultados.length > 0 && (
            <div className="busca-func__titulo" aria-hidden="true">
              {temConsulta ? 'Resultados' : 'Sugestões'}
            </div>
          )}

          <ul id={listaId} ref={listaRef} role="listbox" aria-label="Funcionalidades encontradas" className="busca-func__lista">
            {resultados.map((item, indice) => (
              <li
                key={item.key}
                id={idOpcao(indice)}
                role="option"
                data-indice={indice}
                aria-selected={indice === indiceAtivo}
                className={`busca-func__opcao${indice === indiceAtivo ? ' is-active' : ''}`}
                onMouseMove={() => indice !== indiceAtivo && setAtivo(indice)}
                // mouseDown evita que o input perca o foco antes do clique.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => abrirItem(item)}
              >
                <span className="busca-func__texto">
                  <strong>{item.titulo}</strong>
                  <span>{item.descricao}</span>
                </span>
                <span className="busca-func__secao">{item.secao}</span>
                <span className="busca-func__ir">
                  <IconArrow />
                </span>
              </li>
            ))}
          </ul>

          {resultados.length === 0 && (
            <p className="busca-func__vazio">
              Nenhuma funcionalidade encontrada para <strong>“{consulta.trim()}”</strong>. Tente outra palavra, como
              “voucher”, “senha” ou “viagem”.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default BuscaFuncionalidades
