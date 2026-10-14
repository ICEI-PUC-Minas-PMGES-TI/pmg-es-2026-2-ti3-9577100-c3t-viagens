import { useState } from 'react'
import { buscarViagemPorId } from '../../../services/viagens'
import { baixarVoucherPdf } from '../../../utils/voucherPdf'
import './BotaoVoucherPdf.css'

/**
 * Botão "Baixar PDF" de um voucher. Gera o PDF no navegador com os dados que a tela já tem
 * (voucher + viagem). Se a viagem não veio (a lista de viagens pode ter falhado), busca por
 * id na hora do clique.
 */
function BotaoVoucherPdf({ voucher, viagem = null, passageiro, compacto = false }) {
  const [gerando, setGerando] = useState(false)
  const [erro, setErro] = useState('')

  async function aoClicar() {
    setGerando(true)
    setErro('')
    try {
      const dadosViagem = viagem ?? (await buscarViagemPorId(voucher.viagemId))
      await baixarVoucherPdf({ voucher, viagem: dadosViagem, passageiro })
    } catch {
      setErro('Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setGerando(false)
    }
  }

  return (
    <span className="voucher-pdf">
      <button type="button" className={`voucher-pdf__botao${compacto ? ' voucher-pdf__botao--compacto' : ''}`} onClick={aoClicar} disabled={gerando}>
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 16h12" />
        </svg>
        {gerando ? 'Gerando PDF...' : 'Baixar PDF'}
      </button>
      {erro && (
        <span className="voucher-pdf__erro" role="alert">
          {erro}
        </span>
      )}
    </span>
  )
}

export default BotaoVoucherPdf