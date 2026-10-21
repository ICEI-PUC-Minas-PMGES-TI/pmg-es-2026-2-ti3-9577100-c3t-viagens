package backend.backend.dto;

import backend.backend.enums.StatusAlertaPreco;
import backend.backend.model.AlertaPreco;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Representacao do alerta de preco devolvida pela API, para nao expor a
 * entidade diretamente.
 */
public record AlertaPrecoResponseDTO(
        Long id,
        Long clienteId,
        String origem,
        String destino,
        BigDecimal valorMeta,
        LocalDate validade,
        StatusAlertaPreco status,
        LocalDateTime criadoEm) {

    public static AlertaPrecoResponseDTO de(AlertaPreco alerta) {
        return new AlertaPrecoResponseDTO(
                alerta.getId(),
                alerta.getClienteId(),
                alerta.getOrigem(),
                alerta.getDestino(),
                alerta.getValorMeta(),
                alerta.getValidade(),
                alerta.getStatus(),
                alerta.getCriadoEm());
    }
}
