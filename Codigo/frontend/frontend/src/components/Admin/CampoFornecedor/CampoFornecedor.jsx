import { useState } from 'react'
import Campo from '../../Wizard/Campo'
import './CampoFornecedor.css'

const OUTRO = '__outro'

function CampoFornecedor({ idSelecao, idNome, opcoes, fornecedorId, fornecedorNome, onSelecionar, onNome, w }) {
  const [outroEscolhido, setOutroEscolhido] = useState(false)
  const temSelecao = Array.isArray(opcoes) && opcoes.length > 0

  const campoNome = (
    <Campo
      id={idNome}
      rotulo={temSelecao ? 'Nome do fornecedor' : 'Fornecedor/Consolidadora'}
      icone="tag"
      type="text"
      maxLength={150}
      placeholder="Ex.: CVC, Schultz"
      value={fornecedorNome}
      onChange={(event) => {
        if (!temSelecao && fornecedorId) onSelecionar('')
        onNome(event.target.value)
      }}
      {...w.props('fornecedorNome', fornecedorNome)}
    />
  )

  if (!temSelecao) return campoNome

  const modoOutro = !fornecedorId && (outroEscolhido || Boolean(String(fornecedorNome ?? '').trim()))
  const valorSelecao = fornecedorId ? String(fornecedorId) : modoOutro ? OUTRO : ''
  const erroSelecao = w.erroDe('fornecedorId') || (!modoOutro ? w.erroDe('fornecedorNome') : undefined)

  const aoSelecionar = (event) => {
    const { value } = event.target
    if (value === OUTRO) {
      setOutroEscolhido(true)
      onSelecionar('')
    } else {
      setOutroEscolhido(false)
      onSelecionar(value)
      if (!value) onNome('')
    }
    w.alterou('fornecedorId')
  }

  return (
    <div className="campo-fornecedor">
      <Campo
        id={idSelecao}
        rotulo="Fornecedor/Consolidadora"
        icone="building"
        controle="select"
        value={valorSelecao}
        onChange={aoSelecionar}
        onBlur={w.tocar('fornecedorNome')}
        erro={erroSelecao}
      >
        <option value="">Selecione</option>
        {opcoes.map((fornecedor) => (
          <option key={fornecedor.id} value={fornecedor.id}>
            {fornecedor.ativo ? fornecedor.nome : `${fornecedor.nome} (inativo)`}
          </option>
        ))}
        <option value={OUTRO}>Outro (informar o nome)</option>
      </Campo>
      {modoOutro && campoNome}
    </div>
  )
}

export default CampoFornecedor
