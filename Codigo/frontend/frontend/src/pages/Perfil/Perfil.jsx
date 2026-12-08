import { useEffect, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
import ConfirmModal from '../../components/Admin/ConfirmModal/ConfirmModal'
import SuccessModal from '../../components/Admin/SuccessModal/SuccessModal'
import Carimbos from '../../components/Cliente/Perfil/Carimbos'
import Conquistas from '../../components/Cliente/Perfil/Conquistas'
import DnaViagem from '../../components/Cliente/Perfil/DnaViagem'
import Icone from '../../components/Cliente/Perfil/IconePerfil'
import { Estatisticas, Passaporte, ProximoEmbarque } from '../../components/Cliente/Perfil/Passaporte'
import { buscarClientePorId, atualizarCliente } from '../../services/clientes'
import { getClienteId, getClienteNome, iniciarSessao } from '../../services/sessao'
import { listarViagensDoCliente } from '../../services/viagens'
import { apenasDigitos, cpfValido, formatDateTime } from '../../utils/format'
import {
  carimbosDe,
  completudeDe,
  conquistasDe,
  estatisticasDe,
  forcaSenha,
  iniciaisDe,
  listaEmPreferencias,
  nivelDe,
  preferenciasEmLista,
} from '../../utils/perfilViajante'
import { hoje } from '../../utils/viagem'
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

/* ---------- Apresentação (a lógica pura fica em utils/perfilViajante.js) ---------- */

/** Cartão de informação com ícone; quando vazio, convida a preencher. */
function InfoCard({ indice, icone, rotulo, valor, vazio, aoAdicionar }) {
  return (
    <div className={`perfil-info${vazio ? ' is-vazio' : ''}`} style={{ '--i': indice }}>
      <span className="perfil-info__icone">
        <Icone nome={icone} />
      </span>
      <div className="perfil-info__texto">
        <span>{rotulo}</span>
        {vazio ? (
          <button type="button" className="perfil-info__add" onClick={aoAdicionar}>
            <Icone nome="plus" tamanho={14} /> Adicionar
          </button>
        ) : (
          <strong>{valor}</strong>
        )}
      </div>
    </div>
  )
}

/** Esqueleto com brilho exibido enquanto os dados carregam. */
function Esqueleto() {
  return (
    <div className="perfil" aria-busy="true" aria-label="Carregando seus dados">
      <div className="perfil-skel perfil-skel--hero" />
      <div className="perfil-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="perfil-skel perfil-skel--card" />
        ))}
      </div>
    </div>
  )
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
  const [verSenha, setVerSenha] = useState(false)

  // Viagens do cliente (alimentam estatísticas, carimbos e conquistas). Se falhar, o perfil continua funcionando.
  const [viagens, setViagens] = useState([])
  const [carregandoViagens, setCarregandoViagens] = useState(true)

  // Edição rápida das preferências direto na visualização (sem abrir o formulário completo).
  const [prefsRascunho, setPrefsRascunho] = useState(null)
  const [salvandoPrefs, setSalvandoPrefs] = useState(false)
  const [erroPrefs, setErroPrefs] = useState('')
  const [prefsSalvas, setPrefsSalvas] = useState(false)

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

    async function carregarViagens() {
      try {
        const lista = await listarViagensDoCliente(clienteId)
        if (ativo) setViagens(Array.isArray(lista) ? lista : [])
      } catch {
        if (ativo) setViagens([])
      } finally {
        if (ativo) setCarregandoViagens(false)
      }
    }

    carregar()
    carregarViagens()
    return () => {
      ativo = false
    }
  }, [clienteId])

  function iniciarEdicao() {
    setForm(formInicialDe(cliente))
    setErros({})
    setErroSalvar('')
    setSucesso('')
    setVerSenha(false)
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

  async function salvarPreferencias() {
    setErroPrefs('')
    setSalvandoPrefs(true)
    try {
      const atualizado = await atualizarCliente(clienteId, {
        nome: cliente.nome,
        email: cliente.email,
        telefone: cliente.telefone || null,
        // Campos que o PUT regrava: null mantém o CPF e a senha atuais.
        documento: null,
        preferencias: listaEmPreferencias(prefsRascunho) || null,
        senha: null,
      })
      setCliente(atualizado)
      setPrefsRascunho(null)
      setPrefsSalvas(true)
      setTimeout(() => setPrefsSalvas(false), 3500)
    } catch (erroSalvarPrefs) {
      setErroPrefs(erroSalvarPrefs.message)
    } finally {
      setSalvandoPrefs(false)
    }
  }

  const preferenciasSalvas = preferenciasEmLista(cliente?.preferencias)
  const preferencias = prefsRascunho ?? preferenciasSalvas
  const prefsAlteradas = prefsRascunho !== null && listaEmPreferencias(prefsRascunho) !== listaEmPreferencias(preferenciasSalvas)

  const dataHoje = hoje()
  const { pct, faltando } = cliente ? completudeDe(cliente) : { pct: 0, faltando: [] }
  const stats = estatisticasDe(viagens, dataHoje)
  const nivel = nivelDe(stats.total)
  const carimbos = carimbosDe(viagens, dataHoje)
  const selos = cliente ? conquistasDe({ cliente, stats, completo: faltando.length === 0, preferencias: preferenciasSalvas, hoje: dataHoje }) : []
  const forca = forcaSenha(form.senha)
  const senhasConferem = Boolean(form.confirmarSenha) && form.confirmarSenha === form.senha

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

      {carregando ? (
        <Esqueleto />
      ) : !cliente ? (
        !erro && <p className="admin-dashboard__empty">Não foi possível encontrar seus dados.</p>
      ) : modoEdicao ? (
        <form className="perfil perfil-edit" onSubmit={salvar} noValidate>
          <header className="perfil-edit__head">
            <span className="perfil-avatar perfil-avatar--sm" aria-hidden="true">
              <span className="perfil-avatar__anel" />
              <span className="perfil-avatar__iniciais" key={iniciaisDe(form.nome) || '?'}>
                {iniciaisDe(form.nome) || '?'}
              </span>
            </span>
            <div>
              <h2>Editar meus dados</h2>
              <p>Altere os campos desejados e salve para confirmar.</p>
            </div>
          </header>

          <section className="perfil-sec" style={{ '--i': 0 }}>
            <h3>
              <span className="perfil-sec__icone">
                <Icone nome="user" tamanho={16} />
              </span>
              Dados pessoais
            </h3>
            <div className="perfil__row">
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
            </div>
          </section>

          <section className="perfil-sec" style={{ '--i': 1 }}>
            <h3>
              <span className="perfil-sec__icone">
                <Icone nome="mail" tamanho={16} />
              </span>
              Contato
            </h3>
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
          </section>

          <section className="perfil-sec" style={{ '--i': 2 }}>
            <h3>
              <span className="perfil-sec__icone">
                <Icone nome="heart" tamanho={16} />
              </span>
              Preferências
            </h3>
            <DnaViagem
              compacto
              lista={preferenciasEmLista(form.preferencias)}
              aoMudar={(lista) => {
                setForm((atual) => ({ ...atual, preferencias: listaEmPreferencias(lista) }))
                setErros((atual) => ({ ...atual, preferencias: undefined }))
              }}
            />
            {erros.preferencias && (
              <span className="perfil__error" id="perfil-erro-preferencias">
                {erros.preferencias}
              </span>
            )}
          </section>

          <section className="perfil-sec" style={{ '--i': 3 }}>
            <h3>
              <span className="perfil-sec__icone">
                <Icone nome="lock" tamanho={16} />
              </span>
              Segurança
              <button
                type="button"
                className="perfil-sec__ver"
                onClick={() => setVerSenha((v) => !v)}
                aria-pressed={verSenha}
              >
                <Icone nome={verSenha ? 'eyeoff' : 'eye'} tamanho={16} />
                {verSenha ? 'Ocultar' : 'Mostrar'} senhas
              </button>
            </h3>
            <div className="perfil__row">
              <div className="perfil__field">
                <label htmlFor="perfil-senha">
                  Nova senha <span className="perfil__optional">(opcional)</span>
                </label>
                <input
                  id="perfil-senha"
                  type={verSenha ? 'text' : 'password'}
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
                <div className={`perfil-forca perfil-forca--${forca.nivel}`} aria-live="polite">
                  <div className="perfil-forca__barras" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="perfil-forca__rotulo">{forca.rotulo}</span>
                </div>
              </div>

              <div className="perfil__field">
                <label htmlFor="perfil-confirmar-senha">Confirmar nova senha</label>
                <input
                  id="perfil-confirmar-senha"
                  type={verSenha ? 'text' : 'password'}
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
                {senhasConferem && !erros.confirmarSenha && (
                  <span className="perfil__ok">
                    <Icone nome="check" tamanho={14} /> As senhas coincidem
                  </span>
                )}
              </div>
            </div>
          </section>

          {erroSalvar && (
            <p className="perfil__error perfil__error--form" role="alert">
              {erroSalvar}
            </p>
          )}

          <div className="perfil__actions">
            <button type="button" className="btn btn--outline cliente__btn" onClick={cancelarEdicao} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className={`btn btn--primary cliente__btn${salvando ? ' is-loading' : ''}`} disabled={salvando}>
              {salvando && <span className="perfil__spinner" aria-hidden="true" />}
              {salvando ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      ) : (
        <div className="perfil">
          <Passaporte cliente={cliente} nivel={nivel} pct={pct} faltando={faltando} aoEditar={iniciarEdicao} />

          <Estatisticas stats={stats} carregando={carregandoViagens} />

          <div className="perfil-duo">
            <Carimbos carimbos={carimbos} carregando={carregandoViagens} />
            <ProximoEmbarque viagem={stats.proxima} dias={stats.diasParaProxima} carregando={carregandoViagens} />
          </div>

          <section className="perfil-bloco" aria-labelledby="perfil-dna">
            <h3 id="perfil-dna">
              <span className="perfil-sec__icone">
                <Icone nome="sparkles" tamanho={16} />
              </span>
              Seu DNA de viagem
            </h3>
            <p className="perfil-bloco__nota">Toque nas opções que combinam com você. Nossa equipe usa isso para sugerir roteiros com a sua cara.</p>
            <DnaViagem
              lista={preferencias}
              aoMudar={setPrefsRascunho}
              rodape={
                <>
                  {erroPrefs && (
                    <p className="perfil__error perfil__error--form" role="alert">
                      {erroPrefs}
                    </p>
                  )}
                  {prefsAlteradas ? (
                    <div className="perfil-salvar">
                      <span>Alterações não salvas</span>
                      <div>
                        <button type="button" className="btn btn--outline cliente__btn" onClick={() => setPrefsRascunho(null)} disabled={salvandoPrefs}>
                          Descartar
                        </button>
                        <button type="button" className={`btn btn--primary cliente__btn${salvandoPrefs ? ' is-loading' : ''}`} onClick={salvarPreferencias} disabled={salvandoPrefs}>
                          {salvandoPrefs && <span className="perfil__spinner" aria-hidden="true" />}
                          {salvandoPrefs ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    prefsSalvas && (
                      <p className="perfil-salvar__ok" role="status">
                        <Icone nome="check" tamanho={16} /> Preferências salvas
                      </p>
                    )
                  )}
                </>
              }
            />
          </section>

          <section className="perfil-bloco" aria-labelledby="perfil-selos">
            <h3 id="perfil-selos">
              <span className="perfil-sec__icone">
                <Icone nome="medal" tamanho={16} />
              </span>
              Selos do passaporte
            </h3>
            <Conquistas selos={selos} />
          </section>

          <section className="perfil-bloco" aria-labelledby="perfil-conta">
            <div className="perfil-bloco__cabeca">
              <h3 id="perfil-conta">
                <span className="perfil-sec__icone">
                  <Icone nome="id" tamanho={16} />
                </span>
                Dados da conta
              </h3>
              <button type="button" className="perfil-bloco__editar" onClick={iniciarEdicao}>
                <Icone nome="edit" tamanho={15} /> Editar
              </button>
            </div>
            <div className="perfil-grid">
              <InfoCard indice={0} icone="mail" rotulo="E-mail" valor={cliente.email} />
              <InfoCard indice={1} icone="phone" rotulo="Telefone" valor={cliente.telefone} vazio={!cliente.telefone} aoAdicionar={iniciarEdicao} />
              <InfoCard indice={2} icone="id" rotulo="CPF" valor={cliente.documentoMascarado} vazio={!cliente.documentoMascarado} aoAdicionar={iniciarEdicao} />
              <InfoCard indice={3} icone="calendar" rotulo="Cliente desde" valor={formatDateTime(cliente.dataCadastro)} />
            </div>
          </section>
        </div>
      )}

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