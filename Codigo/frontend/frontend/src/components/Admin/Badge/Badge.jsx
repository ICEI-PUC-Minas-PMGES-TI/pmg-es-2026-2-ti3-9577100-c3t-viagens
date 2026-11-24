import './Badge.css'

/**
 * Selo colorido usado nas listas do dashboard (urgência, situação de pagamento etc.).
 * `dot` adiciona uma bolinha de status antes do texto.
 */
function Badge({ tone = 'neutral', dot = false, children }) {
  return (
    <span className={`admin-badge admin-badge--${tone}${dot ? ' admin-badge--dot' : ''}`}>{children}</span>
  )
}

export default Badge