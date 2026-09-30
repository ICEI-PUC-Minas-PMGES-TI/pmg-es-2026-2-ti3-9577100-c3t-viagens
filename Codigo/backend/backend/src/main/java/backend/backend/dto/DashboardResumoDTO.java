package backend.backend.dto;

import java.util.List;

/**
 * Resumo do dashboard do admin, calculado em tempo real a partir das tabelas
 * de Cliente e SolicitacaoReserva. Nao inclui os widgets que dependem de
 * dados que o sistema ainda nao guarda (faturamento, ticket medio, comissoes,
 * contas a pagar/receber, fornecedores, vendas por atendente, tipo de
 * produto, forma de pagamento, origem do cliente) — esses continuam como
 * dados de exemplo no frontend ate que os modulos correspondentes existam.
 */
public record DashboardResumoDTO(
        DashboardKpisDTO kpis,
        List<PontoSerieDTO> reservasPorMes,
        List<PontoSerieDTO> novosClientesPorMes,
        List<RankingItemDTO> destinosMaisVendidos,
        FunilVendasDTO funilVendas,
        List<CotacaoPendenteDTO> cotacoesPendentes,
        List<ProximaViagemDTO> proximasViagens,
        List<ClienteInativoDTO> clientesInativos) {
}
