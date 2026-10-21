package backend.backend.dto;

import java.util.Map;

/**
 * Mensagem enviada pelo frontend ao chatbot.
 *
 * O servidor nao guarda a conversa: "contexto" e um mapa que o frontend devolve a cada mensagem
 * (guarda, por exemplo, o passo da triagem e os campos ja coletados). Como vem do navegador, nada
 * nele e confiavel: os fluxos validam tudo de novo. "clienteId" e opcional (visitante nao tem).
 */
public record ChatbotMensagemRequestDTO(
        String mensagem,
        Map<String, String> contexto,
        Long clienteId) {
}
