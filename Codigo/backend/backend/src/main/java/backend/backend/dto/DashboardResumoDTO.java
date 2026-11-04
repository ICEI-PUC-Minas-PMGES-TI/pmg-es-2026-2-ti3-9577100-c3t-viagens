package backend.backend.dto;

import java.util.List;

/** Resumo administrativo completo, incluindo indicadores financeiros reais. */
public record DashboardResumoDTO(
        DashboardKpisDTO kpis,
        List<PontoSerieDTO> reservasPorMes,
        List<PontoSerieDTO> novosClientesPorMes,
        List<RankingItemDTO> destinosMaisVendidos,
        FunilVendasDTO funilVendas,
        List<CotacaoPendenteDTO> cotacoesPendentes,
        List<ProximaViagemDTO> proximasViagens,
        List<ClienteInativoDTO> clientesInativos,
        FinanceiroDashboardDTO financeiro) {
}
