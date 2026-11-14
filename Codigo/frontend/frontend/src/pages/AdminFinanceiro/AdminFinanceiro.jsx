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

/** Ícone de traço (24x24) usado na tabela. */
function Icone({ tamanho = 14, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const ICONE_CALENDARIO = (
  <>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>
)

/** Ícone da forma de pagamento, escolhido pelo código (PIX, cartão, boleto, dinheiro, transferência). */
function IconeForma({ forma }) {
  const chave = String(forma ?? '').toUpperCase()
  if (chave.includes('CART') || chave.includes('CRED') || chave.includes('DEB')) {
    return (
      <Icone>
        <rect x="3" y="5.5" width="18" height="13" rx="3" />
        <path d="M3 10h18M7 15h3" />
      </Icone>
    )
  }
  if (chave.includes('BOLETO')) {
    return (
      <Icone>
        <path d="M4 6v12M7.5 6v12M11 6v12M14 6v12M17 6v12M20 6v12" />
      </Icone>
    )
  }
  if (chave.includes('DINHEIRO')) {
    return (
      <Icone>
        <rect x="3" y="6.5" width="18" height="11" rx="2.5" />
        <circle cx="12" cy="12" r="2.5" />
      </Icone>
    )
  }
  if (chave.includes('TRANSF') || chave.includes('TED') || chave.includes('DOC')) {
    return (
      <Icone>
        <path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />
      </Icone>
    )
  }
  if (chave.includes('PIX')) {
    return (
      <Icone>
        <path d="M12 3l4.5 4.5L12 12 7.5 7.5 12 3zM12 12l4.5 4.5L12 21l-4.5-4.5L12 12zM3 12l3-3M21 12l-3-3M3 12l3 3M21 12l-3 3" />
      </Icone>
    )
  }
  return (
    <Icone>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H19v3M4 7.5V17a2 2 0 0 0 2 2h13V8H6.5A2.5 2.5 0 0 1 4 7.5zM16 13.5h.01" />
    </Icone>
  )
}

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
    {
      key: 'cliente',
      label: 'Cliente',
      render: (row) => (
        <div className="admin-financeiro__celula">
          <span className="admin-financeiro__avatar" aria-hidden="true">
            <Icone tamanho={16}>
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
            </Icone>
          </span>
          <strong>{row.cliente}</strong>
        </div>
      ),
    },
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => (
        <span className="admin-financeiro__info">
          <Icone>
            <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
            <circle cx="12" cy="9.5" r="2.5" />
          </Icone>
          {row.destino}
        </span>
      ),
    },
    {
      key: 'ida',
      label: 'Ida',
      render: (row) => (
        <span className="admin-financeiro__info">
          <Icone>{ICONE_CALENDARIO}</Icone>
          {formatDate(row.dataIda)}
        </span>
      ),
    },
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
      render: (row) =>
        row.pagamento ? (
          <span className="admin-financeiro__info">
            <IconeForma forma={row.pagamento.formaPagamento} />
            {ROTULO_FORMA[row.pagamento.formaPagamento] ?? row.pagamento.formaPagamento}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'vencimento',
      label: 'Vencimento',
      render: (row) =>
        row.pagamento ? (
          <span className="admin-financeiro__info">
            <Icone>
              <circle cx="12" cy="12" r="8.5" />
              <path d="M12 7.5V12l3 2" />
            </Icone>
            {formatDate(row.pagamento.dataVencimento)}
          </span>
        ) : (
          '—'
        ),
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
          {row.pagamento ? (
            <Icone>
              <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
            </Icone>
          ) : (
            <Icone>
              <path d="M12 5v14M5 12h14" />
            </Icone>
          )}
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
          className="btn btn--primary admin-financeiro__btn-icone"
          onClick={exportarPdf}
          disabled={gerandoPdf || linhasFiltradas.length === 0}
        >
          <Icone tamanho={16}>
            <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14" />
          </Icone>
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
          icon="receipt"
          accent="amber"
          value={centavosParaReais(resumoGeral.PENDENTE.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.PENDENTE.quantidade)}
        />
        <KpiCard
          label="Recebido"
          icon="check"
          accent="green"
          value={centavosParaReais(resumoGeral.PAGO.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.PAGO.quantidade)}
        />
        <KpiCard
          label="Vencido"
          icon="alert"
          accent="red"
          value={centavosParaReais(resumoGeral.VENCIDO.centavos)}
          format="currencyCents"
          comparativo={textoQuantidade(resumoGeral.VENCIDO.quantidade)}
        />
        <KpiCard
          label="Sem lançamento"
          icon="clock"
          accent="purple"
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
              <Icone>
                <path d="M6 6l12 12M18 6L6 18" />
              </Icone>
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