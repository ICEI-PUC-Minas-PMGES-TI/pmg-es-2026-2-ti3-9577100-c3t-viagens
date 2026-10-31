package backend.backend.dto;

import backend.backend.enums.FormaPagamento;
import backend.backend.enums.StatusPagamento;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Campos do modal de financeiro (Admin > Financeiro): valor final, forma de pagamento,
 * data de vencimento (aaaa-MM-dd) e status.
 */
public record PagamentoRequestDTO(
        BigDecimal valorFinal,
        FormaPagamento formaPagamento,
        LocalDate dataVencimento,
        StatusPagamento status) {
}