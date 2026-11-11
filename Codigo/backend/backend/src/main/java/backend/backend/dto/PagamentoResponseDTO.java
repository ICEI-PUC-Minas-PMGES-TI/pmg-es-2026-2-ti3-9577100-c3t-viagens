package backend.backend.dto;

import backend.backend.enums.FormaPagamento;
import backend.backend.enums.StatusPagamento;
import backend.backend.model.Pagamento;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Representacao do lancamento financeiro devolvida pela API. O campo vencido e calculado:
 * true quando o status e PENDENTE e a data de vencimento ja passou.
 */
public record PagamentoResponseDTO(
        Long id,
        Long viagemId,
        Long clienteId,
        BigDecimal valorFinal,
        FormaPagamento formaPagamento,
        LocalDate dataVencimento,
        StatusPagamento status,
        boolean vencido,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm) {

    public static PagamentoResponseDTO de(Pagamento pagamento, LocalDate hoje) {
        boolean vencido = pagamento.getStatus() == StatusPagamento.PENDENTE
                && pagamento.getDataVencimento().isBefore(hoje);
        return new PagamentoResponseDTO(
                pagamento.getId(),
                pagamento.getViagemId(),
                pagamento.getClienteId(),
                pagamento.getValorFinal(),
                pagamento.getFormaPagamento(),
                pagamento.getDataVencimento(),
                pagamento.getStatus(),
                vencido,
                pagamento.getCriadoEm(),
                pagamento.getAtualizadoEm());
    }
}