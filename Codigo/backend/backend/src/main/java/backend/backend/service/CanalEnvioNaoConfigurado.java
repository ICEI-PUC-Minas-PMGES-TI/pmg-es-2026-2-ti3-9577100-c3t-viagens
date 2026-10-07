package backend.backend.service;

import backend.backend.dto.MensagemEnvioDTO;
import backend.backend.exception.CanalNaoConfiguradoException;
import org.springframework.stereotype.Component;

/**
 * Canal padrao enquanto nenhum envio real foi configurado: sempre falha. Assim o
 * sistema nunca registra um envio que nao aconteceu; o voucher fica disponivel para
 * download e o envio fica como FALHA, visivel para o Atendente.
 *
 * Ao adicionar um canal real, marque-o com @Primary (ou remova este componente), senao
 * o Spring encontrara duas implementacoes de CanalEnvio.
 */
@Component
public class CanalEnvioNaoConfigurado implements CanalEnvio {

    @Override
    public void enviar(MensagemEnvioDTO mensagem) {
        throw new CanalNaoConfiguradoException("Nenhum canal de envio configurado.");
    }
}
