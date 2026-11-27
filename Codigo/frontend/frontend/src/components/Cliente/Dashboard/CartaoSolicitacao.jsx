import Badge from '../../Admin/Badge/Badge'
import { solicitacaoAberta } from '../../../utils/solicitacao'
import { useSpotlight } from '../../../hooks/useSpotlight'
import { Acoes, BotaoAcao, Icone } from '../ListaCelulas/ListaCelulas'
import './CartaoSolicitacao.css'

/*
 * Solicitação de reserva em formato de passagem. É a versão em cartões da tabela da Área do cliente:
 * mostra as mesmas informações e as mesmas ações (editar/excluir só para pendentes e em análise).
 */

const ETAPAS = ['PENDENTE', 'EM_ANALISE', 'CONFIRMADA']
const ROTULO_ETAPA = { PENDENTE: 'Recebida', EM_ANALISE: 'Em análise', CONFIRMADA: 'Confirmada' }

function Etapas({ status }) {
  if (status === 'CANCELADA') {
    return <p className="cartao__cancelada">Solicitação cancelada</p>
  }

  const atual = ETAPAS.indexOf(status)

  return (
    <ol className="cartao__etapas" aria-label="Andamento da solicitação">
      {ETAPAS.map((etapa, i) => (
        <li key={etapa} className={`${i < atual ? 'is-done' : ''}${i === atual ? ' is-current' : ''}`} aria-current={i === atual ? 'step' : undefined}>
          <span className="cartao__barra" aria-hidden="true" />
          <span>{ROTULO_ETAPA[etapa]}</span>
        </li>
      ))}
    </ol>
  )
}

function CartaoSolicitacao({ solicitacao, indice, recente, statusLabel, dataIda, dataVolta, motivoBloqueio, aoEditar, aoExcluir }) {
  const aoMover = useSpotlight()
  const aberta = solicitacaoAberta(solicitacao.status)

  return (
    <article
      className={`cartao dash-entra${recente ? ' is-recente' : ''}`}
      data-status={solicitacao.status}
      style={{ '--i': Math.min(indice, 8) }}
      onPointerMove={aoMover}
    >
      <header className="cartao__topo">
        <span className="cartao__numero">
          <Icone nome="documento" tamanho={14} /> #{solicitacao.id}
        </span>
        {recente && <span className="painel__updated">Atualizada agora</span>}
        <Badge tone={solicitacao.status.toLowerCase()}>
          {aberta && <i className="painel__pulse" aria-hidden="true" />}
          {statusLabel}
        </Badge>
      </header>

      <div className="cartao__destino">
        <span className="cartao__pin" aria-hidden="true">
          <Icone nome="pin" tamanho={18} />
        </span>
        <div>
          <h3>{solicitacao.destino}</h3>
          {solicitacao.pacoteNome && <span className="cartao__pacote">Pacote: {solicitacao.pacoteNome}</span>}
        </div>
      </div>

      <div className="cartao__rota" aria-label={solicitacao.dataVolta ? `Ida em ${dataIda} e volta em ${dataVolta}` : `Somente ida em ${dataIda}`}>
        <div>
          <small>Ida</small>
          <strong>{dataIda}</strong>
        </div>
        <span className="cartao__trajeto" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" />
          </svg>
        </span>
        <div className="cartao__rota-fim">
          <small>Volta</small>
          <strong>{solicitacao.dataVolta ? dataVolta : 'Somente ida'}</strong>
        </div>
      </div>

      <ul className="cartao__chips">
        <li>
          <Icone nome="pessoas" tamanho={14} />
          {solicitacao.numPassageiros} passageiro{solicitacao.numPassageiros === 1 ? '' : 's'}
        </li>
      </ul>

      {solicitacao.observacoes && <p className="cartao__obs">“{solicitacao.observacoes}”</p>}

      <div className="cartao__rodape">
        <Etapas status={solicitacao.status} />
        {aberta ? (
          <Acoes>
            <BotaoAcao icone="lapis" title="Editar esta solicitação" onClick={() => aoEditar(solicitacao)}>
              Editar
            </BotaoAcao>
            <BotaoAcao icone="lixeira" tom="perigo" title="Excluir esta solicitação" onClick={() => aoExcluir(solicitacao)}>
              Excluir
            </BotaoAcao>
          </Acoes>
        ) : (
          <span className="cartao__encerrada" title={motivoBloqueio}>
            Encerrada
          </span>
        )}
      </div>
    </article>
  )
}

/** Alterna entre a lista em cartões e a tabela (a escolha fica salva neste navegador). */
export function AlternadorVista({ valor, aoMudar }) {
  const opcoes = [
    { key: 'cartoes', label: 'Cartões', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
    { key: 'tabela', label: 'Tabela', d: 'M4 6h16M4 12h16M4 18h16' },
  ]

  return (
    <div className="vista-toggle" role="group" aria-label="Formato da lista">
      {opcoes.map((opcao) => (
        <button key={opcao.key} type="button" className={valor === opcao.key ? 'is-active' : ''} aria-pressed={valor === opcao.key} onClick={() => aoMudar(opcao.key)}>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={opcao.d} />
          </svg>
          {opcao.label}
        </button>
      ))}
    </div>
  )
}

export default CartaoSolicitacao
