import Icone from './Icone'

/** Revisão das respostas: cada linha pode levar de volta à etapa em que o dado foi preenchido. */
export function ResumoLista({ itens, onEditar, desabilitado }) {
  return (
    <dl className="wz-resumo">
      {itens.map((item) => {
        const vazio = item.valor === null || item.valor === undefined || String(item.valor).trim() === ''
        return (
          <div className="wz-resumo__linha" key={item.rotulo}>
            <dt>{item.rotulo}</dt>
            <dd className={vazio ? 'is-vazio' : undefined}>{vazio ? 'Não informado' : item.valor}</dd>
            {onEditar && item.etapa !== undefined && (
              <button
                type="button"
                className="wz-resumo__editar"
                onClick={() => onEditar(item.etapa)}
                disabled={desabilitado}
                aria-label={`Editar ${item.rotulo}`}
              >
                Editar
              </button>
            )}
          </div>
        )
      })}
    </dl>
  )
}

/** Quadro de destaque com avatar/ícone, título e subtítulo (ex.: cliente selecionado). */
export function Destaque({ icone = 'user', iniciais, titulo, subtitulo, acao }) {
  return (
    <div className="wz-destaque">
      <span className="wz-destaque__avatar" aria-hidden="true">
        {iniciais || <Icone nome={icone} tamanho={18} />}
      </span>
      <div className="wz-destaque__texto">
        <strong>{titulo}</strong>
        {subtitulo && <span>{subtitulo}</span>}
      </div>
      {acao}
    </div>
  )
}

/** Observação discreta dentro de uma etapa. */
export function Nota({ children, tom = 'info' }) {
  return (
    <p className={`wz-nota wz-nota--${tom}`} role="note">
      {children}
    </p>
  )
}

/** Mensagem de erro de um grupo de campos (não de um campo só). */
export function ErroGrupo({ children }) {
  if (!children) return null
  return (
    <p className="wz-grupo-erro" role="alert">
      <Icone nome="alert" tamanho={16} />
      <span>{children}</span>
    </p>
  )
}

/** Duas colunas que viram uma no celular. */
export function Linha({ children }) {
  return <div className="wz-linha">{children}</div>
}

/** Contador com + e − (passageiros). O <input> segue editável para quem prefere digitar. */
export function Contador({ id, valor, min = 1, max, onChange, rotulo, descricao, invalido }) {
  const numero = Number(valor || min)
  const ajustar = (delta) => () => onChange(String(Math.min(max, Math.max(min, numero + delta))))
  return (
    <div className="wz-contador" role="group" aria-label={rotulo}>
      <button type="button" onClick={ajustar(-1)} disabled={numero <= min} aria-label={`Diminuir ${rotulo.toLowerCase()}`}>
        <Icone nome="minus" tamanho={18} />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={valor}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(invalido)}
        aria-describedby={descricao}
      />
      <button type="button" onClick={ajustar(1)} disabled={numero >= max} aria-label={`Aumentar ${rotulo.toLowerCase()}`}>
        <Icone nome="plus" tamanho={18} />
      </button>
    </div>
  )
}

/** Selo animado de conclusão. */
export function PainelSucesso({ titulo, children, carregando = false }) {
  return (
    <div className="wz-sucesso" role="status">
      <span className="wz-sucesso__selo">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="22" />
          <path d="M14 25l7 7 13-15" />
        </svg>
      </span>
      <h2>{titulo}</h2>
      {children}
      {carregando && <span className="wz-sucesso__barra" aria-hidden="true" />}
    </div>
  )
}

/** Caixa de seleção em formato de cartão (ex.: "Disponível para o cliente"). */
export function Interruptor({ id, marcado, onChange, titulo, descricao }) {
  return (
    <label className="wz-interruptor" htmlFor={id}>
      <input id={id} type="checkbox" checked={marcado} onChange={(event) => onChange(event.target.checked)} />
      <span>
        {titulo}
        {descricao && <small>{descricao}</small>}
      </span>
    </label>
  )
}