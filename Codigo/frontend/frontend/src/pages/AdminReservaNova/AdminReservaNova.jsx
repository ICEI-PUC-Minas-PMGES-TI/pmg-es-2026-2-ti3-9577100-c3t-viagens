import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import Modal from '../../components/Admin/Modal/Modal'
import DestinoAutocomplete from '../../components/BookingRequest/DestinoAutocomplete'
import { listarClientes } from '../../services/clientes'
import { buscarPacoteAdmin } from '../../services/pacotes'
import { cadastrarViagem } from '../../services/viagens'
import { buscarSolicitacaoReserva, confirmarSolicitacaoReserva } from '../../services/reservas'
import { FORM_INICIAL, MODALIDADES, VALOR_MAXIMO, hoje, validar } from '../../utils/viagem'
import './AdminReservaNova.css'

/**
 * Tela do Atendente para registrar uma viagem/reserva de um cliente já
 * cadastrado (UC03 - Cadastrar Viagem/Reserva), diferente do formulário
 * público de triagem em /reserva (UC04), que qualquer visitante preenche.
 *
 * O cálculo automático de comissão (UC09) ainda depende de módulos que não existem
 * no backend (Fornecedores e Financeiro) — por isso "Fornecedor" aqui é só um
 * campo de texto livre, sem cadastro próprio (ver UC13). O voucher (UC06) é gerado
 * automaticamente pelo backend ao cadastrar a viagem; ele é acompanhado em
 * /admin/reservas/vouchers (AdminVouchers).
 *
 * O resultado do cadastro (sucesso ou erro) é exibido em um modal. A listagem das
 * viagens (com atualizar/excluir) fica em /admin/reservas/viagens (AdminViagens).
 */
function AdminReservaNova() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const solicitacaoId = searchParams.get('solicitacaoId')
  const [solicitacao, setSolicitacao] = useState(null)
  const [erroSolicitacao, setErroSolicitacao] = useState('')
  const clienteVinculado = solicitacao?.clienteId != null
  const [clientes, setClientes] = useState([])
  const [carregandoClientes, setCarregandoClientes] = useState(true)
  const [erroClientes, setErroClientes] = useState('')

  const [buscaCliente, setBuscaCliente] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [listaClienteAberta, setListaClienteAberta] = useState(false)

  const [form, setForm] = useState(FORM_INICIAL)
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  // Resultado do cadastro, mostrado em modal: { tipo: 'sucesso', viagem } | { tipo: 'erro', mensagem }.
  const [resultado, setResultado] = useState(null)

  useEffect(() => {
    async function carregar() {
      setCarregandoClientes(true)
      try {
        const dados = await listarClientes()
        setClientes(dados ?? [])
        setErroClientes('')
      } catch (erro) {
        setErroClientes(erro.message)
      } finally {
        setCarregandoClientes(false)
      }
    }
    carregar()
  }, [])

  // Busca os dados atuais na API; nao confia nos dados da lista nem na URL para confirmar.
  useEffect(() => {
    let ativo = true
    setSolicitacao(null)
    setErroSolicitacao('')
    setResultado(null)
    setErros({})
    setClienteSelecionado(null)
    setForm(FORM_INICIAL)
    if (!solicitacaoId) return () => { ativo = false }
    if (!/^[1-9]\d*$/.test(solicitacaoId)) {
      setErroSolicitacao('Solicitação inválida.')
      return () => { ativo = false }
    }
    buscarSolicitacaoReserva(solicitacaoId)
      .then((dados) => {
        if (!ativo) return
        if (dados.status !== 'EM_ANALISE' || dados.viagemId != null) {
          setErroSolicitacao('A solicitação precisa estar em análise e sem viagem vinculada para ser confirmada.')
          return
        }
        setSolicitacao(dados)
        setForm({
          ...FORM_INICIAL,
          destino: dados.destino,
          dataIda: dados.dataIda,
          dataVolta: dados.dataVolta ?? '',
          // Solicitação de pacote já traz o valor estimado (preço por pessoa x passageiros).
          valor: dados.valorEstimado != null ? String(dados.valorEstimado) : '',
        })
        if (dados.pacoteId != null) {
          // Pré-preenche modal, companhia e fornecedor com os do pacote, sem sobrescrever o que o atendente já digitou.
          buscarPacoteAdmin(dados.pacoteId)
            .then((pacote) => {
              if (!ativo) return
              setForm((atual) => ({
                ...atual,
                modalTransporte: atual.modalTransporte || pacote.modalTransporte || '',
                companhia: atual.companhia || pacote.companhia || '',
                fornecedorNome: atual.fornecedorNome || pacote.fornecedorNome || '',
              }))
            })
            // Pacote excluído depois do pedido: o atendente completa esses dados à mão.
            .catch(() => {})
        }
      })
      .catch((erro) => { if (ativo) setErroSolicitacao(erro.message) })
    return () => { ativo = false }
  }, [solicitacaoId])

  // "Nova viagem" na ficha do cliente (AdminClientes) chega com ?clienteId=.
  const clienteIdDaUrl = solicitacaoId ? solicitacao?.clienteId : Number(searchParams.get('clienteId')) || null
  useEffect(() => {
    if (!clienteIdDaUrl) return
    const doUrl = clientes.find((cliente) => cliente.id === clienteIdDaUrl)
    if (doUrl) setClienteSelecionado((atual) => atual ?? doUrl)
  }, [clientes, clienteIdDaUrl])

  const clientesFiltrados = useMemo(() => {
    const termo = buscaCliente.trim().toLowerCase()
    if (!termo) return []
    return clientes
      .filter(
        (cliente) =>
          cliente.nome?.toLowerCase().includes(termo) || cliente.email?.toLowerCase().includes(termo),
      )
      .slice(0, 8)
  }, [clientes, buscaCliente])

  const selecionarCliente = (cliente) => {
    setClienteSelecionado(cliente)
    setBuscaCliente('')
    setListaClienteAberta(false)
    setErros((atual) => ({ ...atual, clienteId: undefined }))
  }

  const trocarCliente = () => {
    setClienteSelecionado(null)
    setBuscaCliente('')
  }

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  const alterarDestino = (valor) => {
    setForm((atual) => ({ ...atual, destino: valor }))
    setErros((atual) => ({ ...atual, destino: undefined }))
  }

  const enviar = async (event) => {
    event.preventDefault()
    setResultado(null)
    if (solicitacaoId && (!solicitacao || erroSolicitacao)) return

    const errosEncontrados = validar(form, clienteSelecionado)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    setEnviando(true)
    try {
      const dadosViagem = {
        clienteId: clienteSelecionado.id,
        destino: form.destino.trim(),
        dataIda: form.dataIda,
        dataVolta: form.dataVolta || null,
        modalTransporte: form.modalTransporte,
        companhia: form.companhia.trim(),
        fornecedorNome: form.fornecedorNome.trim(),
        valor: Number(form.valor),
      }
      const viagem = solicitacaoId
        ? await confirmarSolicitacaoReserva(solicitacaoId, dadosViagem)
        : await cadastrarViagem(dadosViagem)

      setResultado({ tipo: 'sucesso', viagem })
      if (!solicitacaoId) {
        setForm(FORM_INICIAL)
        setClienteSelecionado(null)
      }
      setErros({})
    } catch (erro) {
      // Erro de um campo específico também é marcado no próprio campo.
      if (erro.campo) {
        setErros({ [erro.campo]: erro.message })
      }
      setResultado({ tipo: 'erro', mensagem: erro.message })
    } finally {
      setEnviando(false)
    }
  }

  const fecharResultado = () => {
    if (solicitacaoId && resultado?.tipo === 'sucesso') navigate('/admin/reservas/solicitacoes')
    setResultado(null)
  }

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title={solicitacaoId ? `Confirmar solicitação #${solicitacaoId}` : 'Cadastrar viagem'}
      subtitle="Registre uma viagem contratada por um cliente já cadastrado na C3T Viagens."
    >
      <div className="reserva-nova">
        {solicitacaoId && (
          <p className={erroSolicitacao ? 'admin-dashboard__error' : 'admin-dashboard__notice'} role={erroSolicitacao ? 'alert' : 'status'}>
            {erroSolicitacao || (solicitacao
              ? `Solicitação #${solicitacao.id}${solicitacao.pacoteNome ? ` (pacote "${solicitacao.pacoteNome}")` : ''}: ${solicitacao.numPassageiros} passageiro(s). Complete os dados para cadastrar a viagem e confirmar a solicitação.${solicitacao.observacoes ? ` Observações: ${solicitacao.observacoes}` : ''}`
              : 'Carregando solicitação...')}
          </p>
        )}
        <form className="reserva-nova" onSubmit={enviar} noValidate>
          <fieldset className="reserva-nova" disabled={enviando || Boolean(solicitacaoId && (!solicitacao || erroSolicitacao || resultado?.tipo === 'sucesso'))} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
            <ChartCard title="Cliente" subtitle="Busque o cliente já cadastrado que vai realizar a viagem.">
              {erroClientes && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erroClientes}</p>}

              {clienteVinculado && !clienteSelecionado && !carregandoClientes && !erroClientes && (
                <p className="admin-dashboard__error" role="alert">O cliente vinculado não está disponível. Verifique o cadastro antes de confirmar.</p>
              )}
              {clienteSelecionado ? (
                <div className="reserva-nova__cliente-chip">
                  <div>
                    <strong>{clienteSelecionado.nome}</strong>
                    <span>{clienteSelecionado.email}</span>
                  </div>
                  {!clienteVinculado && (
                    <button type="button" className="reserva-nova__action" onClick={trocarCliente}>
                      Trocar cliente
                    </button>
                  )}
                </div>
              ) : (
                <div className="reserva-nova__field reserva-nova__field--wide">
                  <label htmlFor="buscaCliente">Nome ou e-mail do cliente</label>
                  <div className="reserva-nova__combobox">
                    <input
                      id="buscaCliente"
                      type="text"
                      autoComplete="off"
                      placeholder={carregandoClientes ? 'Carregando clientes...' : 'Ex.: Ana Souza'}
                      value={buscaCliente}
                      onChange={(event) => {
                        setBuscaCliente(event.target.value)
                        setListaClienteAberta(true)
                      }}
                      onFocus={() => setListaClienteAberta(true)}
                      onBlur={() => setListaClienteAberta(false)}
                      disabled={carregandoClientes || clienteVinculado}
                      aria-invalid={Boolean(erros.clienteId)}
                      aria-describedby={erros.clienteId ? 'erro-clienteId' : undefined}
                    />
                    {listaClienteAberta && clientesFiltrados.length > 0 && (
                      <ul className="reserva-nova__combobox-lista" onMouseDown={(event) => event.preventDefault()}>
                        {clientesFiltrados.map((cliente) => (
                          <li key={cliente.id}>
                            <button type="button" onClick={() => selecionarCliente(cliente)}>
                              <strong>{cliente.nome}</strong>
                              <span>{cliente.email}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {listaClienteAberta && buscaCliente.trim().length > 0 && clientesFiltrados.length === 0 && !carregandoClientes && (
                      <div className="reserva-nova__combobox-lista reserva-nova__combobox-lista--vazia">
                        Nenhum cliente encontrado para essa busca.
                      </div>
                    )}
                  </div>
                  {erros.clienteId && (
                    <span className="reserva-nova__error" id="erro-clienteId">
                      {erros.clienteId}
                    </span>
                  )}
                </div>
              )}
            </ChartCard>

            <ChartCard title="Dados da viagem" subtitle="Destino, datas, modal de transporte e companhia.">
              <div className="reserva-nova__grid">
                <div className="reserva-nova__field reserva-nova__field--wide">
                  <label htmlFor="destino">Destino</label>
                  <DestinoAutocomplete
                    id="destino"
                    placeholder="Busque um lugar. Ex.: Santiago, Paris, Machu Picchu"
                    value={form.destino}
                    onChange={alterarDestino}
                    invalid={Boolean(erros.destino)}
                    describedBy={erros.destino ? 'erro-destino' : undefined}
                  />
                  {erros.destino && (
                    <span className="reserva-nova__error" id="erro-destino">
                      {erros.destino}
                    </span>
                  )}
                </div>

                <div className="reserva-nova__field">
                  <label htmlFor="dataIda">Data de ida</label>
                  <input
                    id="dataIda"
                    type="date"
                    min={hoje()}
                    value={form.dataIda}
                    onChange={alterarCampo('dataIda')}
                    aria-invalid={Boolean(erros.dataIda)}
                    aria-describedby={erros.dataIda ? 'erro-dataIda' : undefined}
                  />
                  {erros.dataIda && (
                    <span className="reserva-nova__error" id="erro-dataIda">
                      {erros.dataIda}
                    </span>
                  )}
                </div>

                <div className="reserva-nova__field">
                  <label htmlFor="dataVolta">
                    Data de volta <span className="reserva-nova__optional">(opcional)</span>
                  </label>
                  <input
                    id="dataVolta"
                    type="date"
                    min={form.dataIda || hoje()}
                    value={form.dataVolta}
                    onChange={alterarCampo('dataVolta')}
                    aria-invalid={Boolean(erros.dataVolta)}
                    aria-describedby={erros.dataVolta ? 'erro-dataVolta' : undefined}
                  />
                  {erros.dataVolta && (
                    <span className="reserva-nova__error" id="erro-dataVolta">
                      {erros.dataVolta}
                    </span>
                  )}
                </div>

                <div className="reserva-nova__field">
                  <label htmlFor="modalTransporte">Modal de transporte</label>
                  <select
                    id="modalTransporte"
                    value={form.modalTransporte}
                    onChange={alterarCampo('modalTransporte')}
                    aria-invalid={Boolean(erros.modalTransporte)}
                    aria-describedby={erros.modalTransporte ? 'erro-modalTransporte' : undefined}
                  >
                    <option value="">Selecione...</option>
                    {MODALIDADES.map((modalidade) => (
                      <option key={modalidade.value} value={modalidade.value}>
                        {modalidade.label}
                      </option>
                    ))}
                  </select>
                  {erros.modalTransporte && (
                    <span className="reserva-nova__error" id="erro-modalTransporte">
                      {erros.modalTransporte}
                    </span>
                  )}
                </div>

                <div className="reserva-nova__field">
                  <label htmlFor="companhia">Companhia</label>
                  <input
                    id="companhia"
                    type="text"
                    maxLength={120}
                    placeholder="Ex.: LATAM, Costa Cruzeiros"
                    value={form.companhia}
                    onChange={alterarCampo('companhia')}
                    aria-invalid={Boolean(erros.companhia)}
                    aria-describedby={erros.companhia ? 'erro-companhia' : undefined}
                  />
                  {erros.companhia && (
                    <span className="reserva-nova__error" id="erro-companhia">
                      {erros.companhia}
                    </span>
                  )}
                </div>
              </div>
            </ChartCard>

            <ChartCard title="Fornecedor e valores" subtitle="Consolidadora/fornecedor parceiro e o valor final da viagem.">
              <div className="reserva-nova__grid">
                <div className="reserva-nova__field">
                  <label htmlFor="fornecedorNome">Fornecedor/Consolidadora</label>
                  <input
                    id="fornecedorNome"
                    type="text"
                    maxLength={150}
                    placeholder="Ex.: CVC, Schultz"
                    value={form.fornecedorNome}
                    onChange={alterarCampo('fornecedorNome')}
                    aria-invalid={Boolean(erros.fornecedorNome)}
                    aria-describedby={erros.fornecedorNome ? 'erro-fornecedorNome' : undefined}
                  />
                  {erros.fornecedorNome && (
                    <span className="reserva-nova__error" id="erro-fornecedorNome">
                      {erros.fornecedorNome}
                    </span>
                  )}
                </div>

                <div className="reserva-nova__field">
                  <label htmlFor="valor">Valor final (R$)</label>
                  <input
                    id="valor"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={VALOR_MAXIMO}
                    placeholder="0,00"
                    value={form.valor}
                    onChange={alterarCampo('valor')}
                    aria-invalid={Boolean(erros.valor)}
                    aria-describedby={erros.valor ? 'erro-valor' : undefined}
                  />
                  {erros.valor && (
                    <span className="reserva-nova__error" id="erro-valor">
                      {erros.valor}
                    </span>
                  )}
                </div>
              </div>

              <div className="reserva-nova__actions">
                <button type="submit" className="btn btn--primary cliente__btn" disabled={enviando}>
                  {enviando ? 'Cadastrando...' : solicitacaoId ? 'Cadastrar viagem e confirmar solicitação' : 'Cadastrar viagem'}
                </button>
              </div>
            </ChartCard>
          </fieldset>
        </form>
      </div>

      {resultado?.tipo === 'sucesso' && (
        <Modal
          title="Viagem cadastrada"
          onClose={fecharResultado}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharResultado}>
                {solicitacaoId ? 'Voltar às solicitações' : 'Cadastrar outra'}
              </button>
              <button type="button" className="btn btn--primary" onClick={() => navigate('/admin/reservas/viagens')}>
                Ver viagens
              </button>
            </>
          }
        >
          <div className="reserva-nova__resultado reserva-nova__resultado--sucesso" role="status">
            <span className="reserva-nova__resultado-icone" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <p className="admin-modal__warning">
              A viagem para <strong>{resultado.viagem.destino}</strong> foi registrada com sucesso sob o número{' '}
              <strong>#{resultado.viagem.id}</strong>. O voucher é gerado automaticamente; acompanhe em{' '}
              <Link to="/admin/reservas/vouchers">Vouchers</Link>.
            </p>
          </div>
        </Modal>
      )}

      {resultado?.tipo === 'erro' && (
        <Modal
          title="Não foi possível cadastrar"
          onClose={fecharResultado}
          footer={
            <button type="button" className="btn btn--primary" onClick={fecharResultado}>
              Fechar
            </button>
          }
        >
          <div className="reserva-nova__resultado reserva-nova__resultado--erro" role="alert">
            <span className="reserva-nova__resultado-icone" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <p className="admin-modal__warning">
              {resultado.mensagem || 'Ocorreu um erro ao cadastrar a viagem. Tente novamente.'}
            </p>
          </div>
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminReservaNova