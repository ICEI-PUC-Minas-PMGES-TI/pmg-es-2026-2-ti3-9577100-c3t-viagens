import { useEffect, useId, useState } from 'react'
import { buscarLugares } from '../../services/lugares.js'
import './DestinoAutocomplete.css'

const MIN_CARACTERES = 3
const ATRASO_MS = 400 // espera o cliente parar de digitar antes de consultar a API

/**
 * Campo "Destino": o cliente digita, escolhe um lugar da lista (Photon/OpenStreetMap)
 * ou, se nao encontrar, usa o proprio texto digitado como destino.
 *
 * O valor continua sendo uma string simples (`value`), exatamente como antes —
 * a lista e apenas uma ajuda. Se a API cair, o campo segue funcionando como texto livre.
 */
function DestinoAutocomplete({ id, value, onChange, placeholder, invalid, describedBy }) {
  const listaId = useId()
  const [aberto, setAberto] = useState(false)
  const [lugares, setLugares] = useState([])
  const [status, setStatus] = useState('idle') // idle | carregando | ok | erro
  const [ativo, setAtivo] = useState(-1)
  const [origem, setOrigem] = useState(null) // null | 'lista' | 'manual'

  const texto = value.trim()
  const painelVisivel = aberto && texto.length >= MIN_CARACTERES

  // Ultima opcao da lista: usar exatamente o que foi digitado.
  const opcoes = [...lugares, { id: 'manual', rotulo: texto, manual: true }]

  useEffect(() => {
    if (!aberto || texto.length < MIN_CARACTERES) return undefined

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setStatus('carregando')
      try {
        const encontrados = await buscarLugares(texto, controller.signal)
        if (controller.signal.aborted) return
        setLugares(encontrados)
        setStatus('ok')
      } catch (erro) {
        if (erro.name === 'AbortError') return
        setLugares([])
        setStatus('erro')
      }
    }, ATRASO_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [texto, aberto])

  const digitar = (event) => {
    const novoValor = event.target.value
    onChange(novoValor)
    setOrigem(null)
    setAberto(true)

    // Descarta a lista antiga enquanto a nova busca nao chega
    // (so se o texto mudou de fato; um espaco no fim nao dispara nova busca).
    if (novoValor.trim() !== texto) {
      setLugares([])
      setAtivo(-1)
      setStatus('carregando')
    }
  }

  const escolher = (opcao) => {
    onChange(opcao.rotulo)
    setOrigem(opcao.manual ? 'manual' : 'lista')
    setAberto(false)
    setLugares([])
    setAtivo(-1)
    setStatus('idle')
  }

  const teclado = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (texto.length < MIN_CARACTERES) return
      event.preventDefault()
      setAberto(true)
      const passo = event.key === 'ArrowDown' ? 1 : -1
      setAtivo((atual) => Math.min(opcoes.length - 1, Math.max(0, atual + passo)))
    } else if (event.key === 'Enter' && painelVisivel && ativo >= 0) {
      event.preventDefault() // nao envia o formulario ao escolher uma opcao
      escolher(opcoes[ativo])
    } else if (event.key === 'Escape') {
      setAberto(false)
    }
  }

  let mensagem = ''
  if (status === 'carregando') mensagem = 'Buscando lugares...'
  else if (status === 'erro') mensagem = 'Busca indisponível no momento. Você pode usar o nome digitado.'
  else if (status === 'ok' && lugares.length === 0) mensagem = 'Nenhum lugar encontrado.'

  return (
    <div className="destino">
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        maxLength={120}
        placeholder={placeholder}
        value={value}
        onChange={digitar}
        onKeyDown={teclado}
        onFocus={() => !origem && setAberto(true)}
        onBlur={() => setAberto(false)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        aria-expanded={painelVisivel}
        aria-controls={listaId}
        aria-autocomplete="list"
        aria-activedescendant={painelVisivel && ativo >= 0 ? `${listaId}-${ativo}` : undefined}
      />

      {painelVisivel && (
        // preventDefault no mousedown mantem o foco no campo, para o clique na opcao funcionar.
        <div className="destino__painel" onMouseDown={(event) => event.preventDefault()}>
          {mensagem && (
            <p className="destino__mensagem" role="status">
              {mensagem}
            </p>
          )}

          <ul className="destino__lista" id={listaId} role="listbox">
            {opcoes.map((opcao, indice) => (
              <li
                key={opcao.id}
                id={`${listaId}-${indice}`}
                role="option"
                aria-selected={indice === ativo}
                className={`destino__opcao${indice === ativo ? ' destino__opcao--ativa' : ''}${
                  opcao.manual ? ' destino__opcao--manual' : ''
                }`}
                onMouseEnter={() => setAtivo(indice)}
                onClick={() => escolher(opcao)}
              >
                {opcao.manual ? (
                  <span>
                    Não encontrou? Usar <strong>“{opcao.rotulo}”</strong> como destino
                  </span>
                ) : (
                  <>
                    <span>{opcao.rotulo}</span>
                    <span className="destino__tipo">{opcao.tipo}</span>
                  </>
                )}
              </li>
            ))}
          </ul>

          <p className="destino__credito">Dados © colaboradores do OpenStreetMap</p>
        </div>
      )}

      {origem && texto && (
        <span className="destino__origem">
          {origem === 'lista' ? 'Lugar selecionado da lista.' : 'Destino informado manualmente.'}
        </span>
      )}
    </div>
  )
}

export default DestinoAutocomplete