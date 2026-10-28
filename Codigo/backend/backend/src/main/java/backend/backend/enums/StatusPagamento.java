package backend.backend.enums;

/**
 * Situacao do pagamento de uma viagem. O lancamento nasce com o status informado pelo
 * Administrador (normalmente PENDENTE). PENDENTE com vencimento no passado e devolvido pela
 * API com vencido = true, sem mudar o status gravado.
 */
public enum StatusPagamento {

    PENDENTE,
    PAGO,
    CANCELADO
}