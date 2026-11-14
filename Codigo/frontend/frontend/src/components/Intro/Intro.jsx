import { useRef } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../Reveal/Reveal'
import { useScrollProgress } from '../../hooks/useScrollProgress'
import './Intro.css'

const FRASE =
  'Do primeiro contato ao embarque, cuidamos dos detalhes para que sua atenção fique livre para a viagem em si.'
const DESTAQUES = new Set(['atenção', 'viagem'])
const PALAVRAS = FRASE.split(' ')

/**
 * "Sobre": uma frase-manifesto que vai ganhando contraste palavra a palavra conforme a leitura
 * avança na tela (progresso de scroll em --p). O texto completo está sempre no DOM e, com
 * prefers-reduced-motion, aparece inteiro desde o início.
 */
function Intro() {
  const frase = useRef(null)
  useScrollProgress(frase, { start: 0.88, end: 0.42 })

  return (
    <section className="intro" id="sobre">
      <div className="container container--wide">
        <Reveal>
          <span className="home-eyebrow">Sobre a C3T</span>
        </Reveal>

        <blockquote className="intro__quote" ref={frase} style={{ '--n': PALAVRAS.length }}>
          <p>
            {PALAVRAS.map((palavra, i) => {
              const limpa = palavra.replace(/[.,]/g, '')
              const Tag = DESTAQUES.has(limpa) ? 'em' : 'span'
              return (
                <Tag key={`${palavra}-${i}`} className="intro__word" style={{ '--i': i }}>
                  {palavra}{' '}
                </Tag>
              )
            })}
          </p>
        </blockquote>

        <div className="intro__foot">
          <Reveal as="p" className="intro__detail">
            Trabalhamos com um número reduzido de destinos, todos visitados e revisados pela nossa equipe, para
            poder recomendar com segurança o que realmente vale a experiência.
          </Reveal>

          <Reveal delay={120}>
            <Link to="/destinos" className="home-link">
              Conheça os destinos
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export default Intro