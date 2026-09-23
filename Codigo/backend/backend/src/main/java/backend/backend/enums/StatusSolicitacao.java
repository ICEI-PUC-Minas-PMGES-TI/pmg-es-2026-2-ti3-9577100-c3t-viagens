package backend.backend.enums;

/**
 * Situacao de uma solicitacao de reserva dentro do fluxo de atendimento.
 * Toda solicitacao nasce como PENDENTE e e movimentada pela equipe da C3T.
 */
public enum StatusSolicitacao {

    PENDENTE,
    EM_ANALISE,
    CONFIRMADA,
    CANCELADA
}
