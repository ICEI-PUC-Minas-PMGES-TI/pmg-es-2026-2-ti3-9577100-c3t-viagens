package backend.backend.dto;

import java.util.Map;

public record ChatbotMensagemRequestDTO(
        String mensagem,
        Map<String, String> contexto,
        Long clienteId) {
}
