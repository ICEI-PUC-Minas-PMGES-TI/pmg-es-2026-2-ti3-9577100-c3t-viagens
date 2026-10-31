import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarDestinosComConteudo, urlFotoDestino } from '../../services/conteudoDestinos'
import { listarPacotesDisponiveis, solicitarPacote } from '../../services/pacotes'
import { getClienteId, getClienteNome } from '../../services/sessao'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import { MAX_PASSAGEIROS } from '../../utils/solicitacao'
import { MODAL_LABEL } from '../../utils/viagem'
import {
  calcularVolta,
  descreverJanela,
  itensDaLista,
  menorDataDeIda,
  validarSolicitacaoPacote,
  valorEstimado,
} from '../../utils/pacote'
import './Pacotes.css'

const FORM_VAZIO = { dataIda: '', numPassageiros: 1, observacoes: '' }
const CAMPOS_DO_FORM = ['dataIda', 'numPassageiros', 'observacoes']
const MAX_OBSERVACOES = 500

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
  const [form, setForm] = useState(FORM_VAZIO)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmandoEnvio, setConfirmandoEnvio] = useState(false)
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
    setForm({ ...FORM_VAZIO, dataIda: menorDataDeIda(pacote) })
    setErros({})
    setErroGeral('')
  }

  function fechar() {
    if (enviando) return
    setEscolhido(null)
  }

  function alterarCampo(campo) {
    return (event) => {
      const { value } = event.target
      setForm((atual) => ({ ...atual, [campo]: value }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
      setErroGeral('')
    }
  }

  async function enviar(event) {
    event.preventDefault()
    if (enviando) return
    setErroGeral('')

    const errosEncontrados = validarSolicitacaoPacote(form, escolhido)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de enviar a solicitação.
    setConfirmandoEnvio(true)
  }

  async function confirmarEnvio() {
    setConfirmandoEnvio(false)
    if (enviando) return
    setErroGeral('')
    setErroPedido('')
    setSucesso(null)
    setEnviando(true)
    try {
      const criada = await solicitarPacote(escolhido.id, {
        clienteId,
        dataIda: form.dataIda,
        numPassageiros: Number(form.numPassageiros),
        observacoes: form.observacoes.trim() || null,
      })
      setSucesso({ id: criada.id, pacote: escolhido.nome })
      setEscolhido(null)
    } catch (erroEnviar) {
      if (erroEnviar.campo && CAMPOS_DO_FORM.includes(erroEnviar.campo)) {
        setErros({ [erroEnviar.campo]: erroEnviar.message })
      } else {
        setErroGeral(erroEnviar.message)
      }
      // Pacote tirado do ar ou excluído enquanto o cliente preenchia: fecha o pedido e atualiza a lista.
      if (erroEnviar.status === 404 || erroEnviar.campo === 'pacote') {
        setEscolhido(null)
        setErroPedido(erroEnviar.message)
        setRecarga((n) => n + 1)
      }
    } finally {
      setEnviando(false)
    }
  }

  const resumo = useMemo(() => {
    if (!escolhido) return null
    return {
      volta: calcularVolta(form.dataIda, escolhido.duracaoNoites),
      total: valorEstimado(escolhido, form.numPassageiros),
    }
  }, [escolhido, form.dataIda, form.numPassageiros])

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
        <Modal
          title={`Solicitar: ${escolhido.nome}`}
          onClose={fechar}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fechar} disabled={enviando}>
                Cancelar
              </button>
              <button type="submit" form="form-solicitar-pacote" className="btn btn--primary" disabled={enviando}>
                {enviando ? 'Enviando...' : 'Enviar solicitação'}
              </button>
            </>
          }
        >
          <form id="form-solicitar-pacote" className="admin-modal__form pacotes__form" onSubmit={enviar} noValidate>
            <p className="pacotes__form-resumo">
              {escolhido.destino} · {escolhido.duracaoNoites} {escolhido.duracaoNoites === 1 ? 'noite' : 'noites'} ·{' '}
              {formatCurrencyCents(escolhido.valorPorPessoa)} por pessoa
            </p>

            <div className="admin-modal__field">
              <label htmlFor="pacote-data-ida">Data de ida</label>
              <input
                id="pacote-data-ida"
                type="date"
                min={menorDataDeIda(escolhido)}
                max={escolhido.disponivelAte ?? undefined}
                value={form.dataIda}
                onChange={alterarCampo('dataIda')}
                aria-invalid={Boolean(erros.dataIda)}
                aria-describedby={erros.dataIda ? 'pacote-erro-dataIda' : undefined}
              />
              {descreverJanela(escolhido) && !erros.dataIda && <span className="pacotes__dica">{descreverJanela(escolhido)}.</span>}
              {erros.dataIda && (
                <span className="admin-modal__error" id="pacote-erro-dataIda">
                  {erros.dataIda}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="pacote-passageiros">Passageiros</label>
              <input
                id="pacote-passageiros"
                type="number"
                inputMode="numeric"
                min="1"
                max={MAX_PASSAGEIROS}
                step="1"
                value={form.numPassageiros}
                onChange={alterarCampo('numPassageiros')}
                aria-invalid={Boolean(erros.numPassageiros)}
                aria-describedby={erros.numPassageiros ? 'pacote-erro-numPassageiros' : undefined}
              />
              {erros.numPassageiros && (
                <span className="admin-modal__error" id="pacote-erro-numPassageiros">
                  {erros.numPassageiros}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="pacote-observacoes">
                Observações <span className="admin-modal__optional">(opcional)</span>
              </label>
              <textarea
                id="pacote-observacoes"
                rows={3}
                maxLength={MAX_OBSERVACOES}
                placeholder="Ex.: viajamos com uma criança, preferimos quarto com vista"
                value={form.observacoes}
                onChange={alterarCampo('observacoes')}
                aria-invalid={Boolean(erros.observacoes)}
                aria-describedby={erros.observacoes ? 'pacote-erro-observacoes' : undefined}
              />
              {erros.observacoes && (
                <span className="admin-modal__error" id="pacote-erro-observacoes">
                  {erros.observacoes}
                </span>
              )}
            </div>

            {resumo && (
              <dl className="pacotes__resumo">
                <div>
                  <dt>Volta prevista</dt>
                  <dd>{resumo.volta ? formatDate(resumo.volta) : '—'}</dd>
                </div>
                <div>
                  <dt>Valor estimado</dt>
                  <dd>{resumo.total != null ? formatCurrencyCents(resumo.total) : '—'}</dd>
                </div>
              </dl>
            )}
            <p className="pacotes__dica">
              O valor é uma estimativa. A equipe confirma disponibilidade e valor final antes de fechar a reserva.
            </p>

            {erroGeral && (
              <p className="admin-modal__error admin-modal__error--form" role="alert">
                {erroGeral}
              </p>
            )}
          </form>
        </Modal>
      )}

      {confirmandoEnvio && escolhido && (
        <ConfirmModal
          title="Solicitar pacote"
          confirmLabel="Enviar solicitação"
          onConfirm={confirmarEnvio}
          onCancel={() => setConfirmandoEnvio(false)}
          message={
            <>
              Deseja enviar a solicitação do pacote <strong>{escolhido.nome}</strong> para{' '}
              <strong>{form.numPassageiros}</strong> passageiro(s), com ida em <strong>{formatDate(form.dataIda)}</strong>?
            </>
          }
        />
      )}
    </ClienteLayout>
  )
}

export default Pacotes