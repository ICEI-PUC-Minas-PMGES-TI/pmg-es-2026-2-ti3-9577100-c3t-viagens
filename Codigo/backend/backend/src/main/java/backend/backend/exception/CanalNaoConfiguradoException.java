package backend.backend.exception;

/**
 * Lancada pelo CanalEnvioNaoConfigurado: ainda nao ha canal de envio real. E um caso especial
 * de EnvioIndisponivelException e NAO gasta tentativas do voucher nem do lembrete, para que
 * nada seja dado como esgotado antes de um canal de verdade existir.
 */
public class CanalNaoConfiguradoException extends EnvioIndisponivelException {

    public CanalNaoConfiguradoException(String mensagem) {
        super(mensagem);
    }
}
