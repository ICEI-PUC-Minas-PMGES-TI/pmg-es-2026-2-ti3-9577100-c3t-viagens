package backend.backend.dto;

import java.math.BigDecimal;

/**
 * Receita de um mes. O valor e BigDecimal com 2 casas (PontoSerieDTO usa long e nao serve
 * para dinheiro).
 */
public record ReceitaMensalDTO(
        int mes,
        String rotulo,
        BigDecimal valor) {
}
