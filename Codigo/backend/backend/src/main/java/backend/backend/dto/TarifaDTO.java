package backend.backend.dto;

import java.math.BigDecimal;

/**
 * Uma tarifa devolvida pelo provedor de cotacao. O Atendente escolhe uma delas
 * para usar no cadastro da viagem (UC03).
 */
public record TarifaDTO(
        String companhia,
        BigDecimal valor,
        String disponibilidade) {
}
