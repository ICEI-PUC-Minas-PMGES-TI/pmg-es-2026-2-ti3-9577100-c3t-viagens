package backend.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Campos enviados pelo cliente ao cadastrar um alerta de preco (UC12):
 * trecho de interesse, valor-meta e ate quando o alerta vale.
 */
public record AlertaPrecoRequestDTO(
        Long clienteId,
        String origem,
        String destino,
        BigDecimal valorMeta,
        LocalDate validade) {
}
