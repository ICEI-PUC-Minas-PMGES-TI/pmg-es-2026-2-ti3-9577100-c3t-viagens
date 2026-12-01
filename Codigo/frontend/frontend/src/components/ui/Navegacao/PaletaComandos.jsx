import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buscarFuncionalidades } from '../../../utils/buscaFuncionalidades'
import { IconeBusca, IconeEnter } from './icones'
import './PaletaComandos.css'

/**
 * Paleta de comandos: janela central para ir direto a qualquer tela liberada ao perfil.
 * Usa o mesmo catálogo da busca anterior (`data/funcionalidades.js`), então continua
 * funcionando sem backend e sem sugerir telas que a pessoa não pode abrir.
 *
 * Padrão ARIA "combobox com listbox": o foco fica no campo e a opção ativa é anunciada
 * por `aria-activedescendant`. Setas navegam, Enter abre, Esc fecha.
 */
function PaletaComandos({ aberta, aoFechar, perfil }) {
  const navigate = useNavigate()
  const baseId = useId()
  const inputRef = useRef(null)
  const listaRef = useRef(null)
  const [consulta, setConsulta] = useState('')
  const [ativo, setAtivo] = useState(0)

  const resultados = useMemo(() => buscarFuncionalidades(perfil, consulta, { limite: 7 }), [perfil, consulta])
  const indiceAtivo = Math.min(ativo, Math.max(resultados.length - 1, 0))
  const temConsulta = consulta.trim().length > 0
  const idOpcao = (indice) => `${baseId}-opcao-${indice}`

  // Ao abrir: trava a rolagem, leva o foco ao campo e devolve o foco a quem abriu ao fechar.
  useEffect(() => {
    if (!aberta) return undefined
    const anterior = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      if (anterior instanceof HTMLElement) anterior.focus({ preventScroll: true })
    }
  }, [aberta])

  useEffect(() => {
    if (!aberta) return
    listaRef.current?.querySelector(`[data-indice="${indiceAtivo}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [aberta, indiceAtivo])

  const fechar = () => {
    setConsulta('')
    setAtivo(0)
    aoFechar()
  }

  const abrirItem = (item) => {
    if (!item) return
    fechar()
    navigate(item.to)
  }

  const aoTeclar = (event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setAtivo((i) => (resultados.length ? (i + 1) % resultados.length : 0))
        break
      case 'ArrowUp':
        event.preventDefault()
        setAtivo((i) => (resultados.length ? (i - 1 + resultados.length) % resultados.length : 0))
        break
      case 'Enter':
        event.preventDefault()
        abrirItem(resultados[indiceAtivo])
        break
      case 'Escape':
        event.preventDefault()
        if (consulta) setConsulta('')
        else fechar()
        break
      case 'Tab':
        // O campo é o único foco da janela; a lista é navegada pelas setas.
        event.preventDefault()
        break
      default:
    }
  }

  if (!aberta) return null

  const status =
    resultados.length === 0
      ? 'Nenhuma funcionalidade encontrada.'
      : `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}. Use as setas para navegar e Enter para abrir.`

  return (
    <div className="paleta" onMouseDown={(event) => event.target === event.currentTarget && fechar()}>
      <div className="paleta__janela" role="dialog" aria-modal="true" aria-label="Buscar no sistema">
        <div className="paleta__campo">
          <IconeBusca width={20} height={20} />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            className="paleta__input"
            value={consulta}
            placeholder="Para onde você quer ir? Ex.: voucher, comissão, senha"
            autoComplete="off"
            spellCheck={false}
            aria-label="Buscar funcionalidade do sistema"
            aria-expanded="true"
            aria-controls={`${baseId}-lista`}
            aria-autocomplete="list"
            aria-activedescendant={resultados.length ? idOpcao(indiceAtivo) : undefined}
            onChange={(event) => {
              setConsulta(event.target.value)
              setAtivo(0)
            }}
            onKeyDown={aoTeclar}
          />
          <kbd className="paleta__tecla">Esc</kbd>
        </div>

        <span className="paleta__sr" role="status" aria-live="polite">
          {status}
        </span>

        {resultados.length > 0 && (
          <p className="paleta__titulo" aria-hidden="true">
            {temConsulta ? 'Resultados' : 'Atalhos'}
          </p>
        )}

        <ul id={`${baseId}-lista`} ref={listaRef} role="listbox" aria-label="Funcionalidades encontradas" className="paleta__lista">
          {resultados.map((item, indice) => (
            <li
              key={item.key}
              id={idOpcao(indice)}
              role="option"
              data-indice={indice}
              aria-selected={indice === indiceAtivo}
              className={`paleta__opcao${indice === indiceAtivo ? ' is-ativa' : ''}`}
              onMouseMove={() => indice !== indiceAtivo && setAtivo(indice)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => abrirItem(item)}
            >
              <span className="paleta__texto">
                <strong>{item.titulo}</strong>
                <span>{item.descricao}</span>
              </span>
              <span className="paleta__secao">{item.secao}</span>
              <IconeEnter className="paleta__enter" width={16} height={16} />
            </li>
          ))}
        </ul>

        {resultados.length === 0 && (
          <p className="paleta__vazio">
            Nada encontrado para <strong>“{consulta.trim()}”</strong>. Tente outra palavra, como “voucher”, “senha” ou “viagem”.
          </p>
        )}

        <div className="paleta__rodape" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navegar
          </span>
          <span>
            <kbd>↵</kbd> abrir
          </span>
          <span>
            <kbd>Esc</kbd> fechar
          </span>
        </div>
      </div>
    </div>
  )
}

export default PaletaComandos