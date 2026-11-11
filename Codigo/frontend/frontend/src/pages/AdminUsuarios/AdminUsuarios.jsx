import { useEffect, useMemo, useState } from 'react'
import AdminLayout from '../../components/Admin/AdminLayout/AdminLayout'
import Badge from '../../components/Admin/Badge/Badge'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import DataTable from '../../components/Admin/DataTable/DataTable'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { getAdminId } from '../../services/sessao'
import { ativarUsuario, desativarUsuario, listarUsuarios } from '../../services/usuarios'
import { PERFIS, ROTULO_PERFIL, contarAtivos, filtrarUsuarios, iniciais } from '../../utils/usuario'
import UsuarioModal from './UsuarioModal'
import './AdminUsuarios.css'

const TOM_PERFIL = { ADMINISTRADOR: 'em_analise', ATENDENTE: 'neutral' }

function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [aviso, setAviso] = useState('')
  const [busca, setBusca] = useState('')
  const [perfil, setPerfil] = useState('')
  const [modal, setModal] = useState(null)
  const [alternando, setAlternando] = useState(null)
  const [processando, setProcessando] = useState(false)
  const [erroAlternar, setErroAlternar] = useState('')

  const meuId = getAdminId()

  useEffect(() => {
    let ativo = true

    async function carregar() {
      try {
        const lista = await listarUsuarios()
        if (ativo) {
          setUsuarios(lista ?? [])
          setErro('')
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
  }, [recarga])

  const visiveis = useMemo(() => filtrarUsuarios(usuarios, { busca, perfil }), [usuarios, busca, perfil])

  function aoSalvar(mensagem) {
    setAviso(mensagem)
    setModal(null)
    setRecarga((n) => n + 1)
  }

  function aoNaoEncontrar(mensagem) {
    setModal(null)
    setErro(mensagem)
    setRecarga((n) => n + 1)
  }

  function pedirAlternar(usuario) {
    setErroAlternar('')
    setAlternando(usuario)
  }

  async function confirmarAlternar() {
    const usuario = alternando
    setProcessando(true)
    setErroAlternar('')
    try {
      if (usuario.ativo) await desativarUsuario(usuario.id)
      else await ativarUsuario(usuario.id)
      setAlternando(null)
      setAviso(`Usuário "${usuario.nome}" ${usuario.ativo ? 'desativado' : 'ativado'}.`)
      setRecarga((n) => n + 1)
    } catch (erroAlterar) {
      setErroAlternar(erroAlterar.message)
    } finally {
      setProcessando(false)
    }
  }

  const colunas = [
    {
      key: 'nome',
      label: 'Nome',
      render: (row) => (
        <div className="admin-usuarios__celula">
          <span className="admin-usuarios__avatar" aria-hidden="true">
            {iniciais(row.nome)}
          </span>
          <div className="admin-usuarios__nome">
            <strong>
              {row.nome}
              {row.id === meuId && <span className="admin-usuarios__voce">você</span>}
            </strong>
          </div>
        </div>
      ),
    },
    { key: 'email', label: 'E-mail' },
    {
      key: 'tipo',
      label: 'Perfil',
      render: (row) => <Badge tone={TOM_PERFIL[row.tipo] ?? 'neutral'}>{ROTULO_PERFIL[row.tipo] ?? row.tipo}</Badge>,
    },
    {
      key: 'ativo',
      label: 'Situação',
      render: (row) => (
        <Badge tone={row.ativo ? 'confirmada' : 'cancelada'}>{row.ativo ? 'Ativo' : 'Desativado'}</Badge>
      ),
    },
    {
      key: 'acoes',
      label: 'Ações',
      align: 'right',
      render: (row) => (
        <div className="admin-usuarios__row-actions">
          <button type="button" className="admin-usuarios__action" onClick={() => setModal({ usuario: row })}>
            Editar
          </button>
          {row.id !== meuId && (
            <button
              type="button"
              className={`admin-usuarios__action${row.ativo ? ' admin-usuarios__action--danger' : ''}`}
              onClick={() => pedirAlternar(row)}
            >
              {row.ativo ? 'Desativar' : 'Ativar'}
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AdminLayout
      eyebrow="Painel administrativo · Acesso"
      title="Usuários e permissões"
      subtitle="Controle quem acessa o painel e o que cada perfil pode fazer."
      actions={
        <button type="button" className="btn btn--primary" onClick={() => setModal({ usuario: null })}>
          Novo usuário
        </button>
      }
    >
      {erro && (
        <p className="admin-usuarios__error" role="alert">
          Não foi possível carregar os usuários: {erro}
        </p>
      )}
      {aviso && <SuccessModal title="Usuários" message={aviso} onClose={() => setAviso('')} />}

      <div className="admin-usuarios__layout">
        <ChartCard
          title="Usuários internos"
          subtitle={`${usuarios.length} usuário(s), ${contarAtivos(usuarios)} ativo(s)`}
        >
          <div className="admin-usuarios__filtros">
            <input
              type="search"
              className="admin-usuarios__busca"
              placeholder="Buscar por nome ou e-mail"
              aria-label="Buscar usuário por nome ou e-mail"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
            <select
              className="admin-usuarios__perfil"
              aria-label="Filtrar por perfil"
              value={perfil}
              onChange={(event) => setPerfil(event.target.value)}
            >
              <option value="">Todos os perfis</option>
              {PERFIS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <DataTable
            columns={colunas}
            rows={visiveis}
            emptyMessage={
              carregando
                ? 'Carregando...'
                : usuarios.length === 0
                  ? 'Nenhum usuário cadastrado ainda.'
                  : 'Nenhum usuário encontrado com esses filtros.'
            }
          />
        </ChartCard>

        <ChartCard title="Permissões" subtitle="O que cada perfil pode fazer">
          <ul className="admin-usuarios__perfis">
            {PERFIS.map((item) => (
              <li key={item.value}>
                <strong>{item.label}</strong>
                <span>{item.descricao}</span>
              </li>
            ))}
          </ul>
        </ChartCard>
      </div>

      {modal && (
        <UsuarioModal
          key={modal.usuario?.id ?? 'novo'}
          usuario={modal.usuario}
          onFechar={() => setModal(null)}
          onSalvo={aoSalvar}
          onNaoEncontrado={aoNaoEncontrar}
        />
      )}

      {alternando && (
        <ConfirmModal
          title={alternando.ativo ? 'Desativar usuário' : 'Ativar usuário'}
          confirmLabel={alternando.ativo ? 'Desativar usuário' : 'Ativar usuário'}
          loadingLabel="Salvando..."
          danger={alternando.ativo}
          loading={processando}
          error={erroAlternar}
          onConfirm={confirmarAlternar}
          onCancel={() => setAlternando(null)}
          message={
            alternando.ativo ? (
              <>
                Deseja desativar <strong>{alternando.nome}</strong>? O acesso atual será encerrado e a pessoa não conseguirá
                entrar de novo até ser reativada.
              </>
            ) : (
              <>
                Deseja ativar <strong>{alternando.nome}</strong>? A pessoa volta a poder entrar no painel.
              </>
            )
          }
        />
      )}
    </AdminLayout>
  )
}

export default AdminUsuarios
