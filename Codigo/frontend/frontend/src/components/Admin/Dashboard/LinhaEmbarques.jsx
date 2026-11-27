import { agruparEmbarques } from '../../../utils/dashboard'
import { formatDateShort } from '../../../utils/format'
import './LinhaEmbarques.css'

/*
 * "Radar de embarques": linha do tempo dos próximos embarques. Cada avião fica na posição do dia
 * em que a viagem sai (hoje à esquerda, fim da janela à direita); viagens do mesmo dia se
 * agrupam num só marcador. Os dados são os mesmos da tabela "Próximas viagens", logo abaixo.
 */

function Aviao() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="currentColor" />
    </svg>
  )
}

function rotuloDia(dias) {
  if (dias === 0) return 'hoje'
  return dias === 1 ? 'amanhã' : `em ${dias} dias`
}

function LinhaEmbarques({ viagens, janela }) {
  const grupos = agruparEmbarques(viagens)
  const passo = janela <= 7 ? 1 : 5
  const marcas = []
  for (let d = 0; d <= janela; d += passo) marcas.push(d)

  return (
    <div className="le" role="group" aria-label={`Linha do tempo dos embarques dos próximos ${janela} dias`}>
      <div className="le__pista">
        <span className="le__varredura" aria-hidden="true" />
        <span className="le__eixo" aria-hidden="true" />

        {marcas.map((dia) => (
          <span key={dia} className="le__marca" style={{ left: `${(dia / janela) * 100}%` }} aria-hidden="true">
            <i />
            <b>{dia === 0 ? 'Hoje' : `${dia}d`}</b>
          </span>
        ))}

        {grupos.length === 0 && <p className="le__vazio">Nenhum embarque nesta janela.</p>}

        {grupos.map((grupo, indice) => {
          const posicao = Math.min(97, Math.max(3, (grupo.dias / janela) * 100))
          const borda = posicao < 18 ? 'esq' : posicao > 82 ? 'dir' : 'meio'
          const principal = grupo.itens[0]
          const lado = indice % 2 === 0 ? 'cima' : 'baixo'

          return (
            <button
              key={grupo.dias}
              type="button"
              className={`le__no le__no--${lado} le__no--${borda}${grupo.dias <= 7 ? ' is-perto' : ''}`}
              style={{ left: `${posicao}%`, '--n': indice }}
              aria-label={`${grupo.itens.length} embarque${grupo.itens.length > 1 ? 's' : ''} ${rotuloDia(grupo.dias)}: ${grupo.itens
                .map((v) => `${v.cliente} para ${v.destino}`)
                .join('; ')}`}
            >
              <span className="le__aviao">
                <Aviao />
                {grupo.itens.length > 1 && <em>{grupo.itens.length}</em>}
              </span>
              <span className="le__rotulo">{principal.destino}</span>

              <span className="le__balao" role="presentation">
                <strong>
                  {formatDateShort(principal.dataIda)} · {rotuloDia(grupo.dias)}
                </strong>
                {grupo.itens.slice(0, 4).map((v) => (
                  <span key={v.id}>
                    {v.cliente} <small>→ {v.destino}</small>
                  </span>
                ))}
                {grupo.itens.length > 4 && <small>+{grupo.itens.length - 4} embarques</small>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default LinhaEmbarques