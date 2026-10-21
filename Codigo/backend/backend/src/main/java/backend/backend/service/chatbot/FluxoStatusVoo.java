package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import java.util.List;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Regra de negocio RNF1: o sistema nao informa o status de voos (atraso, horario, cancelamento),
 * para nao gerar ansiedade com as mudancas de malha aerea. Quem pergunta isso recebe sempre a
 * mesma resposta, e nunca algum status.
 *
 * Roda antes dos outros fluxos, mas nao no meio de uma conversa que usa texto livre (triagem): assim
 * um dado digitado nela (por exemplo uma origem) nao e confundido com a pergunta. Quando o fluxo
 * em andamento so esta perguntando "qual destino?", a regra continua valendo.
 *
 * Reconhece "voo" junto de uma palavra de situacao ("status do voo", "meu voo atrasou").
 * Pergunta sobre documentos para viajar de aviao e pedido de cotacao ("orcamento de voo, horario
 * de manha") nao sao bloqueados.
 */
@Component
@Order(5)
public class FluxoStatusVoo implements ChatbotFluxo {

    static final String MSG_STATUS_VOO =
            "Por aqui não informamos o status de voos (horários, atrasos ou cancelamentos). "
                    + "Consulte diretamente a companhia aérea ou fale com a nossa equipe.";

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        String fluxoEmAndamento = requisicao.contexto().get(ChatbotOpcoes.CTX_FLUXO);
        if (fluxoEmAndamento != null && !FluxoDestinos.FLUXO.equals(fluxoEmAndamento)) {
            return false;
        }
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());
        if (ChatbotOpcoes.ehPedidoCotacao(texto)) {
            return false;
        }
        boolean falaDeVoo = ChatbotTexto.casa(texto, "voo*", "malha aerea");
        boolean falaDeSituacao = ChatbotTexto.casa(texto,
                "status", "situacao*", "atras*", "horario*", "cancelad*", "cancelou", "partiu", "chegou", "saiu", "pontual*");
        return falaDeVoo && falaDeSituacao;
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        return ChatbotMensagemResponseDTO.simples(
                List.of(MSG_STATUS_VOO),
                List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
    }
}
