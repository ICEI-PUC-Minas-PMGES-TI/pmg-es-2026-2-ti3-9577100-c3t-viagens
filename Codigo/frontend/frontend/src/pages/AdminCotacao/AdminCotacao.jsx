import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import { consultarCotacao } from '../../services/cotacoes'
import { formatCurrencyCents } from '../../utils/format'
import { hoje } from '../../utils/viagem'
import {
  MAX_FILTROS,
  MAX_LOCAL,
  formCotacaoVazio,
  montarConsulta,
  resultadoExigeFluxoManual,
  tituloDoResultado,
  validarConsulta,
} from '../../utils/cotacao'
import './AdminCotacao.css'

const CAMPOS = ['origem', 'destino', 'dataIda', 'dataVolta', 'filtros']

const ID_DO_CAMPO = {
  origem: 'cot-origem',
  destino: 'cot-destino',
  dataIda: 'cot-ida',
  dataVolta: 'cot-volta',
  filtros: 'cot-filtros',
}

function focarPrimeiroErro(erros) {
  const campo = CAMPOS.find((nome) => erros[nome])
  if (campo) document.getElementById(ID_DO_CAMPO[campo])?.focus()
}

function AdminCotacao() {
  const [form, setForm] = useState(formCotacaoVazio)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [consultando, setConsultando] = useState(false)
  const [resultado, setResultado] = useState(null)

  function alterarCampo(campo) {
    return (event) => {
      const valor = event.target.value
      setForm((atual) => ({ ...atual, [campo]: valor }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    }
  }

  async function consultar(event) {
    event.preventDefault()
    setErroGeral('')

    const errosEncontrados = validarConsulta(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      focarPrimeiroErro(errosEncontrados)
      return
    }

    setConsultando(true)
    setResultado(null)
    try {
      const resposta = await consultarCotacao(montarConsulta(form))
      setResultado(resposta)
    } catch (erroConsulta) {
      if (CAMPOS.includes(erroConsulta.campo)) {
        setErros({ [erroConsulta.campo]: erroConsulta.message })
      } else {
        setErroGeral(erroConsulta.message)
      }
    } finally {
      setConsultando(false)
    }
  }

  function limpar() {
    setForm(formCotacaoVazio())
    setErros({})
    setErroGeral('')
    setResultado(null)
  }

  const tarifas = (resultado?.tarifas ?? []).map((tarifa, indice) => ({ ...tarifa, id: indice }))

  const COLUNAS = [
    { key: 'companhia', label: 'Companhia' },
    { key: 'valor', label: 'Valor', align: 'right', render: (row) => formatCurrencyCents(Number(row.valor ?? 0)) },
    { key: 'disponibilidade', label: 'Disponibilidade', render: (row) => row.disponibilidade || '—' },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Consultar tarifas"
      subtitle="Consulte as tarifas de uma viagem na consolidadora antes de registrar a reserva do cliente."
    >
      <ChartCard title="Dados da consulta" subtitle="Informe o trecho, as datas e, se quiser, os filtros de interesse do cliente.">
        <form className="admin-cotacao__form" onSubmit={consultar} noValidate>
          <div className="admin-cotacao__campo">
            <label htmlFor="cot-origem">Origem</label>
            <input
              id="cot-origem"
              type="text"
              maxLength={MAX_LOCAL}
              autoComplete="off"
              placeholder="Ex.: Belo Horizonte"
              value={form.origem}
              onChange={alterarCampo('origem')}
              aria-invalid={Boolean(erros.origem)}
              aria-describedby={erros.origem ? 'cot-erro-origem' : undefined}
            />
            {erros.origem && (
              <span className="admin-cotacao__erro" id="cot-erro-origem">
                {erros.origem}
              </span>
            )}
          </div>

          <div className="admin-cotacao__campo">
            <label htmlFor="cot-destino">Destino</label>
            <input
              id="cot-destino"
              type="text"
              maxLength={MAX_LOCAL}
              autoComplete="off"
              placeholder="Ex.: Lisboa"
              value={form.destino}
              onChange={alterarCampo('destino')}
              aria-invalid={Boolean(erros.destino)}
              aria-describedby={erros.destino ? 'cot-erro-destino' : undefined}
            />
            {erros.destino && (
              <span className="admin-cotacao__erro" id="cot-erro-destino">
                {erros.destino}
              </span>
            )}
          </div>

          <div className="admin-cotacao__campo">
            <label htmlFor="cot-ida">Data de ida</label>
            <input
              id="cot-ida"
              type="date"
              min={hoje()}
              value={form.dataIda}
              onChange={alterarCampo('dataIda')}
              aria-invalid={Boolean(erros.dataIda)}
              aria-describedby={erros.dataIda ? 'cot-erro-ida' : undefined}
            />
            {erros.dataIda && (
              <span className="admin-cotacao__erro" id="cot-erro-ida">
                {erros.dataIda}
              </span>
            )}
          </div>

          <div className="admin-cotacao__campo">
            <label htmlFor="cot-volta">
              Data de volta <span className="admin-cotacao__opcional">(opcional)</span>
            </label>
            <input
              id="cot-volta"
              type="date"
              min={form.dataIda || hoje()}
              value={form.dataVolta}
              onChange={alterarCampo('dataVolta')}
              aria-invalid={Boolean(erros.dataVolta)}
              aria-describedby={erros.dataVolta ? 'cot-erro-volta' : undefined}
            />
            {erros.dataVolta && (
              <span className="admin-cotacao__erro" id="cot-erro-volta">
                {erros.dataVolta}
              </span>
            )}
          </div>

          <div className="admin-cotacao__campo admin-cotacao__campo--largo">
            <label htmlFor="cot-filtros">
              Filtros de interesse <span className="admin-cotacao__opcional">(opcional)</span>
            </label>
            <textarea
              id="cot-filtros"
              rows={2}
              maxLength={MAX_FILTROS}
              placeholder="Ex.: sem escala, bagagem incluída"
              value={form.filtros}
              onChange={alterarCampo('filtros')}
              aria-invalid={Boolean(erros.filtros)}
              aria-describedby={erros.filtros ? 'cot-erro-filtros' : undefined}
            />
            {erros.filtros && (
              <span className="admin-cotacao__erro" id="cot-erro-filtros">
                {erros.filtros}
              </span>
            )}
          </div>

          {erroGeral && (
            <p className="admin-dashboard__error admin-cotacao__campo--largo" role="alert">
              {erroGeral}
            </p>
          )}

          <div className="admin-cotacao__acoes admin-cotacao__campo--largo">
            <button type="button" className="btn btn--outline" onClick={limpar} disabled={consultando}>
              Limpar
            </button>
            <button type="submit" className="btn btn--primary" disabled={consultando}>
              {consultando ? 'Consultando...' : 'Consultar tarifas'}
            </button>
          </div>
        </form>
      </ChartCard>

      {resultado && resultado.status === 'OK' && (
        <ChartCard title={tituloDoResultado(resultado.status)} subtitle={resultado.mensagem}>
          <DataTable columns={COLUNAS} rows={tarifas} emptyMessage="Nenhuma tarifa retornada." />
        </ChartCard>
      )}

      {resultado && resultadoExigeFluxoManual(resultado.status) && (
        <section className="admin-cotacao__aviso" role="status">
          <strong>{tituloDoResultado(resultado.status)}</strong>
          <p>{resultado.mensagem}</p>
          <p>
            Siga pelo fluxo manual: veja as <Link to="/admin/reservas/solicitacoes">solicitações de reserva</Link> ou
            registre a <Link to="/admin/reservas/nova">viagem do cliente</Link> com o valor combinado.
          </p>
        </section>
      )}
    </AdminLayout>
  )
}

export default AdminCotacao
