package backend.backend.enums;

/**
 * Situacao do envio de um voucher ao cliente (UC06).
 * ENVIADO significa "entregue ao canal de envio" (e-mail), nao "lido pelo cliente".
 */
public enum StatusEnvioVoucher {

    PENDENTE,
    ENVIADO,
    FALHA
}
