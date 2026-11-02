import { useMemo, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Nota, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { cadastrarClienteInterno } from '../../services/clientes'
import { mascaraCpf, mascaraTelefone } from '../../utils/format'
import {
  MAX_EMAIL,
  MAX_NOME,
  MAX_PREFERENCIAS,
  formClienteVazio,
  montarClienteInterno,
  validarClienteInterno,
} from '../../utils/cliente'

const ETAPAS = [
  {
    rotulo: 'Cliente',
    resumo: 'Nome e CPF',
    titulo: 'Quem é o cliente?',
    descricao: 'O nome identifica o cliente nas reservas e nos vouchers.',
    campos: ['nome', 'documento'],
    foco: 'nome',
  },
  {
    rotulo: 'Contato',
    resumo: 'E-mail e telefone',
    titulo: 'Como falar com ele?',
    descricao: 'O e-mail também é o login do cliente na área dele.',
    campos: ['email', 'telefone'],
    foco: 'email',
  },
  {
    rotulo: 'Revisão',
    resumo: 'Preferências e conferência',
    titulo: 'Preferências e conferência',
    descricao: 'Anote o que o cliente curte em viagens e confira os dados antes de cadastrar.',
    campos: ['preferencias'],
    foco: 'preferencias',
  },
]

/**
 * Cadastro de cliente feito pelo atendente, em etapas (nome e CPF, contato, preferências).
 * Ao concluir chama `onCadastrado` com o cliente criado; quem abriu o modal decide o que mostrar.
 */
function NovoClienteModal({ onFechar, onCadastrado }) {
  const [form, setForm] = useState(formClienteVazio)
  const erros = useMemo(() => validarClienteInterno(form), [form])

  async function cadastrar() {
    const criado = await cadastrarClienteInterno(montarClienteInterno(form))
    onCadastrado(criado)
  }

  const w = useWizard({ etapas: ETAPAS, erros, onEnviar: cadastrar, idDe: (campo) => `novo-${campo}` })

  const alterar = (campo, mascara) => (event) => {
    const valor = mascara ? mascara(event.target.value) : event.target.value
    setForm((atual) => ({ ...atual, [campo]: valor }))
    w.alterou(campo)
  }

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="novo-nome"
            rotulo="Nome completo"
            icone="user"
            type="text"
            maxLength={MAX_NOME}
            autoComplete="off"
            placeholder="Ex.: Ana Souza"
            value={form.nome}
            onChange={alterar('nome')}
            {...w.props('nome', form.nome)}
          />
          <Campo
            id="novo-documento"
            rotulo="CPF"
            icone="id"
            opcional
            type="text"
            inputMode="numeric"
            maxLength={14}
            autoComplete="off"
            placeholder="000.000.000-00"
            dica="Necessário para o cliente definir a própria senha depois."
            value={form.documento}
            onChange={alterar('documento', mascaraCpf)}
            {...w.props('documento', form.documento)}
          />
        </>
      )
    }

    if (etapa === 1) {
      return (
        <>
          <Campo
            id="novo-email"
            rotulo="E-mail"
            icone="mail"
            type="email"
            maxLength={MAX_EMAIL}
            autoComplete="off"
            placeholder="cliente@email.com"
            value={form.email}
            onChange={alterar('email')}
            {...w.props('email', form.email)}
          />
          <Campo
            id="novo-telefone"
            rotulo="Telefone / WhatsApp"
            icone="phone"
            opcional
            type="text"
            inputMode="tel"
            maxLength={15}
            autoComplete="off"
            placeholder="(31) 99999-9999"
            value={form.telefone}
            onChange={alterar('telefone', mascaraTelefone)}
            {...w.props('telefone', form.telefone)}
          />
        </>
      )
    }

    return (
      <>
        <Campo
          id="novo-preferencias"
          rotulo="Preferências de viagem"
          opcional
          controle="textarea"
          rows={3}
          maxLength={MAX_PREFERENCIAS}
          placeholder="Ex.: praia, voos pela manhã, viaja com pet"
          value={form.preferencias}
          onChange={alterar('preferencias')}
          contador={`${form.preferencias.length}/${MAX_PREFERENCIAS}`}
          {...w.props('preferencias', '')}
        />

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Nome', valor: form.nome.trim(), etapa: 0 },
            { rotulo: 'CPF', valor: form.documento, etapa: 0 },
            { rotulo: 'E-mail', valor: form.email.trim(), etapa: 1 },
            { rotulo: 'Telefone', valor: form.telefone, etapa: 1 },
          ]}
        />

        <Nota>
          O cliente define a própria senha depois, em “Esqueci minha senha” na tela de login, com o e-mail e o CPF.
        </Nota>
      </>
    )
  }

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-novo-cliente"
      titulo="Novo cliente"
      conteudo={conteudo}
      rotuloFinal="Cadastrar cliente"
      rotuloEnviando="Cadastrando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default NovoClienteModal