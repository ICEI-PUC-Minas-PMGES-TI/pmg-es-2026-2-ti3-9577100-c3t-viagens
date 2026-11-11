import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContagem } from '../../../hooks/useContagem'
import { formatNumber } from '../../../utils/format'
import './Painel.css'

/*
 * Peças visuais compartilhadas pelas telas do cliente (Área do cliente e Minhas viagens):
 * cartões de indicador, "ao vivo", destaque da próxima viagem, esqueleto, avisos e estados
 * vazios/erro. Manter tudo aqui garante o mesmo visual e o mesmo comportamento nas duas telas.
 */

/** Número que sobe até o valor final. `formatar` recebe o valor animado (ex.: centavos -> R$). */
export function Contagem({ valor, duracao, formatar = formatNumber }) {
  return formatar(useContagem(valor, duracao))
}

const ICONES = {
  total: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  pendente: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  analise: 'M21 21l-4.3-4.3M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z',
  confirmada: 'M5 13l4 4L19 7',
  cancelada: 'M6 6l12 12M18 6L6 18',
  aviao: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  valor: 'M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
}

/**
 * Cartão de indicador. Com `onClick` funciona como filtro da lista (reconhecer em vez de lembrar,
 * e sempre dá para desfazer); sem `onClick` é só informativo.
 */
export function KpiFiltro({ indice, tom, icone, label, valor, formatar, total, comparativo, ativo, onClick }) {
  const filtro = Boolean(onClick)
  const mostrarBarra = total != null && tom !== 'total' && filtro
  const proporcao = total > 0 ? Math.round((valor / total) * 100) : 0
  const Tag = filtro ? 'button' : 'article'
  const textoValor = formatar ? formatar(valor) : formatNumber(valor)

  return (
    <Tag
      {...(filtro
        ? {
            type: 'button',
            onClick,
            'aria-pressed': ativo,
            'aria-label': `${label}: ${textoValor}. ${comparativo}. ${ativo ? 'Filtro aplicado.' : 'Clique para filtrar a lista.'}`,
          }
        : {})}
      className={`painel-kpi painel-kpi--${tom} painel-reveal${ativo ? ' is-active' : ''}${filtro ? '' : ' is-static'}`}
      style={{ '--i': indice }}
    >
      <span className="painel-kpi__top">
        <span className="painel-kpi__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={ICONES[icone ?? tom]} />
          </svg>
        </span>
        <span className="painel-kpi__label">{label}</span>
      </span>
      <strong className="painel-kpi__value" aria-hidden={filtro}>
        <Contagem valor={valor} formatar={formatar} />
      </strong>
      <span className="painel-kpi__hint" aria-hidden={filtro}>
        {comparativo}
      </span>
      {mostrarBarra && (
        <span className="painel-kpi__bar" aria-hidden="true" title={`${proporcao}% do total`}>
          <i style={{ width: `${proporcao}%` }} />
        </span>
      )}
      {filtro && (
        <span className="painel-kpi__filter" aria-hidden="true">
          {tom === 'total' ? 'Ver todas' : ativo ? 'Filtro ativo' : 'Filtrar'}
        </span>
      )}
    </Tag>
  )
}

function textoRelativo(segundos) {
  if (segundos < 5) return 'agora mesmo'
  if (segundos < 60) return `há ${segundos} s`
  return `há ${Math.floor(segundos / 60)} min`
}

/** Mostra que a tela está "viva": última sincronização, falha de conexão e botão de atualizar na hora. */
export function StatusAoVivo({ ultimaAtualizacao, falha, atualizando, onAtualizar, intervaloSeg = 5 }) {
  const [agora, setAgora] = useState(() => Date.now())

  useEffect(() => {
    const intervalo = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(intervalo)
  }, [])

  const segundos = ultimaAtualizacao ? Math.max(0, Math.round((agora - ultimaAtualizacao) / 1000)) : 0

  return (
    <div className={`painel-live${falha ? ' is-error' : ''}`}>
      <span className="painel-live__status" title={`A lista é atualizada automaticamente a cada ${intervaloSeg} segundos.`}>
        <span className="painel-live__dot" aria-hidden="true" />
        {falha
          ? `Sem conexão. Mostrando dados de ${textoRelativo(segundos)}`
          : ultimaAtualizacao
            ? `Atualizado ${textoRelativo(segundos)}`
            : 'Conectando...'}
      </span>
      <button type="button" className="painel-live__btn" onClick={onAtualizar} disabled={atualizando} aria-label="Atualizar a lista agora">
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

/** Linha do tempo: deixa claro em que etapa está e o que acontece em seguida. */
function Trilha({ status }) {
  const atual = Math.max(0, ETAPAS.findIndex((etapa) => etapa.status === status))
  const progresso = (atual / (ETAPAS.length - 1)) * 100

  return (
    <div className="painel-trail">
      <ol className="painel-trail__steps" aria-label="Andamento da reserva">
        <span className="painel-trail__line" aria-hidden="true">
          <i key={status} style={{ width: `${progresso}%` }} />
        </span>
        {ETAPAS.map((etapa, i) => (
          <li
            key={etapa.status}
            className={`painel-trail__step${i < atual ? ' is-done' : ''}${i === atual ? ' is-current' : ''}`}
            aria-current={i === atual ? 'step' : undefined}
          >
            <span className="painel-trail__dot" aria-hidden="true">
              {i <= atual && (
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            <span className="painel-trail__label">{etapa.label}</span>
          </li>
        ))}
      </ol>
      <p className="painel-trail__text">{EXPLICACAO[status]}</p>
    </div>
  )
}

/** Destaque da próxima viagem, com contagem regressiva e andamento da reserva. */
export function ProximaViagem({ eyebrow, titulo, detalhe, status, dias }) {
  const hoje = dias === 0

  return (
    <section className="painel-next painel-reveal" style={{ '--i': 4 }} aria-label="Próxima viagem">
      <div className="painel-next__main">
        <span className="painel-next__eyebrow">{eyebrow}</span>
        <h2 className="painel-next__title">{titulo}</h2>
        <p className="painel-next__meta">{detalhe}</p>
        <Trilha status={status} />
      </div>
      <div className="painel-next__count" aria-label={hoje ? 'A viagem começa hoje' : `Faltam ${dias} dias`}>
        {hoje ? (
          <strong className="painel-next__days painel-next__days--today">Hoje!</strong>
        ) : (
          <strong className="painel-next__days">
            <Contagem valor={dias} duracao={1200} />
          </strong>
        )}
        <span className="painel-next__unit">{hoje ? 'começa a sua viagem' : dias === 1 ? 'dia para a ida' : 'dias para a ida'}</span>
      </div>
    </section>
  )
}

/** Chamada para ação com um avião que cruza a rota tracejada. */
export function CartaoAcao({ titulo, texto, rotulo, to }) {
  return (
    <section className="painel-cta painel-reveal" style={{ '--i': 5 }}>
      <div className="painel-cta__route" aria-hidden="true">
        <span className="painel-cta__trail" />
        <svg className="painel-cta__plane" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONES.aviao} />
        </svg>
      </div>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      <Link to={to} className="btn btn--primary cliente__btn">
        {rotulo}
      </Link>
    </section>
  )
}

/** Esqueleto da tabela enquanto os dados carregam. */
export function TabelaEsqueleto({ texto = 'Carregando...' }) {
  return (
    <div className="painel-skeleton" role="status" aria-live="polite">
      <span className="painel-sr">{texto}</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="painel-skeleton__row" aria-hidden="true" style={{ '--n': i }}>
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

/** Aviso temporário (canto da tela) quando algo muda sozinho. */
export function Aviso({ mensagem, onClose }) {
  return (
    <div className="painel-toast" role="status" aria-live="polite">
      <span className="painel-toast__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
      </span>
      <p>{mensagem}</p>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">
        &times;
      </button>
      <span className="painel-toast__timer" aria-hidden="true" />
    </div>
  )
}

/** Faixa que informa o filtro aplicado e permite removê-lo. */
export function BarraFiltro({ rotulo, onLimpar }) {
  return (
    <div className="painel__filter-bar">
      <span>
        Mostrando: <strong>{rotulo}</strong>
      </span>
      <button type="button" onClick={onLimpar}>
        Limpar filtro &times;
      </button>
    </div>
  )
}

/** Estado vazio com ícone e um próximo passo (botão/link) em vez de só um texto. */
export function EstadoVazio({ mensagem, children }) {
  return (
    <div className="painel__empty">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONES.aviao} />
      </svg>
      <p>{mensagem}</p>
      {children}
    </div>
  )
}

/** Erro de carregamento com saída clara: o cliente pode tentar de novo na hora. */
export function ErroComRetry({ mensagem, onRetry, tentando }) {
  return (
    <div className="painel__error" role="alert">
      <span>{mensagem}</span>
      <button type="button" className="painel__retry" onClick={onRetry} disabled={tentando}>
        {tentando ? 'Tentando...' : 'Tentar novamente'}
      </button>
    </div>
  )
}