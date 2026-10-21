package backend.backend.dto;

import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;

public record ChatbotMensagemResponseDTO(
        List<String> respostas,
        List<String> opcoes,
        Map<String, String> contexto,
        AcaoChatbot acao) {

    public static ChatbotMensagemResponseDTO simples(List<String> respostas, List<String> opcoes) {
        return new ChatbotMensagemResponseDTO(respostas, opcoes, Map.of(), AcaoChatbot.NENHUMA);
    }
}
