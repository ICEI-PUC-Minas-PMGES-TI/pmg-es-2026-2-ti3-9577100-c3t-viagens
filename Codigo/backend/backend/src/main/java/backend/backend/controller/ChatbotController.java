package backend.backend.controller;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.service.chatbot.ChatbotService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Chatbot de atendimento do site.
 *
 * ATENCAO: e um endpoint publico (visitante conversa sem login, como /api/**). Por isso a mensagem
 * e o contexto tem tamanho maximo e nada do que chega e confiado. Nao ha limite de requisicoes por
 * IP: quando houver autenticacao ou um limitador, ele deve ser aplicado aqui.
 */
@RestController
@RequestMapping("/api/chatbot")
public class ChatbotController {

    private final ChatbotService chatbotService;

    public ChatbotController(ChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @PostMapping("/mensagem")
    public ResponseEntity<ChatbotMensagemResponseDTO> enviarMensagem(@RequestBody ChatbotMensagemRequestDTO dto) {
        return ResponseEntity.ok(chatbotService.responder(dto));
    }
}
