package backend.backend.exception;

/**
 * Erro de regra de negocio / validacao de campos, devolvido ao cliente como 400.
 * Guarda o campo que originou o problema para que o frontend possa destaca-lo.
 */
public class ValidacaoException extends RuntimeException {

    private final String campo;

    public ValidacaoException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
