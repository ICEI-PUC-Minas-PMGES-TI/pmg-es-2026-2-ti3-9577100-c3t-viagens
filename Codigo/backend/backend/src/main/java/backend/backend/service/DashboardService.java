package backend.backend.service;

import backend.backend.dto.ClienteInativoDTO;
import backend.backend.dto.CotacaoPendenteDTO;
import backend.backend.dto.DashboardKpisDTO;
import backend.backend.dto.DashboardResumoDTO;
import backend.backend.dto.FunilVendasDTO;
import backend.backend.dto.PontoSerieDTO;
import backend.backend.dto.ProximaViagemDTO;
import backend.backend.dto.RankingItemDTO;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.model.Cliente;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.repository.ClienteRepository;
import backend.backend.repository.SolicitacaoReservaRepository;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;

/**
 * Monta o resumo do dashboard do admin a partir dos dados reais de Cliente e
 * SolicitacaoReserva (unicas tabelas que existem hoje). Os widgets que
 * dependem de Financeiro/Fornecedores/Atendentes/Funil de marketing — que o
 * diagrama de classes prevê mas o backend ainda nao implementa — ficam de
 * fora deste resumo; o frontend continua mostrando dados de exemplo para
 * eles ate esses modulos existirem.
 *
 * O volume de dados de uma agencia deste porte e pequeno, entao o calculo e
 * feito em memoria (findAll + streams), no mesmo estilo simples ja usado em
 * ClienteService.listar().
 */
@Service
public class DashboardService {

    private static final String[] MESES_ABREV = {
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
    };

    private static final int MESES_NA_SERIE_PADRAO = 6;
    private static final int MESES_NA_SERIE_MIN = 1;
    private static final int MESES_NA_SERIE_MAX = 24;
    private static final int JANELA_PROXIMAS_VIAGENS_DIAS = 30;
    private static final int DIAS_PARA_CLIENTE_INATIVO = 60;
    private static final int MAX_DESTINOS_RANKING = 6;
    private static final int MAX_CLIENTES_INATIVOS = 8;

    private final ClienteRepository clienteRepository;
    private final SolicitacaoReservaRepository solicitacaoReservaRepository;

    public DashboardService(ClienteRepository clienteRepository, SolicitacaoReservaRepository solicitacaoReservaRepository) {
        this.clienteRepository = clienteRepository;
        this.solicitacaoReservaRepository = solicitacaoReservaRepository;
    }

    public DashboardResumoDTO gerarResumo() {
        return gerarResumo(MESES_NA_SERIE_PADRAO);
    }

    /** @param meses quantidade de meses exibida nas séries temporais (faturamento, reservas, novos clientes). */
    public DashboardResumoDTO gerarResumo(int meses) {
        int mesesValidados = Math.max(MESES_NA_SERIE_MIN, Math.min(MESES_NA_SERIE_MAX, meses));

        List<Cliente> clientes = clienteRepository.findAll();
        List<SolicitacaoReserva> solicitacoes = solicitacaoReservaRepository.findAll();
        Map<Long, Cliente> clientesPorId = clientes.stream()
                .collect(Collectors.toMap(Cliente::getId, c -> c, (a, b) -> a));

        LocalDateTime agora = LocalDateTime.now();

        return new DashboardResumoDTO(
                calcularKpis(clientes, solicitacoes, agora),
                serieMensal(solicitacoes, SolicitacaoReserva::getCriadaEm, mesesValidados),
                serieMensal(clientes, Cliente::getDataCadastro, mesesValidados),
                destinosMaisVendidos(solicitacoes),
                calcularFunil(solicitacoes),
                cotacoesPendentes(solicitacoes, clientesPorId, agora),
                proximasViagens(solicitacoes, clientesPorId),
                clientesInativos(clientes, solicitacoes, agora));
    }

    private DashboardKpisDTO calcularKpis(List<Cliente> clientes, List<SolicitacaoReserva> solicitacoes, LocalDateTime agora) {
        LocalDateTime inicioMesAtual = agora.toLocalDate().withDayOfMonth(1).atStartOfDay();
        LocalDateTime inicioMesAnterior = inicioMesAtual.minusMonths(1);

        long reservasMesAtual = contarNoIntervalo(solicitacoes, SolicitacaoReserva::getCriadaEm, inicioMesAtual, agora);
        long reservasMesAnterior = contarNoIntervalo(solicitacoes, SolicitacaoReserva::getCriadaEm, inicioMesAnterior, inicioMesAtual);

        long confirmadas = solicitacoes.stream().filter(s -> s.getStatus() == StatusSolicitacao.CONFIRMADA).count();
        double taxaConversao = solicitacoes.isEmpty() ? 0 : Math.round((confirmadas * 1000.0) / solicitacoes.size()) / 10.0;

        long novosClientesMesAtual = contarNoIntervalo(clientes, Cliente::getDataCadastro, inicioMesAtual, agora);

        return new DashboardKpisDTO(reservasMesAtual, reservasMesAnterior, taxaConversao, clientes.size(), novosClientesMesAtual);
    }

    private <T> long contarNoIntervalo(List<T> itens, Function<T, LocalDateTime> dataDe, LocalDateTime inicio, LocalDateTime fim) {
        return itens.stream()
                .map(dataDe)
                .filter(data -> data != null && !data.isBefore(inicio) && data.isBefore(fim))
                .count();
    }

    private <T> List<PontoSerieDTO> serieMensal(List<T> itens, Function<T, LocalDateTime> dataDe, int meses) {
        YearMonth mesAtual = YearMonth.now();

        return IntStream.rangeClosed(0, meses - 1)
                .mapToObj(i -> mesAtual.minusMonths((long) meses - 1 - i))
                .map(mes -> {
                    long total = itens.stream()
                            .map(dataDe)
                            .filter(data -> data != null && YearMonth.from(data).equals(mes))
                            .count();
                    return new PontoSerieDTO(MESES_ABREV[mes.getMonthValue() - 1], total);
                })
                .toList();
    }

    private List<RankingItemDTO> destinosMaisVendidos(List<SolicitacaoReserva> solicitacoes) {
        return solicitacoes.stream()
                .filter(s -> s.getDestino() != null && !s.getDestino().isBlank())
                .collect(Collectors.groupingBy(SolicitacaoReserva::getDestino, Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(MAX_DESTINOS_RANKING)
                .map(entry -> new RankingItemDTO(entry.getKey(), entry.getValue()))
                .toList();
    }

    private FunilVendasDTO calcularFunil(List<SolicitacaoReserva> solicitacoes) {
        long cotacoesRecebidas = solicitacoes.size();
        long emAtendimento = solicitacoes.stream()
                .filter(s -> s.getStatus() == StatusSolicitacao.EM_ANALISE || s.getStatus() == StatusSolicitacao.CONFIRMADA)
                .count();
        long reservasFechadas = solicitacoes.stream().filter(s -> s.getStatus() == StatusSolicitacao.CONFIRMADA).count();
        return new FunilVendasDTO(cotacoesRecebidas, emAtendimento, reservasFechadas);
    }

    private List<CotacaoPendenteDTO> cotacoesPendentes(
            List<SolicitacaoReserva> solicitacoes, Map<Long, Cliente> clientesPorId, LocalDateTime agora) {
        return solicitacoes.stream()
                .filter(s -> s.getStatus() == StatusSolicitacao.PENDENTE || s.getStatus() == StatusSolicitacao.EM_ANALISE)
                .sorted(Comparator.comparing(SolicitacaoReserva::getCriadaEm, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(s -> new CotacaoPendenteDTO(
                        s.getId(),
                        nomeCliente(clientesPorId, s.getClienteId()),
                        s.getDestino(),
                        s.getDataIda(),
                        s.getCriadaEm() == null ? 0 : Duration.between(s.getCriadaEm(), agora).toDays(),
                        s.getStatus(),
                        s.getPacoteNome()))
                .toList();
    }

    private List<ProximaViagemDTO> proximasViagens(List<SolicitacaoReserva> solicitacoes, Map<Long, Cliente> clientesPorId) {
        LocalDate hoje = LocalDate.now();
        LocalDate limite = hoje.plusDays(JANELA_PROXIMAS_VIAGENS_DIAS);

        return solicitacoes.stream()
                .filter(s -> s.getStatus() != StatusSolicitacao.CANCELADA)
                .filter(s -> s.getDataIda() != null && !s.getDataIda().isBefore(hoje) && !s.getDataIda().isAfter(limite))
                .sorted(Comparator.comparing(SolicitacaoReserva::getDataIda))
                .map(s -> new ProximaViagemDTO(
                        s.getId(),
                        nomeCliente(clientesPorId, s.getClienteId()),
                        s.getDestino(),
                        s.getDataIda(),
                        ChronoUnit.DAYS.between(hoje, s.getDataIda())))
                .toList();
    }

    private List<ClienteInativoDTO> clientesInativos(List<Cliente> clientes, List<SolicitacaoReserva> solicitacoes, LocalDateTime agora) {
        Map<Long, List<SolicitacaoReserva>> solicitacoesPorCliente = solicitacoes.stream()
                .filter(s -> s.getClienteId() != null)
                .collect(Collectors.groupingBy(SolicitacaoReserva::getClienteId));

        return clientes.stream()
                .map(cliente -> {
                    List<SolicitacaoReserva> doCliente = solicitacoesPorCliente.getOrDefault(cliente.getId(), List.of());
                    LocalDateTime ultimaAtividade = doCliente.stream()
                            .map(SolicitacaoReserva::getCriadaEm)
                            .filter(data -> data != null)
                            .max(Comparator.naturalOrder())
                            .orElse(cliente.getDataCadastro());
                    Long diasSemAtividade = ultimaAtividade == null ? null : Duration.between(ultimaAtividade, agora).toDays();
                    return new ClienteInativoDTO(cliente.getId(), cliente.getNome(), diasSemAtividade, doCliente.size());
                })
                .filter(dto -> dto.diasSemAtividade() == null || dto.diasSemAtividade() >= DIAS_PARA_CLIENTE_INATIVO)
                .sorted(Comparator.comparing(ClienteInativoDTO::diasSemAtividade, Comparator.nullsFirst(Comparator.reverseOrder())))
                .limit(MAX_CLIENTES_INATIVOS)
                .toList();
    }

    private String nomeCliente(Map<Long, Cliente> clientesPorId, Long clienteId) {
        Cliente cliente = clienteId == null ? null : clientesPorId.get(clienteId);
        return cliente == null ? "Cliente não identificado" : cliente.getNome();
    }
}