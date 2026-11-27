import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import useIdioma from '../../../hooks/useIdioma'
import { useRelogio } from '../../../hooks/useRelogio'
import { periodoDoDia, posicaoDoAstro, saudacaoDoDia } from '../../../utils/dashboard'
import { Contagem } from '../Painel/Painel'
import './HeroCeu.css'

/*
 * Cabeçalho do dashboard do cliente: um céu que muda de acordo com a hora do dia (amanhecer, dia,
 * entardecer e noite), com sol/lua percorrendo o arco, estrelas, nuvens e um avião cruzando.
 * A saudação e os números vêm das solicitações do cliente, já carregadas pela página.
 */

const ROTULO_PERIODO = {
  manha: 'amanhecer',
  tarde: 'céu aberto',
  entardecer: 'pôr do sol',
  noite: 'noite estrelada',
}

/** Estrelas em posições fixas (pseudo-aleatórias determinísticas, para não "pularem" a cada render). */
function gerarEstrelas(quantidade) {
  let estado = 20260
  const proximo = () => {
    estado = (estado * 1664525 + 1013904223) >>> 0
    return estado / 4294967296
  }
  return Array.from({ length: quantidade }, (_, i) => ({
    id: i,
    x: proximo() * 100,
    y: proximo() * 70,
    tamanho: 1 + proximo() * 2.2,
    atraso: proximo() * 6,
    duracao: 2.4 + proximo() * 3.6,
  }))
}

function mensagemDoHero({ carregando, total, abertas, confirmadas }) {
  if (carregando) return 'Buscando as suas viagens...'
  if (total === 0) return 'Sua próxima história começa com uma solicitação. Conte para onde quer ir.'
  if (confirmadas > 0 && abertas === 0) {
    return `${confirmadas === 1 ? 'Sua reserva está confirmada' : `Suas ${confirmadas} reservas estão confirmadas`}. É hora de arrumar as malas!`
  }
  if (abertas > 0) {
    return `${abertas === 1 ? 'Uma solicitação está' : `${abertas} solicitações estão`} em andamento. Nossa equipe cuida do resto.`
  }
  return 'Tudo certo por aqui. Quer planejar o próximo destino?'
}

function IconeEstatistica({ d }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

function HeroCeu({ nome, totais, carregando }) {
  const { locale } = useIdioma()
  // O céu só precisa mudar devagar: atualizar a cada minuto basta.
  const agora = useRelogio(60_000)
  const hora = agora.getHours()
  const periodo = periodoDoDia(hora)
  const astro = posicaoDoAstro(hora, agora.getMinutes())
  const estrelas = useMemo(() => gerarEstrelas(46), [])

  const abertas = totais.pendentes + totais.emAnalise
  const dataExtenso = agora.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })
  const primeiroNome = nome ? nome.trim().split(' ')[0] : 'viajante'

  return (
    <section className={`ceu ceu--${periodo}`} aria-label="Resumo da sua área">
      <div className="ceu__cenario" aria-hidden="true">
        <div className="ceu__estrelas">
          {estrelas.map((estrela) => (
            <i
              key={estrela.id}
              style={{
                left: `${estrela.x}%`,
                top: `${estrela.y}%`,
                width: estrela.tamanho,
                height: estrela.tamanho,
                animationDelay: `${estrela.atraso}s`,
                animationDuration: `${estrela.duracao}s`,
              }}
            />
          ))}
        </div>

        <span
          className={`ceu__astro ${astro.dia ? 'ceu__astro--sol' : 'ceu__astro--lua'}`}
          style={{ left: `${8 + astro.x * 78}%`, bottom: `${14 + astro.y * 58}%` }}
        />

        <span className="ceu__nuvem ceu__nuvem--a" />
        <span className="ceu__nuvem ceu__nuvem--b" />
        <span className="ceu__nuvem ceu__nuvem--c" />

        <div className="ceu__voo">
          <span className="ceu__rastro" />
          <svg viewBox="0 0 24 24" width="30" height="30" focusable="false">
            <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
          </svg>
        </div>

        <svg className="ceu__montanhas" viewBox="0 0 1200 160" preserveAspectRatio="none" focusable="false">
          <path className="ceu__montanhas-fundo" d="M0 160V96l90-38 120 52 130-72 150 80 120-58 140 62 110-52 130 46 110-40V160z" />
          <path className="ceu__montanhas-frente" d="M0 160v-34l110-26 150 42 170-52 180 48 150-38 160 40 130-30 150 24V160z" />
        </svg>
      </div>

      <div className="ceu__conteudo">
        <div className="ceu__texto">
          <span className="ceu__selo">
            {saudacaoDoDia(hora)} · {ROTULO_PERIODO[periodo]}
          </span>
          <h2>
            Olá, <em>{primeiroNome}</em>
          </h2>
          <p className="ceu__data">{dataExtenso}</p>
          <p className="ceu__mensagem">{mensagemDoHero({ carregando, total: totais.total, abertas, confirmadas: totais.confirmadas })}</p>

          <Link to="/reserva" className="ceu__cta">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
            Solicitar reserva
          </Link>
        </div>

        <ul className="ceu__numeros" aria-label="Números das suas solicitações">
          <li>
            <IconeEstatistica d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
            <strong>
              <Contagem valor={totais.total} />
            </strong>
            <span>solicitações</span>
          </li>
          <li>
            <IconeEstatistica d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />
            <strong>
              <Contagem valor={abertas} />
            </strong>
            <span>em andamento</span>
          </li>
          <li>
            <IconeEstatistica d="M5 13l4 4L19 7" />
            <strong>
              <Contagem valor={totais.confirmadas} />
            </strong>
            <span>confirmadas</span>
          </li>
        </ul>
      </div>
    </section>
  )
}

export default HeroCeu