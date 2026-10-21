package backend.backend.enums;

/**
 * Resultado de uma consulta de cotacao via API (UC05).
 * INDISPONIVEL e SEM_RESULTADOS sao fluxos alternativos do caso de uso, nao erros.
 */
public enum StatusConsultaCotacao {

    OK,
    SEM_RESULTADOS,
    INDISPONIVEL
}
