import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import { listarPacotesDisponiveis } from '../../services/pacotes'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatCurrencyCents } from '../../utils/format'
import { MODAL_LABEL } from '../../utils/viagem'
import { descreverJanela, itensDaLista } from '../../utils/pacote'
import SolicitarPacote from './SolicitarPacote'
import './Pacotes.css'

/** Foto de capa do pacote: a do destino, quando o admin cadastrou uma em Destinos (compara sem diferenciar maiúsculas). */
function fotoDoPacote(pacote, fotosPorDestino) {
  return fotosPorDestino.get(pacote.destino.trim().toLowerCase()) ?? null
}

/**
 * Área do cliente: pacotes de viagem prontos, cadastrados pelo admin. O cliente escolhe a data de
 * ida e o número de passageiros e envia o pedido; a solicitação aparece em "Minhas solicitações"
 * como as demais e a equipe segue o fluxo normal (análise, confirmação e voucher).
 *
 * Os textos dos pacotes são texto puro: aparecem como texto (a lista de itens por linha), nunca HTML.
 * A foto é a do destino (Destinos); sem foto, o cartão usa um fundo em degradê.
 */
function Pacotes() {
  const clienteId = getClienteId()

  const [pacotes, setPacotes] = useState([])
  const [fotos, setFotos] = useState(() => new Map())
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)

  const [escolhido, setEscolhido] = useState(null)
  const [sucesso, setSucesso] = useState(null)
  // Aviso de um pedido recusado porque o pacote saiu do ar; separado de `erro` (que a recarga da lista limpa).
  const [erroPedido, setErroPedido] = useState('')

  useEffect(() => {
    let ativo = true

    async function carregar() {
      setCarregando(true)
      try {
        const lista = await listarPacotesDisponiveis()
        if (!ativo) return
        setPacotes(lista ?? [])
        setErro('')
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }

      // As fotos são enfeite: se falharem, os cartões usam o degradê.
      try {
        const destinos = await listarDestinosComConteudo()
        if (!ativo) return
        setFotos(
          new Map(
            (destinos ?? [])
              .filter((item) => item.fotoUrl)
              .map((item) => [item.destino.trim().toLowerCase(), urlFotoDestino(item.fotoUrl)]),
          ),
        )
      } catch {
        // sem fotos
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [recarga])

  function abrir(pacote) {
    setEscolhido(pacote)
  }

  function fechar() {
    setEscolhido(null)
  }

  function aoEnviar(criada) {
    setErroPedido('')
    setSucesso({ id: criada.id, pacote: escolhido.nome })
    setEscolhido(null)
  }

  function aoFicarIndisponivel(mensagem) {
    setEscolhido(null)
    setErroPedido(mensagem)
    setRecarga((n) => n + 1)
  }

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="pacotes"
      eyebrow="Pacotes de viagem"
      title="Pacotes prontos"
      subtitle="Escolha um roteiro pronto, informe a data de ida e quantos viajam. Nossa equipe confirma os detalhes com você."
    >
      {sucesso && (
        <SuccessModal
          title="Solicitação enviada"
          message={
            <>
              Solicitação <strong>#{sucesso.id}</strong> do pacote “{sucesso.pacote}” enviada! Nossa equipe vai analisá-la.
              Acompanhe a situação em <Link to="/area">Minhas solicitações</Link>.
            </>
          }
          onClose={() => setSucesso(null)}
        />
      )}
      {erroPedido && (
        <p className="pacotes__error" role="alert">
          {erroPedido} A lista foi atualizada.
        </p>
      )}
      {erro && (
        <p className="pacotes__error" role="alert">
          Não foi possível carregar os pacotes: {erro}
        </p>
      )}

      {carregando ? (
        <p className="pacotes__vazio">Carregando pacotes...</p>
      ) : pacotes.length === 0 ? (
        <div className="pacotes__vazio">
          <p>No momento não temos pacotes disponíveis.</p>
          <p>
            Prefere um roteiro sob medida? <Link to="/reserva">Solicite uma cotação</Link>.
          </p>
        </div>
      ) : (
        <ul className="pacotes__grade">
          {pacotes.map((pacote, indice) => {
            const foto = fotoDoPacote(pacote, fotos)
            const itens = itensDaLista(pacote.itensIncluidos)
            const janela = descreverJanela(pacote)
            return (
              <li key={pacote.id} className="pacotes__card" style={{ '--i': indice }}>
                <div className="pacotes__capa">
                  {foto ? (
                    <img src={foto} alt={`Foto de ${pacote.destino}`} loading="lazy" />
                  ) : (
                    <span className="pacotes__capa-inicial" aria-hidden="true">
                      {pacote.destino.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="pacotes__selo">
                    {pacote.duracaoNoites} {pacote.duracaoNoites === 1 ? 'noite' : 'noites'}
                  </span>
                </div>

                <div className="pacotes__corpo">
                  <span className="pacotes__destino">{pacote.destino}</span>
                  <h2 className="pacotes__nome">{pacote.nome}</h2>
                  {pacote.descricao && <p className="pacotes__descricao">{pacote.descricao}</p>}

                  <p className="pacotes__meta">
                    {MODAL_LABEL[pacote.modalTransporte] ?? pacote.modalTransporte}
                    {pacote.companhia ? ` · ${pacote.companhia}` : ''}
                  </p>

                  {itens.length > 0 && (
                    <ul className="pacotes__itens">
                      {itens.map((item, posicao) => (
                        <li key={`${posicao}-${item}`}>{item}</li>
                      ))}
                    </ul>
                  )}

                  {janela && <p className="pacotes__janela">{janela}</p>}

                  <div className="pacotes__rodape">
                    <div className="pacotes__preco">
                      <span>por pessoa</span>
                      <strong>{formatCurrencyCents(pacote.valorPorPessoa)}</strong>
                    </div>
                    <button type="button" className="btn btn--primary cliente__btn" onClick={() => abrir(pacote)}>
                      Solicitar pacote
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {escolhido && (
        <SolicitarPacote
          key={escolhido.id}
          pacote={escolhido}
          clienteId={clienteId}
          onFechar={fechar}
          onEnviado={aoEnviar}
          onIndisponivel={aoFicarIndisponivel}
        />
      )}
    </ClienteLayout>
  )
}

export default Pacotes