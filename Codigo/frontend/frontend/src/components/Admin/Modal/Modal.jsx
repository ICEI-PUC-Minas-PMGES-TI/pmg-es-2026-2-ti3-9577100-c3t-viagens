import { useEffect } from 'react'
import './Modal.css'

/**
 * Modal genérico do painel Admin: overlay + card branco, fecha ao clicar fora
 * ou pressionar Esc. Usado pela Lista de Clientes (ver/editar/excluir), mas
 * não é específico dela — pode ser reaproveitado por outras telas do Admin.
 */
function Modal({ title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    function aoTeclar(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [onClose])

  return (
    <div className="admin-modal__overlay" onClick={onClose}>
      <div
        className={`admin-modal${wide ? ' admin-modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="admin-modal__head">
          <h3>{title}</h3>
          <button type="button" className="admin-modal__close" onClick={onClose} aria-label="Fechar">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="admin-modal__body">{children}</div>
        {footer && <footer className="admin-modal__foot">{footer}</footer>}
      </div>
    </div>
  )
}

export default Modal