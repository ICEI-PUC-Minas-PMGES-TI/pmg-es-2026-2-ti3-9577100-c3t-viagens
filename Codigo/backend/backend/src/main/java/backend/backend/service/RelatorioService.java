package backend.backend.service;

import backend.backend.dto.OpcoesRelatorioDTO;
import backend.backend.dto.RankingItemDTO;
import backend.backend.dto.RelatorioGerencialDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusPagamento;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Pagamento;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.model.Viagem;
import backend.backend.repository.PagamentoRepository;
import backend.backend.repository.SolicitacaoReservaRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Stream;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class RelatorioService {

    private static final String[] MESES = {
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    };
    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private static final BigDecimal LIMITE_FAIXA_1 = new BigDecimal("2000.00");
    private static final BigDecimal LIMITE_FAIXA_2 = new BigDecimal("5000.00");
    private static final BigDecimal LIMITE_FAIXA_3 = new BigDecimal("10000.00");
    private static final long MAX_DIAS = 731;
    private static final int MAX_FILTRO_TEXTO = 150;
    private static final int MAX_DESTINOS = 6;
    private static final String MENSAGEM_SEM_RESULTADOS =
            "Nenhum dado encontrado para os filtros informados. Altere o período ou os filtros e gere o relatório novamente.";

    private final ViagemRepository viagemRepository;
    private final SolicitacaoReservaRepository solicitacaoRepository;
    private final PagamentoRepository pagamentoRepository;
    private final Clock clock;

    @Autowired
    public RelatorioService(ViagemRepository viagemRepository,
            SolicitacaoReservaRepository solicitacaoRepository, PagamentoRepository pagamentoRepository) {
        this(viagemRepository, solicitacaoRepository, pagamentoRepository, Clock.system(FUSO_AGENCIA));
    }

    RelatorioService(ViagemRepository viagemRepository, SolicitacaoReservaRepository solicitacaoRepository,
            PagamentoRepository pagamentoRepository, Clock clock) {
        this.viagemRepository = viagemRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.pagamentoRepository = pagamentoRepository;
        this.clock = clock.withZone(FUSO_AGENCIA);
    }

    public RelatorioGerencialDTO gerar(String inicioTexto, String fimTexto, String destino,
            String fornecedor, String modalidadeTexto) {
        LocalDate inicio = lerData("inicio", inicioTexto, "inicial");
        LocalDate fim = lerData("fim", fimTexto, "final");
        if (fim.isBefore(inicio)) {
            throw new ValidacaoException("fim", "A data final não pode ser anterior à data inicial.");
        }
        if (ChronoUnit.DAYS.between(inicio, fim) + 1 > MAX_DIAS) {
            throw new ValidacaoException("fim", "O período deve ter no máximo 731 dias (2 anos).");
        }
        String destinoFiltro = textoOuNulo(destino);
        String fornecedorFiltro = textoOuNulo(fornecedor);
        if (destinoFiltro != null && destinoFiltro.length() > MAX_FILTRO_TEXTO) {
            throw new ValidacaoException("destino", "O destino deve ter no máximo 150 caracteres.");
        }
        if (fornecedorFiltro != null && fornecedorFiltro.length() > MAX_FILTRO_TEXTO) {
            throw new ValidacaoException("fornecedor", "O fornecedor deve ter no máximo 150 caracteres.");
        }
        ModalTransporte modalidade = lerModalidade(modalidadeTexto);
        String chaveDestino = destinoFiltro == null ? null : chave(destinoFiltro);
        String chaveFornecedor = fornecedorFiltro == null ? null : chave(fornecedorFiltro);

        List<SolicitacaoReserva> solicitacoes = solicitacaoRepository.findAll().stream()
                .filter(s -> noPeriodo(s.getCriadaEm(), inicio, fim))
                .filter(s -> chaveDestino == null || (s.getDestino() != null && chave(s.getDestino()).equals(chaveDestino)))
                .toList();

        Map<Long, Pagamento> pagamentos = pagamentoRepository.findAll().stream()
                .collect(Collectors.toMap(Pagamento::getViagemId, Function.identity(), (primeiro, segundo) -> primeiro));

        List<Viagem> vendas = viagemRepository.findAll().stream()
                .filter(v -> v.getStatus() != StatusViagem.CANCELADA)
                .filter(v -> noPeriodo(v.getCriadaEm(), inicio, fim))
                .filter(v -> chaveDestino == null || (v.getDestino() != null && chave(v.getDestino()).equals(chaveDestino)))
                .filter(v -> modalidade == null || v.getModalTransporte() == modalidade)
                .filter(v -> chaveFornecedor == null
                        || (v.getFornecedorNome() != null && chave(v.getFornecedorNome()).equals(chaveFornecedor)))
                .toList();

        long confirmadas = solicitacoes.stream().filter(s -> s.getStatus() == StatusSolicitacao.CONFIRMADA).count();
        double conversao = solicitacoes.isEmpty() ? 0 : Math.round((confirmadas * 1000.0) / solicitacoes.size()) / 10.0;
        BigDecimal total = vendas.stream().map(v -> valorDaVenda(v, pagamentos)).reduce(ZERO, BigDecimal::add);
        BigDecimal ticket = vendas.isEmpty() ? ZERO
                : total.divide(BigDecimal.valueOf(vendas.size()), 2, RoundingMode.HALF_UP);

        boolean semResultados = solicitacoes.isEmpty() && vendas.isEmpty();

        return new RelatorioGerencialDTO(
                new RelatorioGerencialDTO.OrigemDados(inicio, fim, destinoFiltro, fornecedorFiltro,
                        modalidade == null ? null : modalidade.name(), LocalDateTime.now(clock), limitacoes()),
                semResultados,
                semResultados ? MENSAGEM_SEM_RESULTADOS : null,
                new RelatorioGerencialDTO.Kpis(solicitacoes.size(), confirmadas, vendas.size(), conversao, total, ticket),
                demandaPorDestino(solicitacoes),
                vendasPorMes(vendas, pagamentos, inicio, fim),
                perfilClientes(vendas, pagamentos));
    }

    public OpcoesRelatorioDTO opcoes() {
        List<Viagem> viagens = viagemRepository.findAll();
        List<String> destinos = distintos(Stream.concat(
                solicitacaoRepository.findAll().stream().map(SolicitacaoReserva::getDestino),
                viagens.stream().map(Viagem::getDestino)));
        List<String> fornecedores = distintos(viagens.stream().map(Viagem::getFornecedorNome));
        List<OpcoesRelatorioDTO.Modalidade> modalidades = Arrays.stream(ModalTransporte.values())
                .map(m -> new OpcoesRelatorioDTO.Modalidade(m.name(), rotuloModal(m)))
                .toList();
        return new OpcoesRelatorioDTO(destinos, fornecedores, modalidades);
    }

    private List<String> distintos(Stream<String> nomes) {
        Map<String, String> unicos = new LinkedHashMap<>();
        nomes.filter(n -> n != null && !n.isBlank()).forEach(n -> unicos.putIfAbsent(chave(n), n.trim()));
        return unicos.values().stream().sorted(String.CASE_INSENSITIVE_ORDER).toList();
    }

    private List<RankingItemDTO> demandaPorDestino(List<SolicitacaoReserva> solicitacoes) {
        Map<String, String> rotulos = new HashMap<>();
        Map<String, Long> contagem = new HashMap<>();
        for (SolicitacaoReserva s : solicitacoes) {
            if (s.getDestino() == null || s.getDestino().isBlank()) continue;
            String chave = chave(s.getDestino());
            rotulos.putIfAbsent(chave, s.getDestino().trim());
            contagem.merge(chave, 1L, Long::sum);
        }
        return contagem.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(e -> rotulos.get(e.getKey()), String.CASE_INSENSITIVE_ORDER))
                .limit(MAX_DESTINOS)
                .map(e -> new RankingItemDTO(rotulos.get(e.getKey()), e.getValue()))
                .toList();
    }

    private List<RelatorioGerencialDTO.VendaMensal> vendasPorMes(List<Viagem> vendas,
            Map<Long, Pagamento> pagamentos, LocalDate inicio, LocalDate fim) {
        List<RelatorioGerencialDTO.VendaMensal> serie = new ArrayList<>();
        YearMonth ultimo = YearMonth.from(fim);
        for (YearMonth mes = YearMonth.from(inicio); !mes.isAfter(ultimo); mes = mes.plusMonths(1)) {
            YearMonth atual = mes;
            List<Viagem> doMes = vendas.stream()
                    .filter(v -> YearMonth.from(v.getCriadaEm()).equals(atual))
                    .toList();
            BigDecimal valor = doMes.stream().map(v -> valorDaVenda(v, pagamentos)).reduce(ZERO, BigDecimal::add);
            serie.add(new RelatorioGerencialDTO.VendaMensal(
                    atual.toString(),
                    MESES[atual.getMonthValue() - 1] + "/" + String.format("%02d", atual.getYear() % 100),
                    doMes.size(),
                    valor));
        }
        return serie;
    }

    private RelatorioGerencialDTO.PerfilClientes perfilClientes(List<Viagem> vendas, Map<Long, Pagamento> pagamentos) {
        Map<Long, BigDecimal> gasto = new HashMap<>();
        Map<Long, Long> viagens = new HashMap<>();
        for (Viagem v : vendas) {
            if (v.getClienteId() == null) continue;
            gasto.merge(v.getClienteId(), valorDaVenda(v, pagamentos), BigDecimal::add);
            viagens.merge(v.getClienteId(), 1L, Long::sum);
        }
        long ate2mil = gasto.values().stream().filter(g -> g.compareTo(LIMITE_FAIXA_1) <= 0).count();
        long ate5mil = gasto.values().stream()
                .filter(g -> g.compareTo(LIMITE_FAIXA_1) > 0 && g.compareTo(LIMITE_FAIXA_2) <= 0).count();
        long ate10mil = gasto.values().stream()
                .filter(g -> g.compareTo(LIMITE_FAIXA_2) > 0 && g.compareTo(LIMITE_FAIXA_3) <= 0).count();
        long acima = gasto.values().stream().filter(g -> g.compareTo(LIMITE_FAIXA_3) > 0).count();
        long uma = viagens.values().stream().filter(q -> q == 1).count();
        long duas = viagens.values().stream().filter(q -> q == 2).count();
        long tresOuMais = viagens.values().stream().filter(q -> q >= 3).count();
        return new RelatorioGerencialDTO.PerfilClientes(
                gasto.size(),
                List.of(new RankingItemDTO("Até R$ 2.000", ate2mil),
                        new RankingItemDTO("R$ 2.000,01 a R$ 5.000", ate5mil),
                        new RankingItemDTO("R$ 5.000,01 a R$ 10.000", ate10mil),
                        new RankingItemDTO("Acima de R$ 10.000", acima)),
                List.of(new RankingItemDTO("1 viagem", uma),
                        new RankingItemDTO("2 viagens", duas),
                        new RankingItemDTO("3 ou mais viagens", tresOuMais)));
    }

    private List<String> limitacoes() {
        return List.of(
                "A demanda por destino e a conversão contam solicitações, não vendas contratadas.",
                "Os filtros de fornecedor e modalidade valem apenas para viagens e vendas; as solicitações não possuem esses dados.",
                "O fornecedor é um texto livre digitado no cadastro da viagem; nomes escritos de formas diferentes (além de maiúsculas e acentos) aparecem como fornecedores distintos.",
                "A venda é contada no mês de cadastro da viagem e representa valor contratado, não valor recebido; viagens canceladas ficam fora.",
                "O perfil dos clientes é agregado por faixa de valor e recorrência, sem dados pessoais; o cadastro não possui cidade.",
                "No primeiro e no último mês de um período parcial, a série considera apenas os dias dentro do período; solicitações e viagens sem data de cadastro ficam fora do relatório.");
    }

    private LocalDate lerData(String campo, String texto, String adjetivo) {
        if (texto == null || texto.isBlank()) {
            throw new ValidacaoException(campo, "Informe a data " + adjetivo + " do período.");
        }
        try {
            return LocalDate.parse(texto.trim());
        } catch (DateTimeParseException e) {
            throw new ValidacaoException(campo, "Informe a data " + adjetivo + " no formato aaaa-MM-dd.");
        }
    }

    private ModalTransporte lerModalidade(String texto) {
        String valor = textoOuNulo(texto);
        if (valor == null || valor.equalsIgnoreCase("TODAS")) return null;
        try {
            return ModalTransporte.valueOf(valor.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidacaoException("modalidade", "Modalidade inválida. Use AEREO, RODOVIARIO, MARITIMO ou OUTRO.");
        }
    }

    private boolean noPeriodo(LocalDateTime data, LocalDate inicio, LocalDate fim) {
        if (data == null) return false;
        LocalDate dia = data.toLocalDate();
        return !dia.isBefore(inicio) && !dia.isAfter(fim);
    }

    private String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private String chave(String texto) {
        return Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }

    private BigDecimal valorDaVenda(Viagem v, Map<Long, Pagamento> pagamentos) {
        Pagamento p = pagamentos.get(v.getId());
        if (p != null && p.getStatus() != StatusPagamento.CANCELADO && p.getValorFinal() != null) {
            return valorSeguro(p.getValorFinal());
        }
        return valorSeguro(v.getValor());
    }

    private BigDecimal valorSeguro(BigDecimal valor) {
        return valor == null ? ZERO : valor.setScale(2, RoundingMode.HALF_UP);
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
