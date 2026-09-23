import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Header from '../../components/Header/Header'
import Footer from '../../components/Footer/Footer'
import { listarSolicitacoesDoCliente } from '../../services/reservas'
import { encerrarSessao, getClienteId, getClienteNome } from '../../services/sessao'
import './Area.css'

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

function formatarData(data) {
  if (!data) return '—'
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

function Area() {
  const [solicitacoes, setSolicitacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const nome = getClienteNome()
  const clienteId = getClienteId()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (!clienteId) {
      setCarregando(false)
      return
    }

    let ativo = true

    async function carregar() {
      try {
        const dados = await listarSolicitacoesDoCliente(clienteId)
        if (ativo) setSolicitacoes(dados)
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [clienteId])

  const sair = () => {
    encerrarSessao()
    navigate('/')
  }

  return (
    <>
      <Header />
      <main className="area">
        <div className="area__top">
          <div className="container area__top-inner">
            <div>
              <span className="area__eyebrow">Área do cliente</span>
              <h1>Olá, {nome ?? 'viajante'}</h1>
              <p>Acompanhe aqui as suas solicitações de reserva e peça uma nova cotação quando quiser.</p>
            </div>
            <button type="button" className="btn btn--outline area__logout" onClick={sair}>
              Sair da conta
            </button>
          </div>
        </div>

        <section className="area__content container">
          {location.state?.boasVindas && (
            <p className="area__notice">Cadastro concluído! Sua conta já está pronta.</p>
          )}

          <div className="area__actions">
            <div className="area__actions-text">
              <h2>Nova solicitação de reserva</h2>
              <p>Preencha destino, datas e número de passageiros para receber uma cotação personalizada.</p>
            </div>
            <Link to="/reserva" className="btn btn--primary">
              Solicitar reserva
            </Link>
          </div>

          <div className="area__list">
            <h2>Minhas solicitações</h2>

            {carregando && <p className="area__state">Carregando suas solicitações...</p>}
            {!carregando && erro && <p className="area__state area__state--error">{erro}</p>}
            {!carregando && !erro && solicitacoes.length === 0 && (
              <p className="area__state">Você ainda não fez nenhuma solicitação de reserva.</p>
            )}

            {!carregando && !erro && solicitacoes.length > 0 && (
              <ul className="area__cards">
                {solicitacoes.map((solicitacao) => (
                  <li key={solicitacao.id} className="area__card">
                    <div className="area__card-head">
                      <h3>{solicitacao.destino}</h3>
                      <span className={`area__badge area__badge--${solicitacao.status.toLowerCase()}`}>
                        {STATUS_LABEL[solicitacao.status] ?? solicitacao.status}
                      </span>
                    </div>
                    <dl className="area__card-grid">
                      <div>
                        <dt>Ida</dt>
                        <dd>{formatarData(solicitacao.dataIda)}</dd>
                      </div>
                      <div>
                        <dt>Volta</dt>
                        <dd>{formatarData(solicitacao.dataVolta)}</dd>
                      </div>
                      <div>
                        <dt>Passageiros</dt>
                        <dd>{solicitacao.numPassageiros}</dd>
                      </div>
                      <div>
                        <dt>Protocolo</dt>
                        <dd>#{solicitacao.id}</dd>
                      </div>
                    </dl>
                    {solicitacao.observacoes && <p className="area__card-obs">{solicitacao.observacoes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default Area