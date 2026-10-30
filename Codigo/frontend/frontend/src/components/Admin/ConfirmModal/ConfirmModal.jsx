import { useEffect } from 'react'
import Modal from '../Modal/Modal'
import './ConfirmModal.css'

/**
 * Modal de confirmação reutilizável (mesmo visual do "Excluir cliente"):
 * título, mensagem de aviso, botão "Cancelar" e botão de confirmação.
 *
 * Use para qualquer ação ou cadastro que grave dados. Renderize de forma
 * condicional ({algo && <ConfirmModal ... />}), como os demais modais do painel.
 *
 * Props:
 *  - title        título do modal
 *  - message      conteúdo do aviso (texto ou JSX)
 *  - confirmLabel texto do botão de confirmação (padrão "Confirmar")
 *  - cancelLabel  texto do botão de cancelar (padrão "Cancelar")
 *  - loadingLabel texto do botão enquanto `loading` é verdadeiro
 *  - danger       true deixa o botão de confirmação vermelho (ações destrutivas)
 *  - loading      true desabilita os botões enquanto a ação roda
 *  - error        mensagem de erro exibida dentro do modal (opcional)
 *  - onConfirm    chamado ao confirmar
 *  - onCancel     chamado ao cancelar, clicar fora ou pressionar Esc
 *
 * Pode ser aberto por cima de outro modal (ex.: formulário): o Esc fecha só a confirmação.
 */
function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loadingLabel = 'Aguarde...',
  danger = false,
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  // Captura o Esc antes dos outros modais abertos por baixo, para fechar só este.
  useEffect(() => {
    function aoTeclar(event) {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      if (!loading) onCancel()
    }
    window.addEventListener('keydown', aoTeclar, true)
    return () => window.removeEventListener('keydown', aoTeclar, true)
  }, [onCancel, loading])

  return (
    <div className="admin-confirm">
      <Modal
        title={title}
        onClose={() => {
          if (!loading) onCancel()
        }}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn btn--primary${danger ? ' admin-confirm__btn-danger' : ''}`}
              onClick={onConfirm}
              disabled={loading}
              autoFocus
            >
              {loading ? loadingLabel : confirmLabel}
            </button>
          </>
        }
      >
        <div className="admin-modal__warning">{message}</div>
        {error && (
          <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
            {error}
          </p>
        )}
      </Modal>
    </div>
  )
}

export default ConfirmModal