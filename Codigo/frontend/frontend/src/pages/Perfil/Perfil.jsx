import { useEffect, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ChartCard from '../../components/Admin/ChartCard/ChartCard'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import { buscarClientePorId, atualizarCliente } from '../../services/clientes'
import { getClienteId, getClienteNome, iniciarSessao } from '../../services/sessao'
import { apenasDigitos, cpfValido, formatDateTime } from '../../utils/format'
import './Perfil.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function formInicialDe(cliente) {
  return {
    nome: cliente?.nome ?? '',
    email: cliente?.email ?? '',
    telefone: cliente?.telefone ?? '',
    documento: '',
    preferencias: cliente?.preferencias ?? '',
    senha: '',
    confirmarSenha: '',
  }
}

/** Mesma regra usada no cadastro (Cadastro.jsx): nome e e-mail obrigatórios; senha só é validada se o cliente decidir trocá-la. */
function validar(form) {
  const erros = {}

  if (!form.nome.trim()) {
    erros.nome = 'Informe o nome completo.'
  } else if (form.nome.trim().length > 150) {
    erros.nome = 'O nome deve ter no máximo 150 caracteres.'
  }

  if (!form.email.trim()) {
    erros.email = 'Informe o e-mail.'
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    erros.email = 'Informe um e-mail válido.'
  }

  if (form.documento.trim() && !cpfValido(form.documento)) {
    erros.documento = 'Informe um CPF válido.'
  }

  if (form.preferencias.trim().length > 500) {
    erros.preferencias = 'As preferências devem ter no máximo 500 caracteres.'
  }

  if (form.senha || form.confirmarSenha) {
    if (form.senha.length < 6) {
      erros.senha = 'A senha deve ter no mínimo 6 caracteres.'
    }
    if (form.confirmarSenha !== form.senha) {
      erros.confirmarSenha = 'As senhas não coincidem.'
    }
  }

  return erros
}

/**
 * Tela "Meu perfil": o cliente autenticado visualiza os próprios dados e pode
 * editá-los (nome, e-mail, telefone e, opcionalmente, a senha).
 *
 * Regra de negócio: apenas o próprio cliente edita seus dados — o Admin só
 * visualiza e gerencia (ver ClientesAdmin), nunca edita em nome do cliente.
 * Reaproveita GET/PUT /api/clientes/{id} (ver src/services/clientes.js e
 * ClienteController/ClienteService no backend), os mesmos usados no cadastro
 * e agora também na Lista de Clientes do Admin.
 */
function Perfil() {
  const clienteId = getClienteId()

  const [cliente, setCliente] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  const [modoEdicao, setModoEdicao] = useState(false)
  const [form, setForm] = useState(formInicialDe(null))
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)
  const [erroSalvar, setErroSalvar] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [confirmandoSalvar, setConfirmandoSalvar] = useState(false)

  useEffect(() => {
    if (!clienteId) {
      setCarregando(false)
      return
    }

    let ativo = true

    async function carregar() {
      try {
        const dados = await buscarClientePorId(clienteId)
        if (ativo) {
          setCliente(dados)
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
  }, [clienteId])

  function iniciarEdicao() {
    setForm(formInicialDe(cliente))
    setErros({})
    setErroSalvar('')
    setSucesso('')
    setModoEdicao(true)
  }

  function cancelarEdicao() {
    if (salvando) return
    setModoEdicao(false)
  }

  function alterarCampo(campo) {
    return (event) => {
      const { value } = event.target
      setForm((atual) => ({ ...atual, [campo]: value }))
      setErros((atual) => ({ ...atual, [campo]: undefined }))
    }
  }

  async function salvar(event) {
    event.preventDefault()
    setErroSalvar('')

    const errosEncontrados = validar(form)
    if (Object.keys(errosEncontrados).length > 0) {
      setErros(errosEncontrados)
      return
    }

    // Os dados são válidos: pede a confirmação antes de gravar.
    setConfirmandoSalvar(true)
  }

  async function confirmarSalvar() {
    setConfirmandoSalvar(false)
    setErroSalvar('')
    setSalvando(true)
    try {
      const clienteAtualizado = await atualizarCliente(clienteId, {
        nome: form.nome.trim(),
        email: form.email.trim(),
        telefone: form.telefone.trim() || null,
        // O PUT regrava estes campos: sempre enviar o valor atual, senão o backend os limpa.
        documento: apenasDigitos(form.documento) || null,
        preferencias: form.preferencias.trim() || null,
        senha: form.senha || null,
      })

      setCliente(clienteAtualizado)
      // Mantém o header e a saudação da área do cliente em sincronia com o novo nome.
      iniciarSessao({ clienteId, nome: clienteAtualizado.nome })
      setModoEdicao(false)
      setSucesso('Seus dados foram atualizados com sucesso.')
    } catch (erroSalvarCliente) {
      if (erroSalvarCliente.campo) {
        setErros({ [erroSalvarCliente.campo]: erroSalvarCliente.message })
      } else {
        setErroSalvar(erroSalvarCliente.message)
      }
    } finally {
      setSalvando(false)
    }
  }

  return (
    <ClienteLayout
      nome={getClienteNome()}
      activeKey="perfil"
      eyebrow="Área do cliente"
      title="Meu perfil"
      subtitle="Visualize e edite seus dados de cadastro."
    >
      {sucesso && !modoEdicao && <SuccessModal title="Dados atualizados" message={sucesso} onClose={() => setSucesso('')} />}
      {erro && <p className="area__error">Não foi possível carregar seus dados: {erro}</p>}

      <ChartCard
        title="Meus dados"
        subtitle={modoEdicao ? 'Altere os campos desejados e salve para confirmar.' : 'Dados usados no seu cadastro e login.'}
      >
        {carregando ? (
          <p className="admin-dashboard__empty">Carregando...</p>
        ) : !cliente ? (
          !erro && <p className="admin-dashboard__empty">Não foi possível encontrar seus dados.</p>
        ) : modoEdicao ? (
          <form className="perfil__form" onSubmit={salvar} noValidate>
            <div className="perfil__field">
              <label htmlFor="perfil-nome">Nome completo</label>
              <input
                id="perfil-nome"
                type="text"
                maxLength={150}
                value={form.nome}
                onChange={alterarCampo('nome')}
                aria-invalid={Boolean(erros.nome)}
                aria-describedby={erros.nome ? 'perfil-erro-nome' : undefined}
              />
              {erros.nome && (
                <span className="perfil__error" id="perfil-erro-nome">
                  {erros.nome}
                </span>
              )}
            </div>

            <div className="perfil__row">
              <div className="perfil__field">
                <label htmlFor="perfil-email">E-mail</label>
                <input
                  id="perfil-email"
                  type="email"
                  maxLength={150}
                  value={form.email}
                  onChange={alterarCampo('email')}
                  aria-invalid={Boolean(erros.email)}
                  aria-describedby={erros.email ? 'perfil-erro-email' : undefined}
                />
                {erros.email && (
                  <span className="perfil__error" id="perfil-erro-email">
                    {erros.email}
                  </span>
                )}
              </div>

              <div className="perfil__field">
                <label htmlFor="perfil-telefone">
                  Telefone <span className="perfil__optional">(opcional)</span>
                </label>
                <input id="perfil-telefone" type="tel" maxLength={20} value={form.telefone} onChange={alterarCampo('telefone')} />
              </div>
            </div>

            <div className="perfil__row">
              <div className="perfil__field">
                <label htmlFor="perfil-documento">
                  CPF{' '}
                  <span className="perfil__optional">
                    {cliente?.documentoMascarado ? '(preencha só para alterar)' : '(opcional)'}
                  </span>
                </label>
                <input
                  id="perfil-documento"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={form.documento}
                  placeholder={cliente?.documentoMascarado ?? ''}
                  onChange={alterarCampo('documento')}
                  aria-invalid={Boolean(erros.documento)}
                  aria-describedby={erros.documento ? 'perfil-erro-documento' : undefined}
                />
                {erros.documento && (
                  <span className="perfil__error" id="perfil-erro-documento">
                    {erros.documento}
                  </span>
                )}
              </div>

              <div className="perfil__field">
                <label htmlFor="perfil-preferencias">
                  Preferências de viagem <span className="perfil__optional">(opcional)</span>
                </label>
                <input
                  id="perfil-preferencias"
                  type="text"
                  maxLength={500}
                  value={form.preferencias}
                  onChange={alterarCampo('preferencias')}
                  aria-invalid={Boolean(erros.preferencias)}
                  aria-describedby={erros.preferencias ? 'perfil-erro-preferencias' : undefined}
                />
                {erros.preferencias && (
                  <span className="perfil__error" id="perfil-erro-preferencias">
                    {erros.preferencias}
                  </span>
                )}
              </div>
            </div>

            <div className="perfil__row">
              <div className="perfil__field">
                <label htmlFor="perfil-senha">
                  Nova senha <span className="perfil__optional">(opcional)</span>
                </label>
                <input
                  id="perfil-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Deixe em branco para manter a atual"
                  value={form.senha}
                  onChange={alterarCampo('senha')}
                  aria-invalid={Boolean(erros.senha)}
                  aria-describedby={erros.senha ? 'perfil-erro-senha' : undefined}
                />
                {erros.senha && (
                  <span className="perfil__error" id="perfil-erro-senha">
                    {erros.senha}
                  </span>
                )}
              </div>

              <div className="perfil__field">
                <label htmlFor="perfil-confirmar-senha">Confirmar nova senha</label>
                <input
                  id="perfil-confirmar-senha"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repita a nova senha"
                  value={form.confirmarSenha}
                  onChange={alterarCampo('confirmarSenha')}
                  aria-invalid={Boolean(erros.confirmarSenha)}
                  aria-describedby={erros.confirmarSenha ? 'perfil-erro-confirmar-senha' : undefined}
                />
                {erros.confirmarSenha && (
                  <span className="perfil__error" id="perfil-erro-confirmar-senha">
                    {erros.confirmarSenha}
                  </span>
                )}
              </div>
            </div>

            {erroSalvar && (
              <p className="perfil__error perfil__error--form" role="alert">
                {erroSalvar}
              </p>
            )}

            <div className="perfil__actions">
              <button type="button" className="btn btn--outline cliente__btn" onClick={cancelarEdicao} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" className="btn btn--primary cliente__btn" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </form>
        ) : (
          <div className="perfil__details">
            <div className="perfil__detail-row">
              <span>Nome</span>
              <strong>{cliente.nome}</strong>
            </div>
            <div className="perfil__detail-row">
              <span>E-mail</span>
              <strong>{cliente.email}</strong>
            </div>
            <div className="perfil__detail-row">
              <span>Telefone</span>
              <strong>{cliente.telefone || '—'}</strong>
            </div>
            <div className="perfil__detail-row">
              <span>CPF</span>
              <strong>{cliente.documentoMascarado || '—'}</strong>
            </div>
            <div className="perfil__detail-row">
              <span>Preferências de viagem</span>
              <strong>{cliente.preferencias || '—'}</strong>
            </div>
            <div className="perfil__detail-row">
              <span>Cliente desde</span>
              <strong>{formatDateTime(cliente.dataCadastro)}</strong>
            </div>

            <div className="perfil__actions">
              <button type="button" className="btn btn--primary cliente__btn" onClick={iniciarEdicao}>
                Editar dados
              </button>
            </div>
          </div>
        )}
      </ChartCard>

      {confirmandoSalvar && (
        <ConfirmModal
          title="Salvar alterações"
          confirmLabel="Salvar alterações"
          onConfirm={confirmarSalvar}
          onCancel={() => setConfirmandoSalvar(false)}
          message={
            <>
              Deseja salvar as alterações dos seus dados?
              {form.senha ? ' Sua senha também será alterada.' : ''}
            </>
          }
        />
      )}
    </ClienteLayout>
  )
}

export default Perfil