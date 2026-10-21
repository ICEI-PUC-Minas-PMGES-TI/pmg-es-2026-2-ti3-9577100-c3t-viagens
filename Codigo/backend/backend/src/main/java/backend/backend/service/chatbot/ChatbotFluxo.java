package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;

public interface ChatbotFluxo {

    boolean atende(ChatbotMensagemRequestDTO requisicao);

    ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao);
}
