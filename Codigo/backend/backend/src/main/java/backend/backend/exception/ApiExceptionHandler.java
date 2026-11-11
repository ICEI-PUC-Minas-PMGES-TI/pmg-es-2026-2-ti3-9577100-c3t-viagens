package backend.backend.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ValidacaoException.class)
    public ResponseEntity<ErroResposta> tratarValidacao(ValidacaoException ex) {
        return ResponseEntity.badRequest().body(new ErroResposta(ex.getCampo(), ex.getMessage()));
    }

    /**
     * Recurso inexistente (cliente, viagem, solicitacao etc.): 404 em vez de 500. Alguns
     * controllers tem um handler local equivalente, que tem precedencia e pode ser removido.
     */
    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErroResposta> tratarNaoEncontrado(RecursoNaoEncontradoException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErroResposta(null, ex.getMessage()));
    }

    /** Corpo JSON malformado ou data fora do formato aaaa-MM-dd. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErroResposta> tratarCorpoInvalido(HttpMessageNotReadableException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new ErroResposta(null, "Não foi possível ler os dados enviados. Verifique os campos do formulário."));
    }

    /** Arquivo maior que o limite do servidor (spring.servlet.multipart.max-file-size). */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErroResposta> tratarArquivoGrande(MaxUploadSizeExceededException ex) {
        return ResponseEntity.badRequest().body(new ErroResposta("foto", "A foto deve ter no máximo 5 MB."));
    }

    @ExceptionHandler(TypeMismatchException.class)
    public ResponseEntity<ErroResposta> tratarTipoInvalido(TypeMismatchException ex) {
        return ResponseEntity.badRequest().body(new ErroResposta(null, "Valor inválido na requisição."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResposta> tratarInesperado(Exception ex) throws Exception {
        if (ex instanceof AccessDeniedException || ex instanceof AuthenticationException) {
            throw ex;
        }
        if (ex instanceof ErrorResponse resposta) {
            HttpStatusCode status = resposta.getStatusCode();
            return ResponseEntity.status(status)
                    .headers(resposta.getHeaders())
                    .body(new ErroResposta(null, mensagemPadrao(status)));
        }
        log.error("Erro inesperado ao processar a requisição.", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErroResposta(null, "Não foi possível concluir a operação. Tente novamente em instantes."));
    }

    private static String mensagemPadrao(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> "Requisição inválida.";
            case 404 -> "Recurso não encontrado.";
            case 405 -> "Método não permitido.";
            case 415 -> "Formato de conteúdo não suportado.";
            default -> status.is4xxClientError()
                    ? "Não foi possível processar a requisição."
                    : "Não foi possível concluir a operação. Tente novamente em instantes.";
        };
    }
}