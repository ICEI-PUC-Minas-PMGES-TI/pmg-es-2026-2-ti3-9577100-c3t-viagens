import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import DestinoAutocomplete from '../../components/BookingRequest/DestinoAutocomplete'
import { listarClientes } from '../../services/clientes'
import { cadastrarViagem, listarViagens } from '../../services/viagens'
import { formatCurrencyCents } from '../../utils/format'
import './AdminReservaNova.css'

const MODALIDADES = [
  { value: 'AEREO', label: 'Aéreo' },
  { value: 'RODOVIARIO', label: 'Rodoviário' },
  { value: 'MARITIMO', label: 'Marítimo' },
  { value: 'OUTRO', label: 'Outro' },
]

const MODAL_LABEL = Object.fromEntries(MODALIDADES.map((m) => [m.value, m.label]))

/** Formata uma data ISO (\"YYYY-MM-DD\") como \"dd/mm/aaaa\". */
function formatarData(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

const FORM_INICIAL = {
  destino: '',
  dataIda: '',
  dataVolta: '',
  modalTransporte: '',
  companhia: '',
  fornecedorNome: '',
  valor: '',
}

function hoje() {
  return new Date().toISOString().slice(0, 10)
}

function validar(form, clienteSelecionado) {
  const erros = {}

  if (!clienteSelecionado) {
    erros.clienteId = 'Selecione o cliente da viagem.'
  }

  if (!form.destino.trim()) {
    erros.destino = 'Informe o destino da viagem.'
  } else if (form.destino.trim().length > 120) {
    erros.destino = 'O destino deve ter no máximo 120 caracteres.'
  }

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (form.dataIda < hoje()) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  }

  if (form.dataVolta && form.dataIda && form.dataVolta <= form.dataIda) {
    erros.dataVolta = 'A data de volta deve ser posterior à data de ida.'
  }

  if (!form.modalTransporte) {
    erros.modalTransporte = 'Selecione o modal de transporte.'
  }

  if (!form.companhia.trim()) {
    erros.companhia = 'Informe a companhia.'
  } else if (form.companhia.trim().length > 120) {
    erros.companhia = 'A companhia deve ter no máximo 120 caracteres.'
  }

  if (!form.fornecedorNome.trim()) {
    erros.fornecedorNome = 'Informe o fornecedor/consolidadora.'
  } else if (form.fornecedorNome.trim().length > 150) {
    erros.fornecedorNome = 'O fornecedor deve ter no máximo 150 caracteres.'
  }

  const valor = Number(form.valor)
  if (!form.valor || Number.isNaN(valor)) {
    erros.valor = 'Informe o valor da viagem.'
  } else if (valor <= 0) {
    erros.valor = 'O valor deve ser maior que zero.'
  }

  return erros
}

/**
 * Tela do Atendente para registrar uma viagem/reserva de um cliente já
 * cadastrado (UC03 - Cadastrar Viagem/Reserva), diferente do formulário
 * público de triagem em /reserva (UC04), que qualquer visitante preenche.
 *
 * O cálculo automático de comissão (UC09) e a emissão de voucher (UC06), que
 * o fluxo principal do UC03 inclui, ainda dependem de módulos que não existem
 * no backend (Fornecedores e Financeiro) — por isso "Fornecedor" aqui é só um
 * campo de texto livre, sem cadastro próprio (ver UC13).
 */
function AdminReservaNova() {
  const [searchParams] = useSearchParams()
  const [clientes, setClientes] = useState([])
  const [carregandoClientes, setCarregandoClientes] = useState(true)
  const [erroClientes, setErroClientes] = useState('')

  const [buscaCliente, setBuscaCliente] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [listaClienteAberta, setListaClienteAberta] = useState(false)

  const [form, setForm] = useState(FORM_INICIAL)
  const [erros, setErros] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [viagemCriada, setViagemCriada] = useState(null)

  const [viagens, setViagens] = useState([])
  const [carregandoViagens, setCarregandoViagens] = useState(true)
  const [erroViagens, setErroViagens] = useState('')

  async function carregarViagens() {
    try {
      const dados = await listarViagens()
      // Mais recentes primeiro.
      setViagens([...(dados ?? [])].sort((a, b) => (b.id ?? 0) - (a.id ?? 0)))
      setErroViagens('')
    } catch (erro) {
      setErroViagens(erro.message)
    } finally {
      setCarregandoViagens(false)
    }
  }

  useEffect(() => {
    carregarViagens()
  }, [])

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

  // "Nova viagem" na ficha do cliente (AdminClientes) chega com ?clienteId=.
  const clienteIdDaUrl = Number(searchParams.get('clienteId')) || null
  useEffect(() => {
    if (!clienteIdDaUrl) return
    const doUrl = clientes.find((cliente) => cliente.id === clienteIdDaUrl)
    if (doUrl) setClienteSelecionado((atual) => atual ?? doUrl)
  }, [clientes, clienteIdDaUrl])

  const nomePorClienteId = useMemo(
    () => Object.fromEntries(clientes.map((cliente) => [cliente.id, cliente.nome])),
    [clientes],
  )

  const colunasViagens = useMemo(
    () => [
      { key: 'id', label: 'Nº', render: (row) => `#${row.id}` },
      { key: 'cliente', label: 'Cliente', render: (row) => nomePorClienteId[row.clienteId] ?? `Cliente #${row.clienteId}` },
      { key: 'destino', label: 'Destino' },
      { key: 'dataIda', label: 'Ida', render: (row) => formatarData(row.dataIda) },
      { key: 'dataVolta', label: 'Volta', render: (row) => formatarData(row.dataVolta) },
      {
        key: 'modalTransporte',
        label: 'Modal',
        render: (row) => <Badge tone="neutral">{MODAL_LABEL[row.modalTransporte] ?? row.modalTransporte}</Badge>,
      },
      { key: 'companhia', label: 'Companhia' },
      { key: 'fornecedorNome', label: 'Fornecedor' },
      { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(row.valor) },
    ],
    [nomePorClienteId],
  )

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
    setErroEnvio('')
    setViagemCriada(null)

    const errosEncontrados = validar(form, clienteSelecionado)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    setEnviando(true)
    try {
      const viagem = await cadastrarViagem({
        clienteId: clienteSelecionado.id,
        destino: form.destino.trim(),
        dataIda: form.dataIda,
        dataVolta: form.dataVolta || null,
        modalTransporte: form.modalTransporte,
        companhia: form.companhia.trim(),
        fornecedorNome: form.fornecedorNome.trim(),
        valor: Number(form.valor),
      })

      setViagemCriada(viagem)
      await carregarViagens()
      setForm(FORM_INICIAL)
      setClienteSelecionado(null)
      setErros({})
    } catch (erro) {
      if (erro.campo === 'clienteId') {
        setErros({ clienteId: erro.message })
      } else if (erro.campo) {
        setErros({ [erro.campo]: erro.message })
      } else {
        setErroEnvio(erro.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title="Cadastrar viagem"
      subtitle="Registre uma viagem contratada por um cliente já cadastrado na C3T Viagens."
    >
      <div className="reserva-nova">
        {viagemCriada && (
          <p className="reserva-nova__notice" role="status">
            A viagem para <strong>{viagemCriada.destino}</strong> foi registrada sob o número{' '}
            <strong>#{viagemCriada.id}</strong>. Ela já aparece na lista abaixo.
          </p>
        )}

        <form className="reserva-nova" onSubmit={enviar} noValidate>
          <ChartCard title="Cliente" subtitle="Busque o cliente já cadastrado que vai realizar a viagem.">
            {erroClientes && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erroClientes}</p>}

            {clienteSelecionado ? (
              <div className="reserva-nova__cliente-chip">
                <div>
                  <strong>{clienteSelecionado.nome}</strong>
                  <span>{clienteSelecionado.email}</span>
                </div>
                <button type="button" className="reserva-nova__action" onClick={trocarCliente}>
                  Trocar cliente
                </button>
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
                    disabled={carregandoClientes}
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
                {enviando ? 'Cadastrando...' : 'Cadastrar viagem'}
              </button>
              {erroEnvio && (
                <span className="reserva-nova__error reserva-nova__error--form" role="alert">
                  {erroEnvio}
                </span>
              )}
            </div>
          </ChartCard>
        </form>

        <ChartCard
          title="Viagens cadastradas"
          subtitle={carregandoViagens ? 'Carregando...' : `${viagens.length} viagem(ns) registrada(s)`}
        >
          {erroViagens && (
            <p className="admin-dashboard__error">Não foi possível carregar as viagens: {erroViagens}</p>
          )}
          {!erroViagens && (
            <DataTable
              columns={colunasViagens}
              rows={viagens}
              emptyMessage={carregandoViagens ? 'Carregando...' : 'Nenhuma viagem cadastrada até o momento.'}
            />
          )}
        </ChartCard>
      </div>
    </AdminLayout>
  )
}

export default AdminReservaNova