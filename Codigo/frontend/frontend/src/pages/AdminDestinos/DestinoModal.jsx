import { useEffect, useMemo, useRef, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { ErroGrupo, Nota } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import {
  atualizarConteudoDestino,
  buscarConteudoDestino,
  cadastrarConteudoDestino,
  enviarFotoDestino,
  removerFotoDestino,
  urlFotoDestino,
} from '../../services/conteudoDestinos'

const MAX_DESTINO = 120
const MAX_TEXTO = 4000
const MAX_FOTO_BYTES = 5 * 1024 * 1024
const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']

const FORM_VAZIO = { destino: '', requisitosDocumentais: '', vistos: '', dicas: '' }

const CAMPOS_TEXTO = [
  { campo: 'requisitosDocumentais', rotulo: 'Requisitos documentais', placeholder: 'Ex.: passaporte válido por mais de 6 meses' },
  { campo: 'vistos', rotulo: 'Vistos', placeholder: 'Ex.: brasileiros não precisam de visto para até 90 dias' },
  { campo: 'dicas', rotulo: 'Dicas', placeholder: 'Ex.: leve adaptador de tomada' },
]

const FOTO_VAZIA = { arquivo: null, atualUrl: null, remover: false }
const MSG_NENHUM_TEXTO = 'Preencha ao menos um entre requisitos documentais, vistos e dicas.'

const ETAPAS = [
  {
    rotulo: 'Destino',
    resumo: 'Nome e foto',
    titulo: 'Qual destino?',
    descricao: 'Informe o nome e, se tiver, a foto de capa que o cliente verá.',
    campos: ['destino', 'foto'],
    foco: 'destino-nome',
  },
  {
    rotulo: 'Conteúdo',
    resumo: 'Documentos, vistos e dicas',
    titulo: 'O que o cliente precisa saber',
    descricao: 'Preencha ao menos um dos três textos.',
    campos: ['requisitosDocumentais', 'vistos', 'dicas', 'textos'],
    foco: 'destino-requisitosDocumentais',
  },
]

const IDS = { destino: 'destino-nome' }

/** Confere tipo e tamanho antes de enviar (o backend repete as regras olhando o conteúdo do arquivo). */
function validarFoto(arquivo) {
  if (!TIPOS_FOTO.includes(arquivo.type)) return 'Envie uma imagem JPG, PNG ou WebP.'
  if (arquivo.size > MAX_FOTO_BYTES) return 'A foto deve ter no máximo 5 MB.'
  return ''
}

/** Mesmas regras do ConteudoDestinoService: destino obrigatório, limites de tamanho e ao menos um texto. */
function validar(form) {
  const erros = {}

  if (!form.destino.trim()) {
    erros.destino = 'Informe o destino.'
  } else if (form.destino.trim().length > MAX_DESTINO) {
    erros.destino = `O destino deve ter no máximo ${MAX_DESTINO} caracteres.`
  }

  CAMPOS_TEXTO.forEach(({ campo, rotulo }) => {
    if (form[campo].trim().length > MAX_TEXTO) {
      erros[campo] = `${rotulo} devem ter no máximo ${MAX_TEXTO} caracteres.`
    }
  })

  if (CAMPOS_TEXTO.every(({ campo }) => !form[campo].trim())) erros.textos = MSG_NENHUM_TEXTO
  return erros
}

/**
 * Cadastro/edição do conteúdo de um destino, em etapas (nome e foto, depois os textos).
 *
 * Atenção ao editar: o PUT do backend SUBSTITUI os três textos (o que for enviado vazio apaga o
 * texto atual) e a lista só traz id e nome. Por isso, ao abrir a edição, os textos são buscados e o
 * botão final fica bloqueado até eles carregarem; se a busca falhar, continua bloqueado, para um
 * salvamento não apagar o conteúdo sem querer.
 */
function DestinoModal({ modo, item, onFechar, onSalvo, onNaoEncontrado, onRecarregar }) {
  // Se a foto falhar depois de salvar os textos, passa a editar esse destino sem duplicar o cadastro.
  const [alvo, setAlvo] = useState({ modo, item })
  const editando = alvo.modo === 'editar'

  const [form, setForm] = useState(() => (item ? { ...FORM_VAZIO, destino: item.destino } : FORM_VAZIO))
  const [foto, setFoto] = useState(FOTO_VAZIA)
  const [erroFoto, setErroFoto] = useState('')
  const [previaFoto, setPreviaFoto] = useState(null)
  const [textosProntos, setTextosProntos] = useState(modo !== 'editar')
  const inputFoto = useRef(null)

  const erros = useMemo(() => ({ ...validar(form), foto: erroFoto || undefined }), [form, erroFoto])

  async function salvar() {
    const dados = {
      destino: form.destino.trim(),
      requisitosDocumentais: form.requisitosDocumentais.trim(),
      vistos: form.vistos.trim(),
      dicas: form.dicas.trim(),
    }

    let salvo
    try {
      salvo = editando ? await atualizarConteudoDestino(alvo.item.id, dados) : await cadastrarConteudoDestino(dados)
    } catch (erro) {
      if (erro.status === 404) {
        // O destino foi excluído por outra pessoa: a tela atualiza a lista e fecha a edição.
        onNaoEncontrado(erro.message)
        return false
      }
      // O backend aponta este erro no primeiro texto, mas ele vale para os três.
      if (erro.campo === 'requisitosDocumentais' && erro.message === MSG_NENHUM_TEXTO) throw new Error(erro.message)
      throw erro
    }

    // Os textos já estão salvos. Se a foto falhar, o modal continua aberto, agora em modo de
    // edição desse destino, para tentar de novo sem criar um cadastro duplicado.
    try {
      if (foto.arquivo) await enviarFotoDestino(salvo.id, foto.arquivo)
      else if (foto.remover) await removerFotoDestino(salvo.id)
    } catch (erroFoto2) {
      setAlvo({ modo: 'editar', item: { id: salvo.id, destino: salvo.destino } })
      setFoto((atual) => ({ ...atual, atualUrl: salvo.fotoUrl ?? null }))
      setErroFoto(erroFoto2.message)
      onRecarregar()
      const aviso = new Error('O conteúdo foi salvo, mas a foto não foi enviada. Escolha a imagem de novo e salve.')
      aviso.etapa = 0
      throw aviso
    }

    onSalvo(`Conteúdo de "${dados.destino}" ${editando ? 'atualizado' : 'cadastrado'}.`)
    return true
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: salvar,
    navegacaoLivre: modo === 'editar',
    idDe: (campo) => IDS[campo] ?? `destino-${campo}`,
  })

  // Edição: busca os textos atuais antes de liberar o formulário.
  useEffect(() => {
    if (modo !== 'editar') return undefined
    let ativo = true
    buscarConteudoDestino(item.destino)
      .then((conteudo) => {
        if (!ativo) return
        setForm({
          destino: conteudo.destino ?? item.destino,
          requisitosDocumentais: conteudo.requisitosDocumentais ?? '',
          vistos: conteudo.vistos ?? '',
          dicas: conteudo.dicas ?? '',
        })
        setFoto({ arquivo: null, atualUrl: conteudo.fotoUrl ?? null, remover: false })
        setTextosProntos(true)
      })
      .catch((erro) => {
        if (ativo) w.setErroEnvio(`Não foi possível carregar os textos atuais: ${erro.message}`)
      })
    return () => {
      ativo = false
    }
    // Só na abertura: item e modo não mudam durante a vida do modal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pré-visualização do arquivo escolhido; a URL é liberada da memória quando ele muda ou o modal fecha.
  useEffect(() => {
    if (!foto.arquivo) {
      setPreviaFoto(null)
      return undefined
    }
    const url = URL.createObjectURL(foto.arquivo)
    setPreviaFoto(url)
    return () => URL.revokeObjectURL(url)
  }, [foto.arquivo])

  const alterar = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
    w.alterou('textos')
  }

  function escolherFoto(event) {
    const arquivo = event.target.files?.[0]
    event.target.value = '' // permite escolher o mesmo arquivo de novo depois de remover
    if (!arquivo) return
    const problema = validarFoto(arquivo)
    if (problema) {
      setErroFoto(problema)
      return
    }
    setErroFoto('')
    w.setErroEnvio('')
    setFoto((atual) => ({ ...atual, arquivo, remover: false }))
  }

  function removerFoto() {
    setErroFoto('')
    setFoto((atual) => ({ ...atual, arquivo: null, remover: Boolean(atual.atualUrl) }))
  }

  const imagemFoto = previaFoto ?? (foto.remover ? null : urlFotoDestino(foto.atualUrl))

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="destino-nome"
            rotulo="Destino"
            icone="globe"
            type="text"
            maxLength={MAX_DESTINO}
            placeholder="Ex.: Lisboa"
            value={form.destino}
            onChange={alterar('destino')}
            {...w.props('destino', form.destino)}
          />

          <div className="wz-field">
            <div className="wz-field__top">
              <label htmlFor="destino-foto">Foto do destino</label>
              <span className="wz-field__tag">Opcional</span>
            </div>
            <div className="admin-destinos__foto">
              <div className="admin-destinos__foto-previa">
                {imagemFoto ? <img src={imagemFoto} alt="Pré-visualização da foto do destino" /> : <span>Sem foto</span>}
              </div>
              <div className="admin-destinos__foto-acoes">
                <input
                  ref={inputFoto}
                  id="destino-foto"
                  className="admin-destinos__foto-input"
                  type="file"
                  accept={TIPOS_FOTO.join(',')}
                  onChange={escolherFoto}
                />
                <div className="admin-destinos__row-actions">
                  <button type="button" className="admin-destinos__action" onClick={() => inputFoto.current?.click()}>
                    {imagemFoto ? 'Trocar foto' : 'Escolher foto'}
                  </button>
                  {imagemFoto && (
                    <button type="button" className="admin-destinos__action admin-destinos__action--danger" onClick={removerFoto}>
                      Remover
                    </button>
                  )}
                </div>
                <span className="admin-destinos__dica">
                  JPG, PNG ou WebP, até 5 MB. Aparece para o cliente na página de destinos.
                </span>
              </div>
            </div>
            <ErroGrupo>{erroFoto}</ErroGrupo>
          </div>
        </>
      )
    }

    return (
      <>
        {CAMPOS_TEXTO.map(({ campo, rotulo, placeholder }) => (
          <Campo
            key={campo}
            id={`destino-${campo}`}
            rotulo={rotulo}
            opcional
            controle="textarea"
            rows={3}
            maxLength={MAX_TEXTO}
            placeholder={placeholder}
            contador={`${form[campo].length}/${MAX_TEXTO}`}
            value={form[campo]}
            onChange={alterar(campo)}
            {...w.props(campo, '')}
          />
        ))}
        <ErroGrupo>{w.erroDe('textos')}</ErroGrupo>
        {editando && <Nota>Os textos atuais serão substituídos pelos que você informou aqui.</Nota>}
      </>
    )
  }

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-destino"
      titulo={editando ? `Editar destino: ${alvo.item.destino}` : 'Novo destino'}
      conteudo={conteudo}
      desabilitado={!textosProntos}
      bloqueado={!textosProntos}
      rotuloBloqueado="Carregando…"
      rotuloFinal={editando ? 'Salvar alterações' : 'Cadastrar destino'}
      rotuloEnviando="Salvando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default DestinoModal