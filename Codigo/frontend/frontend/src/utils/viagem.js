/**
 * Constantes e validação do formulário de viagem, compartilhadas entre o
 * cadastro (/admin/reservas/nova) e a edição na lista (/admin/reservas/viagens).
 */

export const MODALIDADES = [
  { value: 'AEREO', label: 'Aéreo' },
  { value: 'RODOVIARIO', label: 'Rodoviário' },
  { value: 'MARITIMO', label: 'Marítimo' },
  { value: 'OUTRO', label: 'Outro' },
]

/** value -> label ("AEREO" -> "Aéreo"). */
export const MODAL_LABEL = Object.fromEntries(MODALIDADES.map((modal) => [modal.value, modal.label]))

export const FORM_INICIAL = {
  destino: '',
  dataIda: '',
  dataVolta: '',
  modalTransporte: '',
  companhia: '',
  fornecedorNome: '',
  valor: '',
}

export function hoje() {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Validação do formulário. Na edição (`idaOriginal` informada), a regra "ida não pode ser
 * anterior a hoje" só vale se a data de ida foi alterada (mesma regra do backend), e o
 * cliente não é exigido porque não pode ser trocado.
 */
export function validar(form, clienteSelecionado, idaOriginal = null) {
  const erros = {}
  const edicao = idaOriginal !== null

  if (!edicao && !clienteSelecionado) {
    erros.clienteId = 'Selecione o cliente da viagem.'
  }

  if (!form.destino.trim()) {
    erros.destino = 'Informe o destino da viagem.'
  } else if (form.destino.trim().length > 120) {
    erros.destino = 'O destino deve ter no máximo 120 caracteres.'
  }

  if (!form.dataIda) {
    erros.dataIda = 'Informe a data de ida.'
  } else if (form.dataIda < hoje() && !(edicao && form.dataIda === idaOriginal)) {
    erros.dataIda = 'A data de ida não pode ser anterior a hoje.'
  }

  if (form.dataVolta && form.dataIda && form.dataVolta <= form.dataIda) {
    erros.dataVolta = 'A data de volta deve ser posterior à data de ida.'
  }

  if (!form.modalTransporte) {
    erros.modalTransporte = 'Selecione o modal de transporte.'
  }

  if (!form.companhia.trim()) {
    erros.companhia = 'Informe a companhia.'
  } else if (form.companhia.trim().length > 120) {
    erros.companhia = 'A companhia deve ter no máximo 120 caracteres.'
  }

  if (!form.fornecedorNome.trim()) {
    erros.fornecedorNome = 'Informe o fornecedor/consolidadora.'
  } else if (form.fornecedorNome.trim().length > 150) {
    erros.fornecedorNome = 'O fornecedor deve ter no máximo 150 caracteres.'
  }

  const valor = Number(form.valor)
  if (!form.valor || Number.isNaN(valor)) {
    erros.valor = 'Informe o valor da viagem.'
  } else if (valor <= 0) {
    erros.valor = 'O valor deve ser maior que zero.'
  }

  return erros
}