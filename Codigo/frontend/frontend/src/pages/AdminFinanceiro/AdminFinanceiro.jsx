import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarClientesFinanceiro, salvarPagamento } from '../../services/financeiro'
import { formatCurrencyCents, formatDate } from '../../utils/format'
import {
  FORMAS_PAGAMENTO,
  ROTULO_FORMA,
  ROTULO_SITUACAO,
  SITUACOES_FILTRO,
  STATUS_PAGAMENTO,
  achatar,
  centavosParaReais,
  filtrar,
  formPagamentoInicial,
  montarPagamento,
  resumir,
  situacaoDe,
  tomDaSituacao,
  validarPagamento,
} from '../../utils/financeiro'
import { baixarRelatorioFinanceiroPdf } from '../../utils/financeiroPdf'
import './AdminFinanceiro.css'

const CAMPOS_DO_FORMULARIO = ['valorFinal', 'formaPagamento', 'dataVencimento', 'status']

function textoQuantidade(quantidade) {
  return `${quantidade} ${quantidade === 1 ? 'lançamento' : 'lançamentos'}`
}

function AdminFinanceiro() {
  const [linhas, setLinhas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState('')
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(null)
  const [erros, setErros] = useState({})
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [confirmandoSalvar, setConfirmandoSalvar] = useState(false)
  const [aviso, setAviso] = useState('')
  const [gerandoPdf, setGerandoPdf] = useState(false)
  const [erroPdf, setErroPdf] = useState('')

  async function carregar() {
    setCarregando(true)
    try {
      const clientes = await listarClientesFinanceiro()
      setLinhas(achatar(clientes))
      setErro('')
    } catch (erroCarregar) {
      setErro(erroCarregar.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  const resumoGeral = useMemo(() => resumir(linhas), [linhas])
  const linhasFiltradas = useMemo(() => filtrar(linhas, { busca, situacao }), [linhas, busca, situacao])
  const temFiltro = Boolean(busca.trim() || situacao)

  function abrirModal(linha) {
    setEditando(linha)
    setForm(formPagamentoInicial(linha))
    setErros({})
    setErroModal('')
  }

  function fecharModal() {
    if (salvando) return
    setEditando(null)
  }

  function alterarCampo(campo) {
    return (event) => {
      const valor = event.target.value
      setForm((atual) => ({ ...atual, [campo]: valor }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    }
  }

  async function salvar(event) {
    event.preventDefault()
    setErroModal('')

    const errosEncontrados = validarPagamento(form, editando.viagemCancelada)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de gravar.
    setConfirmandoSalvar(true)
  }

  async function confirmarSalvar() {
    setConfirmandoSalvar(false)
    setErroModal('')
    setSalvando(true)
    try {
      await salvarPagamento(editando.id, montarPagamento(form))
      const referencia = `${editando.cliente} (${editando.destino})`
      await carregar()
      setEditando(null)
      setAviso(`Lançamento de ${referencia} salvo.`)
    } catch (erroSalvar) {
      if (CAMPOS_DO_FORMULARIO.includes(erroSalvar.campo)) {
        setErros({ [erroSalvar.campo]: erroSalvar.message })
      } else {
        setErroModal(erroSalvar.message)
      }
    } finally {
      setSalvando(false)
    }
  }

  async function exportarPdf() {
    setErroPdf('')
    setGerandoPdf(true)
    try {
      await baixarRelatorioFinanceiroPdf({
        linhas: linhasFiltradas,
        resumo: resumir(linhasFiltradas),
        filtros: { busca, situacao },
      })
    } catch (erroGerar) {
      setErroPdf(erroGerar.message || 'Não foi possível gerar o PDF.')
    } finally {
      setGerandoPdf(false)
    }
  }

  const COLUNAS = [
    { key: 'cliente', label: 'Cliente' },
    { key: 'destino', label: 'Destino' },
    { key: 'ida', label: 'Ida', render: (row) => formatDate(row.dataIda) },
    {
      key: 'valorViagem',
      label: 'Valor da viagem',
      align: 'right',
      render: (row) => formatCurrencyCents(Number(row.valorViagem ?? 0)),
    },
    {
      key: 'valorFinal',
      label: 'Valor final',
      align: 'right',
      render: (row) => (row.pagamento ? formatCurrencyCents(Number(row.pagamento.valorFinal)) : '—'),
    },
    {
      key: 'forma',
      label: 'Forma',
      render: (row) => (row.pagamento ? (ROTULO_FORMA[row.pagamento.formaPagamento] ?? row.pagamento.formaPagamento) : '—'),
    },
    {
      key: 'vencimento',
      label: 'Vencimento',
      render: (row) => (row.pagamento ? formatDate(row.pagamento.dataVencimento) : '—'),
    },
    {
      key: 'situacao',
      label: 'Situação',
      render: (row) => {
        const chave = situacaoDe(row)
        return <Badge tone={tomDaSituacao(chave)}>{ROTULO_SITUACAO[chave]}</Badge>
      },
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <button type="button" className="admin-financeiro__acao" onClick={() => abrirModal(row)}>
          {row.pagamento ? 'Editar' : 'Lançar'}
        </button>
      ),
    },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Financeiro"
      subtitle="Lançamentos de pagamento por viagem: valor final, forma de pagamento, vencimento e situação."
      actions={
        <button
          type="button"
          className="btn btn--primary"
          onClick={exportarPdf}
          disabled={gerandoPdf || linhasFiltradas.length === 0}
        >
          {gerandoPdf ? 'Gerando PDF...' : 'Exportar PDF'}
        </button>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar o financeiro: {erro}</p>}
      {erroPdf && <p className="admin-dashboard__error">{erroPdf}</p>}
      {aviso && <SuccessModal title="Lançamento salvo" message={aviso} onClose={() => setAviso('')} />}

      <section className="admin-financeiro__kpis">
        <KpiCard
          label="A receber (inclui vencido)"
          value={centavosParaReais(resumoGeral.PENDENTE.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.PENDENTE.quantidade)}
        />
        <KpiCard
          label="Recebido"
          value={centavosParaReais(resumoGeral.PAGO.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.PAGO.quantidade)}
        />
        <KpiCard
          label="Vencido"
          value={centavosParaReais(resumoGeral.VENCIDO.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.VENCIDO.quantidade)}
        />
        <KpiCard
          label="Sem lançamento"
          value={centavosParaReais(resumoGeral.SEM_LANCAMENTO.centavos)}
          format="currencyCents"
          comparativo={`${resumoGeral.SEM_LANCAMENTO.quantidade} ${resumoGeral.SEM_LANCAMENTO.quantidade === 1 ? 'viagem' : 'viagens'} a lançar`}
        />
      </section>

      <ChartCard
        title="Lançamentos por viagem"
        subtitle={`${linhasFiltradas.length} de ${linhas.length} viagem(ns)${temFiltro ? ' (filtrado)' : ''}`}
      >
        <div className="admin-financeiro__filtros">
          <input
            type="search"
            className="admin-financeiro__busca"
            placeholder="Buscar por cliente ou destino"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            aria-label="Buscar por cliente ou destino"
          />
          <select
            className="admin-financeiro__select"
            value={situacao}
            onChange={(event) => setSituacao(event.target.value)}
            aria-label="Filtrar por situação"
          >
            <option value="">Todas as situações</option>
            {SITUACOES_FILTRO.map((opcao) => (
              <option key={opcao.value} value={opcao.value}>
                {opcao.label}
              </option>
            ))}
          </select>
          {temFiltro && (
            <button
              type="button"
              className="admin-financeiro__acao"
              onClick={() => {
                setBusca('')
                setSituacao('')
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>

        <DataTable
          columns={COLUNAS}
          rows={linhasFiltradas}
          emptyMessage={
            carregando
              ? 'Carregando...'
              : temFiltro
                ? 'Nenhum lançamento encontrado para esses filtros.'
                : 'Nenhuma viagem cadastrada ainda.'
          }
        />
      </ChartCard>

      {editando && form && (
        <Modal
          title={editando.pagamento ? 'Editar pagamento' : 'Lançar pagamento'}
          onClose={fecharModal}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharModal} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" form="form-pagamento" className="btn btn--primary" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </>
          }
        >
          <form id="form-pagamento" className="admin-modal__form admin-financeiro__form" onSubmit={salvar} noValidate>
            <p className="admin-financeiro__viagem">
              <strong>{editando.cliente}</strong> · {editando.destino} · valor da viagem{' '}
              {formatCurrencyCents(Number(editando.valorViagem ?? 0))}
            </p>

            <div className="admin-modal__field">
              <label htmlFor="pag-valor">Valor final (R$)</label>
              <input
                id="pag-valor"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                autoFocus
                placeholder="0,00"
                value={form.valorFinal}
                onChange={alterarCampo('valorFinal')}
                aria-invalid={Boolean(erros.valorFinal)}
                aria-describedby={erros.valorFinal ? 'pag-erro-valor' : undefined}
              />
              {erros.valorFinal && (
                <span className="admin-modal__error" id="pag-erro-valor">
                  {erros.valorFinal}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="pag-forma">Forma de pagamento</label>
              <select
                id="pag-forma"
                value={form.formaPagamento}
                onChange={alterarCampo('formaPagamento')}
                aria-invalid={Boolean(erros.formaPagamento)}
                aria-describedby={erros.formaPagamento ? 'pag-erro-forma' : undefined}
              >
                <option value="">Selecione</option>
                {FORMAS_PAGAMENTO.map((forma) => (
                  <option key={forma.value} value={forma.value}>
                    {forma.label}
                  </option>
                ))}
              </select>
              {erros.formaPagamento && (
                <span className="admin-modal__error" id="pag-erro-forma">
                  {erros.formaPagamento}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="pag-vencimento">Data de vencimento</label>
              <input
                id="pag-vencimento"
                type="date"
                value={form.dataVencimento}
                onChange={alterarCampo('dataVencimento')}
                aria-invalid={Boolean(erros.dataVencimento)}
                aria-describedby={erros.dataVencimento ? 'pag-erro-vencimento' : undefined}
              />
              {erros.dataVencimento && (
                <span className="admin-modal__error" id="pag-erro-vencimento">
                  {erros.dataVencimento}
                </span>
              )}
            </div>

            <div className="admin-modal__field">
              <label htmlFor="pag-status">Status</label>
              <select
                id="pag-status"
                value={form.status}
                onChange={alterarCampo('status')}
                aria-invalid={Boolean(erros.status)}
                aria-describedby={erros.status ? 'pag-erro-status' : undefined}
              >
                {STATUS_PAGAMENTO.map((status) => (
                  <option
                    key={status.value}
                    value={status.value}
                    disabled={editando.viagemCancelada && status.value !== 'CANCELADO'}
                  >
                    {status.label}
                  </option>
                ))}
              </select>
              {erros.status && (
                <span className="admin-modal__error" id="pag-erro-status">
                  {erros.status}
                </span>
              )}
            </div>

            {erroModal && (
              <p className="admin-modal__error admin-modal__error--form" role="alert">
                {erroModal}
              </p>
            )}
          </form>
        </Modal>
      )}

      {confirmandoSalvar && editando && (
        <ConfirmModal
          title={editando.pagamento ? 'Atualizar pagamento' : 'Lançar pagamento'}
          confirmLabel={editando.pagamento ? 'Atualizar pagamento' : 'Lançar pagamento'}
          onConfirm={confirmarSalvar}
          onCancel={() => setConfirmandoSalvar(false)}
          message={
            <>
              Deseja {editando.pagamento ? 'salvar as alterações do' : 'registrar o'} pagamento de{' '}
              <strong>{editando.cliente}</strong> ({editando.destino})?
            </>
          }
        />
      )}
    </AdminLayout>
  )
}

export default AdminFinanceiro