import './Badge.css'

/** Selo colorido usado nas listas do dashboard (urgência, situação de pagamento etc.). */
function Badge({ tone = 'neutral', children }) {
  return <span className={`admin-badge admin-badge--${tone}`}>{children}</span>
}

export default Badge
