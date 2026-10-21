package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(10)
public class FluxoAtendente implements ChatbotFluxo {

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        if (requisicao.mensagem().contains("@")) {
            return false;
        }
        return ChatbotOpcoes.ehPedidoAtendente(ChatbotTexto.normalizar(requisicao.mensagem()));
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        return new ChatbotMensagemResponseDTO(
                List.of(ChatbotOpcoes.MSG_ENCAMINHAR),
                List.of(ChatbotOpcoes.MENU),
                Map.of(),
                AcaoChatbot.ENCAMINHAR_ATENDENTE);
    }
}
