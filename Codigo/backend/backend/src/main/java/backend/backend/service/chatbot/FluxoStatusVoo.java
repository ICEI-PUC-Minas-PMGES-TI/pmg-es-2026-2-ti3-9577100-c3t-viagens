package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import java.util.List;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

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
