package backend.backend.enums;

/**
 * Acao que o chatbot pede ao frontend junto com a resposta.
 * NENHUMA e o normal; as outras servem para o frontend destacar algo (ex.: link de contato).
 */
public enum AcaoChatbot {

    NENHUMA,
    ENCAMINHAR_ATENDENTE,
    SOLICITACAO_CRIADA
}
