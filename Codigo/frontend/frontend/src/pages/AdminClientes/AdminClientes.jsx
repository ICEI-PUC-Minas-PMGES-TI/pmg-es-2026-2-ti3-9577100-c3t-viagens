import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import DataTable from '../../components/Admin/DataTable/DataTable'
import Badge from '../../components/Admin/Badge/Badge'
import Modal from '../../components/Admin/Modal/Modal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { listarClientes, excluirCliente } from '../../services/clientes'
import NovoClienteModal from './NovoClienteModal'
import { listarViagensDoCliente } from '../../services/viagens'
import { listarSolicitacoesDoCliente } from '../../services/reservas'
import { formatCurrencyCents, formatDateTime } from '../../utils/format'
import './AdminClientes.css'

const STATUS_LABEL = {
  PENDENTE: 'Pendente',
  EM_ANALISE: 'Em análise',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
}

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

/** Formata uma data ISO ("YYYY-MM-DD") como "dd/mm/aaaa". */
function formatarData(iso) {
  if (!iso) return '—'
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

/** Iniciais do cliente para o avatar da ficha: primeira letra do primeiro e do último nome. */
function iniciais(nome) {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  const primeira = partes[0].charAt(0)
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : ''
  return (primeira + ultima).toUpperCase()
}

function formatarPeriodo(viagem) {
  return viagem.dataVolta ? `${formatarData(viagem.dataIda)} a ${formatarData(viagem.dataVolta)}` : `Ida em ${formatarData(viagem.dataIda)}`
}

/** Soma o valor das viagens do cliente, sem contar as canceladas. */
function totalEmViagens(viagens) {
  return viagens.filter((viagem) => viagem.status !== 'CANCELADA').reduce((soma, viagem) => soma + Number(viagem.valor ?? 0), 0)
}

/** Conteúdo da "Ficha do cliente": banner, resumo, contatos, preferências e histórico em abas. */
function FichaCliente({ cliente, historico, aba, onAba }) {
  const { carregando, erro, viagens, solicitacoes } = historico
  const pronto = !carregando && !erro
  const valorTotal = totalEmViagens(viagens)
  const desde = cliente.dataCadastro ? formatarData(cliente.dataCadastro.slice(0, 10)) : null

  const resumo = [
    {
      rotulo: 'Viagens',
      valor: pronto ? viagens.length : '—',
      icone: <path d="M21 4L3 11l7 2.5L12.5 21 21 4zM10 13.5L21 4" />,
    },
    {
      rotulo: 'Solicitações',
      valor: pronto ? solicitacoes.length : '—',
      icone: <path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" />,
    },
    {
      rotulo: 'Total em viagens',
      valor: pronto ? formatCurrencyCents(valorTotal) : '—',
      icone: (
        <>
          <rect x="3" y="6" width="18" height="13" rx="3" />
          <path d="M3 10.5h18M16 14.5h2" />
        </>
      ),
    },
  ]

  const contatos = [
    {
      rotulo: 'E-mail',
      valor: cliente.email,
      href: `mailto:${cliente.email}`,
      icone: (
        <>
          <rect x="3" y="5.5" width="18" height="13" rx="3" />
          <path d="M3.5 8l8.5 6 8.5-6" />
        </>
      ),
    },
    {
      rotulo: 'Telefone',
      valor: cliente.telefone,
      href: cliente.telefone ? `tel:${cliente.telefone.replace(/[^\d+]/g, '')}` : null,
      icone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />,
    },
    {
      rotulo: 'CPF',
      valor: cliente.documentoMascarado,
      icone: <path d="M12 3.5l7 2.6v5.6c0 4.2-2.8 7.2-7 8.8-4.2-1.6-7-4.6-7-8.8V6.1l7-2.6zM9 12l2.2 2.2L15.5 10" />,
    },
    {
      rotulo: 'Cadastrado em',
      valor: cliente.dataCadastro ? formatDateTime(cliente.dataCadastro) : null,
      icone: (
        <>
          <rect x="3.5" y="5" width="17" height="15" rx="3" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </>
      ),
    },
  ]

  const abas = [
    { key: 'viagens', label: `Viagens${pronto ? ` (${viagens.length})` : ''}` },
    { key: 'solicitacoes', label: `Solicitações${pronto ? ` (${solicitacoes.length})` : ''}` },
  ]

  return (
    <div className="admin-clientes__ficha">
      <section className="admin-clientes__ficha-hero">
        <span className="admin-clientes__ficha-avatar" aria-hidden="true">
          {iniciais(cliente.nome)}
        </span>
        <div className="admin-clientes__ficha-id">
          <h4>{cliente.nome}</h4>
          {desde && <span>Cliente desde {desde}</span>}
        </div>
      </section>

      <section className="admin-clientes__ficha-resumo" aria-label="Resumo do cliente">
        {resumo.map((item) => (
          <div key={item.rotulo} className="admin-clientes__ficha-stat">
            <span className="admin-clientes__ficha-stat-icone" aria-hidden="true">
              <Icone tamanho={16}>{item.icone}</Icone>
            </span>
            <strong className={carregando ? 'is-carregando' : undefined}>{carregando ? '\u00A0' : item.valor}</strong>
            <span>{item.rotulo}</span>
          </div>
        ))}
      </section>

      <dl className="admin-clientes__ficha-contatos">
        {contatos.map((item) => (
          <div key={item.rotulo} className="admin-clientes__ficha-contato">
            <span className="admin-clientes__avatar" aria-hidden="true">
              <Icone tamanho={16}>{item.icone}</Icone>
            </span>
            <div>
              <dt>{item.rotulo}</dt>
              <dd>
                {item.valor ? (
                  item.href ? (
                    <a href={item.href}>{item.valor}</a>
                  ) : (
                    item.valor
                  )
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <section className="admin-clientes__ficha-prefs">
        <span className="admin-clientes__ficha-rotulo">Preferências de viagem</span>
        {cliente.preferencias ? (
          <p>{cliente.preferencias}</p>
        ) : (
          <p className="admin-clientes__historico-vazio">Nenhuma preferência informada.</p>
        )}
      </section>

      <section className="admin-clientes__ficha-historico">
        <div className="admin-clientes__ficha-historico-head">
          <h5>Histórico</h5>
          <div className="admin-toggle admin-toggle--sm" role="group" aria-label="Escolher o histórico">
            {abas.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item.key === aba ? 'is-active' : ''}
                aria-pressed={item.key === aba}
                onClick={() => onAba(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {carregando && (
          <ul className="admin-clientes__ficha-lista" aria-busy="true" aria-label="Carregando histórico">
            {[0, 1, 2].map((posicao) => (
              <li key={posicao} className="admin-clientes__ficha-item is-esqueleto" />
            ))}
          </ul>
        )}

        {erro && (
          <p className="admin-modal__error admin-modal__error--form" role="alert">
            Não foi possível carregar o histórico: {erro}
          </p>
        )}

        {pronto && aba === 'viagens' &&
          (viagens.length === 0 ? (
            <p className="admin-clientes__ficha-vazio">Nenhuma viagem registrada ainda.</p>
          ) : (
            <ul className="admin-clientes__ficha-lista">
              {viagens.map((viagem) => {
                const cancelada = viagem.status === 'CANCELADA'
                return (
                  <li key={viagem.id} className={`admin-clientes__ficha-item${cancelada ? ' is-cancelada' : ''}`}>
                    <span className="admin-clientes__ficha-item-icone admin-clientes__ficha-item-icone--verde" aria-hidden="true">
                      <Icone tamanho={16}>
                        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
                        <circle cx="12" cy="9.5" r="2.5" />
                      </Icone>
                    </span>
                    <div className="admin-clientes__ficha-item-texto">
                      <strong>
                        {viagem.destino}
                        {cancelada && <Badge tone="cancelada">Cancelada</Badge>}
                      </strong>
                      <span>
                        {formatarPeriodo(viagem)}
                        {viagem.companhia ? ` · ${viagem.companhia}` : ''}
                      </span>
                    </div>
                    <span className="admin-clientes__ficha-item-valor">{formatCurrencyCents(viagem.valor)}</span>
                  </li>
                )
              })}
            </ul>
          ))}

        {pronto && aba === 'solicitacoes' &&
          (solicitacoes.length === 0 ? (
            <p className="admin-clientes__ficha-vazio">Nenhuma solicitação registrada ainda.</p>
          ) : (
            <ul className="admin-clientes__ficha-lista">
              {solicitacoes.map((solicitacao) => (
                <li key={solicitacao.id} className="admin-clientes__ficha-item">
                  <span className="admin-clientes__ficha-item-icone" aria-hidden="true">
                    <Icone tamanho={16}>
                      <path d="M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6" />
                    </Icone>
                  </span>
                  <div className="admin-clientes__ficha-item-texto">
                    <strong>{solicitacao.destino}</strong>
                    <span>
                      Nº {solicitacao.id} · Ida em {formatarData(solicitacao.dataIda)}
                    </span>
                  </div>
                  <Badge tone={solicitacao.status.toLowerCase()}>{STATUS_LABEL[solicitacao.status] ?? solicitacao.status}</Badge>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </div>
  )
}

/**
 * Lista de Clientes do painel Admin.
 *
 * Consome as rotas REST já existentes (ver src/services/clientes.js e
 * ClienteController no backend):
 *  - GET    /api/clientes      -> carregar a lista
 *  - DELETE /api/clientes/{id} -> excluir
 *
 * Regra de negócio: o Admin NÃO edita os dados do cliente — a edição é feita
 * pelo próprio cliente na tela "Meu perfil" (ver src/pages/Perfil/Perfil.jsx,
 * que usa PUT /api/clientes/{id}). Aqui o Admin só visualiza e gerencia
 * (excluir), conforme as ações que a API expõe para esse papel.
 *
 * "Ver" abre a ficha do cliente (UC02): os dados vêm da própria listagem (que já
 * traz o ClienteResponseDTO inteiro) e o histórico é carregado ao abrir, em
 * GET /api/viagens?clienteId= e GET /api/solicitacoes-reserva?clienteId=.
 * A ficha também oferece "Nova viagem", que abre /admin/reservas/nova com o
 * cliente já selecionado. Ela mostra um banner com o cliente, cartões de resumo (viagens,
 * solicitações e total em viagens, sem contar as canceladas), os dados de contato, as
 * preferências e o histórico em abas (Viagens / Solicitações).
 */
function AdminClientes() {
  const navigate = useNavigate()
  const [clientes, setClientes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')

  const [clienteVisualizando, setClienteVisualizando] = useState(null)
  const clienteAbertoRef = useRef(null)
  const [historico, setHistorico] = useState({ carregando: false, erro: '', viagens: [], solicitacoes: [] })
  const [abaFicha, setAbaFicha] = useState('viagens')
  const [clienteExcluindo, setClienteExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [erroExcluir, setErroExcluir] = useState('')
  const [novoAberto, setNovoAberto] = useState(false)
  const [avisoCadastro, setAvisoCadastro] = useState('')

  async function carregarClientes() {
    setCarregando(true)
    try {
      const dados = await listarClientes()
      setClientes(dados ?? [])
      setErro('')
    } catch (erroCarregar) {
      setErro(erroCarregar.message)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarClientes()
  }, [])

  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return clientes
    return clientes.filter(
      (cliente) =>
        cliente.nome?.toLowerCase().includes(termo) ||
        cliente.email?.toLowerCase().includes(termo) ||
        cliente.telefone?.toLowerCase().includes(termo),
    )
  }, [clientes, busca])

  async function abrirVisualizar(cliente) {
    clienteAbertoRef.current = cliente.id
    setClienteVisualizando(cliente)
    setAbaFicha('viagens')
    setHistorico({ carregando: true, erro: '', viagens: [], solicitacoes: [] })
    try {
      const [viagens, solicitacoes] = await Promise.all([
        listarViagensDoCliente(cliente.id),
        listarSolicitacoesDoCliente(cliente.id),
      ])
      // Ignora a resposta se outra ficha foi aberta (ou esta fechada) enquanto carregava.
      if (clienteAbertoRef.current !== cliente.id) return
      setHistorico({ carregando: false, erro: '', viagens: viagens ?? [], solicitacoes: solicitacoes ?? [] })
    } catch (erroHistorico) {
      if (clienteAbertoRef.current !== cliente.id) return
      setHistorico({ carregando: false, erro: erroHistorico.message, viagens: [], solicitacoes: [] })
    }
  }

  function fecharFicha() {
    clienteAbertoRef.current = null
    setClienteVisualizando(null)
  }

  function abrirNovo() {
    setNovoAberto(true)
  }

  function fecharNovo() {
    setNovoAberto(false)
  }

  function aoCadastrar(criado) {
    setClientes((atual) => [criado, ...atual])
    setNovoAberto(false)
    setAvisoCadastro(
      criado.documentoMascarado
        ? `${criado.nome} foi cadastrado. Para entrar na área do cliente, ele define a senha em "Esqueci minha senha" na tela de login, com o e-mail e o CPF.`
        : `${criado.nome} foi cadastrado sem CPF. Sem o CPF ele não consegue definir a própria senha sozinho: fale com a equipe para completar o cadastro.`,
    )
  }

  function novaViagem(cliente) {
    navigate(`/admin/reservas/nova?clienteId=${cliente.id}`)
  }

  function abrirExcluir(cliente) {
    setClienteExcluindo(cliente)
    setErroExcluir('')
  }

  function fecharExcluir() {
    if (excluindo) return
    setClienteExcluindo(null)
  }

  async function confirmarExclusao() {
    setExcluindo(true)
    setErroExcluir('')
    try {
      await excluirCliente(clienteExcluindo.id)
      setClientes((atual) => atual.filter((c) => c.id !== clienteExcluindo.id))
      setClienteExcluindo(null)
    } catch (erroExcluirCliente) {
      setErroExcluir(erroExcluirCliente.message)
    } finally {
      setExcluindo(false)
    }
  }

  const COLUNAS = [
    {
      key: 'nome',
      label: 'Nome',
      render: (row) => (
        <div className="admin-clientes__nome">
          <span className="admin-clientes__avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
            </svg>
          </span>
          <strong>{row.nome}</strong>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'E-mail',
      render: (row) => (
        <span className="admin-clientes__info">
          <Icone>
            <rect x="3" y="5.5" width="18" height="13" rx="3" />
            <path d="M3.5 8l8.5 6 8.5-6" />
          </Icone>
          {row.email}
        </span>
      ),
    },
    {
      key: 'telefone',
      label: 'Telefone',
      render: (row) =>
        row.telefone ? (
          <span className="admin-clientes__info">
            <Icone>
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
            </Icone>
            {row.telefone}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'dataCadastro',
      label: 'Cadastrado em',
      render: (row) => (
        <span className="admin-clientes__info">
          <Icone>
            <rect x="3.5" y="5" width="17" height="15" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </Icone>
          {formatDateTime(row.dataCadastro)}
        </span>
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-clientes__row-actions">
          <button type="button" className="admin-clientes__action" onClick={() => abrirVisualizar(row)}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Ver
          </button>
          <button
            type="button"
            className="admin-clientes__action admin-clientes__action--danger"
            onClick={() => abrirExcluir(row)}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
            </svg>
            Excluir
          </button>
        </div>
      ),
    },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo"
      title="Clientes"
      subtitle="Cadastre, visualize e gerencie os clientes da C3T Viagens. A edição dos dados é feita pelo próprio cliente, em seu perfil."
      actions={
        <>
          <button type="button" className="btn btn--primary admin-clientes__btn-icone" onClick={abrirNovo}>
            <Icone tamanho={16}>
              <circle cx="10" cy="8" r="3.5" />
              <path d="M3.5 20c0-3.6 2.9-6 6.5-6M18 13v6M15 16h6" />
            </Icone>
            Novo cliente
          </button>
          <div className="admin-clientes__search">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M20 20l-4.6-4.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Buscar por nome, e-mail ou telefone"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              aria-label="Buscar cliente"
            />
          </div>
        </>
      }
    >
      {erro && <p className="admin-dashboard__error">Não foi possível carregar os clientes: {erro}</p>}

      {avisoCadastro && <SuccessModal title="Cliente cadastrado" message={avisoCadastro} onClose={() => setAvisoCadastro('')} />}

      <ChartCard
        title="Clientes cadastrados"
        subtitle={`${clientesFiltrados.length} de ${clientes.length} cliente(s)${busca ? ' (filtrado)' : ''}`}
      >
        <DataTable
          columns={COLUNAS}
          rows={clientesFiltrados}
          emptyMessage={
            carregando ? (
              'Carregando...'
            ) : busca ? (
              <>
                Nenhum cliente encontrado para essa busca.{' '}
                <button type="button" className="admin-clientes__action" onClick={abrirNovo}>
                  <Icone>
                    <path d="M12 5v14M5 12h14" />
                  </Icone>
                  Cadastrar novo cliente
                </button>
              </>
            ) : (
              'Nenhum cliente cadastrado ainda.'
            )
          }
        />
      </ChartCard>

      {novoAberto && <NovoClienteModal onFechar={fecharNovo} onCadastrado={aoCadastrar} />}

      {clienteVisualizando && (
        <Modal
          title="Ficha do cliente"
          wide
          onClose={fecharFicha}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharFicha}>
                Fechar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-clientes__btn-icone"
                onClick={() => novaViagem(clienteVisualizando)}
              >
                <Icone tamanho={16}>
                  <path d="M21 4L3 11l7 2.5L12.5 21 21 4zM10 13.5L21 4" />
                </Icone>
                Nova viagem
              </button>
            </>
          }
        >
          <FichaCliente
            cliente={clienteVisualizando}
            historico={historico}
            aba={abaFicha}
            onAba={setAbaFicha}
          />
        </Modal>
      )}

      {clienteExcluindo && (
        <Modal
          title="Excluir cliente"
          onClose={fecharExcluir}
          footer={
            <>
              <button type="button" className="btn btn--outline" onClick={fecharExcluir} disabled={excluindo}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary admin-clientes__btn-danger"
                onClick={confirmarExclusao}
                disabled={excluindo}
              >
                {excluindo ? 'Excluindo...' : 'Excluir cliente'}
              </button>
            </>
          }
        >
          <p className="admin-modal__warning">
            Tem certeza de que deseja excluir <strong>{clienteExcluindo.nome}</strong> ({clienteExcluindo.email})? Essa ação não pode
            ser desfeita.
          </p>
          {erroExcluir && (
            <p className="admin-modal__error admin-modal__error--form" style={{ marginTop: 12 }}>
              {erroExcluir}
            </p>
          )}
        </Modal>
      )}
    </AdminLayout>
  )
}

export default AdminClientes