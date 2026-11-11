package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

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
import java.lang.reflect.RecordComponent;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class RelatorioServiceTest {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private ViagemRepository viagemRepository;
    private SolicitacaoReservaRepository solicitacaoRepository;
    private PagamentoRepository pagamentoRepository;
    private RelatorioService service;
    private long proximoId;

    @BeforeEach
    void preparar() {
        viagemRepository = mock(ViagemRepository.class);
        solicitacaoRepository = mock(SolicitacaoReservaRepository.class);
        pagamentoRepository = mock(PagamentoRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-10T15:00:00Z"), FUSO);
        service = new RelatorioService(viagemRepository, solicitacaoRepository, pagamentoRepository, clock);
        proximoId = 1;
        dados(List.of(), List.of(), List.of());
    }

    private void dados(List<Viagem> viagens, List<SolicitacaoReserva> solicitacoes, List<Pagamento> pagamentos) {
        when(viagemRepository.findAll()).thenReturn(viagens);
        when(solicitacaoRepository.findAll()).thenReturn(solicitacoes);
        when(pagamentoRepository.findAll()).thenReturn(pagamentos);
    }

    private Viagem viagem(long clienteId, String destino, String criadaEm, String valor, ModalTransporte modal,
            String fornecedor, StatusViagem status) {
        Viagem v = new Viagem();
        v.setId(proximoId++);
        v.setClienteId(clienteId);
        v.setDestino(destino);
        v.setCriadaEm(LocalDateTime.parse(criadaEm));
        v.setValor(valor == null ? null : new BigDecimal(valor));
        v.setModalTransporte(modal);
        v.setFornecedorNome(fornecedor);
        v.setStatus(status);
        return v;
    }

    private Viagem viagem(long clienteId, String destino, String criadaEm, String valor) {
        return viagem(clienteId, destino, criadaEm, valor, ModalTransporte.AEREO, "Alfa", StatusViagem.CONFIRMADA);
    }

    private SolicitacaoReserva solicitacao(String destino, String criadaEm, StatusSolicitacao status) {
        SolicitacaoReserva s = new SolicitacaoReserva();
        s.setId(proximoId++);
        s.setDestino(destino);
        s.setCriadaEm(LocalDateTime.parse(criadaEm));
        s.setStatus(status);
        return s;
    }

    private Pagamento pagamento(Viagem viagem, String valorFinal, StatusPagamento status) {
        Pagamento p = new Pagamento();
        p.setId(proximoId++);
        p.setViagemId(viagem.getId());
        p.setValorFinal(new BigDecimal(valorFinal));
        p.setStatus(status);
        return p;
    }

    private RelatorioGerencialDTO outubro() {
        return service.gerar("2026-10-01", "2026-10-31", null, null, null);
    }

    @Test
    void filtrosDeTextoMuitoLongosSaoRecusados() {
        String longo = "a".repeat(151);

        ValidacaoException destino = assertThrows(ValidacaoException.class,
                () -> service.gerar("2026-10-01", "2026-10-31", longo, null, null));
        ValidacaoException fornecedor = assertThrows(ValidacaoException.class,
                () -> service.gerar("2026-10-01", "2026-10-31", null, longo, null));

        assertEquals("destino", destino.getCampo());
        assertEquals("fornecedor", fornecedor.getCampo());
        assertEquals(150, "a".repeat(150).length());
        assertEquals(0, service.gerar("2026-10-01", "2026-10-31", "a".repeat(150), null, null).kpis().solicitacoes());
    }

    @Test
    void periodoAusenteOuEmBrancoEhRecusado() {
        ValidacaoException semInicio = assertThrows(ValidacaoException.class,
                () -> service.gerar(null, "2026-10-31", null, null, null));
        ValidacaoException semFim = assertThrows(ValidacaoException.class,
                () -> service.gerar("2026-10-01", "  ", null, null, null));

        assertEquals("inicio", semInicio.getCampo());
        assertEquals("fim", semFim.getCampo());
    }

    @Test
    void dataForaDoFormatoEhRecusada() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.gerar("01/10/2026", "2026-10-31", null, null, null));

        assertEquals("inicio", erro.getCampo());
        assertTrue(erro.getMessage().contains("aaaa-MM-dd"));
    }

    @Test
    void dataFinalAnteriorAInicialEhRecusada() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.gerar("2026-10-31", "2026-10-01", null, null, null));

        assertEquals("fim", erro.getCampo());
    }

    @Test
    void periodoMaiorQueDoisAnosEhRecusadoMasExatos731DiasPassam() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.gerar("2024-01-01", "2026-01-02", null, null, null));

        assertEquals("fim", erro.getCampo());
        assertEquals(24, service.gerar("2024-01-01", "2025-12-31", null, null, null).vendasPorMes().size());
    }

    @Test
    void modalidadeInvalidaEhRecusadaETodasEquivaleASemFiltro() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.gerar("2026-10-01", "2026-10-31", null, null, "NAVIO"));

        assertEquals("modalidade", erro.getCampo());
        assertNull(service.gerar("2026-10-01", "2026-10-31", null, null, "TODAS").origemDados().modalidade());
    }

    @Test
    void semDadosDevolveZerosEMensagemSemErro() {
        RelatorioGerencialDTO relatorio = outubro();

        assertTrue(relatorio.semResultados());
        assertNotNull(relatorio.mensagem());
        assertEquals(0, relatorio.kpis().solicitacoes());
        assertEquals(0, relatorio.kpis().viagensContratadas());
        assertEquals(0.0, relatorio.kpis().conversaoPercentual());
        assertEquals(new BigDecimal("0.00"), relatorio.kpis().totalVendas());
        assertEquals(new BigDecimal("0.00"), relatorio.kpis().ticketMedio());
        assertTrue(relatorio.demandaPorDestino().isEmpty());
        assertEquals(1, relatorio.vendasPorMes().size());
        assertEquals(new BigDecimal("0.00"), relatorio.vendasPorMes().get(0).valor());
        assertEquals(0, relatorio.perfilClientes().totalClientes());
    }

    @Test
    void viagemCanceladaFicaForaDasVendas() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-05T10:00:00", "1000.00"),
                viagem(2, "Lisboa", "2026-10-06T10:00:00", "9999.00", ModalTransporte.AEREO, "Alfa", StatusViagem.CANCELADA)),
                List.of(), List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertEquals(1, relatorio.kpis().viagensContratadas());
        assertEquals(new BigDecimal("1000.00"), relatorio.kpis().totalVendas());
    }

    @Test
    void statusNuloContaComoConfirmada() {
        Viagem antiga = viagem(1, "Lisboa", "2026-10-05T10:00:00", "800.00", ModalTransporte.AEREO, "Alfa", null);
        dados(List.of(antiga), List.of(), List.of());

        assertEquals(1, outubro().kpis().viagensContratadas());
    }

    @Test
    void somaDeCentavosNaoPerdePrecisaoETicketUsaMeiaParaCima() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-05T10:00:00", "0.10"),
                viagem(2, "Lisboa", "2026-10-06T10:00:00", "0.20")),
                List.of(), List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertEquals(new BigDecimal("0.30"), relatorio.kpis().totalVendas());
        assertEquals(new BigDecimal("0.15"), relatorio.kpis().ticketMedio());
    }

    @Test
    void ticketMedioArredondaParaDuasCasas() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-05T10:00:00", "100.00"),
                viagem(2, "Lisboa", "2026-10-06T10:00:00", "100.00"),
                viagem(3, "Lisboa", "2026-10-07T10:00:00", "100.01")),
                List.of(), List.of());

        assertEquals(new BigDecimal("100.00"), outubro().kpis().ticketMedio());
    }

    @Test
    void ticketMedioComZeroViagensNaoDividePorZeroMesmoComSolicitacoes() {
        dados(List.of(), List.of(solicitacao("Lisboa", "2026-10-05T10:00:00", StatusSolicitacao.PENDENTE)), List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertFalse(relatorio.semResultados());
        assertEquals(new BigDecimal("0.00"), relatorio.kpis().ticketMedio());
    }

    @Test
    void pagamentoAtivoSubstituiOValorDaViagem() {
        Viagem viagem = viagem(1, "Lisboa", "2026-10-05T10:00:00", "1000.00");
        dados(List.of(viagem), List.of(), List.of(pagamento(viagem, "850.50", StatusPagamento.PENDENTE)));

        assertEquals(new BigDecimal("850.50"), outubro().kpis().totalVendas());
    }

    @Test
    void pagamentoCanceladoUsaOValorDaViagem() {
        Viagem viagem = viagem(1, "Lisboa", "2026-10-05T10:00:00", "1000.00");
        dados(List.of(viagem), List.of(), List.of(pagamento(viagem, "850.50", StatusPagamento.CANCELADO)));

        assertEquals(new BigDecimal("1000.00"), outubro().kpis().totalVendas());
    }

    @Test
    void viagemSemValorContaZero() {
        dados(List.of(viagem(1, "Lisboa", "2026-10-05T10:00:00", null)), List.of(), List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertEquals(1, relatorio.kpis().viagensContratadas());
        assertEquals(new BigDecimal("0.00"), relatorio.kpis().totalVendas());
    }

    @Test
    void periodoEhInclusivoNasDuasPontasEIgnoraForaDele() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-09-30T23:59:59", "100.00"),
                viagem(2, "Lisboa", "2026-10-01T00:00:00", "200.00"),
                viagem(3, "Lisboa", "2026-10-31T23:59:59", "300.00"),
                viagem(4, "Lisboa", "2026-11-01T00:00:00", "400.00")),
                List.of(), List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertEquals(2, relatorio.kpis().viagensContratadas());
        assertEquals(new BigDecimal("500.00"), relatorio.kpis().totalVendas());
    }

    @Test
    void conversaoEhConfirmadasSobreSolicitacoesDoPeriodo() {
        dados(List.of(), List.of(
                solicitacao("Lisboa", "2026-10-02T10:00:00", StatusSolicitacao.CONFIRMADA),
                solicitacao("Lisboa", "2026-10-03T10:00:00", StatusSolicitacao.PENDENTE),
                solicitacao("Paris", "2026-10-04T10:00:00", StatusSolicitacao.CANCELADA),
                solicitacao("Paris", "2026-09-04T10:00:00", StatusSolicitacao.CONFIRMADA)),
                List.of());

        RelatorioGerencialDTO relatorio = outubro();

        assertEquals(3, relatorio.kpis().solicitacoes());
        assertEquals(1, relatorio.kpis().solicitacoesConfirmadas());
        assertEquals(33.3, relatorio.kpis().conversaoPercentual());
    }

    @Test
    void conversaoNuncaPassaDeCemPorCento() {
        dados(List.of(), List.of(
                solicitacao("Lisboa", "2026-10-02T10:00:00", StatusSolicitacao.CONFIRMADA),
                solicitacao("Lisboa", "2026-10-03T10:00:00", StatusSolicitacao.CONFIRMADA)),
                List.of());

        assertEquals(100.0, outubro().kpis().conversaoPercentual());
    }

    @Test
    void demandaPorDestinoContaSolicitacoesAgrupaSemCaixaENemAcentoELimitaEmSeis() {
        List<SolicitacaoReserva> solicitacoes = new ArrayList<>();
        solicitacoes.add(solicitacao("São Paulo", "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE));
        solicitacoes.add(solicitacao("sao paulo", "2026-10-03T10:00:00", StatusSolicitacao.PENDENTE));
        solicitacoes.add(solicitacao("Lisboa", "2026-10-04T10:00:00", StatusSolicitacao.PENDENTE));
        for (String destino : List.of("Paris", "Roma", "Madri", "Porto", "Recife")) {
            solicitacoes.add(solicitacao(destino, "2026-10-05T10:00:00", StatusSolicitacao.PENDENTE));
        }
        dados(List.of(), solicitacoes, List.of());

        List<RankingItemDTO> demanda = outubro().demandaPorDestino();

        assertEquals(6, demanda.size());
        assertEquals("São Paulo", demanda.get(0).rotulo());
        assertEquals(2, demanda.get(0).valor());
        assertEquals("Lisboa", demanda.get(1).rotulo());
    }

    @Test
    void demandaNaoDependeDeFornecedorNemModalidade() {
        dados(List.of(), List.of(solicitacao("Lisboa", "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE)), List.of());

        RelatorioGerencialDTO relatorio = service.gerar("2026-10-01", "2026-10-31", null, "Fornecedor X", "MARITIMO");

        assertEquals(1, relatorio.kpis().solicitacoes());
        assertEquals(0, relatorio.kpis().viagensContratadas());
    }

    @Test
    void filtroDeDestinoVaiParaSolicitacoesEViagensSemCaixaENemAcentos() {
        dados(List.of(
                viagem(1, "São Paulo", "2026-10-05T10:00:00", "100.00"),
                viagem(2, "Lisboa", "2026-10-05T10:00:00", "200.00")),
                List.of(
                        solicitacao("sao paulo", "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE),
                        solicitacao("Lisboa", "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE)),
                List.of());

        RelatorioGerencialDTO relatorio = service.gerar("2026-10-01", "2026-10-31", "SÃO PAULO", null, null);

        assertEquals(1, relatorio.kpis().solicitacoes());
        assertEquals(1, relatorio.kpis().viagensContratadas());
        assertEquals(new BigDecimal("100.00"), relatorio.kpis().totalVendas());
        assertEquals("SÃO PAULO", relatorio.origemDados().destino());
    }

    @Test
    void filtroDeFornecedorEModalidadeValeSoParaViagens() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-05T10:00:00", "100.00", ModalTransporte.AEREO, "Consolidadora Alfa", StatusViagem.CONFIRMADA),
                viagem(2, "Lisboa", "2026-10-05T10:00:00", "200.00", ModalTransporte.RODOVIARIO, "Consolidadora Alfa", StatusViagem.CONFIRMADA),
                viagem(3, "Lisboa", "2026-10-05T10:00:00", "400.00", ModalTransporte.AEREO, "Beta", StatusViagem.CONFIRMADA)),
                List.of(), List.of());

        RelatorioGerencialDTO relatorio = service.gerar("2026-10-01", "2026-10-31", null, "consolidadora alfa", "aereo");

        assertEquals(1, relatorio.kpis().viagensContratadas());
        assertEquals(new BigDecimal("100.00"), relatorio.kpis().totalVendas());
        assertEquals("AEREO", relatorio.origemDados().modalidade());
        assertEquals("consolidadora alfa", relatorio.origemDados().fornecedor());
    }

    @Test
    void vendasPorMesCobremTodosOsMesesDoPeriodoComZeros() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-08-10T10:00:00", "100.00"),
                viagem(2, "Lisboa", "2026-10-10T10:00:00", "300.00"),
                viagem(3, "Lisboa", "2026-10-11T10:00:00", "50.00")),
                List.of(), List.of());

        List<RelatorioGerencialDTO.VendaMensal> serie =
                service.gerar("2026-08-15", "2026-10-31", null, null, null).vendasPorMes();

        assertEquals(3, serie.size());
        assertEquals("2026-08", serie.get(0).mes());
        assertEquals("Ago/26", serie.get(0).rotulo());
        assertEquals(0, serie.get(0).viagens());
        assertEquals(new BigDecimal("0.00"), serie.get(1).valor());
        assertEquals(2, serie.get(2).viagens());
        assertEquals(new BigDecimal("350.00"), serie.get(2).valor());
    }

    @Test
    void perfilAgrupaPorFaixaDeValorERecorrenciaSemIdentificarPessoas() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-02T10:00:00", "2000.00"),
                viagem(2, "Lisboa", "2026-10-03T10:00:00", "2000.01"),
                viagem(3, "Lisboa", "2026-10-04T10:00:00", "5000.00"),
                viagem(4, "Lisboa", "2026-10-05T10:00:00", "5000.01"),
                viagem(5, "Lisboa", "2026-10-06T10:00:00", "10000.00"),
                viagem(6, "Lisboa", "2026-10-07T10:00:00", "10000.01"),
                viagem(6, "Lisboa", "2026-10-08T10:00:00", "1.00"),
                viagem(6, "Lisboa", "2026-10-09T10:00:00", "1.00")),
                List.of(), List.of());

        RelatorioGerencialDTO.PerfilClientes perfil = outubro().perfilClientes();

        assertEquals(6, perfil.totalClientes());
        assertEquals(List.of(1L, 2L, 2L, 1L), perfil.faixasDeValor().stream().map(RankingItemDTO::valor).toList());
        assertEquals(List.of(5L, 0L, 1L), perfil.recorrencia().stream().map(RankingItemDTO::valor).toList());
    }

    @Test
    void perfilEmTodasAsFaixasMesmoSemClientes() {
        RelatorioGerencialDTO.PerfilClientes perfil = outubro().perfilClientes();

        assertEquals(4, perfil.faixasDeValor().size());
        assertEquals(3, perfil.recorrencia().size());
        assertTrue(perfil.faixasDeValor().stream().allMatch(f -> f.valor() == 0));
    }

    @Test
    void relatorioNaoExpoeDadosPessoais() {
        List<String> componentes = new ArrayList<>();
        coletar(RelatorioGerencialDTO.class, componentes);

        for (String nome : componentes) {
            String minusculo = nome.toLowerCase();
            assertFalse(minusculo.contains("cpf") || minusculo.contains("email") || minusculo.contains("telefone")
                    || minusculo.contains("documento") || minusculo.equals("nome") || minusculo.contains("clienteid"),
                    "campo pessoal no relatório: " + nome);
        }
        assertTrue(componentes.contains("perfilClientes"));
    }

    private void coletar(Class<?> tipo, List<String> nomes) {
        for (RecordComponent componente : tipo.getRecordComponents()) {
            nomes.add(componente.getName());
            Class<?> classe = componente.getType();
            if (classe.isRecord()) coletar(classe, nomes);
            if (componente.getGenericType() instanceof java.lang.reflect.ParameterizedType parametrizado) {
                for (java.lang.reflect.Type argumento : parametrizado.getActualTypeArguments()) {
                    if (argumento instanceof Class<?> c && c.isRecord()) coletar(c, nomes);
                }
            }
        }
    }

    @Test
    void origemDosDadosTrazPeriodoFiltrosHoraEPelasMenosUmaLimitacao() {
        RelatorioGerencialDTO.OrigemDados origem = service.gerar("2026-10-01", "2026-10-31", " Lisboa ", null, null).origemDados();

        assertEquals("2026-10-01", origem.inicio().toString());
        assertEquals("2026-10-31", origem.fim().toString());
        assertEquals("Lisboa", origem.destino());
        assertNull(origem.fornecedor());
        assertEquals(LocalDateTime.parse("2026-11-10T12:00:00"), origem.geradoEm());
        assertTrue(origem.limitacoes().size() >= 4);
    }

    @Test
    void opcoesListamDestinosEFornecedoresDistintosEModalidades() {
        dados(List.of(
                viagem(1, "Lisboa", "2026-10-05T10:00:00", "100.00", ModalTransporte.AEREO, "Alfa", StatusViagem.CONFIRMADA),
                viagem(2, "são paulo", "2026-10-05T10:00:00", "100.00", ModalTransporte.AEREO, "alfa", StatusViagem.CONFIRMADA),
                viagem(3, "Paris", "2026-10-05T10:00:00", "100.00", ModalTransporte.AEREO, " ", StatusViagem.CONFIRMADA)),
                List.of(solicitacao("Sao Paulo", "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE),
                        solicitacao(null, "2026-10-02T10:00:00", StatusSolicitacao.PENDENTE)),
                List.of());

        OpcoesRelatorioDTO opcoes = service.opcoes();

        assertEquals(List.of("Lisboa", "Paris", "Sao Paulo"), opcoes.destinos());
        assertEquals(List.of("Alfa"), opcoes.fornecedores());
        assertEquals(4, opcoes.modalidades().size());
        assertEquals("Aéreo", opcoes.modalidades().get(0).rotulo());
    }
}
