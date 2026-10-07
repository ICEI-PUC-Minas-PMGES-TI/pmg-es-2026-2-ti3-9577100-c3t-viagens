package backend.backend.exception;

/**
 * Lancada por um CanalEnvio quando a mensagem nao pode ser entregue ao canal
 * (e-mail fora do ar, canal ainda nao configurado etc.). Os servicos de voucher e de
 * lembrete convertem esta excecao no status FALHA. A mensagem nao deve conter dados
 * pessoais, pois pode chegar a logs.
 */
public class EnvioIndisponivelException extends RuntimeException {

    public EnvioIndisponivelException(String mensagem) {
        super(mensagem);
    }
}
