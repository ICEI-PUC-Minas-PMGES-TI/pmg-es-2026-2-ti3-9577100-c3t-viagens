package backend.backend.enums;

/**
 * Situacao de um alerta de preco (UC12).
 * Todo alerta nasce como ATIVO. Passa a ATINGIDO quando a tarifa chega na meta,
 * a EXPIRADO quando a validade vence e a CANCELADO quando o cliente desiste.
 */
public enum StatusAlertaPreco {

    ATIVO,
    ATINGIDO,
    EXPIRADO,
    CANCELADO
}
