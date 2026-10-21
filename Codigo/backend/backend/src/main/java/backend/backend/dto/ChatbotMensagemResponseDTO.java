package backend.backend.dto;

import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;

/**
 * Resposta do chatbot. Cada item de "respostas" vira um balao de texto; "opcoes" sao botoes
 * rapidos (o frontend envia o rotulo como a proxima mensagem); "contexto" e o novo contexto que o
 * frontend deve devolver na proxima mensagem (vazio quando nao ha conversa em andamento).
 *
 * Os textos sao texto puro: o frontend deve exibi-los como texto, nunca como HTML.
 */
public record ChatbotMensagemResponseDTO(
        List<String> respostas,
        List<String> opcoes,
        Map<String, String> contexto,
        AcaoChatbot acao) {

    /** Resposta simples: so texto e botoes, sem conversa em andamento e sem acao especial. */
    public static ChatbotMensagemResponseDTO simples(List<String> respostas, List<String> opcoes) {
        return new ChatbotMensagemResponseDTO(respostas, opcoes, Map.of(), AcaoChatbot.NENHUMA);
    }
}
