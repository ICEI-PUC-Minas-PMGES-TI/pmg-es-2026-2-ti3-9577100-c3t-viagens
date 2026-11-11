import { useEffect, useState } from 'react'
import ClienteLayout from '../../components/Cliente/ClienteLayout/ClienteLayout'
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

/* ---------- Apresentação (somente visual; as regras de negócio ficam abaixo) ---------- */

/** Iniciais do nome para o avatar (primeira e última palavra). */
function iniciaisDe(nome) {
  const partes = (nome ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return ''
  const primeira = partes[0][0]
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}

/** Mesma lógica de força de senha do cadastro, para o medidor animado. */
function forcaSenha(senha) {
  if (!senha) return { nivel: 0, rotulo: '' }
  let pontos = 0
  if (senha.length >= 6) pontos++
  if (senha.length >= 10) pontos++
  if (/[a-z]/.test(senha) && /[A-Z]/.test(senha)) pontos++
  if (/\d/.test(senha)) pontos++
  if (/[^A-Za-z0-9]/.test(senha)) pontos++
  if (senha.length < 6) return { nivel: 1, rotulo: 'Muito curta' }
  if (pontos <= 2) return { nivel: 2, rotulo: 'Razoável' }
  if (pontos === 3) return { nivel: 3, rotulo: 'Boa' }
  return { nivel: 4, rotulo: 'Forte' }
}

/** Itens opcionais que contam para o "perfil completo" (nome e e-mail são sempre obrigatórios). */
const ITENS_COMPLETUDE = [
  { rotulo: 'telefone', ok: (c) => Boolean(c.telefone) },
  { rotulo: 'CPF', ok: (c) => Boolean(c.documentoMascarado) },
  { rotulo: 'preferências', ok: (c) => Boolean(c.preferencias) },
]

function completudeDe(cliente) {
  const faltando = ITENS_COMPLETUDE.filter((item) => !item.ok(cliente)).map((item) => item.rotulo)
  const preenchidos = 2 + ITENS_COMPLETUDE.length - faltando.length
  return { pct: Math.round((preenchidos / (2 + ITENS_COMPLETUDE.length)) * 100), faltando }
}

function preferenciasEmLista(texto) {
  return (texto ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

/** Número que sobe de 0 até `alvo` (easing suave). Em movimento reduzido, já mostra o final. */
function useContagem(alvo, duracao = 1200) {
  const [valor, setValor] = useState(0)

  useEffect(() => {
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const inicio = performance.now()
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = reduzido ? 1 : Math.min((agora - inicio) / duracao, 1)
      setValor(Math.round(alvo * (1 - Math.pow(1 - t, 3))))
      if (t < 1) quadro = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(quadro)
  }, [alvo, duracao])

  return valor
}

const ICONES = {
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 18h2" />
    </>
  ),
  id: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="11" r="2" />
      <path d="M6 16c.4-1.6 1.6-2.4 3-2.4s2.6.8 3 2.4M15 10h3M15 13.5h3" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />,
  check: <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeoff: <path d="M4 4l16 16M10.2 6a9.6 9.6 0 0 1 1.8-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.8M6.6 7.6A15.7 15.7 0 0 0 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />,
  plus: <path d="M12 5v14M5 12h14" />,
}

function Icone({ nome, tamanho = 20 }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONES[nome]}
    </svg>
  )
}

/** Anel de progresso do perfil, com contagem animada. */
function ProgressoPerfil({ pct, faltando }) {
  const numero = useContagem(pct)
  const circunferencia = 264
  const completo = faltando.length === 0
  return (
    <div className={`perfil-progresso${completo ? ' is-completo' : ''}`}>
      <div className="perfil-progresso__anel" role="img" aria-label={`Perfil ${pct}% completo`}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="perfil-progresso__trilha" cx="50" cy="50" r="42" />
          <circle
            className="perfil-progresso__valor"
            cx="50"
            cy="50"
            r="42"
            style={{ '--off': circunferencia * (1 - pct / 100) }}
          />
        </svg>
        <span className="perfil-progresso__numero">
          {numero}
          <small>%</small>
        </span>
      </div>
      <div className="perfil-progresso__texto">
        <strong>{completo ? 'Perfil completo' : 'Complete seu perfil'}</strong>
        <span>{completo ? 'Tudo preenchido, obrigado!' : `Falta: ${faltando.join(', ')}.`}</span>
      </div>
    </div>
  )
}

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

  const ini = iniciaisDe(cliente?.nome)
  const { pct, faltando } = cliente ? completudeDe(cliente) : { pct: 0, faltando: [] }
  const preferencias = preferenciasEmLista(cliente?.preferencias)
  const clienteDesde = formatDateTime(cliente?.dataCadastro).split(' ')[0]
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
          <section className="perfil-hero">
            <div className="perfil-hero__bg" aria-hidden="true">
              <span className="perfil-hero__blob perfil-hero__blob--1" />
              <span className="perfil-hero__blob perfil-hero__blob--2" />
              <div className="perfil-hero__rota">
                <svg viewBox="0 0 600 160" width="600" height="160" fill="none">
                  <path className="perfil-hero__linha" d="M0 130C120 130 140 40 280 60S460 130 600 30" />
                </svg>
                <span className="perfil-hero__aviao">
                  <svg viewBox="0 0 24 24" width="26" height="26">
                    <path
                      d="M21 4.2 3.6 10.3c-.8.3-.8 1.3 0 1.6l5.3 1.9 1.9 5.3c.3.8 1.3.8 1.6 0L21 4.2Z"
                      fill="rgba(255,255,255,0.2)"
                      stroke="#fff"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
            </div>

            <div className="perfil-hero__principal">
              <span className="perfil-avatar" aria-hidden="true">
                <span className="perfil-avatar__anel" />
                <span className="perfil-avatar__iniciais">{ini}</span>
              </span>
              <div className="perfil-hero__texto">
                <span className="perfil-hero__tag">
                  <Icone nome="calendar" tamanho={14} /> Cliente desde {clienteDesde}
                </span>
                <h2>{cliente.nome}</h2>
                <p>{cliente.email}</p>
                <button type="button" className="btn btn--light cliente__btn perfil-hero__editar" onClick={iniciarEdicao}>
                  <Icone nome="edit" tamanho={16} /> Editar dados
                </button>
              </div>
            </div>

            <ProgressoPerfil pct={pct} faltando={faltando} />
          </section>

          <div className="perfil-grid">
            <InfoCard indice={0} icone="mail" rotulo="E-mail" valor={cliente.email} />
            <InfoCard
              indice={1}
              icone="phone"
              rotulo="Telefone"
              valor={cliente.telefone}
              vazio={!cliente.telefone}
              aoAdicionar={iniciarEdicao}
            />
            <InfoCard
              indice={2}
              icone="id"
              rotulo="CPF"
              valor={cliente.documentoMascarado}
              vazio={!cliente.documentoMascarado}
              aoAdicionar={iniciarEdicao}
            />
            <InfoCard indice={3} icone="calendar" rotulo="Cliente desde" valor={formatDateTime(cliente.dataCadastro)} />
          </div>

          <section className="perfil-prefs" style={{ '--i': 4 }}>
            <h3>
              <span className="perfil-sec__icone">
                <Icone nome="heart" tamanho={16} />
              </span>
              Preferências de viagem
            </h3>
            {preferencias.length > 0 ? (
              <ul className="perfil-chips">
                {preferencias.map((item, i) => (
                  <li key={`${item}-${i}`} className="perfil-chip" style={{ '--i': i }}>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="perfil-prefs__vazio">
                Você ainda não informou suas preferências. Contar o que você curte ajuda nossa equipe a sugerir viagens com a sua cara.{' '}
                <button type="button" className="perfil-info__add" onClick={iniciarEdicao}>
                  <Icone nome="plus" tamanho={14} /> Adicionar
                </button>
              </p>
            )}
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