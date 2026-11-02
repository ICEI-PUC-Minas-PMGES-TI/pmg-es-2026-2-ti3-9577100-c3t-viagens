package backend.backend.service;

import backend.backend.dto.ComparativoTrimestreDashboardDTO;
import backend.backend.dto.FinanceiroDashboardDTO;
import backend.backend.dto.PagamentoPendenteDashboardDTO;
import backend.backend.dto.RankingItemDTO;
import backend.backend.dto.ValorCategoriaDashboardDTO;
import backend.backend.dto.ValorMensalDashboardDTO;
import backend.backend.enums.FormaPagamento;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusPagamento;
import backend.backend.enums.StatusViagem;
import backend.backend.model.Cliente;
import backend.backend.model.Pagamento;
import backend.backend.model.Viagem;
import backend.backend.repository.ClienteRepository;
import backend.backend.repository.PagamentoRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Indicadores reais da aba Financeiro e equipe. Faz uma leitura por tabela,
 * seguindo o padrao do restante do dashboard (volume pequeno de registros).
 *
 * FATURAMENTO = valor contratado das viagens CONFIRMADAS, na data do cadastro.
 * Usa valorFinal quando existe pagamento ativo; caso contrario, Viagem.valor.
 * Nao equivale a dinheiro recebido: o modelo ainda nao guarda data de quitacao.
 * Os lancamentos cancelados nao sao considerados ativos.
 */
@Service
public class FinanceiroDashboardService {
    private static final String[] MESES = {
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    };
    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final int MAX_FORNECEDORES = 6;

    private final ViagemRepository viagemRepository;
    private final PagamentoRepository pagamentoRepository;
    private final ClienteRepository clienteRepository;
    private final Clock clock;

    @Autowired
    public FinanceiroDashboardService(ViagemRepository viagemRepository,
            PagamentoRepository pagamentoRepository, ClienteRepository clienteRepository) {
        this(viagemRepository, pagamentoRepository, clienteRepository, Clock.system(FUSO_AGENCIA));
    }

    // Clock substituivel nos testes para a virada do mes/ano ser deterministica.
    FinanceiroDashboardService(ViagemRepository viagemRepository,
            PagamentoRepository pagamentoRepository, ClienteRepository clienteRepository, Clock clock) {
        this.viagemRepository = viagemRepository;
        this.pagamentoRepository = pagamentoRepository;
        this.clienteRepository = clienteRepository;
        this.clock = clock.withZone(FUSO_AGENCIA);
    }

    public FinanceiroDashboardDTO gerarResumo(int meses) {
        int mesesValidados = Math.max(1, Math.min(24, meses));
        LocalDate hoje = LocalDate.now(clock);
        YearMonth mesAtual = YearMonth.from(hoje);
        YearMonth inicio = mesAtual.minusMonths(mesesValidados - 1L);
        int anoAtual = hoje.getYear();

        List<Viagem> todas = viagemRepository.findAll();
        Map<Long, Pagamento> pagamentos = pagamentoRepository.findAll().stream()
                .collect(Collectors.toMap(Pagamento::getViagemId, Function.identity(), (primeiro, segundo) -> primeiro));
        Map<Long, String> nomes = clienteRepository.findAll().stream()
                .collect(Collectors.toMap(Cliente::getId, Cliente::getNome, (primeiro, segundo) -> primeiro));

        // Dado relevante apenas para as vendas; canceladas continuam disponiveis no grafico de status.
        List<Viagem> confirmadas = todas.stream()
                .filter(v -> v.getStatus() != StatusViagem.CANCELADA)
                .toList();
        List<Viagem> periodo = todas.stream()
                .filter(v -> v.getCriadaEm() != null)
                .filter(v -> !YearMonth.from(v.getCriadaEm()).isBefore(inicio))
                .filter(v -> !YearMonth.from(v.getCriadaEm()).isAfter(mesAtual))
                .toList();
        List<Viagem> vendasPeriodo = periodo.stream()
                .filter(v -> v.getStatus() != StatusViagem.CANCELADA)
                .toList();

        BigDecimal faturamentoMes = totalMes(confirmadas, pagamentos, mesAtual);
        BigDecimal faturamentoAnterior = totalMes(confirmadas, pagamentos, mesAtual.minusMonths(1));
        long vendasMes = confirmadas.stream()
                .filter(v -> v.getCriadaEm() != null && YearMonth.from(v.getCriadaEm()).equals(mesAtual))
                .count();
        BigDecimal ticketMedio = vendasMes == 0 ? ZERO
                : faturamentoMes.divide(BigDecimal.valueOf(vendasMes), 2, RoundingMode.HALF_UP);

        List<PagamentoPendenteDashboardDTO> pendentes = new ArrayList<>();
        BigDecimal aReceber = ZERO;
        BigDecimal vencidos = ZERO;
        for (Viagem viagem : confirmadas) {
            Pagamento p = pagamentos.get(viagem.getId());
            if (p == null || p.getStatus() != StatusPagamento.PENDENTE) continue;
            BigDecimal valor = valorSeguro(p.getValorFinal());
            aReceber = aReceber.add(valor);
            boolean vencido = p.getDataVencimento() != null && p.getDataVencimento().isBefore(hoje);
            if (vencido) vencidos = vencidos.add(valor);
            pendentes.add(new PagamentoPendenteDashboardDTO(
                    p.getId(), nomes.getOrDefault(viagem.getClienteId(), "Cliente não identificado"),
                    valor, p.getDataVencimento(), vencido ? "atrasada" : "a_vencer"));
        }
        // Primeiro as parcelas vencidas, depois as com vencimento mais proximo.
        pendentes.sort(Comparator.comparing((PagamentoPendenteDashboardDTO p) -> !"atrasada".equals(p.situacao()))
                .thenComparing(PagamentoPendenteDashboardDTO::vencimento, Comparator.nullsLast(Comparator.naturalOrder())));

        List<ValorMensalDashboardDTO> serie = new ArrayList<>();
        for (int i = 0; i < mesesValidados; i++) {
            YearMonth mes = inicio.plusMonths(i);
            serie.add(new ValorMensalDashboardDTO(
                    MESES[mes.getMonthValue() - 1] + "/" + String.format("%02d", mes.getYear() % 100),
                    totalMes(confirmadas, pagamentos, mes)));
        }

        List<ComparativoTrimestreDashboardDTO> comparativo = new ArrayList<>();
        for (int trimestre = 1; trimestre <= 4; trimestre++) {
            int tri = trimestre;
            comparativo.add(new ComparativoTrimestreDashboardDTO(
                    trimestre + "º tri",
                    List.of(totalTrimestre(confirmadas, pagamentos, anoAtual - 1, tri),
                            totalTrimestre(confirmadas, pagamentos, anoAtual, tri))));
        }

        List<RankingItemDTO> formas = vendasPeriodo.stream()
                .map(v -> pagamentos.get(v.getId()))
                .filter(p -> p != null && p.getFormaPagamento() != null && p.getStatus() != StatusPagamento.CANCELADO)
                .collect(Collectors.groupingBy(Pagamento::getFormaPagamento, Collectors.counting()))
                .entrySet().stream()
                .map(e -> new RankingItemDTO(rotuloForma(e.getKey()), e.getValue()))
                .sorted(Comparator.comparingLong(RankingItemDTO::valor).reversed())
                .toList();

        List<RankingItemDTO> fornecedores = vendasPeriodo.stream()
                .map(Viagem::getFornecedorNome)
                .filter(nome -> nome != null && !nome.isBlank())
                .collect(Collectors.groupingBy(String::trim, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry::getKey, String.CASE_INSENSITIVE_ORDER))
                .limit(MAX_FORNECEDORES)
                .map(e -> new RankingItemDTO(e.getKey(), e.getValue()))
                .toList();

        Map<String, BigDecimal> situacoes = new LinkedHashMap<>();
        situacoes.put("Pago", ZERO);
        situacoes.put("Pendente", ZERO);
        situacoes.put("Sem lançamento", ZERO);
        for (Viagem v : vendasPeriodo) {
            Pagamento p = pagamentos.get(v.getId());
            String categoria = p == null || p.getStatus() == StatusPagamento.CANCELADO
                    ? "Sem lançamento" : p.getStatus() == StatusPagamento.PAGO ? "Pago" : "Pendente";
            situacoes.merge(categoria, valorDaVenda(v, pagamentos), BigDecimal::add);
        }
        List<ValorCategoriaDashboardDTO> valores = situacoes.entrySet().stream()
                .map(e -> new ValorCategoriaDashboardDTO(e.getKey(), e.getValue()))
                .toList();

        List<RankingItemDTO> modais = vendasPeriodo.stream()
                .map(Viagem::getModalTransporte)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream()
                .map(e -> new RankingItemDTO(rotuloModal(e.getKey()), e.getValue()))
                .sorted(Comparator.comparingLong(RankingItemDTO::valor).reversed())
                .toList();

        long canceladasPeriodo = periodo.size() - vendasPeriodo.size();
        List<RankingItemDTO> statusViagens = List.of(
                new RankingItemDTO("Confirmadas", vendasPeriodo.size()),
                new RankingItemDTO("Canceladas", canceladasPeriodo));

        return new FinanceiroDashboardDTO(
                faturamentoMes, faturamentoAnterior, ticketMedio, aReceber, vencidos, vendasMes,
                periodo.size(), anoAtual, anoAtual - 1, serie, comparativo, pendentes, formas,
                fornecedores, valores, modais, statusViagens);
    }

    private BigDecimal totalMes(List<Viagem> viagens, Map<Long, Pagamento> pagamentos, YearMonth mes) {
        return viagens.stream()
                .filter(v -> v.getCriadaEm() != null && YearMonth.from(v.getCriadaEm()).equals(mes))
                .map(v -> valorDaVenda(v, pagamentos))
                .reduce(ZERO, BigDecimal::add);
    }

    private BigDecimal totalTrimestre(List<Viagem> viagens, Map<Long, Pagamento> pagamentos, int ano, int trimestre) {
        return viagens.stream()
                .filter(v -> v.getCriadaEm() != null && v.getCriadaEm().getYear() == ano)
                .filter(v -> (v.getCriadaEm().getMonthValue() - 1) / 3 + 1 == trimestre)
                .map(v -> valorDaVenda(v, pagamentos))
                .reduce(ZERO, BigDecimal::add);
    }

    private BigDecimal valorDaVenda(Viagem v, Map<Long, Pagamento> pagamentos) {
        Pagamento p = pagamentos.get(v.getId());
        if (p != null && p.getStatus() != StatusPagamento.CANCELADO && p.getValorFinal() != null)
            return valorSeguro(p.getValorFinal());
        return valorSeguro(v.getValor());
    }

    private BigDecimal valorSeguro(BigDecimal valor) {
        return valor == null ? ZERO : valor.setScale(2, RoundingMode.HALF_UP);
    }

    private String rotuloForma(FormaPagamento forma) {
        return switch (forma) {
            case PIX -> "Pix";
            case CARTAO -> "Cartão";
            case BOLETO -> "Boleto";
        };
    }

    private String rotuloModal(ModalTransporte modal) {
        return switch (modal) {
            case AEREO -> "Aéreo";
            case RODOVIARIO -> "Rodoviário";
            case MARITIMO -> "Marítimo";
            case OUTRO -> "Outro";
        };
    }
}
