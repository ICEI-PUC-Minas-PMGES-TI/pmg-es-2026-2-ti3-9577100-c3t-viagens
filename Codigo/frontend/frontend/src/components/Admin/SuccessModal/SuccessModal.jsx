import Modal from '../Modal/Modal'
import './SuccessModal.css'

/**
 * Modal de sucesso exibido depois que um cadastro ou ação é concluído
 * (mesmo visual do "Viagem cadastrada"): ícone verde, mensagem e botão "Fechar".
 *
 * Renderize de forma condicional ({mensagem && <SuccessModal ... />}).
 *
 * Props:
 *  - title      título do modal (padrão "Tudo certo")
 *  - message    texto ou JSX com o resultado
 *  - closeLabel texto do botão (padrão "Fechar")
 *  - onClose    chamado ao fechar (botão, clique fora ou Esc)
 *  - children   conteúdo extra opcional abaixo da mensagem (ex.: links)
 */
function SuccessModal({ title = 'Tudo certo', message, closeLabel = 'Fechar', onClose, children }) {
  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary" onClick={onClose} autoFocus>
          {closeLabel}
        </button>
      }
    >
      <div className="admin-success" role="status">
        <span className="admin-success__icone" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="admin-modal__warning admin-success__texto">
          {message}
          {children}
        </div>
      </div>
    </Modal>
  )
}

export default SuccessModal