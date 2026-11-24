package backend.backend.service;

import java.math.BigDecimal;

public record CalculoComissao(
        Long viagemId,
        Long fornecedorId,
        BigDecimal baseCalculo,
        BigDecimal percentualRegra,
        BigDecimal percentualAjuste,
        String justificativa,
        BigDecimal percentualAplicado,
        BigDecimal valor) {
}
