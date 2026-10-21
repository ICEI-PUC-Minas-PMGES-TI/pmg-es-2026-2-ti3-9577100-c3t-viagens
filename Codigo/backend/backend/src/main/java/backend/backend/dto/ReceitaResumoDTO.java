package backend.backend.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Resumo de receitas do Painel Administrativo (UC08): total do ano, total do ano anterior
 * (para o comparativo) e os 12 meses do ano consultado.
 */
public record ReceitaResumoDTO(
        int ano,
        BigDecimal totalAno,
        BigDecimal totalAnoAnterior,
        List<ReceitaMensalDTO> meses) {
}
