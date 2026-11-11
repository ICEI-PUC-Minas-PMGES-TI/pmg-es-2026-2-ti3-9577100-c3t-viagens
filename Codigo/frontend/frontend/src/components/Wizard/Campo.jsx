import Icone from './Icone'

/**
 * Campo do fluxo em etapas: rótulo, ícone, estado de erro/válido, dica e contador.
 *
 * `controle` escolhe o elemento: 'input' (padrão), 'textarea', 'select' (com <option> em children)
 * ou 'custom' (children é o controle pronto, ex.: autocomplete de destino). Demais props vão
 * direto para o elemento.
 */
function Campo({
  id,
  rotulo,
  icone,
  opcional,
  erro,
  valido,
  dica,
  sufixo,
  contador,
  controle = 'input',
  children,
  ...props
}) {
  const mensagemId = `msg-${id}`
  const comum = {
    id,
    'aria-invalid': Boolean(erro),
    'aria-describedby': erro || dica ? mensagemId : undefined,
  }

  let elemento
  if (controle === 'custom') elemento = children
  else if (controle === 'select') elemento = <select {...comum} {...props}>{children}</select>
  else if (controle === 'textarea') elemento = <textarea {...comum} {...props} />
  else elemento = <input {...comum} {...props} />

  const mostrarStatus = !sufixo && (erro || valido) && controle !== 'select' && controle !== 'textarea'
  const classes = [
    'wz-field',
    erro ? 'is-error' : '',
    valido ? 'is-valid' : '',
    controle === 'textarea' ? 'is-multiline' : '',
    controle === 'select' ? 'is-select' : '',
    icone ? 'has-icon' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <div className="wz-field__top">
        <label htmlFor={id}>{rotulo}</label>
        {opcional && <span className="wz-field__tag">Opcional</span>}
      </div>
      <div className="wz-field__control">
        {icone && (
          <span className="wz-field__icon">
            <Icone nome={icone} />
          </span>
        )}
        {elemento}
        {sufixo}
        {mostrarStatus && (
          <span className="wz-field__status" aria-hidden="true">
            <Icone nome={erro ? 'alert' : 'check'} tamanho={18} />
          </span>
        )}
      </div>
      {(erro || dica || contador) && (
        <div className="wz-field__foot">
          {(erro || dica) && (
            <p className="wz-field__msg" id={mensagemId} role={erro ? 'alert' : undefined}>
              {erro || dica}
            </p>
          )}
          {contador && <span className="wz-field__count">{contador}</span>}
        </div>
      )}
    </div>
  )
}

export default Campo