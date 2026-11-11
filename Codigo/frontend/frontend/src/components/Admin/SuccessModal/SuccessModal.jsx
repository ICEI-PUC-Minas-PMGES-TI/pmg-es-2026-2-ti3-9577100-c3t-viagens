import Modal from '../Modal/Modal'
import './SuccessModal.css'

/**
 * Explosão de partículas que acompanha o selo: cada item é um ângulo (graus),
 * a distância percorrida (px) e uma cor da paleta. Puramente decorativo.
 */
const PARTICULAS = [
  { angulo: 0, distancia: 66, cor: 'var(--sm-verde)' },
  { angulo: 30, distancia: 78, cor: '#d98e2b' },
  { angulo: 60, distancia: 64, cor: 'var(--color-blue-600)' },
  { angulo: 90, distancia: 80, cor: 'var(--sm-verde)' },
  { angulo: 120, distancia: 66, cor: '#7a5fb0' },
  { angulo: 150, distancia: 78, cor: '#d98e2b' },
  { angulo: 180, distancia: 64, cor: 'var(--sm-verde)' },
  { angulo: 210, distancia: 80, cor: 'var(--color-blue-600)' },
  { angulo: 240, distancia: 66, cor: '#d98e2b' },
  { angulo: 270, distancia: 78, cor: 'var(--sm-verde)' },
  { angulo: 300, distancia: 64, cor: '#7a5fb0' },
  { angulo: 330, distancia: 80, cor: 'var(--color-blue-600)' },
]

/**
 * Modal de sucesso exibido depois que um cadastro ou ação é concluído.
 *
 * É animado para chamar atenção, no mesmo estilo da tela "Tudo certo" do
 * cadastro de cliente: o círculo e o "ok" são desenhados na hora, o selo
 * ganha preenchimento verde, pulsa e solta uma pequena explosão de partículas,
 * enquanto título, mensagem e botão aparecem em sequência. Respeita
 * `prefers-reduced-motion` (mostra direto o estado final, sem movimento).
 *
 * Renderize de forma condicional ({mensagem && <SuccessModal ... />}).
 *
 * Props:
 *  - title      título do modal (padrão "Tudo certo")
 *  - message    texto ou JSX com o resultado
 *  - closeLabel texto do botão (padrão "Fechar")
 *  - onClose    chamado ao fechar (botão, X, clique fora ou Esc)
 *  - footer     botões personalizados no lugar do "Fechar" (opcional, ex.: duas ações)
 *  - children   conteúdo extra opcional abaixo da mensagem (ex.: links)
 */
function SuccessModal({ title = 'Tudo certo', message, closeLabel = 'Fechar', onClose, footer, children }) {
  return (
    <div className="admin-success-modal">
      <Modal
        title={title}
        onClose={onClose}
        footer={
          footer ?? (
            <button type="button" className="btn btn--primary admin-success__btn" onClick={onClose} autoFocus>
              {closeLabel}
            </button>
          )
        }
      >
        <div className="admin-success" role="status">
          <span className="admin-success__selo" aria-hidden="true">
            <span className="admin-success__anel" />
            <span className="admin-success__anel admin-success__anel--2" />
            <span className="admin-success__fundo" />
            <svg className="admin-success__svg" viewBox="0 0 48 48" fill="none">
              <circle cx="24" cy="24" r="22" />
              <path d="M14 25l7 7 13-15" />
            </svg>
            {PARTICULAS.map((p, i) => (
              <span
                key={p.angulo}
                className={`admin-success__particula${i % 2 ? ' admin-success__particula--traco' : ''}`}
                style={{ '--a': `${p.angulo}deg`, '--d': `${p.distancia}px`, '--c': p.cor }}
              />
            ))}
          </span>

          <h3 className="admin-success__titulo">{title}</h3>
          <div className="admin-modal__warning admin-success__texto">
            {message}
            {children}
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default SuccessModal