import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'

/**
 * Revela o conteúdo com um leve deslocamento quando ele entra na tela (CSS em pages/Home/Home.css).
 * Com `prefers-reduced-motion`, o CSS global zera a transição: o conteúdo só aparece, sem movimento.
 */
function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...resto }) {
  const ref = useRef(null)
  const visivel = useInView(ref, { threshold: 0.15 })

  return (
    <Tag
      ref={ref}
      className={`reveal${visivel ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--delay': `${delay}ms` }}
      {...resto}
    >
      {children}
    </Tag>
  )
}

export default Reveal