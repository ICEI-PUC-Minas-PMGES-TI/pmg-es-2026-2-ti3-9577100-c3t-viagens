import { useEffect, useMemo, useState } from 'react'
import Wizard from '../../components/Wizard/Wizard'
import Campo from '../../components/Wizard/Campo'
import { Destaque, Linha, ResumoLista } from '../../components/Wizard/Pecas'
import { useWizard } from '../../components/Wizard/useWizard'
import CampoFornecedor from '../../components/Admin/CampoFornecedor/CampoFornecedor'
import DestinoAutocomplete from '../../components/BookingRequest/DestinoAutocomplete'
import { listarFornecedores } from '../../services/fornecedores'
import { atualizarViagem } from '../../services/viagens'
import { formatCurrencyCents } from '../../utils/format'
import { opcoesDeFornecedor } from '../../utils/fornecedor'
import { MODALIDADES, MODAL_LABEL, VALOR_MAXIMO, fornecedorIdDoForm, validar } from '../../utils/viagem'

const ETAPAS = [
  {
    rotulo: 'Viagem',
    resumo: 'Destino e datas',
    titulo: 'Destino e datas',
    descricao: 'Ajuste para onde e quando o cliente viaja.',
    campos: ['destino', 'dataIda', 'dataVolta'],
    foco: 'destino',
  },
  {
    rotulo: 'Transporte',
    resumo: 'Modal e parceiros',
    titulo: 'Transporte e fornecedor',
    descricao: 'Como o cliente viaja e quem fornece a reserva.',
    campos: ['modalTransporte', 'companhia', 'fornecedorId', 'fornecedorNome'],
    foco: 'modalTransporte',
  },
  {
    rotulo: 'Valor',
    resumo: 'Valor e conferência',
    titulo: 'Valor final',
    descricao: 'Confira o valor e revise os dados antes de salvar.',
    campos: ['valor'],
    foco: 'valor',
  },
]

function formatarData(iso) {
  if (!iso) return ''
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

function formDaViagem(viagem) {
  return {
    destino: viagem.destino ?? '',
    dataIda: viagem.dataIda ?? '',
    dataVolta: viagem.dataVolta ?? '',
    modalTransporte: viagem.modalTransporte ?? '',
    companhia: viagem.companhia ?? '',
    fornecedorId: viagem.fornecedorId != null ? String(viagem.fornecedorId) : '',
    fornecedorNome: viagem.fornecedorNome ?? '',
    valor: viagem.valor != null ? String(viagem.valor) : '',
  }
}

/**
 * Atualização de uma viagem já cadastrada, em etapas. Como tudo vem preenchido, as etapas podem
 * ser visitadas em qualquer ordem. Ao salvar chama `onSalva` com a viagem atualizada.
 */
function EditarViagemModal({ viagem, nomeCliente, onFechar, onSalva }) {
  const [form, setForm] = useState(() => formDaViagem(viagem))
  const [fornecedores, setFornecedores] = useState(null)
  const opcoesFornecedor = useMemo(
    () => opcoesDeFornecedor(fornecedores, viagem.fornecedorId),
    [fornecedores, viagem.fornecedorId],
  )

  useEffect(() => {
    let ativo = true
    async function carregarFornecedores() {
      try {
        const lista = await listarFornecedores()
        if (ativo) setFornecedores(lista ?? [])
      } catch {
        if (ativo) setFornecedores(null)
      }
    }
    carregarFornecedores()
    return () => {
      ativo = false
    }
  }, [])

  const erros = useMemo(() => validar(form, null, viagem.dataIda ?? ''), [form, viagem.dataIda])

  async function salvar() {
    const atualizada = await atualizarViagem(viagem.id, {
      clienteId: viagem.clienteId,
      destino: form.destino.trim(),
      dataIda: form.dataIda,
      dataVolta: form.dataVolta || null,
      modalTransporte: form.modalTransporte,
      companhia: form.companhia.trim(),
      fornecedorId: fornecedorIdDoForm(form),
      fornecedorNome: form.fornecedorNome.trim(),
      valor: Number(form.valor),
    })
    onSalva(atualizada)
  }

  const w = useWizard({
    etapas: ETAPAS,
    erros,
    onEnviar: salvar,
    navegacaoLivre: true,
    idDe: (campo) =>
      campo === 'fornecedorId' && opcoesFornecedor.length === 0 ? 'edit-fornecedorNome' : `edit-${campo}`,
  })

  const alterar = (campo) => (event) => {
    const { value } = event.target
    setForm((atual) => ({ ...atual, [campo]: value }))
    w.alterou(campo)
  }

  const alterarDestino = (valor) => {
    setForm((atual) => ({ ...atual, destino: valor }))
    w.alterou('destino')
  }

  const selecionarFornecedor = (id) => {
    const escolhido = opcoesFornecedor.find((item) => String(item.id) === String(id))
    setForm((atual) => ({
      ...atual,
      fornecedorId: escolhido ? String(escolhido.id) : '',
      fornecedorNome: escolhido ? escolhido.nome : atual.fornecedorNome,
    }))
  }

  const alterarNomeFornecedor = (valor) => {
    setForm((atual) => ({ ...atual, fornecedorNome: valor }))
    w.alterou('fornecedorNome')
  }

  const conteudo = (etapa) => {
    if (etapa === 0) {
      return (
        <>
          <Campo
            id="edit-destino"
            rotulo="Destino"
            icone="pin"
            controle="custom"
            erro={w.erroDe('destino')}
            valido={w.validoDe('destino', form.destino)}
          >
            <DestinoAutocomplete
              id="edit-destino"
              placeholder="Busque um lugar. Ex.: Santiago, Paris"
              value={form.destino}
              onChange={alterarDestino}
              invalid={Boolean(w.erroDe('destino'))}
              describedBy={w.erroDe('destino') ? 'msg-edit-destino' : undefined}
            />
          </Campo>
          <Linha>
            <Campo
              id="edit-dataIda"
              rotulo="Data de ida"
              icone="calendar"
              type="date"
              value={form.dataIda}
              onChange={alterar('dataIda')}
              {...w.props('dataIda', form.dataIda)}
            />
            <Campo
              id="edit-dataVolta"
              rotulo="Data de volta"
              icone="calendar"
              opcional
              type="date"
              min={form.dataIda || undefined}
              value={form.dataVolta}
              onChange={alterar('dataVolta')}
              {...w.props('dataVolta', form.dataVolta)}
            />
          </Linha>
        </>
      )
    }

    if (etapa === 1) {
      return (
        <>
          <Campo
            id="edit-modalTransporte"
            rotulo="Modal de transporte"
            icone="send"
            controle="select"
            value={form.modalTransporte}
            onChange={alterar('modalTransporte')}
            {...w.props('modalTransporte', form.modalTransporte)}
          >
            <option value="">Selecione...</option>
            {MODALIDADES.map((modalidade) => (
              <option key={modalidade.value} value={modalidade.value}>
                {modalidade.label}
              </option>
            ))}
          </Campo>
          <Campo
            id="edit-companhia"
            rotulo="Companhia"
            icone="building"
            type="text"
            maxLength={120}
            placeholder="Ex.: LATAM, Costa Cruzeiros"
            value={form.companhia}
            onChange={alterar('companhia')}
            {...w.props('companhia', form.companhia)}
          />
          <CampoFornecedor
            idSelecao="edit-fornecedorId"
            idNome="edit-fornecedorNome"
            opcoes={opcoesFornecedor}
            fornecedorId={form.fornecedorId}
            fornecedorNome={form.fornecedorNome}
            onSelecionar={selecionarFornecedor}
            onNome={alterarNomeFornecedor}
            w={w}
          />
        </>
      )
    }

    const valorNumerico = Number(form.valor)
    return (
      <>
        <Campo
          id="edit-valor"
          rotulo="Valor final (R$)"
          icone="money"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          max={VALOR_MAXIMO}
          placeholder="0,00"
          value={form.valor}
          onChange={alterar('valor')}
          {...w.props('valor', form.valor)}
        />

        <ResumoLista
          desabilitado={w.enviando}
          onEditar={w.irPara}
          itens={[
            { rotulo: 'Destino', valor: form.destino.trim(), etapa: 0 },
            {
              rotulo: 'Datas',
              valor: form.dataIda
                ? `${formatarData(form.dataIda)}${form.dataVolta ? ` a ${formatarData(form.dataVolta)}` : ''}`
                : '',
              etapa: 0,
            },
            { rotulo: 'Modal', valor: MODAL_LABEL[form.modalTransporte] ?? '', etapa: 1 },
            { rotulo: 'Companhia', valor: form.companhia.trim(), etapa: 1 },
            { rotulo: 'Fornecedor', valor: form.fornecedorNome.trim(), etapa: 1 },
            {
              rotulo: 'Valor',
              valor: Number.isFinite(valorNumerico) && form.valor ? formatCurrencyCents(valorNumerico) : '',
              etapa: 2,
            },
          ]}
        />
      </>
    )
  }

  return (
    <Wizard
      w={w}
      variante="modal"
      formId="form-editar-viagem"
      titulo={`Atualizar viagem #${viagem.id}`}
      topo={<Destaque icone="user" titulo={nomeCliente} subtitulo="Cliente da viagem" />}
      conteudo={conteudo}
      rotuloFinal="Salvar alterações"
      rotuloEnviando="Salvando…"
      onCancelar={() => !w.enviando && onFechar()}
    />
  )
}

export default EditarViagemModal