import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRelogio } from '../../../hooks/useRelogio'
import { barrasDoCodigo, codigoDecorativo, progressoDaSolicitacao, tempoAte } from '../../../utils/dashboard'
import './BilheteViagem.css'

/*
 * Destaque da próxima viagem em formato de cartão de embarque: destino em evidência, rota com um
 * avião que avança conforme a etapa da solicitação (Recebida > Em análise > Confirmada) e, no
 * canhoto, a contagem regressiva ao vivo até o dia da ida. O cartão inclina levemente com o mouse.
 */

const ETAPAS = [
  { status: 'PENDENTE', label: 'Recebida' },
  { status: 'EM_ANALISE', label: 'Em análise' },
  { status: 'CONFIRMADA', label: 'Confirmada' },
]

const EXPLICACAO = {
  PENDENTE: 'Recebemos o seu pedido. Nossa equipe vai começar a cotação em breve.',
  EM_ANALISE: 'Estamos cotando as melhores opções para você.',
  CONFIRMADA: 'Reserva fechada! É só aproveitar a viagem.',
}

const dois = (n) => String(n).padStart(2, '0')

function inclinar(evento) {
  if (evento.pointerType === 'touch') return
  const alvo = evento.currentTarget
  const caixa = alvo.getBoundingClientRect()
  const px = (evento.clientX - caixa.left) / caixa.width
  const py = (evento.clientY - caixa.top) / caixa.height
  alvo.style.setProperty('--ry', `${((px - 0.5) * 5).toFixed(2)}deg`)
  alvo.style.setProperty('--rx', `${((0.5 - py) * 4).toFixed(2)}deg`)
  alvo.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
  alvo.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
}

function desinclinar(evento) {
  const alvo = evento.currentTarget
  alvo.style.setProperty('--ry', '0deg')
  alvo.style.setProperty('--rx', '0deg')
}

function Aviao() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
    </svg>
  )
}

function Rota({ status }) {
  const atual = Math.max(0, ETAPAS.findIndex((etapa) => etapa.status === status))
  const alvo = progressoDaSolicitacao(status)
  // O avião parte do início e voa até a etapa atual (e voa de novo se o admin mudar a situação).
  const [posicao, setPosicao] = useState(0)

  useEffect(() => {
    const quadro = requestAnimationFrame(() => setPosicao(alvo))
    return () => cancelAnimationFrame(quadro)
  }, [alvo])

  return (
    <div className="bilhete-rota">
      <div className="bilhete-rota__pista" aria-hidden="true">
        <span className="bilhete-rota__tracejado" />
        <span className="bilhete-rota__preenchido" style={{ width: `${posicao * 100}%` }} />
        <span className="bilhete-rota__aviao" style={{ left: `${posicao * 100}%` }}>
          <Aviao />
        </span>
      </div>

      <ol className="bilhete-rota__etapas" aria-label="Andamento da reserva">
        {ETAPAS.map((etapa, i) => (
          <li
            key={etapa.status}
            className={`${i < atual ? 'is-done' : ''}${i === atual ? ' is-current' : ''}`}
            aria-current={i === atual ? 'step' : undefined}
          >
            <span className="bilhete-rota__ponto" aria-hidden="true">
              {i <= atual && (
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            {etapa.label}
          </li>
        ))}
      </ol>

      <p className="bilhete-rota__texto">{EXPLICACAO[status]}</p>
    </div>
  )
}

function Canhoto({ solicitacao }) {
  const agora = useRelogio(1000)
  const tempo = tempoAte(solicitacao.dataIda, agora)
  const hoje = tempo.total === 0
  const barras = barrasDoCodigo(solicitacao.id)

  return (
    <div className="bilhete__canhoto">
      <span className="bilhete__legenda">{hoje ? 'Embarque' : 'Faltam para a ida'}</span>

      {hoje ? (
        <strong className="bilhete__hoje">Hoje!</strong>
      ) : (
        <div className="bilhete__contagem" role="timer" aria-label={`Faltam ${tempo.dias} dias, ${tempo.horas} horas e ${tempo.minutos} minutos para a ida`}>
          <div className="bilhete__dias">
            <strong>{tempo.dias}</strong>
            <span>{tempo.dias === 1 ? 'dia' : 'dias'}</span>
          </div>
          <div className="bilhete__relogio" aria-hidden="true">
            <span>
              <b>{dois(tempo.horas)}</b>
              <small>h</small>
            </span>
            <span>
              <b>{dois(tempo.minutos)}</b>
              <small>min</small>
            </span>
            <span>
              <b>{dois(tempo.segundos)}</b>
              <small>s</small>
            </span>
          </div>
        </div>
      )}

      <div className="bilhete__codigo" aria-hidden="true">
        <div className="bilhete__barras">
          {barras.map((largura, i) => (
            <i key={`${i}-${largura}`} style={{ width: `${largura * 1.6}px` }} />
          ))}
        </div>
        <span>
          Nº {String(solicitacao.id).padStart(5, '0')} · {solicitacao.numPassageiros} pax
        </span>
      </div>
    </div>
  )
}

/** Cartão de embarque da próxima viagem. */
export function BilheteViagem({ solicitacao, periodo, passageiros }) {
  return (
    <section className="bilhete-wrap dash-entra" style={{ '--i': 4 }} aria-label="Próxima viagem">
      <div className="bilhete" onPointerMove={inclinar} onPointerLeave={desinclinar}>
      <div className="bilhete__corpo">
        <div className="bilhete__principal">
          <span className="bilhete__codigo-fundo" aria-hidden="true">
            {codigoDecorativo(solicitacao.destino)}
          </span>

          <span className="bilhete__eyebrow">
            <Aviao /> Próxima viagem · #{solicitacao.id}
          </span>
          <h2 className="bilhete__destino">{solicitacao.destino}</h2>
          <p className="bilhete__meta">
            {periodo} · {passageiros}
          </p>

          <Rota status={solicitacao.status} />
        </div>

        <Canhoto solicitacao={solicitacao} />
      </div>
      </div>
    </section>
  )
}

/** Quando não há viagem futura: um cartão de embarque "em branco" que convida a pedir a primeira. */
export function BilheteVazio({ primeira }) {
  return (
    <section className="bilhete-wrap dash-entra" style={{ '--i': 4 }} aria-label="Planeje uma viagem">
      <div className="bilhete bilhete--vazio" onPointerMove={inclinar} onPointerLeave={desinclinar}>
      <div className="bilhete__corpo">
        <div className="bilhete__principal">
          <span className="bilhete__codigo-fundo" aria-hidden="true">
            ???
          </span>
          <span className="bilhete__eyebrow">
            <Aviao /> {primeira ? 'Seu primeiro embarque' : 'Próximo destino'}
          </span>
          <h2 className="bilhete__destino">{primeira ? 'Para onde vamos?' : 'Qual será a próxima?'}</h2>
          <p className="bilhete__meta">Informe destino, datas e passageiros e receba uma cotação personalizada da nossa equipe.</p>

          <div className="bilhete-rota bilhete-rota--vazia" aria-hidden="true">
            <div className="bilhete-rota__pista">
              <span className="bilhete-rota__tracejado" />
              <span className="bilhete-rota__aviao bilhete-rota__aviao--livre">
                <Aviao />
              </span>
            </div>
          </div>
        </div>

        <div className="bilhete__canhoto bilhete__canhoto--vazio">
          <span className="bilhete__legenda">Passagem em aberto</span>
          <Link to="/reserva" className="bilhete__botao">
            Solicitar reserva
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
      </div>
    </section>
  )
}
