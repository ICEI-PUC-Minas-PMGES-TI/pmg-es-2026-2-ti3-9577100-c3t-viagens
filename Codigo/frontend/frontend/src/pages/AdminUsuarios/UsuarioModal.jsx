import { useMemo, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Interruptor, Nota, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import { atualizarUsuario, cadastrarUsuario } from '../../services/usuarios'
import {
  MAX_EMAIL,
  MAX_NOME,
  MIN_SENHA,
  PERFIS,
  ROTULO_PERFIL,
  formDoUsuario,
  formUsuarioVazio,
  montarUsuario,
  validarUsuario,
} from '../../utils/usuario'

const ETAPAS = [
  {
    rotulo: 'Usuário',
    resumo: 'Nome e e-mail',
    titulo: 'Quem é o usuário?',
    descricao: 'O e-mail também é o login do usuário no painel.',
    campos: ['nome', 'email'],
    foco: 'nome',
  },
  {
    rotulo: 'Acesso',
    resumo: 'Perfil e senha',
    titulo: 'Perfil e acesso',
    descricao: 'O perfil define o que o usuário pode fazer no painel.',
    campos: ['tipo', 'senha'],
    foco: 'tipo',
  },
]

function UsuarioModal({ usuario, onFechar, onSalvo, onNaoEncontrado }) {
  const editando = Boolean(usuario)
  const [form, setForm] = useState(() => (usuario ? formDoUsuario(usuario) : formUsuarioVazio()))
  const erros = useMemo(() => validarUsuario(form, { editando }), [form, editando])

  async function salvar() {
    const dados = montarUsuario(form, { editando })
    try {
      if (editando) await atualizarUsuario(usuario.id, dados)
      else await cadastrarUsuario(dados)
    } catch (erro) {
      if (erro.status === 404) {
        onNaoEncontrado(erro.message)
        return false
      }
      throw erro
    }
    onSalvo(`Usuário "${dados.nome}" ${editando ? 'atualizado' : 'cadastrado'}.`)
    return true
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: salvar,
    navegacaoLivre: editando,
    idDe: (campo) => `usuario-${campo}`,
  })

  const alterar = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const perfilEscolhido = PERFIS.find((perfil) => perfil.value === form.tipo)

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="usuario-nome"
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
            id="usuario-email"
            rotulo="E-mail"
            icone="mail"
            type="email"
            maxLength={MAX_EMAIL}
            autoComplete="off"
            placeholder="ana@c3tviagens.com.br"
            value={form.email}
            onChange={alterar('email')}
            {...w.props('email', form.email)}
          />
        </>
      )
    }

    return (
      <>
        <Campo
          id="usuario-tipo"
          rotulo="Perfil"
          icone="users"
          controle="select"
          dica={perfilEscolhido?.descricao}
          value={form.tipo}
          onChange={alterar('tipo')}
          {...w.props('tipo', form.tipo)}
        >
          <option value="">Selecione</option>
          {PERFIS.map((perfil) => (
            <option key={perfil.value} value={perfil.value}>
              {perfil.label}
            </option>
          ))}
        </Campo>
        <Campo
          id="usuario-senha"
          rotulo={editando ? 'Nova senha' : 'Senha inicial'}
          icone="lock"
          opcional={editando}
          type="password"
          autoComplete="new-password"
          placeholder={`Mínimo de ${MIN_SENHA} caracteres`}
          dica={editando ? 'Deixe em branco para manter a senha atual. Trocar a senha encerra os acessos ativos do usuário.' : undefined}
          value={form.senha}
          onChange={alterar('senha')}
          {...w.props('senha', form.senha)}
        />

        <Interruptor
          id="usuario-ativo"
          marcado={form.ativo}
          onChange={(ativo) => setForm((atual) => ({ ...atual, ativo }))}
          titulo="Usuário ativo"
          descricao="Desativado, o usuário não consegue entrar no painel."
        />

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Nome', valor: form.nome.trim(), etapa: 0 },
            { rotulo: 'E-mail', valor: form.email.trim(), etapa: 0 },
            { rotulo: 'Perfil', valor: ROTULO_PERFIL[form.tipo] ?? '', etapa: 1 },
          ]}
        />

        {!editando && <Nota>Combine a senha inicial com a pessoa. Ela não aparece de novo depois do cadastro.</Nota>}
      </>
    )
  }

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-usuario"
      titulo={editando ? `Editar usuário: ${usuario.nome}` : 'Novo usuário'}
      conteudo={conteudo}
      rotuloFinal={editando ? 'Salvar usuário' : 'Cadastrar usuário'}
      rotuloEnviando="Salvando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default UsuarioModal
