package backend.backend.dto;

/**
 * Mensagem entregue a um CanalEnvio. "anexoHtml" e opcional (o voucher segue como anexo).
 *
 * O toString e sobrescrito de proposito: o padrao dos records imprimiria o e-mail do
 * cliente e o corpo da mensagem, e dados pessoais nao podem ir para log (LGPD).
 */
public record MensagemEnvioDTO(
        String destinatarioEmail,
        String assunto,
        String corpo,
        String nomeAnexo,
        String anexoHtml) {

    /**
     * O assunto vira cabecalho de e-mail: tira quebras de linha para impedir injecao de
     * cabecalhos (destino e companhia sao texto livre). O corpo e texto puro (text/plain);
     * um canal que o envie como HTML precisa escapa-lo.
     */
    public MensagemEnvioDTO {
        if (assunto != null) {
            assunto = assunto.replaceAll("[\\r\\n]+", " ");
        }
    }

    @Override
    public String toString() {
        return "MensagemEnvioDTO[assunto=" + assunto + "]";
    }
}
