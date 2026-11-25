import useIdioma from '../../../hooks/useIdioma'
import './SeletorIdioma.css'

function IconeGlobo() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3.5 12h17" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  )
}

/** Seletor de idioma do sistema (a escolha fica salva no navegador). */
function SeletorIdioma({ className = '' }) {
  const { idioma, idiomas, definirIdioma } = useIdioma()

  return (
    <label className={`seletor-idioma ${className}`.trim()} translate="no">
      <span className="seletor-idioma__icone">
        <IconeGlobo />
      </span>
      <select
        className="seletor-idioma__select"
        value={idioma}
        onChange={(evento) => definirIdioma(evento.target.value)}
        aria-label="Idioma / Language"
      >
        {idiomas.map((item) => (
          <option key={item.codigo} value={item.codigo}>
            {item.rotulo}
          </option>
        ))}
      </select>
    </label>
  )
}

export default SeletorIdioma
