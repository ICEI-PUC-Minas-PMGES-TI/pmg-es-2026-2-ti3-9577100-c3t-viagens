import { useId } from 'react'
import { Link } from 'react-router-dom'
import { tomDoDestino } from '../../../utils/destino'
import { formatDate } from '../../../utils/format'
import IconePerfil, { GlifoPerfil, nomeIconeModal } from './IconePerfil'
import './Carimbos.css'

const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
const SLOTS_MINIMOS = 5
const MAX_CARIMBOS = 11

/** Inclinação fixa por carimbo (sempre a mesma para o mesmo destino), como se fossem batidos à mão. */
function inclinacaoDe(texto) {
  let hash = 0
  for (let i = 0; i < texto.length; i += 1) hash = (hash * 31 + texto.charCodeAt(i)) >>> 0
  return (hash % 25) - 12
}

function Carimbo({ carimbo, indice }) {
  const id = useId().replace(/:/g, '')
  const [, mes, dia] = carimbo.data.split('-')
  const ano = carimbo.data.slice(0, 4)
  const rotacao = inclinacaoDe(carimbo.chave)
  const tom = tomDoDestino(carimbo.destino)

  return (
    <li
      className={`carimbo${carimbo.futuro ? ' is-futuro' : ''}`}
      data-tom={tom}
      style={{ '--i': indice, '--rot': `${rotacao}deg` }}
    >
      <svg viewBox="0 0 120 120" role="img" aria-label={`${carimbo.destino}, ${carimbo.futuro ? 'viagem em breve' : 'carimbado'} em ${formatDate(carimbo.data)}`}>
        <defs>
          <path id={`${id}-topo`} d="M 14 60 A 46 46 0 0 1 106 60" />
          <path id={`${id}-base`} d="M 6 60 A 54 54 0 0 0 114 60" />
        </defs>
        <g className="carimbo__tinta" filter="url(#carimbo-tinta)">
          <circle className="carimbo__anel carimbo__anel--fora" cx="60" cy="60" r="58" />
          <circle className="carimbo__anel" cx="60" cy="60" r="43" />
          <text className="carimbo__texto" textAnchor="middle">
            <textPath href={`#${id}-topo`} startOffset="50%">
              {carimbo.rotulo}
            </textPath>
          </text>
          <text className="carimbo__texto carimbo__texto--base" textAnchor="middle">
            <textPath href={`#${id}-base`} startOffset="50%">
              {carimbo.futuro ? '• EM BREVE •' : '• C3T VIAGENS •'}
            </textPath>
          </text>
          <g className="carimbo__icone">
            <GlifoPerfil nome={nomeIconeModal(carimbo.modal)} cheio={carimbo.modal === 'AEREO'} escala={1.3} x={44.4} y={29} />
          </g>
          <text className="carimbo__data" x="60" y="76" textAnchor="middle">
            {dia} {MESES[Number(mes) - 1]}
          </text>
          <text className="carimbo__ano" x="60" y="88" textAnchor="middle">
            {ano}
          </text>
        </g>
      </svg>
      <span className="carimbo__legenda">
        <strong>{carimbo.destino}</strong>
        <small>{carimbo.futuro ? 'Embarque em ' : 'Carimbado em '}{formatDate(carimbo.data)}</small>
      </span>
    </li>
  )
}

function Vazio({ indice }) {
  return (
    <li className="carimbo carimbo--vazio" style={{ '--i': indice }}>
      <Link to="/reserva" aria-label="Solicitar uma reserva para ganhar um novo carimbo">
        <span className="carimbo__moldura" aria-hidden="true">
          <IconePerfil nome="plus" tamanho={22} />
        </span>
        <span className="carimbo__legenda">
          <strong>{indice === 0 ? 'Seu 1º carimbo' : 'Próximo destino'}</strong>
          <small>Reserve e carimbe</small>
        </span>
      </Link>
    </li>
  )
}

export default function Carimbos({ carimbos, carregando }) {
  const visiveis = carimbos.slice(0, MAX_CARIMBOS)
  const extras = carimbos.length - visiveis.length
  const vazios = Math.max(1, SLOTS_MINIMOS - visiveis.length)

  return (
    <section className="carimbos" aria-labelledby="perfil-carimbos">
      {/* Filtro compartilhado: tinta irregular, como carimbo de verdade. */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
        <filter id="carimbo-tinta" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="ruido" />
          <feColorMatrix in="ruido" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.95" result="furos" />
          <feComposite in="SourceGraphic" in2="furos" operator="in" />
        </filter>
      </svg>

      <header className="carimbos__cabecalho">
        <h3 id="perfil-carimbos">
          <span className="perfil-sec__icone">
            <IconePerfil nome="stamp" tamanho={16} />
          </span>
          Meus carimbos
        </h3>
        <span className="carimbos__contagem">
          {carregando ? ' ' : carimbos.length === 0 ? 'Nenhum destino ainda' : `${carimbos.length} ${carimbos.length === 1 ? 'destino' : 'destinos'}`}
        </span>
      </header>

      {carregando ? (
        <div className="perfil-skel perfil-skel--carimbos" aria-hidden="true" />
      ) : (
        <ul className="carimbos__grade">
          {visiveis.map((carimbo, i) => (
            <Carimbo key={carimbo.chave} carimbo={carimbo} indice={i} />
          ))}
          {extras > 0 && (
            <li className="carimbo carimbo--extra" style={{ '--i': visiveis.length }}>
              <span className="carimbo__mais">+{extras}</span>
              <span className="carimbo__legenda">
                <strong>destinos</strong>
                <small>
                  <Link to="/area/viagens">Ver todas as viagens</Link>
                </small>
              </span>
            </li>
          )}
          {Array.from({ length: vazios }, (_, i) => (
            <Vazio key={`vazio-${i}`} indice={visiveis.length + i} />
          ))}
        </ul>
      )}
    </section>
  )
}