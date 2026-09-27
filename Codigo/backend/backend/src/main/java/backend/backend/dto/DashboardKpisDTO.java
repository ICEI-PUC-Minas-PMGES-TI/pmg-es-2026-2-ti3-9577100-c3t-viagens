package backend.backend.dto;

/**
 * KPIs calculados a partir dos dados reais de Cliente e SolicitacaoReserva.
 * Os demais KPIs do dashboard (faturamento, ticket medio, comissoes, contas a
 * pagar/receber) dependem dos modulos de Financeiro/Fornecedores, que ainda
 * nao existem no backend, e por isso nao aparecem aqui.
 */
public record DashboardKpisDTO(
        long reservasNoPeriodo,
        long reservasPeriodoAnterior,
        double taxaConversaoPercentual,
        long totalClientes,
        long novosClientesNoPeriodo) {
}
