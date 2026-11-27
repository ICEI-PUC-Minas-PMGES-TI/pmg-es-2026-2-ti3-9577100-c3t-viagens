import { memo } from 'react'
import { Link } from 'react-router-dom'
import useIdioma from '../../../hooks/useIdioma'
import { useRelogio } from '../../../hooks/useRelogio'
import { saudacaoDoDia } from '../../../utils/dashboard'
import './CentroComando.css'

/*
 * Cabeçalho do dashboard administrativo: um "centro de comando" com globo animado (rotas de voo),
 * relógio ao vivo, atalhos do que precisa de atenção, uma cena animada de avião voando entre dois
 * aeroportos (no lugar do antigo "Pulso da operação") e uma faixa de eventos rolando.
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

/* ---------- Cena do avião ---------- */

const ESTRELAS = [
  { x: 24, y: 18, r: 1.2, d: 0 },
  { x: 62, y: 38, r: 0.9, d: 0.8 },
  { x: 104, y: 14, r: 1.3, d: 1.5 },
  { x: 150, y: 30, r: 0.9, d: 0.4 },
  { x: 188, y: 12, r: 1.2, d: 1.1 },
  { x: 236, y: 26, r: 1, d: 1.9 },
  { x: 276, y: 14, r: 1.3, d: 2.3 },
  { x: 284, y: 48, r: 0.9, d: 0.6 },
]

const NUVENS = [
  { y: 22, escala: 0.9, dur: 34, atraso: -6, opacidade: 0.3, cor: '#ffd3c4' },
  { y: 58, escala: 1.2, dur: 24, atraso: -15, opacidade: 0.4, cor: '#ffc1b0' },
  { y: 118, escala: 1.6, dur: 15, atraso: -4, opacidade: 0.5, cor: '#ffffff' },
]

const RISCOS_DE_VELOCIDADE = [
  { y: 52, l: 26, dur: 1.6, atraso: 0 },
  { y: 76, l: 18, dur: 2.1, atraso: 0.6 },
  { y: 104, l: 34, dur: 1.3, atraso: 1.1 },
  { y: 124, l: 22, dur: 1.8, atraso: 0.3 },
  { y: 40, l: 20, dur: 2.4, atraso: 1.4 },
]

const PUFFS = Array.from({ length: 12 }, (_, i) => ({ i, dy: ((i * 7) % 5) - 2 }))

/** Perfil de montanhas que se repete a cada 300px (primeira e última altura iguais para emendar). */
function perfil(alturas, suave) {
  const passo = 300 / (alturas.length - 1)
  const pts = alturas.map((y, i) => [i * passo, y])
  let d = `M0 200 L0 ${pts[0][1]}`
  if (suave) {
    for (let i = 1; i < pts.length - 1; i += 1) {
      const [x, y] = pts[i]
      const [nx, ny] = pts[i + 1]
      d += ` Q${x.toFixed(1)} ${y} ${((x + nx) / 2).toFixed(1)} ${((y + ny) / 2).toFixed(1)}`
    }
    d += ` L300 ${pts[pts.length - 1][1]}`
  } else {
    for (let i = 1; i < pts.length; i += 1) d += ` L${pts[i][0].toFixed(1)} ${pts[i][1]}`
  }
  return `${d} L300 200 Z`
}

const MONTANHAS_LONGE = perfil([152, 136, 148, 124, 142, 130, 150, 138, 122, 144, 152], true)
const MONTANHAS_PERTO = perfil([176, 162, 172, 152, 170, 158, 178, 164, 154, 168, 176], false)

function usaMovimentoReduzido() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/* Com "reduzir movimento" estes helpers não renderizam a animação (o SMIL ignora o CSS). */
function Mov({ parado, ...props }) {
  return parado ? null : <animate {...props} />
}

function MovT({ parado, ...props }) {
  return parado ? null : <animateTransform {...props} />
}

const SUAVE = '.45 .05 .55 .95;.45 .05 .55 .95;.45 .05 .55 .95;.45 .05 .55 .95'

/** Jato de lado, apontando para a direita, desenhado em torno da origem (~90px de comprimento). */
function Aviao({ parado }) {
  return (
    <g>
      <defs>
        <linearGradient id="cc-voo-corpo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#c9dff0" />
        </linearGradient>
        <path id="cc-voo-fuselagem" d="M-40 -5 C-40 -9 -34 -9 -26 -9 L22 -9 C34 -9 44 -4 47 1 C44 6 36 8 26 8 L-20 8 C-30 8 -38 4 -40 -5Z" />
        <clipPath id="cc-voo-recorte-fuselagem">
          <use href="#cc-voo-fuselagem" />
        </clipPath>
      </defs>

      {/* asa e estabilizador do lado de lá */}
      <path d="M2 -2 L-12 -11 L-5 -11 L16 -2Z" fill="#7fa9c7" />
      <path d="M-34 -4 L-47 -10 L-41 -10 L-27 -4Z" fill="#8db5d0" />

      {/* deriva (leme) */}
      <path d="M-37 -7 L-49 -28 L-39 -28 L-21 -9Z" fill="#2fb58a" />
      <path d="M-40 -14 L-46 -26 L-42 -26 L-34 -12Z" fill="#5fe0a3" opacity="0.7" />

      {/* fuselagem */}
      <use href="#cc-voo-fuselagem" fill="url(#cc-voo-corpo)" />
      <g clipPath="url(#cc-voo-recorte-fuselagem)">
        <rect x="-45" y="3" width="95" height="2.4" fill="#7cc4f0" />
        <rect x="-45" y="5.4" width="95" height="4" fill="#2f9e7d" opacity="0.9" />
      </g>

      {/* cabine e janelas */}
      <path d="M31 -6.5 C37 -6 42 -3.6 44 -0.6 L31 -0.6Z" fill="#245f8e" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={-18 + i * 5.6} cy="-3" r="1.35" fill="#3b86b8" />
      ))}

      {/* asa do lado de cá + motor */}
      <path d="M-4 4 L-28 24 L-17 24 L14 4Z" fill="#e4f2fb" />
      <path d="M-4 4 L-28 24 L-24 24 L2 4Z" fill="#b6d5ea" />
      <ellipse cx="-3" cy="18.5" rx="9" ry="3.8" fill="#dbeaf5" />
      <ellipse cx="3.5" cy="18.5" rx="2.2" ry="3.2" fill="#2d6d99" />
      <circle cx="-24" cy="23.6" r="1.5" fill="#5fe0a3">
        <Mov parado={parado} attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
      </circle>

      {/* luz de anticolisão */}
      <circle cx="-22" cy="-9.4" r="1.7" fill="#ff5a4d">
        <Mov parado={parado} attributeName="opacity" values="1;0;0;1" keyTimes="0;0.15;0.85;1" dur="1.5s" repeatCount="indefinite" />
      </circle>
    </g>
  )
}

/**
 * Cena animada no lugar do antigo medidor: um jato cruza o céu de fim de tarde com parallax
 * (nuvens e montanhas passam em velocidades diferentes), rastro de vapor, estrelas piscando e um
 * mini mapa de progresso BHZ → LIS. Tudo é SVG nativo (SMIL), sem dependências. É memoizada para
 * não reiniciar a animação a cada tick do relógio do cabeçalho.
 */
const CenaVoo = memo(function CenaVoo() {
  const parado = usaMovimentoReduzido()

  return (
    <div className="cc-pulso cc-voo" role="img" aria-label="Animação decorativa: um avião voando ao entardecer de Belo Horizonte a Lisboa.">
      <span className="cc-pulso__titulo">Rota ao vivo</span>

      <svg viewBox="0 0 300 200" width="100%" focusable="false" aria-hidden="true" style={{ display: 'block', marginTop: 8 }}>
        <defs>
          <linearGradient id="cc-voo-ceu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a1433" />
            <stop offset="42%" stopColor="#2b3a86" />
            <stop offset="68%" stopColor="#b4577a" />
            <stop offset="86%" stopColor="#ff9a62" />
            <stop offset="100%" stopColor="#ffd08a" />
          </linearGradient>
          <radialGradient id="cc-voo-sol-brilho" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe9a8" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#ffa56b" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ff7a5c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cc-voo-longe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7a4a8f" />
            <stop offset="100%" stopColor="#4a2f78" />
          </linearGradient>
          <linearGradient id="cc-voo-perto" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f2f66" />
            <stop offset="100%" stopColor="#0b1530" />
          </linearGradient>
          <clipPath id="cc-voo-moldura">
            <rect x="0" y="0" width="300" height="200" rx="20" />
          </clipPath>
          <symbol id="cc-voo-nuvem" viewBox="0 0 80 30" overflow="visible">
            <path d="M10 28 C-4 28 -3 12 11 12 C13 1 31 -2 37 10 C46 1 62 6 61 17 C74 14 80 28 64 28Z" />
          </symbol>
        </defs>

        <g clipPath="url(#cc-voo-moldura)">
          <rect width="300" height="200" fill="url(#cc-voo-ceu)" />

          {ESTRELAS.map((e) => (
            <circle key={`${e.x}-${e.y}`} cx={e.x} cy={e.y} r={e.r} fill="#ffffff">
              <Mov parado={parado} attributeName="opacity" values="0.1;0.95;0.1" dur="3s" begin={`${e.d}s`} repeatCount="indefinite" />
            </circle>
          ))}

          {/* sol se pondo atrás das montanhas */}
          <circle cx="206" cy="130" r="46" fill="url(#cc-voo-sol-brilho)">
            <Mov parado={parado} attributeName="r" values="42;50;42" dur="5s" repeatCount="indefinite" />
          </circle>
          <circle cx="206" cy="130" r="17" fill="#ffe6a0" />

          {/* nuvens (parallax) */}
          {NUVENS.map((n) => (
            <use key={n.y} href="#cc-voo-nuvem" width={80 * n.escala} height={30 * n.escala} y={n.y} fill={n.cor} opacity={n.opacidade}>
              <Mov parado={parado} attributeName="x" from={330} to={-130} dur={`${n.dur}s`} begin={`${n.atraso}s`} repeatCount="indefinite" />
            </use>
          ))}

          {/* montanhas de Minas, em duas camadas */}
          <g>
            <path d={MONTANHAS_LONGE} fill="url(#cc-voo-longe)" />
            <path d={MONTANHAS_LONGE} fill="url(#cc-voo-longe)" transform="translate(300 0)" />
            <MovT parado={parado} attributeName="transform" type="translate" from="0 0" to="-300 0" dur="40s" repeatCount="indefinite" />
          </g>
          <g>
            <path d={MONTANHAS_PERTO} fill="url(#cc-voo-perto)" />
            <path d={MONTANHAS_PERTO} fill="url(#cc-voo-perto)" transform="translate(300 0)" />
            <MovT parado={parado} attributeName="transform" type="translate" from="0 0" to="-300 0" dur="18s" repeatCount="indefinite" />
          </g>

          {/* riscos de velocidade */}
          {RISCOS_DE_VELOCIDADE.map((r) => (
            <g key={r.y}>
              <line x1="0" y1={r.y} x2={r.l} y2={r.y} stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1.1" strokeLinecap="round" />
              <MovT parado={parado} attributeName="transform" type="translate" from="330 0" to="-60 0" dur={`${r.dur}s`} begin={`${r.atraso}s`} repeatCount="indefinite" />
            </g>
          ))}

          {/* avião, com rastro de vapor e balanço de voo */}
          <g transform="translate(150 84) scale(1.12)">
            <g>
              <MovT parado={parado} attributeName="transform" type="translate" values="0 0;0 -5;0 1;0 5;0 0" keyTimes="0;0.25;0.5;0.75;1" calcMode="spline" keySplines={SUAVE} dur="6s" repeatCount="indefinite" />

              {!parado &&
                PUFFS.map((p) => (
                  <circle key={p.i} cx="-12" cy="18.5" r="1.5" fill="#ffffff" opacity="0">
                    <animate attributeName="cx" from="-12" to="-170" dur="3.4s" begin={`${-p.i * 0.283}s`} repeatCount="indefinite" />
                    <animate attributeName="cy" from="18.5" to={18.5 + p.dy * 3} dur="3.4s" begin={`${-p.i * 0.283}s`} repeatCount="indefinite" />
                    <animate attributeName="r" from="1.6" to="7" dur="3.4s" begin={`${-p.i * 0.283}s`} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;0.8;0.35;0" keyTimes="0;0.08;0.5;1" dur="3.4s" begin={`${-p.i * 0.283}s`} repeatCount="indefinite" />
                  </circle>
                ))}

              <g>
                <MovT parado={parado} attributeName="transform" type="rotate" values="0;-2.4;0;2;0" keyTimes="0;0.25;0.5;0.75;1" calcMode="spline" keySplines={SUAVE} dur="6s" repeatCount="indefinite" />
                <Aviao parado={parado} />
              </g>
            </g>
          </g>
        </g>

        <rect x="0.5" y="0.5" width="299" height="199" rx="19.5" fill="none" stroke="#ffffff" strokeOpacity="0.18" />
      </svg>

      {/* mini mapa de progresso da viagem */}
      <div style={{ width: '100%', marginTop: 12 }}>
        <svg viewBox="0 0 260 16" width="100%" focusable="false" aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
          <line x1="6" y1="8" x2="254" y2="8" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" strokeDasharray="2 5" strokeLinecap="round" />
          <line x1="6" y1="8" x2="6" y2="8" stroke="#9fe0ff" strokeWidth="2.4" strokeLinecap="round">
            <Mov parado={parado} attributeName="x2" from="6" to="254" dur="14s" repeatCount="indefinite" />
          </line>
          <circle cx="6" cy="8" r="4" fill="#ffffff" />
          <circle cx="254" cy="8" r="4" fill="#ffffff" />
          <g transform={parado ? 'translate(130 8)' : undefined}>
            <MovT parado={parado} attributeName="transform" type="translate" from="6 8" to="254 8" dur="14s" repeatCount="indefinite" />
            <path d="M9 0 L-5 -6 L-2 0 L-5 6Z" fill="#9fe0ff" />
          </g>
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, color: '#ffffff' }}>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
            <b style={{ fontSize: 13, letterSpacing: '0.08em' }}>BHZ</b>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>Belo Horizonte</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.2 }}>
            <b style={{ fontSize: 13, letterSpacing: '0.08em' }}>LIS</b>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.72)' }}>Lisboa</span>
          </div>
        </div>
      </div>
    </div>
  )
})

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

function CentroComando({ nome, mensagem, atalhos, carregando, eventos }) {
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

        <CenaVoo />
      </div>

      <Faixa itens={carregando ? [] : eventos} />
    </section>
  )
}

export default CentroComando