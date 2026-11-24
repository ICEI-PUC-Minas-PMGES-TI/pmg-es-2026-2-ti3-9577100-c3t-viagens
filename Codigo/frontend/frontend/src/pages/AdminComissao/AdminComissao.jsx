import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Badge from '../../components/Admin/Badge/Badge'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import DataTable from '../../components/Admin/DataTable/DataTable'
import KpiCard from '../../components/Admin/KpiCard/KpiCard'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import Campo from '../../components/Wizard/Campo'
import '../../components/Wizard/wizard.css'
import { ajustarComissao, calcularComissao, consultarComissao } from '../../services/comissoes'
import { buscarClientePorId } from '../../services/clientes'
import { getAdminNome } from '../../services/sessao'
import { formatCurrencyCents, formatDateTime } from '../../utils/format'
import {
  JUSTIFICATIVA_MAX,
  ROTULO_TIPO_HISTORICO,
  TOM_TIPO_HISTORICO,
  estimarAjuste,
  formAjusteVazio,
  formatarPercentual,
  montarAjuste,
  podeAjustar,
  podeRecalcular,
  precisaDefinirRegra,
  situacaoDaComissao,
  temAjusteAtivo,
  validarAjuste,
  viagemIdValido,
} from '../../utils/comissao'
import './AdminComissao.css'

function AdminComissao() {
  const { viagemId } = useParams()
  const idValido = viagemIdValido(viagemId)
  const [comissao, setComissao] = useState(null)
  const [cliente, setCliente] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [form, setForm] = useState(formAjusteVazio)
  const [tocados, setTocados] = useState({})
  const [errosServidor, setErrosServidor] = useState({})
  const [erroAcao, setErroAcao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmandoRecalculo, setConfirmandoRecalculo] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let ativo = true

    if (!idValido) return undefined

    async function carregar() {
      try {
        const dados = await consultarComissao(viagemId)
        if (!ativo) return
        setComissao(dados)
        setErro('')
        if (dados?.clienteId) {
          buscarClientePorId(dados.clienteId)
            .then((encontrado) => ativo && setCliente(encontrado?.nome ?? ''))
            .catch(() => ativo && setCliente(''))
        }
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
  }, [viagemId, idValido, recarga])

  const erroTela = idValido ? erro : 'Viagem não encontrada.'
  const emCarga = idValido && carregando

  const recarregar = useCallback(() => {
    setErro('')
    setCarregando(true)
    setRecarga((atual) => atual + 1)
  }, [])

  const errosLocais = useMemo(() => validarAjuste(form), [form])
  const erroDe = (campo) => errosServidor[campo] || (tocados[campo] ? errosLocais[campo] : undefined)

  const estimativa = useMemo(() => estimarAjuste(comissao, form.percentual), [comissao, form.percentual])

  const situacao = situacaoDaComissao(comissao)
  const ajusteAtivo = temAjusteAtivo(comissao)

  function alterar(campo) {
    return (event) => {
      const { value } = event.target
      setForm((atual) => ({ ...atual, [campo]: value }))
      setErrosServidor((atual) => ({ ...atual, [campo]: undefined }))
      setErroAcao('')
    }
  }

  function tocar(campo) {
    return () => setTocados((atual) => ({ ...atual, [campo]: true }))
  }

  async function executar(acao) {
    setEnviando(true)
    setErroAcao('')
    try {
      const resposta = await acao()
      setComissao(resposta)
      return true
    } catch (falha) {
      if (falha.status === 404) {
        setErro(falha.message)
        setComissao(null)
        setConfirmandoRecalculo(false)
        return false
      }
      if (falha.campo && ['percentual', 'justificativa'].includes(falha.campo)) {
        setErrosServidor((atual) => ({ ...atual, [falha.campo]: falha.message }))
      } else {
        setErroAcao(falha.message)
      }
      return false
    } finally {
      setEnviando(false)
    }
  }

  async function recalcular() {
    const sucesso = await executar(() => calcularComissao(viagemId, getAdminNome() ?? ''))
    if (sucesso) {
      setConfirmandoRecalculo(false)
      setForm(formAjusteVazio())
      setTocados({})
      setAviso('A comissão foi recalculada com a regra vigente do fornecedor.')
    }
  }

  function pedirRecalculo() {
    if (ajusteAtivo) setConfirmandoRecalculo(true)
    else recalcular()
  }

  async function aplicarAjuste(event) {
    event.preventDefault()
    setTocados({ percentual: true, justificativa: true })
    if (Object.keys(errosLocais).length > 0) return
    const sucesso = await executar(() => ajustarComissao(viagemId, montarAjuste(form, getAdminNome() ?? '')))
    if (sucesso) {
      setForm(formAjusteVazio())
      setTocados({})
      setAviso('O ajuste promocional foi aplicado e registrado no histórico.')
    }
  }

  const colunasHistorico = [
    { key: 'registradoEm', label: 'Data', render: (linha) => formatDateTime(linha.registradoEm) },
    {
      key: 'tipo',
      label: 'Tipo',
      render: (linha) => (
        <Badge tone={TOM_TIPO_HISTORICO[linha.tipo] ?? 'neutral'}>{ROTULO_TIPO_HISTORICO[linha.tipo] ?? linha.tipo}</Badge>
      ),
    },
    { key: 'percentualRegra', label: 'Regra', align: 'right', render: (linha) => formatarPercentual(linha.percentualRegra) },
    { key: 'percentualAjuste', label: 'Ajuste', align: 'right', render: (linha) => formatarPercentual(linha.percentualAjuste) },
    {
      key: 'percentualAplicado',
      label: 'Aplicado',
      align: 'right',
      render: (linha) => formatarPercentual(linha.percentualAplicado),
    },
    { key: 'valor', label: 'Comissão', align: 'right', render: (linha) => formatCurrencyCents(Number(linha.valor)) },
    { key: 'responsavel', label: 'Responsável' },
    { key: 'justificativa', label: 'Justificativa', render: (linha) => linha.justificativa || '—' },
  ]

  const calculada = comissao?.status === 'CALCULADA'

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Reservas"
      title="Comissão da viagem"
      subtitle="Valor da comissão da agência calculado pela regra do fornecedor."
      actions={
        <div className="admin-comissao__acoes">
          <Link to="/admin/reservas/viagens" className="btn btn--outline">
            Voltar às viagens
          </Link>
          <button
            type="button"
            className="btn btn--primary"
            onClick={pedirRecalculo}
            disabled={enviando || emCarga || !podeRecalcular(comissao)}
          >
            {enviando ? 'Calculando…' : '↻ Recalcular'}
          </button>
        </div>
      }
    >
      {erroTela && (
        <p className="admin-comissao__erro" role="alert">
          Não foi possível carregar a comissão: {erroTela}
          {idValido && (
            <button type="button" className="admin-comissao__tentar" onClick={recarregar}>
              Tentar de novo
            </button>
          )}
        </p>
      )}

      {emCarga && !comissao && !erroTela && <p className="admin-comissao__status">Carregando...</p>}

      {comissao && (
        <>
          <ChartCard
            title={`Viagem #${comissao.viagemId} — ${comissao.viagemDestino}`}
            subtitle={cliente ? `Cliente: ${cliente}` : `Cliente nº ${comissao.clienteId}`}
            legend={situacao ? <Badge tone={situacao.tom}>{situacao.rotulo}</Badge> : null}
          >
            <section className="admin-comissao__kpis">
              <article className="kpi-card">
                <span className="kpi-card__label">Fornecedor</span>
                <strong className="kpi-card__value admin-comissao__fornecedor">{comissao.fornecedorNome || '—'}</strong>
                <div className="kpi-card__foot">
                  <span className="kpi-card__comparativo">
                    {comissao.fornecedorId ? 'Cadastro vinculado' : 'Sem cadastro vinculado'}
                  </span>
                </div>
              </article>
              <KpiCard
                label="Base de cálculo"
                value={calculada ? Number(comissao.baseCalculo) : Number(comissao.valorViagem ?? 0)}
                format="currencyCents"
                comparativo={calculada ? 'Valor da viagem no cálculo' : 'Valor atual da viagem'}
              />
              <article className="kpi-card">
                <span className="kpi-card__label">Regra aplicada</span>
                <strong className="kpi-card__value">{formatarPercentual(comissao.percentualAplicado ?? comissao.percentualRegra)}</strong>
                <div className="kpi-card__foot">
                  <span className="kpi-card__comparativo">
                    {ajusteAtivo ? `Regra original: ${formatarPercentual(comissao.percentualRegra)}` : 'Percentual do fornecedor'}
                  </span>
                </div>
              </article>
              <article className="kpi-card admin-comissao__destaque">
                <span className="kpi-card__label">Comissão</span>
                <strong className="kpi-card__value">{calculada ? formatCurrencyCents(Number(comissao.valor)) : '—'}</strong>
                <div className="kpi-card__foot">
                  <span className="kpi-card__comparativo">
                    {calculada ? `Atualizada em ${formatDateTime(comissao.atualizadaEm)}` : 'Ainda não calculada'}
                  </span>
                </div>
              </article>
            </section>
          </ChartCard>

          {comissao.status === 'PENDENTE' && comissao.motivo && (
            <p className="admin-comissao__aviso" role="status">
              {comissao.motivo}
              {precisaDefinirRegra(comissao) && (
                <Link to="/admin/fornecedores" className="btn btn--outline admin-comissao__regra">
                  Definir regra do fornecedor
                </Link>
              )}
            </p>
          )}

          {comissao.desatualizada && !comissao.viagemCancelada && (
            <p className="admin-comissao__aviso" role="status">
              O valor da viagem ou a regra do fornecedor mudou depois do último cálculo. Use Recalcular para atualizar.
            </p>
          )}

          {comissao.viagemCancelada && (
            <p className="admin-comissao__aviso" role="status">
              Viagem cancelada: a comissão não pode ser calculada, recalculada nem ajustada.
            </p>
          )}

          {erroAcao && (
            <p className="admin-comissao__erro" role="alert">
              {erroAcao}
            </p>
          )}

          <div className="admin-comissao__colunas">
            <ChartCard title="Ajuste promocional" subtitle="Percentual temporário concedido pelo fornecedor, com justificativa.">
              <form className="wz admin-comissao__form" onSubmit={aplicarAjuste} noValidate>
                <Campo
                  id="comissao-percentual"
                  rotulo="Novo percentual (%)"
                  icone="money"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 15 ou 12,5"
                  disabled={!podeAjustar(comissao)}
                  value={form.percentual}
                  onChange={alterar('percentual')}
                  onBlur={tocar('percentual')}
                  erro={erroDe('percentual')}
                />
                <Campo
                  id="comissao-justificativa"
                  rotulo="Justificativa"
                  controle="textarea"
                  rows={3}
                  maxLength={JUSTIFICATIVA_MAX}
                  placeholder="Motivo do ajuste, ex.: promoção de fim de ano do fornecedor"
                  contador={`${form.justificativa.length}/${JUSTIFICATIVA_MAX}`}
                  disabled={!podeAjustar(comissao)}
                  value={form.justificativa}
                  onChange={alterar('justificativa')}
                  onBlur={tocar('justificativa')}
                  erro={erroDe('justificativa')}
                />
                {comissao.desatualizada && podeAjustar(comissao) && (
                  <p className="admin-comissao__dica" role="status">
                    Esta comissão está desatualizada. Ao aplicar o ajuste, a base de cálculo e a regra do fornecedor também
                    serão atualizadas para os valores atuais da viagem e do fornecedor.
                  </p>
                )}
                {estimativa !== null && (
                  <p className="admin-comissao__estimativa">
                    Com este percentual a comissão fica em <strong>{formatCurrencyCents(estimativa)}</strong>.
                  </p>
                )}
                {!podeAjustar(comissao) && !comissao.viagemCancelada && (
                  <p className="admin-comissao__dica">Calcule a comissão antes de aplicar um ajuste.</p>
                )}
                <button type="submit" className="btn btn--primary" disabled={enviando || !podeAjustar(comissao)}>
                  {enviando ? 'Salvando…' : 'Aplicar ajuste'}
                </button>
              </form>
            </ChartCard>

            <ChartCard title="Histórico" subtitle="Regra original, ajustes e responsável por cada alteração.">
              <DataTable
                columns={colunasHistorico}
                rows={comissao.historico ?? []}
                emptyMessage="Nenhum cálculo registrado para esta viagem."
              />
            </ChartCard>
          </div>
        </>
      )}

      {confirmandoRecalculo && (
        <ConfirmModal
          title="Recalcular comissão"
          confirmLabel="Recalcular e encerrar ajuste"
          loadingLabel="Calculando…"
          loading={enviando}
          error={erroAcao}
          onConfirm={recalcular}
          onCancel={() => !enviando && setConfirmandoRecalculo(false)}
          message={
            <>
              O ajuste promocional de <strong>{formatarPercentual(comissao?.percentualAjuste)}</strong> será encerrado e a
              comissão voltará à regra vigente do fornecedor (<strong>{formatarPercentual(comissao?.percentualRegra)}</strong>
              ). O histórico mantém o registro do ajuste. Deseja continuar?
            </>
          }
        />
      )}

      {aviso && <SuccessModal title="Comissão atualizada" message={aviso} onClose={() => setAviso('')} />}
    </AdminLayout>
  )
}

export default AdminComissao
