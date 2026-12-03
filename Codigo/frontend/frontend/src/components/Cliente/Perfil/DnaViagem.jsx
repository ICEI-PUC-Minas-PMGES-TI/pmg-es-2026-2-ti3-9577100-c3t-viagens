import { useEffect, useId, useRef, useState } from 'react'
import { MAX_PREFERENCIAS } from '../../../utils/cliente'
import {
  CATALOGO_PREFERENCIAS,
  EIXOS_DNA,
  PISO_DNA,
  cabeNoLimite,
  chavePreferencia,
  dnaDe,
  listaEmPreferencias,
  sugestaoDoCatalogo,
} from '../../../utils/perfilViajante'
import IconePerfil from './IconePerfil'
import './DnaViagem.css'

const CENTRO = { x: 130, y: 122 }
const RAIO = 84

function movimentoReduzido() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Faz uma lista de números "escorregar" até o novo valor (o radar se remodela quando você escolhe um chip). */
function useSuavizado(alvo, duracao = 650) {
  const [valores, setValores] = useState(() => (movimentoReduzido() ? alvo : alvo.map(() => 0)))
  const atual = useRef(valores)

  useEffect(() => {
    if (movimentoReduzido()) {
      atual.current = alvo
      setValores(alvo)
      return undefined
    }
    const inicio = atual.current
    const t0 = performance.now()
    let quadro = 0
    const passo = (agora) => {
      const t = Math.min(1, (agora - t0) / duracao)
      const suave = 1 - (1 - t) ** 3
      const proximo = alvo.map((v, i) => inicio[i] + (v - inicio[i]) * suave)
      atual.current = proximo
      setValores(proximo)
      if (t < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo.join('|'), duracao])

  return valores
}

function ponto(indice, fracao) {
  const angulo = -Math.PI / 2 + (indice * 2 * Math.PI) / EIXOS_DNA.length
  return [CENTRO.x + Math.cos(angulo) * RAIO * fracao, CENTRO.y + Math.sin(angulo) * RAIO * fracao]
}

const poligono = (fracoes) => fracoes.map((f, i) => ponto(i, f).map((n) => n.toFixed(1)).join(',')).join(' ')

function Radar({ valores, dominante }) {
  const animados = useSuavizado(valores)
  const id = useId().replace(/:/g, '')

  return (
    <figure className="dna__radar">
      <svg viewBox="0 0 260 244" role="img" aria-label={`Radar do seu DNA de viagem: ${EIXOS_DNA.map((e, i) => `${e.rotulo} ${Math.round(valores[i] * 100)}%`).join(', ')}`}>
        <defs>
          <radialGradient id={`${id}-preench`} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.5" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.16" />
          </radialGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((nivel) => (
          <polygon key={nivel} className="dna__grade" points={poligono(EIXOS_DNA.map(() => nivel))} />
        ))}
        {EIXOS_DNA.map((eixo, i) => {
          const [x, y] = ponto(i, 1)
          return <line key={eixo.id} className="dna__eixo" x1={CENTRO.x} y1={CENTRO.y} x2={x} y2={y} />
        })}
        <polygon className="dna__area" points={poligono(animados)} fill={`url(#${id}-preench)`} />
        {animados.map((v, i) => {
          const [x, y] = ponto(i, v)
          return <circle key={EIXOS_DNA[i].id} className="dna__ponto" cx={x} cy={y} r="4.2" />
        })}
        {EIXOS_DNA.map((eixo, i) => {
          const [x, y] = ponto(i, 1.2)
          const ancora = x < CENTRO.x - 4 ? 'end' : x > CENTRO.x + 4 ? 'start' : 'middle'
          return (
            <text key={eixo.id} className={`dna__rotulo${dominante?.id === eixo.id ? ' is-dominante' : ''}`} x={x} y={y + 4} textAnchor={ancora}>
              {eixo.rotulo}
            </text>
          )
        })}
      </svg>
      <figcaption className={dominante ? 'is-ativo' : ''}>
        <IconePerfil nome="sparkles" tamanho={16} />
        {dominante ? (
          <span>
            Você é <strong>{dominante.titulo}</strong>
          </span>
        ) : (
          <span>Escolha preferências para revelar seu perfil</span>
        )}
      </figcaption>
    </figure>
  )
}

/**
 * Seletor de preferências + radar do "DNA de viagem".
 * Controlado: `lista` (array de textos) e `aoMudar(novaLista)`. O texto final salvo no backend
 * é `listaEmPreferencias(lista)`, o mesmo formato "Praia, Luxo" de sempre.
 */
export default function DnaViagem({ lista, aoMudar, rodape, compacto = false }) {
  const [novo, setNovo] = useState('')
  const [aviso, setAviso] = useState('')
  const { valores, dominante } = dnaDe(lista)

  const chaves = new Set(lista.map(chavePreferencia))
  const personalizadas = lista.filter((item) => !sugestaoDoCatalogo(item))
  const usado = listaEmPreferencias(lista).length

  function alternar(nome) {
    setAviso('')
    const chave = chavePreferencia(nome)
    if (chaves.has(chave)) {
      aoMudar(lista.filter((item) => chavePreferencia(item) !== chave))
      return
    }
    const proxima = [...lista, nome]
    if (!cabeNoLimite(proxima)) {
      setAviso(`Limite de ${MAX_PREFERENCIAS} caracteres atingido.`)
      return
    }
    aoMudar(proxima)
  }

  function adicionarPersonalizada() {
    const texto = novo.trim().replace(/,/g, ' ').replace(/\s+/g, ' ')
    if (!texto) return
    const existente = sugestaoDoCatalogo(texto)
    setNovo('')
    if (chaves.has(chavePreferencia(existente?.nome ?? texto))) {
      setAviso('Essa preferência já está na lista.')
      return
    }
    alternar(existente?.nome ?? texto)
  }

  return (
    <div className={`dna${compacto ? ' dna--compacto' : ''}`}>
      <div className="dna__escolhas">
        {CATALOGO_PREFERENCIAS.map((grupo) => (
          <fieldset key={grupo.grupo} className="dna__grupo">
            <legend>{grupo.grupo}</legend>
            <div className="dna__chips">
              {grupo.itens.map((item) => {
                const marcado = chaves.has(chavePreferencia(item.nome))
                return (
                  <button key={item.nome} type="button" className={`dna__chip${marcado ? ' is-marcado' : ''}`} aria-pressed={marcado} onClick={() => alternar(item.nome)}>
                    <span className="dna__chip-marca" aria-hidden="true">
                      <IconePerfil nome="check" tamanho={13} />
                    </span>
                    {item.nome}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}

        <fieldset className="dna__grupo">
          <legend>Do seu jeito</legend>
          <div className="dna__chips">
            {personalizadas.map((item) => (
              <button key={item} type="button" className="dna__chip is-marcado is-personalizada" onClick={() => alternar(item)} aria-label={`Remover ${item}`}>
                {item}
                <IconePerfil nome="close" tamanho={13} />
              </button>
            ))}
          </div>
          <div className="dna__novo">
            <input
              type="text"
              value={novo}
              maxLength={60}
              placeholder="Ex.: Fotografia, trilhas, vinhos…"
              aria-label="Adicionar outra preferência"
              onChange={(e) => {
                setNovo(e.target.value)
                setAviso('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  adicionarPersonalizada()
                }
              }}
            />
            <button type="button" className="dna__novo-botao" onClick={adicionarPersonalizada} disabled={!novo.trim()}>
              <IconePerfil nome="plus" tamanho={16} /> Adicionar
            </button>
          </div>
        </fieldset>

        <p className={`dna__contador${aviso ? ' is-erro' : ''}`} role={aviso ? 'alert' : undefined}>
          {aviso || `${lista.length} ${lista.length === 1 ? 'preferência' : 'preferências'} · ${usado}/${MAX_PREFERENCIAS} caracteres`}
        </p>
      </div>

      <div className="dna__lado">
        <Radar valores={valores} dominante={dominante} />
        <p className="dna__nota">O radar usa só as sugestões acima. Preferências "do seu jeito" ajudam nossa equipe, mas não entram no gráfico.</p>
        {rodape}
      </div>
    </div>
  )
}

export { PISO_DNA }