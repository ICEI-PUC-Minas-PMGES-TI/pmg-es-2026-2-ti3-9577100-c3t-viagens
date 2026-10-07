package backend.backend.service;

import backend.backend.dto.MensagemEnvioDTO;
import backend.backend.exception.EnvioIndisponivelException;

/**
 * Porta de saida para enviar mensagens ao cliente (voucher e lembrete de check-in).
 *
 * O projeto ainda nao tem dependencia de e-mail (spring-boot-starter-mail) nem de
 * WhatsApp. Por isso so existe CanalEnvioNaoConfigurado. Para enviar de verdade, crie
 * outra implementacao desta interface (por exemplo com JavaMailSender) e marque-a com
 * @Primary.
 */
public interface CanalEnvio {

    /**
     * Entrega a mensagem ao canal.
     *
     * @throws EnvioIndisponivelException se nao for possivel entregar. Toda falha do canal
     *         deve ser traduzida para esta excecao, sem dados pessoais na mensagem.
     */
    void enviar(MensagemEnvioDTO mensagem);
}
