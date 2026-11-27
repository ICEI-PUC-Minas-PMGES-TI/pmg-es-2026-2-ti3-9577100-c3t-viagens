import { Link } from 'react-router-dom'
import useIdioma from '../../../hooks/useIdioma'
import { useContagem } from '../../../hooks/useContagem'
import { useRelogio } from '../../../hooks/useRelogio'
import { saudacaoDoDia } from '../../../utils/dashboard'
import './CentroComando.css'

/*
 * Cabeçalho do dashboard administrativo: um "centro de comando" com globo animado (rotas de voo),
 * relógio ao vivo, atalhos do que precisa de atenção, o "Pulso da operação" (nota 0–100 calculada
 * com dados reais, ver utils/dashboard.js) e uma faixa de eventos rolando.
 * Tudo é decorativo ou derivado de props: nenhum dado novo é buscado aqui.
 */

const MERIDIANOS = [0, 1, 2, 3, 4, 5]

/** Rotas entre cidades do globo: [origem, destino] em coordenadas do SVG (viewBox 420x420). */
const NOS = [
  { x: 128, y: 168 },
  { x: 214, y: 128 },
  { x: 292, y: 176 },
  { x: 176, y: 262 },
  { x: 262, y: 276 },
  { x: 96, y: 236 },
]

const ROTAS = [
  { d: 'M128 168 Q 168 78 214 128', atraso: 0 },
  { d: 'M214 128 Q 270 100 292 176', atraso: 1.4 },
  { d: 'M292 176 Q 322 262 262 276', atraso: 2.6 },
  { d: 'M176 262 Q 214 340 262 276', atraso: 0.8 },
  { d: 'M96 236 Q 112 300 176 262', atraso: 2 },
  { d: 'M128 168 Q 70 196 96 236', atraso: 3.2 },
]

function Globo() {
  return (
    <svg className="cc-globo" viewBox="0 0 420 420" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="cc-atmosfera" cx="50%" cy="50%" r="50%">
          <stop offset="70%" stopColor="#7cc4f0" stopOpacity="0" />
          <stop offset="100%" stopColor="#7cc4f0" stopOpacity="0.28" />
        </radialGradient>
        <radialGradient id="cc-corpo" cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#1c6a9c" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#071627" stopOpacity="0.1" />
        </radialGradient>
        <clipPath id="cc-recorte">
          <circle cx="210" cy="210" r="170" />
        </clipPath>
      </defs>

      <circle cx="210" cy="210" r="196" fill="url(#cc-atmosfera)" />
      <circle cx="210" cy="210" r="170" fill="url(#cc-corpo)" />

      <g clipPath="url(#cc-recorte)" fill="none" stroke="#a9d6f5" strokeWidth="1" opacity="0.5">
        {MERIDIANOS.map((i) => (
          <ellipse
            key={i}
            className="cc-globo__meridiano"
            cx="210"
            cy="210"
            rx="170"
            ry="170"
            vectorEffect="non-scaling-stroke"
            style={{ animationDelay: `${-i * 3}s` }}
          />
        ))}
        {[-120, -70, -25, 25, 70, 120].map((dy) => {
          const rx = Math.sqrt(170 * 170 - dy * dy)
          return <ellipse key={dy} cx="210" cy={210 + dy} rx={rx} ry={rx * 0.16} vectorEffect="non-scaling-stroke" opacity="0.7" />
        })}
        <line x1="40" y1="210" x2="380" y2="210" vectorEffect="non-scaling-stroke" opacity="0.8" />
      </g>

      <circle cx="210" cy="210" r="170" fill="none" stroke="#a9d6f5" strokeOpacity="0.4" strokeWidth="1.2" />

      <g fill="none" strokeLinecap="round">
        {ROTAS.map((rota) => (
          <g key={rota.d}>
            <path d={rota.d} stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.4" />
            <path className="cc-globo__rota" d={rota.d} stroke="#9fe0ff" strokeWidth="1.8" strokeDasharray="3 9" style={{ animationDelay: `${-rota.atraso}s` }} />
            <circle className="cc-globo__aviao" r="3.2" fill="#ffffff">
              <animateMotion dur="6s" begin={`${rota.atraso}s`} repeatCount="indefinite" path={rota.d} />
            </circle>
          </g>
        ))}
      </g>

      {NOS.map((no, i) => (
        <g key={`${no.x}-${no.y}`}>
          <circle className="cc-globo__ping" cx={no.x} cy={no.y} r="4" style={{ animationDelay: `${-i * 0.7}s` }} />
          <circle cx={no.x} cy={no.y} r="3.6" fill="#ffffff" />
        </g>
      ))}
    </svg>
  )
}

const COR_POR_FAIXA = { otimo: '#5fe0a3', estavel: '#9fe0ff', atencao: '#ffcf70', critico: '#ff9a92' }

/** Arco de 180° que se preenche até a nota. */
function MedidorPulso({ pulso, carregando }) {
  const alvo = carregando || !pulso ? 0 : pulso.nota
  const exibida = useContagem(alvo, 1400)
  const cor = pulso ? COR_POR_FAIXA[pulso.faixa] : '#9fe0ff'

  // Ponta do arco: ângulo de 180° (esquerda) a 0° (direita).
  const angulo = Math.PI * (1 - Math.min(100, Math.max(0, exibida)) / 100)
  const ponta = { x: 110 + 90 * Math.cos(angulo), y: 110 - 90 * Math.sin(angulo) }

  return (
    <div className={`cc-pulso${pulso ? ` cc-pulso--${pulso.faixa}` : ''}`} title="Nota de 0 a 100: Atendimento (40 pts), Cobrança (30 pts) e Conversão (30 pts, meta de 40%).">
      <span className="cc-pulso__titulo">Pulso da operação</span>

      <div
        className="cc-pulso__medidor"
        role="img"
        aria-label={pulso && !carregando ? `Pulso da operação: ${pulso.nota} de 100. ${pulso.rotulo}.` : 'Calculando o pulso da operação'}
      >
        <svg viewBox="0 0 220 128" focusable="false" aria-hidden="true">
          <defs>
            <linearGradient id="cc-gradiente-pulso" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ff9a92" />
              <stop offset="50%" stopColor="#ffcf70" />
              <stop offset="100%" stopColor="#5fe0a3" />
            </linearGradient>
          </defs>
          {[0, 25, 50, 75, 100].map((marca) => {
            const a = Math.PI * (1 - marca / 100)
            return (
              <line
                key={marca}
                x1={110 + 102 * Math.cos(a)}
                y1={110 - 102 * Math.sin(a)}
                x2={110 + 108 * Math.cos(a)}
                y2={110 - 108 * Math.sin(a)}
                stroke="#ffffff"
                strokeOpacity="0.35"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )
          })}
          <path d="M20 110 A90 90 0 0 1 200 110" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="14" strokeLinecap="round" />
          <path
            className="cc-pulso__arco"
            d="M20 110 A90 90 0 0 1 200 110"
            fill="none"
            stroke="url(#cc-gradiente-pulso)"
            strokeWidth="14"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - exibida}
          />
          <circle cx={ponta.x} cy={ponta.y} r="9" fill={cor} fillOpacity="0.28" />
          <circle cx={ponta.x} cy={ponta.y} r="5" fill="#ffffff" />
        </svg>

        <div className="cc-pulso__centro">
          <strong>{carregando || !pulso ? '–' : exibida}</strong>
          <span>de 100</span>
        </div>
      </div>

      <span className="cc-pulso__rotulo">{carregando || !pulso ? 'Calculando…' : pulso.rotulo}</span>

      {!carregando && pulso && (
        <ul className="cc-pulso__partes" aria-label="Como a nota é composta">
          {pulso.partes.map((parte) => (
            <li key={parte.chave}>
              <span>{parte.rotulo}</span>
              <span className="cc-pulso__barra" aria-hidden="true">
                <i style={{ width: `${(parte.pontos / parte.maximo) * 100}%` }} />
              </span>
              <b>
                {parte.pontos}/{parte.maximo}
              </b>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Faixa de eventos rolando. A cópia que repete o conteúdo (para o loop sem emendas) fica oculta dos leitores de tela. */
function Faixa({ itens }) {
  if (itens.length === 0) return null

  const conteudo = (oculto) => (
    <ul className="cc-faixa__lista" aria-hidden={oculto || undefined}>
      {itens.map((item) => (
        <li key={item.texto} className={`cc-faixa__item cc-faixa__item--${item.tom ?? 'neutro'}`}>
          <i aria-hidden="true" />
          {item.texto}
        </li>
      ))}
    </ul>
  )

  return (
    <div className="cc-faixa" role="region" aria-label="Radar de eventos da operação">
      <span className="cc-faixa__selo" aria-hidden="true">
        Radar
      </span>
      <div className="cc-faixa__trilho">
        {conteudo(false)}
        {conteudo(true)}
      </div>
    </div>
  )
}

function CentroComando({ nome, mensagem, atalhos, carregando, pulso, eventos }) {
  const { locale } = useIdioma()
  const agora = useRelogio()

  const hora = agora.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  const [hh, mm, ss] = hora.split(':')
  const dataExtenso = agora.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className="cc" aria-label="Resumo do dia">
      <div className="cc__fundo" aria-hidden="true">
        <Globo />
      </div>

      <div className="cc__grade">
        <div className="cc__texto">
          <div className="cc__relogio" aria-hidden="true">
            <span className="cc__ao-vivo">
              <i /> ao vivo
            </span>
            <time dateTime={agora.toISOString()}>
              {hh}
              <b>:</b>
              {mm}
              <b>:</b>
              <em>{ss}</em>
            </time>
          </div>
          <span className="cc__data">{dataExtenso}</span>
          <h2>
            {saudacaoDoDia(agora.getHours())}, <span>{nome}</span>!
          </h2>
          <p>{carregando ? 'Carregando o resumo da operação...' : mensagem}</p>

          <div className="cc__atalhos">
            {atalhos.map((atalho) => (
              <Link key={atalho.label} to={atalho.to} className={`cc__chip${atalho.alerta ? ' is-alert' : ''}`}>
                <strong>{carregando ? '–' : atalho.valor}</strong>
                <span>{atalho.label}</span>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            ))}
          </div>
        </div>

        <MedidorPulso pulso={pulso} carregando={carregando} />
      </div>

      <Faixa itens={carregando ? [] : eventos} />
    </section>
  )
}

export default CentroComando