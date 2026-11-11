import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import DestinoAutocomplete from '../../components/BookingRequest/DestinoAutocomplete'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import CampoFornecedor from '../../components/Admin/CampoFornecedor/CampoFornecedor'
import { Destaque, Linha, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { listarClientes } from '../../services/clientes'
import { listarFornecedores } from '../../services/fornecedores'
import { buscarPacoteAdmin } from '../../services/pacotes'
import { cadastrarViagem } from '../../services/viagens'
import { buscarSolicitacaoReserva, confirmarSolicitacaoReserva } from '../../services/reservas'
import { formatCurrencyCents } from '../../utils/format'
import { acharFornecedorPorNome, opcoesDeFornecedor } from '../../utils/fornecedor'
import {
  FORM_INICIAL,
  MODALIDADES,
  MODAL_LABEL,
  VALOR_MAXIMO,
  fornecedorIdDoForm,
  hoje,
  validar,
} from '../../utils/viagem'
import './AdminReservaNova.css'

/**
 * Tela do Atendente para registrar uma viagem/reserva de um cliente já
 * cadastrado (UC03 - Cadastrar Viagem/Reserva), diferente do formulário
 * público de triagem em /reserva (UC04), que qualquer visitante preenche.
 *
 * O fornecedor é escolhido entre os cadastrados em /admin/fornecedores (UC13); a opção
 * "Outro" mantém o nome em texto livre. O cálculo automático de comissão (UC09) ainda
 * não existe no backend. O voucher (UC06) é gerado
 * automaticamente pelo backend ao cadastrar a viagem; ele é acompanhado em
 * /admin/reservas/vouchers (AdminVouchers).
 *
 * O resultado do cadastro (sucesso ou erro) é exibido em um modal. A listagem das
 * viagens (com atualizar/excluir) fica em /admin/reservas/viagens (AdminViagens).
 */
const ETAPAS = [
  {
    rotulo: 'Cliente',
    resumo: 'Quem vai viajar',
    titulo: 'Para qual cliente é a viagem?',
    descricao: 'Busque o cliente já cadastrado que vai realizar a viagem.',
    campos: ['clienteId'],
    foco: 'clienteId',
  },
  {
    rotulo: 'Viagem',
    resumo: 'Destino, datas e transporte',
    titulo: 'Dados da viagem',
    descricao: 'Destino, datas, modal de transporte e companhia.',
    campos: ['destino', 'dataIda', 'dataVolta', 'modalTransporte', 'companhia'],
    foco: 'destino',
  },
  {
    rotulo: 'Valores',
    resumo: 'Fornecedor e valor final',
    titulo: 'Fornecedor e valores',
    descricao: 'Consolidadora/fornecedor parceiro e o valor final da viagem.',
    campos: ['fornecedorId', 'fornecedorNome', 'valor'],
    foco: 'fornecedorId',
  },
]

const ID_DO_CAMPO = { clienteId: 'buscaCliente' }

function iniciais(nome = '') {
  return nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('')
}

function AdminReservaNova() {
  const reiniciarFluxo = useRef(null)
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
  const [fornecedores, setFornecedores] = useState(null)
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

  useEffect(() => {
    let ativo = true
    async function carregarFornecedores() {
      try {
        const lista = await listarFornecedores()
        if (ativo) setFornecedores(lista ?? [])
      } catch {
        if (ativo) setFornecedores(null)
      }
    }
    carregarFornecedores()
    return () => {
      ativo = false
    }
  }, [])

  const opcoesFornecedor = useMemo(() => opcoesDeFornecedor(fornecedores), [fornecedores])

  // Busca os dados atuais na API; nao confia nos dados da lista nem na URL para confirmar.
  useEffect(() => {
    let ativo = true
    setSolicitacao(null)
    setErroSolicitacao('')
    setResultado(null)
    setClienteSelecionado(null)
    setForm(FORM_INICIAL)
    reiniciarFluxo.current?.()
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
          Promise.all([buscarPacoteAdmin(dados.pacoteId), listarFornecedores().catch(() => null)])
            .then(([pacote, cadastrados]) => {
              if (!ativo) return
              const achado = acharFornecedorPorNome(cadastrados, pacote.fornecedorNome)
              setForm((atual) => ({
                ...atual,
                modalTransporte: atual.modalTransporte || pacote.modalTransporte || '',
                companhia: atual.companhia || pacote.companhia || '',
                fornecedorId: atual.fornecedorId || (!atual.fornecedorNome && achado ? String(achado.id) : ''),
                fornecedorNome: atual.fornecedorNome || achado?.nome || pacote.fornecedorNome || '',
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
    w.alterou('clienteId')
  }

  const trocarCliente = () => {
    setClienteSelecionado(null)
    setBuscaCliente('')
  }

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const alterarDestino = (valor) => {
    setForm((atual) => ({ ...atual, destino: valor }))
    w.alterou('destino')
  }

  const selecionarFornecedor = (id) => {
    const escolhido = opcoesFornecedor.find((item) => String(item.id) === String(id))
    setForm((atual) => ({
      ...atual,
      fornecedorId: escolhido ? String(escolhido.id) : '',
      fornecedorNome: escolhido ? escolhido.nome : atual.fornecedorNome,
    }))
  }

  const alterarNomeFornecedor = (valor) => {
    setForm((atual) => ({ ...atual, fornecedorNome: valor }))
    w.alterou('fornecedorNome')
  }

  const erros = useMemo(() => validar(form, clienteSelecionado), [form, clienteSelecionado])

  async function enviar() {
    setResultado(null)
    if (solicitacaoId && (!solicitacao || erroSolicitacao)) return false

    try {
      const dadosViagem = {
        clienteId: clienteSelecionado.id,
        destino: form.destino.trim(),
        dataIda: form.dataIda,
        dataVolta: form.dataVolta || null,
        modalTransporte: form.modalTransporte,
        companhia: form.companhia.trim(),
        fornecedorId: fornecedorIdDoForm(form),
        fornecedorNome: form.fornecedorNome.trim(),
        valor: Number(form.valor),
      }
      const viagem = solicitacaoId
        ? await confirmarSolicitacaoReserva(solicitacaoId, dadosViagem)
        : await cadastrarViagem(dadosViagem)

      setResultado({ tipo: 'sucesso', viagem })
      if (!solicitacaoId) {
        // Recomeça o fluxo para a próxima viagem.
        setForm(FORM_INICIAL)
        setClienteSelecionado(null)
        w.reiniciar()
        return false
      }
      return true
    } catch (erro) {
      setResultado({ tipo: 'erro', mensagem: erro.message })
      // Erro de um campo específico também é marcado no próprio campo, na etapa dele.
      if (erro.campo) throw erro
      return false
    }
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: enviar,
    idDe: (campo) =>
      campo === 'fornecedorId' && opcoesFornecedor.length === 0 ? 'fornecedorNome' : (ID_DO_CAMPO[campo] ?? campo),
  })
  useEffect(() => {
    reiniciarFluxo.current = w.reiniciar
  })

  const conteudoEtapa = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          {erroClientes && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erroClientes}</p>}
          {clienteVinculado && !clienteSelecionado && !carregandoClientes && !erroClientes && (
            <p className="admin-dashboard__error" role="alert">
              O cliente vinculado não está disponível. Verifique o cadastro antes de confirmar.
            </p>
          )}

          {clienteSelecionado ? (
            <Destaque
              iniciais={iniciais(clienteSelecionado.nome)}
              titulo={clienteSelecionado.nome}
              subtitulo={clienteSelecionado.email}
              acao={
                !clienteVinculado && (
                  <button type="button" className="wz-destaque__acao" onClick={trocarCliente}>
                    Trocar cliente
                  </button>
                )
              }
            />
          ) : (
            <Campo
              id="buscaCliente"
              rotulo="Nome ou e-mail do cliente"
              icone="search"
              controle="custom"
              erro={w.erroDe('clienteId')}
            >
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
                  onBlur={() => {
                    setListaClienteAberta(false)
                    w.tocar('clienteId')()
                  }}
                  disabled={carregandoClientes || clienteVinculado}
                  aria-invalid={Boolean(w.erroDe('clienteId'))}
                  aria-describedby={w.erroDe('clienteId') ? 'msg-buscaCliente' : undefined}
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
            </Campo>
          )}
        </>
      )
    }

    if (etapa === 1) {
      return (
        <>
          <Campo
            id="destino"
            rotulo="Destino"
            icone="pin"
            controle="custom"
            erro={w.erroDe('destino')}
            valido={w.validoDe('destino', form.destino)}
          >
            <DestinoAutocomplete
              id="destino"
              placeholder="Busque um lugar. Ex.: Santiago, Paris, Machu Picchu"
              value={form.destino}
              onChange={alterarDestino}
              invalid={Boolean(w.erroDe('destino'))}
              describedBy={w.erroDe('destino') ? 'msg-destino' : undefined}
            />
          </Campo>

          <Linha>
            <Campo
              id="dataIda"
              rotulo="Data de ida"
              icone="calendar"
              type="date"
              min={hoje()}
              value={form.dataIda}
              onChange={alterarCampo('dataIda')}
              {...w.props('dataIda', form.dataIda)}
            />
            <Campo
              id="dataVolta"
              rotulo="Data de volta"
              icone="calendar"
              opcional
              type="date"
              min={form.dataIda || hoje()}
              value={form.dataVolta}
              onChange={alterarCampo('dataVolta')}
              {...w.props('dataVolta', form.dataVolta)}
            />
          </Linha>

          <Linha>
            <Campo
              id="modalTransporte"
              rotulo="Modal de transporte"
              icone="send"
              controle="select"
              value={form.modalTransporte}
              onChange={alterarCampo('modalTransporte')}
              {...w.props('modalTransporte', form.modalTransporte)}
            >
              <option value="">Selecione...</option>
              {MODALIDADES.map((modalidade) => (
                <option key={modalidade.value} value={modalidade.value}>
                  {modalidade.label}
                </option>
              ))}
            </Campo>
            <Campo
              id="companhia"
              rotulo="Companhia"
              icone="building"
              type="text"
              maxLength={120}
              placeholder="Ex.: LATAM, Costa Cruzeiros"
              value={form.companhia}
              onChange={alterarCampo('companhia')}
              {...w.props('companhia', form.companhia)}
            />
          </Linha>
        </>
      )
    }

    const valor = Number(form.valor)
    return (
      <>
        <Linha>
          <CampoFornecedor
            idSelecao="fornecedorId"
            idNome="fornecedorNome"
            opcoes={opcoesFornecedor}
            fornecedorId={form.fornecedorId}
            fornecedorNome={form.fornecedorNome}
            onSelecionar={selecionarFornecedor}
            onNome={alterarNomeFornecedor}
            w={w}
          />
          <Campo
            id="valor"
            rotulo="Valor final (R$)"
            icone="money"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            max={VALOR_MAXIMO}
            placeholder="0,00"
            value={form.valor}
            onChange={alterarCampo('valor')}
            {...w.props('valor', form.valor)}
          />
        </Linha>

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Cliente', valor: clienteSelecionado?.nome, etapa: 0 },
            { rotulo: 'Destino', valor: form.destino.trim(), etapa: 1 },
            { rotulo: 'Ida', valor: form.dataIda ? form.dataIda.split('-').reverse().join('/') : '', etapa: 1 },
            { rotulo: 'Volta', valor: form.dataVolta ? form.dataVolta.split('-').reverse().join('/') : '', etapa: 1 },
            { rotulo: 'Modal', valor: MODAL_LABEL[form.modalTransporte] ?? '', etapa: 1 },
            { rotulo: 'Companhia', valor: form.companhia.trim(), etapa: 1 },
            { rotulo: 'Valor', valor: Number.isFinite(valor) && form.valor ? formatCurrencyCents(valor) : '', etapa: 2 },
          ]}
        />
      </>
    )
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
        <Wizard
          w={w}
          variante="pagina"
          formId="form-reserva-nova"
          titulo={solicitacaoId ? 'Confirmar solicitação' : 'Nova viagem'}
          descricao="Siga as etapas para registrar a viagem contratada por um cliente já cadastrado."
          conteudo={conteudoEtapa}
          desabilitado={Boolean(solicitacaoId && (!solicitacao || erroSolicitacao || resultado?.tipo === 'sucesso'))}
          rotuloFinal={solicitacaoId ? 'Cadastrar viagem e confirmar solicitação' : 'Cadastrar viagem'}
          rotuloEnviando="Cadastrando…"
        />
      </div>

      {resultado?.tipo === 'sucesso' && (
        <SuccessModal
          title="Viagem cadastrada"
          onClose={fecharResultado}
          message={
            <>
              A viagem para <strong>{resultado.viagem.destino}</strong> foi registrada com sucesso sob o número{' '}
              <strong>#{resultado.viagem.id}</strong>. O voucher é gerado automaticamente; acompanhe em{' '}
              <Link to="/admin/reservas/vouchers">Vouchers</Link>.
            </>
          }
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharResultado}>
                {solicitacaoId ? 'Voltar às solicitações' : 'Cadastrar outra'}
              </button>
              <button type="button" className="btn btn--primary" onClick={() => navigate('/admin/reservas/viagens')} autoFocus>
                Ver viagens
              </button>
            </>
          }
        />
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