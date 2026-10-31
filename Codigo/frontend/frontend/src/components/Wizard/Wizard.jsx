import Modal from '../Admin/Modal/Modal'
import Icone from './Icone'
import './wizard.css'

/* ---------- Peças internas ---------- */

function estadoDaEtapa(w, indice) {
  if (indice < w.etapa || w.concluido) return 'concluida'
  return indice === w.etapa ? 'atual' : 'pendente'
}

/** Linha do tempo vertical do painel escuro (variante lateral). */
function LinhaDoTempo({ w }) {
  return (
    <ol className="wz__timeline" aria-label="Etapas">
      {w.etapas.map((item, i) => {
        const estado = estadoDaEtapa(w, i)
        const clicavel = !w.enviando && !w.concluido && (i < w.etapa || (w.navegacaoLivre && i !== w.etapa))
        const interno = (
          <>
            <span className="wz__marker" aria-hidden="true">
              {estado === 'concluida' ? <Icone nome="check" tamanho={16} /> : i + 1}
            </span>
            <span className="wz__step-text">
              <strong>{item.rotulo}</strong>
              <small>{item.resumo}</small>
            </span>
          </>
        )
        return (
          <li key={item.rotulo} className={`wz__step wz__step--${estado}`} aria-current={estado === 'atual' ? 'step' : undefined}>
            {clicavel ? (
              <button type="button" onClick={() => w.irPara(i)} aria-label={`Ir para a etapa ${i + 1}: ${item.rotulo}`}>
                {interno}
              </button>
            ) : (
              <div>{interno}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Etapas na horizontal + barra de progresso (variantes modal e página). */
function Progresso({ w }) {
  const total = w.etapas.length
  const feitas = w.concluido ? total : w.etapa + 1
  return (
    <div className="wz-prog">
      <ol className="wz-prog__lista" aria-label="Etapas">
        {w.etapas.map((item, i) => {
          const estado = estadoDaEtapa(w, i)
          const clicavel = !w.enviando && !w.concluido && (i < w.etapa || (w.navegacaoLivre && i !== w.etapa))
          return (
            <li key={item.rotulo} className={`wz-prog__item wz-prog__item--${estado}`} aria-current={estado === 'atual' ? 'step' : undefined}>
              <button
                type="button"
                disabled={!clicavel}
                onClick={() => w.irPara(i)}
                aria-label={`${clicavel ? 'Ir para a' : 'Etapa'} ${i + 1}: ${item.rotulo}`}
              >
                <span className="wz-prog__marker" aria-hidden="true">
                  {estado === 'concluida' ? <Icone nome="check" tamanho={14} /> : i + 1}
                </span>
                <span className="wz-prog__rotulo">{item.rotulo}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div
        className="wz-prog__barra"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={feitas}
        aria-label={`Etapa ${Math.min(w.etapa + 1, total)} de ${total}`}
      >
        <span style={{ width: `${(feitas / total) * 100}%` }} />
      </div>
    </div>
  )
}

function Acoes({ w, formId, rotuloFinal, rotuloEnviando, rotuloBloqueado, bloqueado, pular, onCancelar }) {
  let rotulo = 'Continuar'
  if (w.ultima) rotulo = w.enviando ? rotuloEnviando : bloqueado && rotuloBloqueado ? rotuloBloqueado : rotuloFinal
  else if (w.etapaAtual.opcional && pular) rotulo = 'Pular por enquanto'

  return (
    <div className="wz__actions">
      {w.etapa > 0 ? (
        <button type="button" className="wz__back-btn" onClick={() => w.irPara(w.etapa - 1)} disabled={w.enviando}>
          <Icone nome="back" tamanho={18} />
          <span>Voltar</span>
        </button>
      ) : (
        onCancelar && (
          <button type="button" className="wz__back-btn wz__back-btn--texto" onClick={onCancelar} disabled={w.enviando}>
            <span>Cancelar</span>
          </button>
        )
      )}
      <button
        type="submit"
        form={formId}
        className={`btn btn--primary wz__next${w.enviando ? ' is-loading' : ''}`}
        disabled={w.enviando || bloqueado}
      >
        {w.enviando && <span className="wz__spinner" aria-hidden="true" />}
        {rotulo}
        {!w.enviando && <Icone nome={w.ultima ? 'check' : 'arrow'} tamanho={18} />}
      </button>
    </div>
  )
}

/* ---------- Componente principal ---------- */

/**
 * Casca visual do fluxo em etapas. O estado vem de `useWizard` (prop `w`); a tela entrega o
 * conteúdo de cada etapa em `conteudo(indiceDaEtapa)`.
 *
 * variante:
 *  - 'lateral': página/cartão com painel escuro e linha do tempo (área do cliente)
 *  - 'modal':   dentro do Modal do painel admin, com etapas e barra de progresso
 *  - 'pagina':  cartão do painel admin com etapas e barra de progresso no topo
 */
function Wizard({
  w,
  variante = 'lateral',
  formId,
  titulo,
  descricao,
  conteudo,
  topo,
  sucesso,
  rotuloFinal = 'Concluir',
  rotuloEnviando = 'Enviando…',
  rotuloBloqueado,
  bloqueado = false,
  desabilitado = false,
  pular = false,
  onCancelar,
}) {
  const etapa = w.etapaAtual
  const acoes = (
    <Acoes
      w={w}
      formId={formId}
      rotuloFinal={rotuloFinal}
      rotuloEnviando={rotuloEnviando}
      rotuloBloqueado={rotuloBloqueado}
      bloqueado={bloqueado}
      pular={pular}
      onCancelar={onCancelar}
    />
  )

  const formulario = (
    <form id={formId} className="wz__form" onSubmit={w.enviar} noValidate>
      <p className="wz__sr" role="status" aria-live="polite">
        Etapa {w.etapa + 1} de {w.etapas.length}: {etapa.titulo}
      </p>
      <fieldset className="wz__fieldset" disabled={desabilitado}>
        <div className={`wz__panel wz__panel--${w.direcao}`} key={w.etapa}>
          <header className="wz__head">
            <span className="wz__eyebrow">
              Etapa {w.etapa + 1} de {w.etapas.length}
              {etapa.opcional && ' · Opcional'}
            </span>
            <h2 data-wz-titulo tabIndex={-1}>
              {etapa.titulo}
            </h2>
            {etapa.descricao && <p>{etapa.descricao}</p>}
          </header>
          <div className="wz__fields">{conteudo(w.etapa)}</div>
        </div>
      </fieldset>

      {w.erroEnvio && (
        <div className="wz__alert" role="alert">
          <Icone nome="alert" tamanho={18} />
          <span>{w.erroEnvio}</span>
        </div>
      )}

      {variante !== 'modal' && acoes}
    </form>
  )

  if (variante === 'modal') {
    return (
      <Modal title={titulo} onClose={onCancelar} wide footer={acoes}>
        <div className="wz wz--modal">
          <Progresso w={w} />
          {topo && <div className="wz__topo">{topo}</div>}
          {formulario}
        </div>
      </Modal>
    )
  }

  if (variante === 'pagina') {
    return (
      <section className="wz wz--pagina">
        <header className="wz__card-head">
          <h3>{titulo}</h3>
          {descricao && <p>{descricao}</p>}
        </header>
        <Progresso w={w} />
        {topo && <div className="wz__topo">{topo}</div>}
        {formulario}
      </section>
    )
  }

  return (
    <div className="wz wz--lateral">
      <aside className="wz__aside">
        <div className="wz__aside-inner">
          <div className="wz__pitch">
            <h2>{titulo}</h2>
            {descricao && <p>{descricao}</p>}
          </div>
          <LinhaDoTempo w={w} />
          <svg className="wz__route" viewBox="0 0 400 120" fill="none" aria-hidden="true">
            <path className="wz__route-line" d="M8 100C80 100 90 30 170 40s110 60 160 20 50-40 62-48" />
            <circle cx="8" cy="100" r="5" className="wz__route-dot" />
            <circle cx="170" cy="40" r="4" className="wz__route-dot" />
            <circle cx="392" cy="12" r="6" className="wz__route-pin" />
          </svg>
        </div>
      </aside>

      <div className="wz__main">
        <header className="wz__topbar">
          <span>{w.concluido ? 'Concluído' : `Etapa ${w.etapa + 1} de ${w.etapas.length} · ${etapa.rotulo}`}</span>
          <div className="wz__progress" aria-hidden="true">
            {w.etapas.map((item, i) => (
              <span key={item.rotulo} className={i <= w.etapa || w.concluido ? 'is-on' : ''} />
            ))}
          </div>
        </header>
        <div className="wz__content">
          {topo && <div className="wz__topo">{topo}</div>}
          {w.concluido && sucesso ? sucesso : formulario}
        </div>
      </div>
    </div>
  )
}

export default Wizard