import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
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
import {
  Aviso,
  BarraFiltro,
  ErroComRetry,
  EstadoVazio,
  StatusAoVivo,
  TabelaEsqueleto,
} from '../../components/Cliente/Painel/Painel'
import HeroCeu from '../../components/Cliente/Dashboard/HeroCeu'
import AnelKpi from '../../components/Cliente/Dashboard/AnelKpi'
import { BilheteViagem, BilheteVazio } from '../../components/Cliente/Dashboard/BilheteViagem'
import CartaoSolicitacao, { AlternadorVista } from '../../components/Cliente/Dashboard/CartaoSolicitacao'
import Confete from '../../components/Cliente/Dashboard/Confete'
import { Acoes, BotaoAcao, CelulaAvatar, CelulaIcone, Subtexto } from '../../components/Cliente/ListaCelulas/ListaCelulas'
import '../../components/Dashboard/dashboard.css'
import './Area.css'

/** De quanto em quanto tempo a lista do cliente consulta o backend para refletir mudanças de status do admin. */
const INTERVALO_ATUALIZACAO_MS = 5000
const MAX_OBSERVACOES = 500
const CAMPOS_DO_FORM = ['destino', 'dataIda', 'dataVolta', 'numPassageiros', 'observacoes']

/** Quanto tempo o aviso de "situação atualizada" fica na tela, e por quanto tempo a linha fica marcada. */
const DURACAO_AVISO_MS = 7000
const DURACAO_DESTAQUE_MS = 12000

const CHAVE_VISTA = 'c3t:areaVista'

function vistaSalva() {
  try {
    return localStorage.getItem(CHAVE_VISTA) === 'tabela' ? 'tabela' : 'cartoes'
  } catch {
    return 'cartoes'
  }
}

const MOTIVO_BLOQUEIO = 'Só é possível alterar solicitações pendentes ou em análise.'

const FILTRO_LABEL = {
  PENDENTE: 'Pendentes',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmadas',
}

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

function periodoDe(solicitacao) {
  return solicitacao.dataVolta
    ? `${formatarData(solicitacao.dataIda)} a ${formatarData(solicitacao.dataVolta)}`
    : `Ida em ${formatarData(solicitacao.dataIda)}`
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

/**
 * Colunas da lista, na mesma ordem e com o mesmo visual da lista de solicitações do admin
 * (Nº, Destino, datas, Situação e Ações por último). As ações dependem de estado da página,
 * por isso é uma função.
 */
function criarColunas({ recentes, aoEditar, aoExcluir }) {
  return [
    {
      key: 'id',
      label: 'Nº',
      render: (row) => <CelulaIcone icone="documento">{row.id}</CelulaIcone>,
    },
    {
      key: 'destino',
      label: 'Destino',
      render: (row) => (
        <CelulaAvatar icone="pin" tom="verde">
          {row.destino}
          {recentes.has(row.id) && <span className="painel__updated">Atualizada agora</span>}
          {row.pacoteNome && <Subtexto>Pacote: {row.pacoteNome}</Subtexto>}
        </CelulaAvatar>
      ),
    },
    {
      key: 'dataIda',
      label: 'Ida',
      render: (row) => <CelulaIcone icone="calendario">{formatarData(row.dataIda)}</CelulaIcone>,
    },
    {
      key: 'dataVolta',
      label: 'Volta',
      render: (row) => <CelulaIcone icone="calendario">{formatarData(row.dataVolta)}</CelulaIcone>,
    },
    {
      key: 'numPassageiros',
      label: 'Passageiros',
      render: (row) => <CelulaIcone icone="pessoas">{row.numPassageiros}</CelulaIcone>,
    },
    {
      key: 'observacoes',
      label: 'Observações',
      render: (row) => (row.observacoes ? <span className="area__obs">{row.observacoes}</span> : '—'),
    },
    {
      key: 'status',
      label: 'Situação',
      render: (row) => (
        <Badge tone={row.status.toLowerCase()}>
          {solicitacaoAberta(row.status) && <i className="painel__pulse" aria-hidden="true" />}
          {STATUS_LABEL[row.status] ?? row.status}
        </Badge>
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => {
        if (!solicitacaoAberta(row.status)) return <span title={MOTIVO_BLOQUEIO}>Encerrada</span>
        return (
          <Acoes>
            <BotaoAcao icone="lapis" title="Editar esta solicitação" onClick={() => aoEditar(row)}>
              Editar
            </BotaoAcao>
            <BotaoAcao icone="lixeira" tom="perigo" title="Excluir esta solicitação" onClick={() => aoExcluir(row)}>
              Excluir
            </BotaoAcao>
          </Acoes>
        )
      },
    },
  ]
}

function Area() {
  const navigate = useNavigate()
  const location = useLocation()

  const [solicitacoes, setSolicitacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [boasVindas, setBoasVindas] = useState(Boolean(location.state?.boasVindas))

  // Estado do "ao vivo": última sincronização, falha de rede e atualização manual em andamento.
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null)
  const [falhaAtualizacao, setFalhaAtualizacao] = useState(false)
  const [atualizando, setAtualizando] = useState(false)

  // Mudanças de situação feitas pelo admin enquanto o cliente está na tela.
  const [recentes, setRecentes] = useState(() => new Set())
  const [avisoMudanca, setAvisoMudanca] = useState('')
  const [filtro, setFiltro] = useState(null)
  const [vista, setVista] = useState(vistaSalva)
  const [confete, setConfete] = useState(false)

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

  const atualizarRef = useRef(null)
  const statusAnterior = useRef(null)
  const temporizadores = useRef({ aviso: null, destaque: null })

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

    // Compara a situação de cada solicitação com a última leitura. Se o admin mudou algo,
    // avisa o cliente (status do sistema visível) e destaca as linhas afetadas por alguns segundos.
    function registrarMudancas(dados) {
      const anterior = statusAnterior.current
      statusAnterior.current = new Map(dados.map((s) => [s.id, s.status]))
      if (!anterior) return

      const mudadas = dados.filter((s) => anterior.has(s.id) && anterior.get(s.id) !== s.status)
      if (mudadas.length === 0) return

      setAvisoMudanca(
        mudadas.length === 1
          ? `A solicitação #${mudadas[0].id} (${mudadas[0].destino}) agora está ${(STATUS_LABEL[mudadas[0].status] ?? mudadas[0].status).toLowerCase()}.`
          : `${mudadas.length} solicitações tiveram a situação atualizada.`,
      )
      setRecentes(new Set(mudadas.map((s) => s.id)))
      if (mudadas.some((s) => s.status === 'CONFIRMADA')) setConfete(true)

      clearTimeout(temporizadores.current.aviso)
      clearTimeout(temporizadores.current.destaque)
      temporizadores.current.aviso = setTimeout(() => setAvisoMudanca(''), DURACAO_AVISO_MS)
      temporizadores.current.destaque = setTimeout(() => setRecentes(new Set()), DURACAO_DESTAQUE_MS)
    }

    async function carregar() {
      try {
        const dados = await listarSolicitacoesDoCliente(clienteId)
        if (!ativo) return
        registrarMudancas(dados)
        setSolicitacoes(dados)
        setUltimaAtualizacao(Date.now())
      } catch (erroCarregar) {
        if (ativo) setErro(erroCarregar.message)
      } finally {
        if (ativo) setCarregando(false)
      }
    }

    // Atualização em segundo plano: quando o admin muda o status de uma solicitação,
    // ela muda aqui sozinha. Falhas pontuais não derrubam a lista (continua o que já está na tela),
    // mas o indicador "ao vivo" avisa que a conexão falhou. A lista só é regravada se algo mudou.
    async function atualizar({ manual = false } = {}) {
      const inicio = Date.now()
      if (manual) setAtualizando(true)
      try {
        const dados = await listarSolicitacoesDoCliente(clienteId)
        if (!ativo) return
        registrarMudancas(dados)
        setSolicitacoes((atual) => (JSON.stringify(atual) === JSON.stringify(dados) ? atual : dados))
        setErro('')
        setFalhaAtualizacao(false)
        setUltimaAtualizacao(Date.now())
      } catch {
        if (ativo) setFalhaAtualizacao(true)
      } finally {
        if (manual) {
          // Mantém o "Atualizando" visível um instante, para o clique ter resposta perceptível.
          await new Promise((resolve) => setTimeout(resolve, Math.max(0, 700 - (Date.now() - inicio))))
          if (ativo) setAtualizando(false)
        }
      }
    }

    function aoVoltarParaAba() {
      if (document.visibilityState === 'visible') atualizar()
    }

    atualizarRef.current = atualizar
    carregar()
    const intervalo = setInterval(atualizar, INTERVALO_ATUALIZACAO_MS)
    document.addEventListener('visibilitychange', aoVoltarParaAba)

    return () => {
      ativo = false
      atualizarRef.current = null
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltarParaAba)
    }
  }, [clienteId])

  useEffect(() => {
    const timers = temporizadores.current
    return () => {
      clearTimeout(timers.aviso)
      clearTimeout(timers.destaque)
    }
  }, [])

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

  const linhasVisiveis = useMemo(
    () => (filtro ? solicitacoes.filter((s) => s.status === filtro) : solicitacoes),
    [solicitacoes, filtro],
  )

  // Próxima viagem: a solicitação ativa (não cancelada) com a data de ida mais próxima.
  const proxima = useMemo(() => {
    const limite = hoje()
    return (
      solicitacoes
        .filter((s) => s.status !== 'CANCELADA' && s.dataIda && s.dataIda >= limite)
        .sort((a, b) => a.dataIda.localeCompare(b.dataIda))[0] ?? null
    )
  }, [solicitacoes])

  const mudarVista = (nova) => {
    setVista(nova)
    try {
      localStorage.setItem(CHAVE_VISTA, nova)
    } catch {
      // Sem armazenamento disponível: a escolha só vale nesta visita.
    }
  }

  const alternarFiltro = (status) => setFiltro((atual) => (atual === status ? null : status))
  const atualizarAgora = () => atualizarRef.current?.({ manual: true })

  const colunas = criarColunas({ recentes, aoEditar: abrirEditar, aoExcluir: abrirExcluir })

  return (
    <ClienteLayout
      variant="dashboard"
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
      {boasVindas && (
        <p className="area__notice" role="status">
          <span>Cadastro concluído! Sua conta já está pronta.</span>
          <button type="button" className="area__notice-close" onClick={() => setBoasVindas(false)} aria-label="Fechar aviso">
            &times;
          </button>
        </p>
      )}
      {aviso && <SuccessModal title="Solicitação atualizada" message={aviso} onClose={() => setAviso('')} />}
      {confete && <Confete aoTerminar={() => setConfete(false)} />}
      {avisoMudanca && <Aviso mensagem={avisoMudanca} onClose={() => setAvisoMudanca('')} />}

      <HeroCeu nome={nome} totais={totais} carregando={carregando} />

      <section className="area__kpis" aria-label="Resumo das solicitações">
        <AnelKpi
          indice={0}
          tom="total"
          label="Solicitações"
          valor={totais.total}
          total={totais.total}
          cor="#1c6a9c"
          segmentos={[
            { valor: totais.pendentes, cor: '#d98e2b' },
            { valor: totais.emAnalise, cor: '#2a78b0' },
            { valor: totais.confirmadas, cor: '#2f9e7d' },
            { valor: Math.max(0, totais.total - totais.pendentes - totais.emAnalise - totais.confirmadas), cor: '#8a97a6' },
          ]}
          comparativo="enviadas até agora"
          ativo={filtro === null}
          onClick={() => setFiltro(null)}
        />
        <AnelKpi
          indice={1}
          tom="pendente"
          label="Pendentes"
          valor={totais.pendentes}
          total={totais.total}
          cor="#d98e2b"
          comparativo="aguardando nossa equipe"
          ativo={filtro === 'PENDENTE'}
          onClick={() => alternarFiltro('PENDENTE')}
        />
        <AnelKpi
          indice={2}
          tom="analise"
          label="Em análise"
          valor={totais.emAnalise}
          total={totais.total}
          cor="#2a78b0"
          comparativo="sendo cotadas agora"
          ativo={filtro === 'EM_ANALISE'}
          onClick={() => alternarFiltro('EM_ANALISE')}
        />
        <AnelKpi
          indice={3}
          tom="confirmada"
          label="Confirmadas"
          valor={totais.confirmadas}
          total={totais.total}
          cor="#2f9e7d"
          comparativo="reservas fechadas"
          ativo={filtro === 'CONFIRMADA'}
          onClick={() => alternarFiltro('CONFIRMADA')}
        />
      </section>
      <p className="painel__tip">Dica: clique em um cartão para filtrar a lista abaixo. Clique de novo para remover o filtro.</p>

      {proxima ? (
        <BilheteViagem
          solicitacao={proxima}
          periodo={periodoDe(proxima)}
          passageiros={`${proxima.numPassageiros} passageiro${proxima.numPassageiros === 1 ? '' : 's'}`}
        />
      ) : (
        <BilheteVazio primeira={!carregando && totais.total === 0} />
      )}

      <section className="painel__section dash-entra" style={{ '--i': 6 }}>
        <div className="painel__section-head">
          <h2>Minhas solicitações</h2>
          <p>Acompanhe o andamento de cada pedido de cotação e reserva.</p>
        </div>

        <ChartCard
          title="Solicitações de reserva"
          subtitle={`${linhasVisiveis.length} solicitação(ões) na lista`}
          legend={
            <>
              <AlternadorVista valor={vista} aoMudar={mudarVista} />
              <StatusAoVivo
                ultimaAtualizacao={ultimaAtualizacao}
                falha={falhaAtualizacao}
                atualizando={atualizando}
                onAtualizar={atualizarAgora}
              />
            </>
          }
        >
          {filtro && <BarraFiltro rotulo={FILTRO_LABEL[filtro]} onLimpar={() => setFiltro(null)} />}

          {carregando ? (
            <TabelaEsqueleto texto="Carregando suas solicitações..." />
          ) : erro ? (
            <ErroComRetry mensagem={erro} onRetry={atualizarAgora} tentando={atualizando} />
          ) : linhasVisiveis.length === 0 ? (
            filtro ? (
              <EstadoVazio mensagem={`Nenhuma solicitação com a situação “${FILTRO_LABEL[filtro]}” no momento.`}>
                <button type="button" className="btn btn--outline cliente__btn" onClick={() => setFiltro(null)}>
                  Ver todas as solicitações
                </button>
              </EstadoVazio>
            ) : (
              <EstadoVazio mensagem="Você ainda não fez nenhuma solicitação de reserva.">
                <Link to="/reserva" className="btn btn--primary cliente__btn">
                  Fazer minha primeira solicitação
                </Link>
              </EstadoVazio>
            )
          ) : vista === 'cartoes' ? (
            <div className="cartoes">
              {linhasVisiveis.map((solicitacao, indice) => (
                <CartaoSolicitacao
                  key={solicitacao.id}
                  solicitacao={solicitacao}
                  indice={indice}
                  recente={recentes.has(solicitacao.id)}
                  statusLabel={STATUS_LABEL[solicitacao.status] ?? solicitacao.status}
                  dataIda={formatarData(solicitacao.dataIda)}
                  dataVolta={formatarData(solicitacao.dataVolta)}
                  motivoBloqueio={MOTIVO_BLOQUEIO}
                  aoEditar={abrirEditar}
                  aoExcluir={abrirExcluir}
                />
              ))}
            </div>
          ) : (
            <div className="painel__table">
              <DataTable columns={colunas} rows={linhasVisiveis} />
            </div>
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