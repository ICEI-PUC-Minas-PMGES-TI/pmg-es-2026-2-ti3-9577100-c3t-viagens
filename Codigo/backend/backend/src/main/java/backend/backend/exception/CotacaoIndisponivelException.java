package backend.backend.exception;

/**
 * Lancada por um CotacaoProvider quando a API da consolidadora nao responde
 * (fora do ar, tempo limite estourado ou integracao ainda nao homologada).
 * O CotacaoService converte esta excecao no fluxo alternativo "API indisponivel".
 */
public class CotacaoIndisponivelException extends RuntimeException {

    public CotacaoIndisponivelException(String mensagem) {
        super(mensagem);
    }
}
