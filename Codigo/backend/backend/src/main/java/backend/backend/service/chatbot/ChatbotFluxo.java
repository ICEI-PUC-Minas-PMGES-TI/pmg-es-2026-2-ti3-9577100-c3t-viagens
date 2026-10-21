package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;

/**
 * Um "assunto" que o chatbot sabe tratar (consulta de destinos, triagem, atendente...).
 *
 * Cada fluxo e um bean do Spring; o ChatbotService recebe todos e usa o primeiro que "atende" a
 * mensagem, na ordem de @Order (numero menor primeiro). Para criar um assunto novo basta criar
 * uma classe @Component que implemente esta interface, sem mexer nas outras.
 *
 * Ordem combinada: 5 FluxoStatusVoo, 10 FluxoAtendente, 20 FluxoTriagem, 30 FluxoDestinos,
 * 40 FluxoSaudacao.
 *
 * O request ja chega validado e com o contexto copiado (nunca nulo). Ao responder, monte um
 * contexto novo: nunca devolva o contexto recebido como esta.
 */
public interface ChatbotFluxo {

    /** true se este fluxo deve tratar a mensagem (ou a conversa em andamento do contexto). */
    boolean atende(ChatbotMensagemRequestDTO requisicao);

    ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao);
}
