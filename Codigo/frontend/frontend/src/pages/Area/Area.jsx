import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import DestinoAutocomplete from '../../components/BookingRequest/DestinoAutocomplete'
import {
  atualizarSolicitacaoReserva,
  excluirSolicitacaoReserva,
  listarSolicitacoesDoCliente,
} from '../../services/reservas'
import { encerrarSessao, getClienteId, getClienteNome } from '../../services/sessao'
import { MAX_PASSAGEIROS, validarPassageiros, solicitacaoAberta } from '../../utils/solicitacao'
import './Area.css'

/** De quanto em quanto tempo a lista do cliente consulta o backend para refletir mudanças de status do admin. */
const INTERVALO_ATUALIZACAO_MS = 5000
const MAX_OBSERVACOES = 500
const CAMPOS_DO_FORM = ['destino', 'dataIda', 'dataVolta', 'numPassageiros', 'observacoes']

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

/** Data de hoje (yyyy-mm-dd) no fuso local, igual à regra "não anterior a hoje" do backend. */
function hoje() {
  const agora = new Date()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

function formDaSolicitacao(solicitacao) {
  return {
    destino: solicitacao.destino ?? '',
    dataIda: solicitacao.dataIda ?? '',
    dataVolta: solicitacao.dataVolta ?? '',
    numPassageiros: solicitacao.numPassageiros ?? 1,
    observacoes: solicitacao.observacoes ?? '',
  }
}

/** Mesmas regras do SolicitacaoReservaService (e do formulário de nova solicitação). */
function validar(form) {
  const erros = {}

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

  const erroPassageiros = validarPassageiros(form.numPassageiros)
  if (erroPassageiros) erros.numPassageiros = erroPassageiros

  if (form.observacoes.length > MAX_OBSERVACOES) {
    erros.observacoes = `As observações devem ter no máximo ${MAX_OBSERVACOES} caracteres.`
  }

  return erros
}

const SOLICITACOES_COLUNAS = [
  {
    key: 'destino',
    label: 'Destino',
    render: (row) => (
      <span className="area__destino">
        {row.destino}
        {row.pacoteNome && <span className="area__pacote">Pacote: {row.pacoteNome}</span>}
      </span>
    ),
  },
  { key: 'dataIda', label: 'Ida', render: (row) => formatarData(row.dataIda) },
  { key: 'dataVolta', label: 'Volta', render: (row) => formatarData(row.dataVolta) },
  { key: 'numPassageiros', label: 'Passageiros', align: 'right' },
  { key: 'id', label: 'Protocolo', render: (row) => `#${row.id}` },
  {
    key: 'observacoes',
    label: 'Observações',
    render: (row) => (row.observacoes ? <span className="area__obs">{row.observacoes}</span> : '—'),
  },
  {
    key: 'status',
    label: 'Situação',
    align: 'right',
    render: (row) => <Badge tone={row.status.toLowerCase()}>{STATUS_LABEL[row.status] ?? row.status}</Badge>,
  },
]

function Area() {
  const [solicitacoes, setSolicitacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  // Modal de edição
  const [solicitacaoEditando, setSolicitacaoEditando] = useState(null)
  const [form, setForm] = useState(null)
  const [errosForm, setErrosForm] = useState({})
  const [erroEditar, setErroEditar] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmandoEdicao, setConfirmandoEdicao] = useState(false)

  // Modal de exclusão
  const [solicitacaoExcluindo, setSolicitacaoExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')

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

    // Atualização em segundo plano: quando o admin muda o status de uma solicitação,
    // ela muda aqui sozinha. Falhas pontuais são ignoradas (a próxima tentativa corrige)
    // e a lista só é regravada se algo realmente mudou.
    async function atualizarEmSegundoPlano() {
      try {
        const dados = await listarSolicitacoesDoCliente(clienteId)
        if (!ativo) return
        setSolicitacoes((atual) => (JSON.stringify(atual) === JSON.stringify(dados) ? atual : dados))
        setErro('')
      } catch {
        // mantém o que já está na tela
      }
    }

    function aoVoltarParaAba() {
      if (document.visibilityState === 'visible') atualizarEmSegundoPlano()
    }

    carregar()
    const intervalo = setInterval(atualizarEmSegundoPlano, INTERVALO_ATUALIZACAO_MS)
    document.addEventListener('visibilitychange', aoVoltarParaAba)

    return () => {
      ativo = false
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltarParaAba)
    }
  }, [clienteId])

  const sair = () => {
    encerrarSessao()
    navigate('/')
  }

  // ---------- Editar ----------

  function abrirEditar(solicitacao) {
    setSolicitacaoEditando(solicitacao)
    setForm(formDaSolicitacao(solicitacao))
    setErrosForm({})
    setErroEditar('')
  }

  function fecharEditar() {
    if (salvando) return
    setSolicitacaoEditando(null)
    setForm(null)
  }

  const alterarCampo = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    setErrosForm((atual) => ({ ...atual, [campo]: undefined }))
  }

  const alterarDestino = (valor) => {
    setForm((atual) => ({ ...atual, destino: valor }))
    setErrosForm((atual) => ({ ...atual, destino: undefined }))
  }

  const ajustarPassageiros = (delta) => () => {
    setForm((atual) => ({
      ...atual,
      numPassageiros: Math.min(MAX_PASSAGEIROS, Math.max(1, Number(atual.numPassageiros || 1) + delta)),
    }))
    setErrosForm((atual) => ({ ...atual, numPassageiros: undefined }))
  }

  async function salvarEdicao(event) {
    event.preventDefault()
    setErroEditar('')

    const errosEncontrados = validar(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErrosForm(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de gravar.
    setConfirmandoEdicao(true)
  }

  async function confirmarEdicao() {
    setConfirmandoEdicao(false)
    setErroEditar('')
    setSalvando(true)
    try {
      const atualizada = await atualizarSolicitacaoReserva(solicitacaoEditando.id, {
        // O backend preserva o vinculo; o cliente nao faz parte da edicao.
        destino: form.destino.trim(),
        dataIda: form.dataIda,
        dataVolta: form.dataVolta || null,
        numPassageiros: Number(form.numPassageiros),
        observacoes: form.observacoes.trim() || null,
      })

      setSolicitacoes((atual) => atual.map((s) => (s.id === atualizada.id ? atualizada : s)))
      setAviso(`Solicitação #${atualizada.id} atualizada com sucesso.`)
      setSolicitacaoEditando(null)
      setForm(null)
    } catch (erroSalvar) {
      if (CAMPOS_DO_FORM.includes(erroSalvar.campo)) {
        setErrosForm({ [erroSalvar.campo]: erroSalvar.message })
      } else {
        setErroEditar(erroSalvar.message)
      }
    } finally {
      setSalvando(false)
    }
  }

  // ---------- Excluir ----------

  function abrirExcluir(solicitacao) {
    setSolicitacaoExcluindo(solicitacao)
    setErroExcluir('')
  }

  function fecharExcluir() {
    if (excluindo) return
    setSolicitacaoExcluindo(null)
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExcluir('')
    try {
      await excluirSolicitacaoReserva(solicitacaoExcluindo.id)
      setSolicitacoes((atual) => atual.filter((s) => s.id !== solicitacaoExcluindo.id))
      setAviso(`Solicitação #${solicitacaoExcluindo.id} excluída.`)
      setSolicitacaoExcluindo(null)
    } catch (erroExcluirSolicitacao) {
      setErroExcluir(erroExcluirSolicitacao.message)
    } finally {
      setExcluindo(false)
    }
  }

  // Contagens derivadas das solicitações já carregadas (nenhuma chamada nova à API).
  const totais = useMemo(() => {
    const porStatus = (status) => solicitacoes.filter((s) => s.status === status).length
    return {
      total: solicitacoes.length,
      pendentes: porStatus('PENDENTE'),
      emAnalise: porStatus('EM_ANALISE'),
      confirmadas: porStatus('CONFIRMADA'),
    }
  }, [solicitacoes])

  const colunas = [
    ...SOLICITACOES_COLUNAS,
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="area__row-actions">
          <button type="button" className="area__action" disabled={!solicitacaoAberta(row.status)} onClick={() => abrirEditar(row)}>
            Editar
          </button>
          <button type="button" className="area__action area__action--danger" disabled={!solicitacaoAberta(row.status)} onClick={() => abrirExcluir(row)}>
            Excluir
          </button>
        </div>
      ),
    },
  ]

  return (
    <ClienteLayout
      nome={nome}
      eyebrow="Área do cliente"
      title={`Olá, ${nome ?? 'viajante'}`}
      subtitle="Acompanhe aqui as suas solicitações de reserva e peça uma nova cotação quando quiser."
      actions={
        <button type="button" className="btn btn--outline cliente__btn" onClick={sair}>
          Sair da conta
        </button>
      }
    >
      {location.state?.boasVindas && <p className="area__notice">Cadastro concluído! Sua conta já está pronta.</p>}
      {aviso && <SuccessModal title="Solicitação atualizada" message={aviso} onClose={() => setAviso('')} />}

      <section className="area__kpis">
        <KpiCard label="Solicitações" value={totais.total} format="number" comparativo="enviadas até agora" />
        <KpiCard label="Pendentes" value={totais.pendentes} format="number" comparativo="aguardando nossa equipe" />
        <KpiCard label="Em análise" value={totais.emAnalise} format="number" comparativo="sendo cotadas agora" />
        <KpiCard label="Confirmadas" value={totais.confirmadas} format="number" comparativo="reservas fechadas" />
      </section>

      <ChartCard
        title="Nova solicitação de reserva"
        subtitle="Preencha destino, datas e número de passageiros para receber uma cotação personalizada."
      >
        <Link to="/reserva" className="btn btn--primary cliente__btn">
          Solicitar reserva
        </Link>
      </ChartCard>

      <section className="area__section">
        <div className="area__section-head">
          <h2>Minhas solicitações</h2>
          <p>Acompanhe o andamento de cada pedido de cotação e reserva.</p>
        </div>

        <ChartCard title="Solicitações de reserva" subtitle={`${totais.total} registro(s)`}>
          {!carregando && erro ? (
            <p className="area__error">{erro}</p>
          ) : (
            <DataTable
              columns={colunas}
              rows={solicitacoes}
              emptyMessage={carregando ? 'Carregando suas solicitações...' : 'Você ainda não fez nenhuma solicitação de reserva.'}
            />
          )}
        </ChartCard>
      </section>

      {solicitacaoEditando && form && (
        <Modal
          title={`Editar solicitação #${solicitacaoEditando.id}`}
          onClose={fecharEditar}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharEditar} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" form="form-editar-reserva" className="btn btn--primary" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </>
          }
        >
          <form id="form-editar-reserva" className="admin-modal__form" onSubmit={salvarEdicao} noValidate>
            <div className="admin-modal__field">
              <label htmlFor="editar-destino">Destino</label>
              <DestinoAutocomplete
                id="editar-destino"
                placeholder="Busque um lugar. Ex.: Santiago, Paris, Machu Picchu"
                value={form.destino}
                onChange={alterarDestino}
                invalid={Boolean(errosForm.destino)}
                describedBy={errosForm.destino ? 'editar-erro-destino' : undefined}
              />
              {errosForm.destino && (
                <span className="admin-modal__error" id="editar-erro-destino">
                  {errosForm.destino}
                </span>
              )}
            </div>

            <div className="area-modal__dates">
              <div className="admin-modal__field">
                <label htmlFor="editar-dataIda">Data de ida</label>
                <input
                  id="editar-dataIda"
                  type="date"
                  min={hoje()}
                  value={form.dataIda}
                  onChange={alterarCampo('dataIda')}
                  aria-invalid={Boolean(errosForm.dataIda)}
                  aria-describedby={errosForm.dataIda ? 'editar-erro-dataIda' : undefined}
                />
                {errosForm.dataIda && (
                  <span className="admin-modal__error" id="editar-erro-dataIda">
                    {errosForm.dataIda}
                  </span>
                )}
              </div>

              <div className="admin-modal__field">
                <label htmlFor="editar-dataVolta">
                  Data de volta <span className="admin-modal__optional">(opcional)</span>
                </label>
                <input
                  id="editar-dataVolta"
                  type="date"
                  min={form.dataIda || hoje()}
                  value={form.dataVolta}
                  onChange={alterarCampo('dataVolta')}
                  aria-invalid={Boolean(errosForm.dataVolta)}
                  aria-describedby={errosForm.dataVolta ? 'editar-erro-dataVolta' : undefined}
                />
                {errosForm.dataVolta && (
                  <span className="admin-modal__error" id="editar-erro-dataVolta">
                    {errosForm.dataVolta}
                  </span>
                )}
              </div>
            </div>

            <div className="admin-modal__field">
              <label htmlFor="editar-numPassageiros">Passageiros</label>
              <div className="area-modal__stepper">
                <button
                  type="button"
                  onClick={ajustarPassageiros(-1)}
                  aria-label="Remover um passageiro"
                  disabled={Number(form.numPassageiros) <= 1}
                >
                  &minus;
                </button>
                <input
                  id="editar-numPassageiros"
                  type="number"
                  min={1}
                  max={MAX_PASSAGEIROS}
                  step={1}
                  value={form.numPassageiros}
                  onChange={alterarCampo('numPassageiros')}
                  aria-invalid={Boolean(errosForm.numPassageiros)}
                  aria-describedby={errosForm.numPassageiros ? 'editar-erro-numPassageiros' : undefined}
                />
                <button
                  type="button"
                  onClick={ajustarPassageiros(1)}
                  aria-label="Adicionar um passageiro"
                  disabled={Number(form.numPassageiros) >= MAX_PASSAGEIROS}
                >
                  +
                </button>
              </div>
              {errosForm.numPassageiros && (
                <span className="admin-modal__error" id="editar-erro-numPassageiros">
                  {errosForm.numPassageiros}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="editar-observacoes">
                Observações <span className="admin-modal__optional">(opcional)</span>
              </label>
              <textarea
                id="editar-observacoes"
                rows={4}
                maxLength={MAX_OBSERVACOES}
                placeholder="Ex.: prefiro voo direto e assentos juntos."
                value={form.observacoes}
                onChange={alterarCampo('observacoes')}
                aria-invalid={Boolean(errosForm.observacoes)}
                aria-describedby={errosForm.observacoes ? 'editar-erro-observacoes' : undefined}
              />
              <span className="area-modal__count">
                {form.observacoes.length}/{MAX_OBSERVACOES}
              </span>
              {errosForm.observacoes && (
                <span className="admin-modal__error" id="editar-erro-observacoes">
                  {errosForm.observacoes}
                </span>
              )}
            </div>

            {erroEditar && (
              <p className="admin-modal__error admin-modal__error--form" role="alert">
                {erroEditar}
              </p>
            )}
          </form>
        </Modal>
      )}

      {confirmandoEdicao && solicitacaoEditando && (
        <ConfirmModal
          title="Atualizar solicitação"
          confirmLabel="Atualizar solicitação"
          onConfirm={confirmarEdicao}
          onCancel={() => setConfirmandoEdicao(false)}
          message={
            <>
              Deseja salvar as alterações da solicitação <strong>#{solicitacaoEditando.id}</strong> para{' '}
              <strong>{form.destino.trim()}</strong>?
            </>
          }
        />
      )}

      {solicitacaoExcluindo && (
        <Modal
          title="Excluir solicitação"
          onClose={fecharExcluir}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharExcluir} disabled={excluindo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary area__btn-danger"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? 'Excluindo...' : 'Excluir solicitação'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir a solicitação <strong>#{solicitacaoExcluindo.id}</strong> para{' '}
            <strong>{solicitacaoExcluindo.destino}</strong> ({formatarData(solicitacaoExcluindo.dataIda)}
            {solicitacaoExcluindo.dataVolta ? ` a ${formatarData(solicitacaoExcluindo.dataVolta)}` : ''})? Essa ação não
            pode ser desfeita.
          </p>
          {erroExcluir && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }} role="alert">
              {erroExcluir}
            </p>
          )}
        </Modal>
      )}
    </ClienteLayout>
  )
}

export default Area