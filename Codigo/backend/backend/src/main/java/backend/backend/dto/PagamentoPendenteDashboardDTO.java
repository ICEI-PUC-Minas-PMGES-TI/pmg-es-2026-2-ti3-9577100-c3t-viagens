package backend.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Somente pagamentos realmente lancados como PENDENTE em viagens nao canceladas. */
public record PagamentoPendenteDashboardDTO(
        Long id, String cliente, BigDecimal valor, LocalDate vencimento, String situacao) {}
