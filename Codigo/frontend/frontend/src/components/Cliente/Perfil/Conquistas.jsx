import IconePerfil from './IconePerfil'
import './Conquistas.css'

/** Selos do passaporte: acesos quando conquistados, apagados (com a dica de como ganhar) quando não. */
export default function Conquistas({ selos }) {
  const ganhos = selos.filter((s) => s.ok).length
  return (
    <div className="conquistas">
      <p className="conquistas__resumo">
        <strong>{ganhos}</strong> de {selos.length} selos conquistados
      </p>
      <ul className="conquistas__lista">
        {selos.map((selo, i) => (
          <li key={selo.id} className={`selo${selo.ok ? ' is-ok' : ''}`} style={{ '--i': i }}>
            <span className="selo__medalha">
              <IconePerfil nome={selo.ok ? selo.icone : 'lock'} tamanho={22} />
            </span>
            <strong>{selo.titulo}</strong>
            <small>{selo.ok ? 'Conquistado' : selo.descricao}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}