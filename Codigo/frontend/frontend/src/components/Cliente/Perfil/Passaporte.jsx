import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useContagem } from '../../../hooks/useContagem'
import { barrasDoCodigo } from '../../../utils/dashboard'
import { formatDate } from '../../../utils/format'
import { iniciaisDe, numeroPassaporte, zonaMrz } from '../../../utils/perfilViajante'
import { MODAL_LABEL } from '../../../utils/viagem'
import IconePerfil, { nomeIconeModal } from './IconePerfil'
import './Passaporte.css'

/** Inclina o cartão e move o brilho holográfico conforme o mouse (ignorado em toque). */
function mover(evento) {
  if (evento.pointerType === 'touch') return
  const alvo = evento.currentTarget
  const caixa = alvo.getBoundingClientRect()
  const px = (evento.clientX - caixa.left) / caixa.width
  const py = (evento.clientY - caixa.top) / caixa.height
  alvo.style.setProperty('--ry', `${((px - 0.5) * 6).toFixed(2)}deg`)
  alvo.style.setProperty('--rx', `${((0.5 - py) * 5).toFixed(2)}deg`)
  alvo.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
  alvo.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
}

function soltar(evento) {
  const alvo = evento.currentTarget
  alvo.style.setProperty('--ry', '0deg')
  alvo.style.setProperty('--rx', '0deg')
  alvo.style.setProperty('--mx', '30%')
  alvo.style.setProperty('--my', '20%')
}

/** Fundo "guilhochê": elipses girando em volta do centro, como o papel de segurança de um passaporte. */
function Guilhoche() {
  return (
    <svg className="passaporte__guilhoche" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <ellipse key={i} cx="430" cy="150" rx="260" ry="52" transform={`rotate(${i * 8.2} 430 150)`} />
      ))}
      <circle cx="430" cy="150" r="34" />
    </svg>
  )
}

function Anel({ pct, faltando }) {
  const numero = useContagem(pct, 1200)
  const completo = faltando.length === 0
  return (
    <div className={`passaporte__anel${completo ? ' is-completo' : ''}`}>
      <div className="passaporte__anel-grafico" role="img" aria-label={`Passaporte ${pct}% completo`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="passaporte__anel-trilha" cx="50" cy="50" r="42" />
          <circle className="passaporte__anel-valor" cx="50" cy="50" r="42" style={{ '--off': 264 * (1 - pct / 100) }} />
        </svg>
        <span className="passaporte__anel-numero">
          {numero}
          <small>%</small>
        </span>
      </div>
      <p>
        <strong>{completo ? 'Passaporte completo' : 'Complete seu passaporte'}</strong>
        <span>{completo ? 'Tudo preenchido, obrigado!' : `Falta: ${faltando.join(', ')}.`}</span>
      </p>
    </div>
  )
}

/** Medalha do nível (hexágono com o número do nível). */
function Medalha({ indice }) {
  return (
    <span className="passaporte__medalha" aria-hidden="true">
      <svg viewBox="0 0 48 52">
        <path d="M24 2 44 13.5v25L24 50 4 38.5v-25L24 2Z" />
      </svg>
      <b>{indice + 1}</b>
    </span>
  )
}

export function Passaporte({ cliente, nivel, pct, faltando, aoEditar }) {
  const [linha1, linha2] = zonaMrz(cliente)
  const emissao = formatDate(String(cliente.dataCadastro ?? '').slice(0, 10))
  const proximo = nivel.proximo

  return (
    <section className="passaporte" onPointerMove={mover} onPointerLeave={soltar} aria-label="Passaporte do viajante">
      <Guilhoche />
      <span className="passaporte__holo" aria-hidden="true" />

      <header className="passaporte__topo">
        <span className="passaporte__selo">
          <IconePerfil nome="globe" tamanho={18} /> C3T Viagens
        </span>
        <span className="passaporte__tipo">Passaporte do viajante</span>
        <span className="passaporte__numero">{numeroPassaporte(cliente.id)}</span>
      </header>

      <div className="passaporte__corpo">
        <span className="perfil-avatar" aria-hidden="true">
          <span className="perfil-avatar__anel" />
          <span className="perfil-avatar__iniciais">{iniciaisDe(cliente.nome)}</span>
        </span>

        <dl className="passaporte__campos">
          <div className="passaporte__campo passaporte__campo--nome">
            <dt>Titular</dt>
            <dd>{cliente.nome}</dd>
          </div>
          <div className="passaporte__campo">
            <dt>E-mail</dt>
            <dd>{cliente.email}</dd>
          </div>
          <div className="passaporte__campo">
            <dt>Emitido em</dt>
            <dd>{emissao}</dd>
          </div>
        </dl>

        <Anel pct={pct} faltando={faltando} />
      </div>

      <div className="passaporte__nivel">
        <Medalha indice={nivel.indice} />
        <div className="passaporte__nivel-texto">
          <span>Nível do viajante</span>
          <strong>{nivel.atual.nome}</strong>
          <em>{nivel.atual.lema}</em>
        </div>
        <div className="passaporte__progresso">
          <div
            className="passaporte__barra"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={nivel.pct}
            aria-label={proximo ? `Progresso até ${proximo.nome}` : 'Nível máximo'}
          >
            <span style={{ '--p': `${nivel.pct}%` }} />
          </div>
          <small>
            {proximo
              ? `${nivel.faltam} ${nivel.faltam === 1 ? 'viagem' : 'viagens'} para ${proximo.nome}`
              : 'Nível máximo alcançado'}
          </small>
        </div>
        <button type="button" className="btn btn--light cliente__btn passaporte__editar" onClick={aoEditar}>
          <IconePerfil nome="edit" tamanho={16} /> Editar dados
        </button>
      </div>

      <div className="passaporte__mrz" aria-hidden="true">
        <span>{linha1}</span>
        <span>{linha2}</span>
      </div>
    </section>
  )
}

/** Um número do painel de estatísticas: sobe animado até o valor. */
function Numero({ valor }) {
  return <>{useContagem(valor ?? 0, 1100)}</>
}

export function Estatisticas({ stats, carregando }) {
  const itens = [
    { icone: 'plane', rotulo: 'Viagens', valor: stats.total, nota: stats.realizadas ? `${stats.realizadas} já realizada${stats.realizadas > 1 ? 's' : ''}` : 'Sua história começa aqui' },
    { icone: 'stamp', rotulo: 'Destinos', valor: stats.destinos, nota: 'Lugares diferentes' },
    { icone: 'calendar', rotulo: 'Dias viajados', valor: stats.diasViajados, nota: 'Em viagens concluídas' },
    {
      icone: 'flag',
      rotulo: 'Próximo embarque',
      valor: stats.diasParaProxima,
      sufixo: stats.diasParaProxima === 1 ? 'dia' : 'dias',
      nota: stats.proxima ? stats.proxima.destino : 'Nenhuma viagem marcada',
    },
  ]
  return (
    <ul className="perfil-stats">
      {itens.map((item, i) => (
        <li key={item.rotulo} className="perfil-stat" style={{ '--i': i }}>
          <span className="perfil-stat__icone">
            <IconePerfil nome={item.icone} tamanho={20} />
          </span>
          <div>
            <span className="perfil-stat__rotulo">{item.rotulo}</span>
            <strong className="perfil-stat__valor">
              {carregando ? <span className="perfil-stat__carregando" /> : item.valor === null ? '—' : <><Numero valor={item.valor} />{item.sufixo && <small>{item.sufixo}</small>}</>}
            </strong>
            <span className="perfil-stat__nota">{carregando ? ' ' : item.nota}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Cartão de embarque da próxima viagem (ou convite para planejar a próxima). */
export function ProximoEmbarque({ viagem, dias, carregando }) {
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const quadro = requestAnimationFrame(() => setVisivel(true))
    return () => cancelAnimationFrame(quadro)
  }, [])

  if (carregando) return <div className="perfil-skel perfil-skel--embarque" aria-hidden="true" />

  if (!viagem) {
    return (
      <aside className="embarque embarque--vazio">
        <IconePerfil nome="plane" tamanho={30} />
        <h3>Para onde vamos agora?</h3>
        <p>Você ainda não tem um embarque marcado. Conte o destino dos sonhos e a nossa equipe monta a cotação.</p>
        <Link to="/reserva" className="btn btn--primary cliente__btn">
          Solicitar reserva <IconePerfil nome="arrow" tamanho={16} />
        </Link>
      </aside>
    )
  }

  const barras = barrasDoCodigo(viagem.id)
  return (
    <aside className={`embarque${visivel ? ' is-visivel' : ''}`} aria-label="Próximo embarque">
      <div className="embarque__principal">
        <span className="embarque__etiqueta">Próximo embarque</span>
        <strong className="embarque__destino">{viagem.destino}</strong>
        <div className="embarque__rota" aria-hidden="true">
          <span>{formatDate(viagem.dataIda).slice(0, 5)}</span>
          <i />
          <IconePerfil nome={nomeIconeModal(viagem.modalTransporte)} tamanho={20} cheio={viagem.modalTransporte === 'AEREO'} />
          <i />
          <span>{viagem.dataVolta ? formatDate(viagem.dataVolta).slice(0, 5) : 'Só ida'}</span>
        </div>
        <span className="embarque__meta">
          {MODAL_LABEL[viagem.modalTransporte] ?? 'Viagem'}
          {viagem.companhia ? ` · ${viagem.companhia}` : ''}
        </span>
      </div>
      <div className="embarque__canhoto">
        <span className="embarque__dias">{dias}</span>
        <span className="embarque__dias-rotulo">{dias === 0 ? 'É hoje!' : dias === 1 ? 'dia para o embarque' : 'dias para o embarque'}</span>
        <div className="embarque__barras" aria-hidden="true">
          {barras.map((largura, i) => (
            <span key={i} style={{ width: `${largura}px` }} />
          ))}
        </div>
        <Link to="/area/viagens" className="embarque__ver">
          Ver minhas viagens <IconePerfil nome="arrow" tamanho={14} />
        </Link>
      </div>
    </aside>
  )
}