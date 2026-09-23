package backend.backend.exception;

/**
 * Erro de recurso inexistente (ex.: cliente com o id informado nao existe),
 * devolvido ao cliente HTTP como 404. Segue o mesmo padrao de ValidacaoException,
 * mas com status diferente porque nao se trata de um erro de validacao de entrada.
 */
public class RecursoNaoEncontradoException extends RuntimeException {

    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}