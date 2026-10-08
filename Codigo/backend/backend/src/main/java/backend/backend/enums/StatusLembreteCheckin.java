package backend.backend.enums;
/**
 * Situacao do lembrete de check-in de uma viagem (UC11).
 * SEM_EMAIL e FALHA ficam listaveis para o Atendente contatar o cliente manualmente.
 */
public enum StatusLembreteCheckin {
    ENVIADO,
    FALHA,
    SEM_EMAIL
}
