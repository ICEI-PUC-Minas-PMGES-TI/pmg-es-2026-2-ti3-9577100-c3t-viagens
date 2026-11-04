package backend.backend.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Financeiro do dashboard, calculado a partir de Viagem e Pagamento.
 * Vendas usam a data de cadastro da viagem, NAO a data de recebimento (que nao e armazenada).
 * Em aberto/vencidos consideram a situacao atual de todos os pagamentos validos.
 */
public record FinanceiroDashboardDTO(
        BigDecimal faturamentoMes,
        BigDecimal faturamentoMesAnterior,
        BigDecimal ticketMedioMes,
        BigDecimal contasAReceber,
        BigDecimal pagamentosVencidos,
        long quantidadeVendasMes,
        long viagensNoPeriodo,
        int anoAtual,
        int anoAnterior,
        List<ValorMensalDashboardDTO> faturamentoMensal,
        List<ComparativoTrimestreDashboardDTO> comparativoTrimestral,
        List<PagamentoPendenteDashboardDTO> pagamentosPendentes,
        List<RankingItemDTO> formasPagamento,
        List<RankingItemDTO> fornecedoresMaisUtilizados,
        List<ValorCategoriaDashboardDTO> situacaoValores,
        List<RankingItemDTO> modaisTransporte,
        List<RankingItemDTO> statusViagens) {}
