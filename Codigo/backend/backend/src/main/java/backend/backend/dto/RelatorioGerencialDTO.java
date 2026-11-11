package backend.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record RelatorioGerencialDTO(
        OrigemDados origemDados,
        boolean semResultados,
        String mensagem,
        Kpis kpis,
        List<RankingItemDTO> demandaPorDestino,
        List<VendaMensal> vendasPorMes,
        PerfilClientes perfilClientes) {

    public record OrigemDados(
            LocalDate inicio,
            LocalDate fim,
            String destino,
            String fornecedor,
            String modalidade,
            LocalDateTime geradoEm,
            List<String> limitacoes) {
    }

    public record Kpis(
            long solicitacoes,
            long solicitacoesConfirmadas,
            long viagensContratadas,
            double conversaoPercentual,
            BigDecimal totalVendas,
            BigDecimal ticketMedio) {
    }

    public record VendaMensal(
            String mes,
            String rotulo,
            long viagens,
            BigDecimal valor) {
    }

    public record PerfilClientes(
            long totalClientes,
            List<RankingItemDTO> faixasDeValor,
            List<RankingItemDTO> recorrencia) {
    }
}
