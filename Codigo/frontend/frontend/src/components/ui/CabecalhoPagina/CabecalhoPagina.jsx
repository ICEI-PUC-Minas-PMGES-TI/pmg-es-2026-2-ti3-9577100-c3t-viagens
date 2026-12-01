import './CabecalhoPagina.css'

/** Compara textos ignorando caixa e acentos (para não repetir o título na trilha). */
const normalizar = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()

/**
 * Trilha de voo: mostra de qual seção da navegação a página faz parte, como um trecho de
 * rota (origem → destino). O avião percorre o trecho uma vez, ao abrir a página, e para no
 * destino. Quando a tela é "filha" de um item do menu (ex.: comissão de uma viagem), o nome
 * do item aparece depois do destino.
 */
function Trilha({ origem, destino }) {
  if (!origem) return null

  return (
    <p className="trilha">
      <span className="trilha__origem">{origem}</span>
      <span className="trilha__trecho" aria-hidden="true">
        <span className="trilha__aviao">
          <svg viewBox="0 0 24 24" width="14" height="14" focusable="false">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
          </svg>
        </span>
      </span>
      <span className={destino ? 'trilha__destino' : 'trilha__chegada'} aria-hidden={destino ? undefined : 'true'}>
        {destino}
      </span>
    </p>
  )
}

/**
 * Cabeçalho das telas internas (painel e área do cliente): trilha de voo, título, apoio e ações.
 * No modo `compacto` (dashboards, que têm o próprio destaque visual) o título fica só para
 * leitores de tela.
 */
function CabecalhoPagina({ origem, destino, title, subtitle, actions, compacto = false }) {
  const destinoVisivel = destino && normalizar(destino) !== normalizar(title) ? destino : null

  if (compacto) {
    return (
      <header className={`pagina-cab pagina-cab--compacto${actions ? ' pagina-cab--com-acoes' : ''}`}>
        <h1 className="pagina-cab__so-leitor">{title}</h1>
        {actions && <div className="pagina-cab__acoes">{actions}</div>}
      </header>
    )
  }

  return (
    <header className="pagina-cab">
      <Trilha origem={origem} destino={destinoVisivel} />
      <div className="pagina-cab__linha">
        <div className="pagina-cab__titulos">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {actions && <div className="pagina-cab__acoes">{actions}</div>}
      </div>
    </header>
  )
}

export default CabecalhoPagina