import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContagem } from '../../hooks/useContagem'
import { formatNumber } from '../../utils/format'

/** Número que sobe até o valor final (ver useContagem). */
export function Contagem({ valor, duracao }) {
  return formatNumber(useContagem(valor, duracao))
}

const ICONES = {
  total: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  pendente: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  analise: 'M21 21l-4.3-4.3M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z',
  confirmada: 'M5 13l4 4L19 7',
}

/**
 * Cartão de indicador da área do cliente. Além de mostrar o número (animado),
 * funciona como filtro da lista abaixo: o cliente reconhece o que vê em vez de
 * precisar descobrir onde filtrar (heurística 6) e sempre pode desfazer (heurística 3).
 */
export function KpiFiltro({ indice, tom, label, valor, total, comparativo, ativo, onClick }) {
  const proporcao = total > 0 ? Math.round((valor / total) * 100) : 0

  return (
    <button
      type="button"
      className={`area-kpi area-kpi--${tom} area-reveal${ativo ? ' is-active' : ''}`}
      style={{ '--i': indice }}
      onClick={onClick}
      aria-pressed={ativo}
      aria-label={`${label}: ${valor}. ${comparativo}. ${ativo ? 'Filtro aplicado.' : 'Clique para filtrar a lista.'}`}
    >
      <span className="area-kpi__top">
        <span className="area-kpi__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={ICONES[tom]} />
          </svg>
        </span>
        <span className="area-kpi__label">{label}</span>
      </span>
      <strong className="area-kpi__value" aria-hidden="true">
        <Contagem valor={valor} />
      </strong>
      <span className="area-kpi__hint" aria-hidden="true">
        {comparativo}
      </span>
      {tom !== 'total' && (
        <span className="area-kpi__bar" aria-hidden="true" title={`${proporcao}% do total`}>
          <i style={{ width: `${proporcao}%` }} />
        </span>
      )}
      <span className="area-kpi__filter" aria-hidden="true">
        {tom === 'total' ? 'Ver todas' : ativo ? 'Filtro ativo' : 'Filtrar'}
      </span>
    </button>
  )
}

function textoRelativo(segundos) {
  if (segundos < 5) return 'agora mesmo'
  if (segundos < 60) return `há ${segundos} s`
  const minutos = Math.floor(segundos / 60)
  return `há ${minutos} min`
}

/** Mostra que a tela está "viva": quando foi a última sincronização, se houve falha e permite atualizar na hora. */
export function StatusAoVivo({ ultimaAtualizacao, falha, atualizando, onAtualizar }) {
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(intervalo)
  }, [])

  const segundos = ultimaAtualizacao ? Math.max(0, Math.round((agora - ultimaAtualizacao) / 1000)) : 0

  return (
    <div className={`area-live${falha ? ' is-error' : ''}`}>
      <span className="area-live__status" title="A lista é atualizada automaticamente a cada 5 segundos.">
        <span className="area-live__dot" aria-hidden="true" />
        {falha
          ? `Sem conexão. Mostrando dados de ${textoRelativo(segundos)}`
          : ultimaAtualizacao
            ? `Atualizado ${textoRelativo(segundos)}`
            : 'Conectando...'}
      </span>
      <button type="button" className="area-live__btn" onClick={onAtualizar} disabled={atualizando} aria-label="Atualizar a lista agora">
        <svg className={atualizando ? 'is-spinning' : ''} viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-3-6.7M21 4v5h-5" />
        </svg>
        {atualizando ? 'Atualizando' : 'Atualizar'}
      </button>
    </div>
  )
}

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

/** Linha do tempo da solicitação: deixa claro em que etapa ela está e o que acontece em seguida. */
function Trilha({ status }) {
  const atual = Math.max(0, ETAPAS.findIndex((etapa) => etapa.status === status))
  const progresso = (atual / (ETAPAS.length - 1)) * 100

  return (
    <div className="area-trail">
      <ol className="area-trail__steps" aria-label="Andamento da solicitação">
        <span className="area-trail__line" aria-hidden="true">
          <i key={status} style={{ width: `${progresso}%` }} />
        </span>
        {ETAPAS.map((etapa, i) => (
          <li
            key={etapa.status}
            className={`area-trail__step${i < atual ? ' is-done' : ''}${i === atual ? ' is-current' : ''}`}
            aria-current={i === atual ? 'step' : undefined}
          >
            <span className="area-trail__dot" aria-hidden="true">
              {i <= atual && (
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            <span className="area-trail__label">{etapa.label}</span>
          </li>
        ))}
      </ol>
      <p className="area-trail__text">{EXPLICACAO[status]}</p>
    </div>
  )
}

/** Destaque da próxima viagem do cliente, com contagem regressiva e andamento do pedido. */
export function ProximaViagem({ viagem, dias, periodo }) {
  const hoje = dias === 0
  const passageiros = `${viagem.numPassageiros} passageiro${viagem.numPassageiros === 1 ? '' : 's'}`

  return (
    <section className="area-next area-reveal" style={{ '--i': 4 }} aria-label="Próxima viagem">
      <div className="area-next__main">
        <span className="area-next__eyebrow">Próxima viagem · #{viagem.id}</span>
        <h2 className="area-next__title">{viagem.destino}</h2>
        <p className="area-next__meta">
          {periodo} · {passageiros}
        </p>
        <Trilha status={viagem.status} />
      </div>
      <div className="area-next__count" aria-label={hoje ? 'A viagem começa hoje' : `Faltam ${dias} dias`}>
        {hoje ? (
          <strong className="area-next__days area-next__days--today">Hoje!</strong>
        ) : (
          <strong className="area-next__days">
            <Contagem valor={dias} duracao={1200} />
          </strong>
        )}
        <span className="area-next__unit">{hoje ? 'começa a sua viagem' : dias === 1 ? 'dia para a ida' : 'dias para a ida'}</span>
      </div>
    </section>
  )
}

/** Chamada para uma nova solicitação, com um avião que cruza a rota tracejada. */
export function CtaSolicitar({ primeira }) {
  return (
    <section className="area-cta area-reveal" style={{ '--i': 5 }}>
      <div className="area-cta__route" aria-hidden="true">
        <span className="area-cta__trail" />
        <svg className="area-cta__plane" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
        </svg>
      </div>
      <h3>{primeira ? 'Planeje a sua primeira viagem' : 'Para onde vamos agora?'}</h3>
      <p>Informe destino, datas e passageiros e receba uma cotação personalizada da nossa equipe.</p>
      <Link to="/reserva" className="btn btn--primary cliente__btn">
        Solicitar reserva
      </Link>
    </section>
  )
}

/** Esqueleto da tabela enquanto os dados carregam (em vez de só um texto). */
export function TabelaEsqueleto() {
  return (
    <div className="area-skeleton" role="status" aria-live="polite">
      <span className="area-sr">Carregando suas solicitações...</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="area-skeleton__row" aria-hidden="true" style={{ '--n': i }}>
          <span style={{ width: '26%' }} />
          <span style={{ width: '12%' }} />
          <span style={{ width: '12%' }} />
          <span style={{ width: '8%' }} />
          <span style={{ width: '14%' }} />
        </div>
      ))}
    </div>
  )
}

/** Aviso temporário (canto da tela) quando algo muda sozinho, ex.: o admin atualizou uma solicitação. */
export function Aviso({ mensagem, onClose }) {
  return (
    <div className="area-toast" role="status" aria-live="polite">
      <span className="area-toast__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      </span>
      <p>{mensagem}</p>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">
        &times;
      </button>
      <span className="area-toast__timer" aria-hidden="true" />
    </div>
  )
}