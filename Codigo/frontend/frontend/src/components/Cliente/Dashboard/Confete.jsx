import { useMemo } from 'react'
import './Confete.css'

const CORES = ['#ffd666', '#7cc4f0', '#5fe0a3', '#ff9a92', '#b9a6f0', '#ffffff']

function prefereMovimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Chuva de confete de comemoração (CSS puro). Aparece quando a equipe confirma uma reserva com o
 * cliente na tela. É decorativa (aria-hidden), não bloqueia cliques e some sozinha.
 */
function Confete({ aoTerminar }) {
  const pecas = useMemo(
    () =>
      Array.from({ length: 64 }, (_, i) => ({
        id: i,
        x: (i * 37) % 100,
        atraso: ((i * 53) % 90) / 100,
        duracao: 2.2 + ((i * 29) % 14) / 10,
        deriva: ((i * 41) % 160) - 80,
        giro: 360 + ((i * 67) % 720),
        cor: CORES[i % CORES.length],
        largura: 6 + ((i * 7) % 6),
      })),
    [],
  )

  if (prefereMovimentoReduzido()) return null

  return (
    <div className="confete" aria-hidden="true">
      {pecas.map((peca, i) => (
        <i
          key={peca.id}
          style={{
            left: `${peca.x}%`,
            width: peca.largura,
            height: peca.largura * 0.5,
            background: peca.cor,
            animationDelay: `${peca.atraso}s`,
            animationDuration: `${peca.duracao}s`,
            '--deriva': `${peca.deriva}px`,
            '--giro': `${peca.giro}deg`,
          }}
          onAnimationEnd={i === pecas.length - 1 ? aoTerminar : undefined}
        />
      ))}
    </div>
  )
}

export default Confete
