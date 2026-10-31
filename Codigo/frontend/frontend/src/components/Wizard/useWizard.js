import { useEffect, useRef, useState } from 'react'

/**
 * Controla um fluxo em etapas (mesma mecânica do cadastro de cliente):
 * uma etapa por vez, validação ao sair do campo, avanço bloqueado enquanto a
 * etapa tem erro, volta livre, foco automático e tratamento de erro do servidor.
 *
 * O estado dos campos continua na tela que usa o fluxo. Ela só entrega:
 *  - etapas: [{ rotulo, resumo, titulo, descricao, campos, foco, opcional }]
 *  - erros: erros "brutos" do formulário inteiro ({ campo: mensagem }), vindos do validar() da tela
 *  - onEnviar: função async chamada na última etapa, com tudo válido. Se lançar um erro com
 *    `.campo`, o fluxo volta para a etapa daquele campo; sem `.campo`, mostra o aviso no rodapé.
 *    Retorne `false` para não marcar o fluxo como concluído (ex.: formulário que recomeça).
 *  - navegacaoLivre: permite pular para qualquer etapa (útil em edição, com tudo já preenchido)
 *  - idDe: converte o nome do campo no id do elemento (para focar). Padrão: o próprio nome.
 */
export function useWizard({ etapas, erros, onEnviar, navegacaoLivre = false, idDe = (campo) => campo }) {
  const [etapa, setEtapa] = useState(0)
  const [direcao, setDirecao] = useState('avancar')
  const [tocados, setTocados] = useState({})
  const [errosServidor, setErrosServidor] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')
  const [concluido, setConcluido] = useState(false)
  const [focoPendente, setFocoPendente] = useState(null)
  const primeiraRenderizacao = useRef(true)

  const etapaAtual = etapas[etapa]
  const ultima = etapa === etapas.length - 1

  // Ao trocar de etapa, foca o primeiro campo (ou o título, quando a etapa não tem campo de texto).
  useEffect(() => {
    if (primeiraRenderizacao.current) {
      primeiraRenderizacao.current = false
      return undefined
    }
    const alvo = focoPendente || etapaAtual.foco
    const quadro = requestAnimationFrame(() => {
      const el = alvo ? document.getElementById(idDe(alvo)) : null
      ;(el || document.querySelector('[data-wz-titulo]'))?.focus({ preventScroll: false })
    })
    return () => cancelAnimationFrame(quadro)
    // Só a troca de etapa deve refocar (idDe e foco da etapa não mudam por conta própria).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapa])

  const focar = (campo) => document.getElementById(idDe(campo))?.focus()

  const tocarCampos = (campos) =>
    setTocados((atual) => {
      const novo = { ...atual }
      campos.forEach((campo) => {
        novo[campo] = true
      })
      return novo
    })

  const tocar = (campo) => () => setTocados((atual) => (atual[campo] ? atual : { ...atual, [campo]: true }))

  /** Chame ao digitar: some com o erro vindo do servidor para aquele campo e com o aviso do rodapé. */
  const alterou = (campo) => {
    setErrosServidor((atual) => (atual[campo] ? { ...atual, [campo]: undefined } : atual))
    setErroEnvio('')
  }

  const erroDe = (campo) => errosServidor[campo] || (tocados[campo] ? erros[campo] : undefined)

  const validoDe = (campo, valor) => {
    if (errosServidor[campo] || erros[campo]) return false
    if (!String(valor ?? '').trim()) return false
    return Boolean(tocados[campo])
  }

  /** Props prontas para o <Campo>: { erro, valido, onBlur }. */
  const props = (campo, valor) => ({
    erro: erroDe(campo),
    valido: validoDe(campo, valor),
    onBlur: tocar(campo),
  })

  const avancar = () => {
    const campos = etapaAtual.campos
    tocarCampos(campos)
    const primeiroComErro = campos.find((campo) => erros[campo])
    if (primeiroComErro) {
      focar(primeiroComErro)
      return false
    }
    setDirecao('avancar')
    setErroEnvio('')
    setFocoPendente(null)
    setEtapa((atual) => Math.min(atual + 1, etapas.length - 1))
    return true
  }

  const irPara = (indice) => {
    if (enviando || indice === etapa || indice < 0 || indice >= etapas.length) return
    if (indice < etapa) {
      setDirecao('voltar')
      setErroEnvio('')
      setFocoPendente(null)
      setEtapa(indice)
      return
    }
    if (!navegacaoLivre) return

    // Salto para frente: confere as etapas do caminho e para na primeira com erro.
    for (let k = etapa; k < indice; k += 1) {
      const campos = etapas[k].campos
      tocarCampos(campos)
      const comErro = campos.find((campo) => erros[campo])
      if (comErro) {
        if (k === etapa) {
          focar(comErro)
        } else {
          setFocoPendente(comErro)
          setDirecao('avancar')
          setEtapa(k)
        }
        return
      }
    }
    setDirecao('avancar')
    setErroEnvio('')
    setFocoPendente(null)
    setEtapa(indice)
  }

  const irParaCampo = (campo) => {
    const indice = etapas.findIndex((item) => item.campos.includes(campo))
    if (indice === -1) return false
    if (indice === etapa) {
      focar(campo)
    } else {
      setFocoPendente(campo)
      setDirecao(indice < etapa ? 'voltar' : 'avancar')
      setEtapa(indice)
    }
    return true
  }

  const enviar = async (event) => {
    event?.preventDefault()
    if (enviando || concluido) return
    setErroEnvio('')

    if (!ultima) {
      avancar()
      return
    }

    const indiceComErro = etapas.findIndex((item) => item.campos.some((campo) => erros[campo]))
    if (indiceComErro !== -1) {
      const todos = {}
      etapas.forEach((item) => item.campos.forEach((campo) => (todos[campo] = true)))
      setTocados((atual) => ({ ...atual, ...todos }))
      irParaCampo(etapas[indiceComErro].campos.find((campo) => erros[campo]))
      return
    }

    setEnviando(true)
    try {
      const resultado = await onEnviar()
      if (resultado !== false) setConcluido(true)
    } catch (erro) {
      if (erro?.campo && etapas.some((item) => item.campos.includes(erro.campo))) {
        setErrosServidor({ [erro.campo]: erro.message })
        tocarCampos([erro.campo])
        irParaCampo(erro.campo)
      } else {
        setErroEnvio(erro?.message || 'Não foi possível concluir. Tente novamente.')
      }
      if (typeof erro?.etapa === 'number' && erro.etapa >= 0 && erro.etapa < etapas.length) {
        setDirecao('voltar')
        setFocoPendente(null)
        setEtapa(erro.etapa)
      }
    } finally {
      setEnviando(false)
    }
  }

  const reiniciar = () => {
    setEtapa(0)
    setDirecao('voltar')
    setTocados({})
    setErrosServidor({})
    setErroEnvio('')
    setConcluido(false)
    setFocoPendente(null)
  }

  return {
    etapas,
    etapa,
    etapaAtual,
    ultima,
    direcao,
    enviando,
    erroEnvio,
    concluido,
    navegacaoLivre,
    erroDe,
    validoDe,
    props,
    tocar,
    alterou,
    avancar,
    irPara,
    irParaCampo,
    enviar,
    reiniciar,
    setErroEnvio,
  }
}