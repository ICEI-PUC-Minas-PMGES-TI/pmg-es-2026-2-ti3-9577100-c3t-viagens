package backend.backend.enums;

/**
 * Situacao de uma viagem/reserva (UC03). Toda viagem nasce CONFIRMADA e pode ser
 * CANCELADA pelo Atendente. A viagem cancelada continua no historico do cliente.
 */
public enum StatusViagem {

    CONFIRMADA,
    CANCELADA
}
