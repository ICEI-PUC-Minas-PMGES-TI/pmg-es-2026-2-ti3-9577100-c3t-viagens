package backend.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import backend.backend.dto.PacoteViagemRequestDTO;
import backend.backend.dto.SolicitacaoPacoteRequestDTO;
import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.PacoteViagem;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.repository.PacoteViagemRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class PacoteViagemServiceTest {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final LocalDate HOJE = LocalDate.of(2026, 10, 29);

    private PacoteViagemRepository repository;
    private SolicitacaoReservaService solicitacoes;
    private PacoteViagemService service;

    @BeforeEach
    void preparar() {
        repository = mock(PacoteViagemRepository.class);
        solicitacoes = mock(SolicitacaoReservaService.class);
        Clock relogio = Clock.fixed(HOJE.atTime(10, 0).atZone(FUSO).toInstant(), FUSO);
        service = new PacoteViagemService(repository, solicitacoes, relogio);
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private PacoteViagemRequestDTO pedido() {
        return new PacoteViagemRequestDTO("Semana em Lisboa", "Lisboa", "Roteiro clássico",
                new BigDecimal("7"), ModalTransporte.AEREO, "TAP", "Consolidadora X",
                new BigDecimal("5990.00"), "Aéreo, hotel e traslados", null, null, null);
    }

    private PacoteViagemRequestDTO pedido(String nome, String destino, String noites, String valor) {
        PacoteViagemRequestDTO base = pedido();
        return new PacoteViagemRequestDTO(nome, destino, base.descricao(),
                noites == null ? null : new BigDecimal(noites), base.modalTransporte(), base.companhia(),
                base.fornecedorNome(), valor == null ? null : new BigDecimal(valor), base.itensIncluidos(),
                base.disponivelDe(), base.disponivelAte(), base.ativo());
    }

    private PacoteViagem pacote(boolean ativo, LocalDate de, LocalDate ate) {
        PacoteViagem pacote = new PacoteViagem();
        pacote.setId(3L);
        pacote.setNome("Semana em Lisboa");
        pacote.setDestino("Lisboa");
        pacote.setDuracaoNoites(7);
        pacote.setModalTransporte(ModalTransporte.AEREO);
        pacote.setValorPorPessoa(new BigDecimal("5990.00"));
        pacote.setAtivo(ativo);
        pacote.setDisponivelDe(de);
        pacote.setDisponivelAte(ate);
        when(repository.findById(3L)).thenReturn(Optional.of(pacote));
        return pacote;
    }

    private SolicitacaoPacoteRequestDTO pedidoCliente(Long cliente, LocalDate ida, String passageiros) {
        return new SolicitacaoPacoteRequestDTO(cliente, ida, new BigDecimal(passageiros), null);
    }

    private String campoDoErro(Runnable acao) {
        return assertThrows(ValidacaoException.class, acao::run).getCampo();
    }

    @Test
    void cadastraPacoteAtivoPorPadraoEAjustaTextos() {
        PacoteViagem salvo = service.cadastrar(pedido("  Semana em Lisboa  ", " Lisboa ", "7", "5990"));

        assertEquals("Semana em Lisboa", salvo.getNome());
        assertEquals("Lisboa", salvo.getDestino());
        assertTrue(salvo.isAtivo());
        assertEquals(new BigDecimal("5990.00"), salvo.getValorPorPessoa());
        assertEquals(7, salvo.getDuracaoNoites());
        assertNotNull(salvo.getCriadoEm());
    }

    @Test
    void textosOpcionaisEmBrancoViramNulo() {
        PacoteViagemRequestDTO base = pedido();
        PacoteViagemRequestDTO dto = new PacoteViagemRequestDTO(base.nome(), base.destino(), "   ",
                base.duracaoNoites(), base.modalTransporte(), "", " ", base.valorPorPessoa(), null, null, null,
                false);

        PacoteViagem salvo = service.cadastrar(dto);

        assertNull(salvo.getDescricao());
        assertNull(salvo.getCompanhia());
        assertNull(salvo.getFornecedorNome());
        assertFalse(salvo.isAtivo());
    }

    @Test
    void rejeitaCamposInvalidos() {
        assertEquals("nome", campoDoErro(() -> service.cadastrar(pedido(" ", "Lisboa", "7", "100"))));
        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido("Nome", null, "7", "100"))));
        assertEquals("duracaoNoites", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", null, "100"))));
        assertEquals("duracaoNoites", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "0", "100"))));
        assertEquals("duracaoNoites", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "91", "100"))));
        assertEquals("duracaoNoites", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "2.5", "100"))));
        assertEquals("valorPorPessoa", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "7", null))));
        assertEquals("valorPorPessoa", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "7", "0"))));
        assertEquals("valorPorPessoa", campoDoErro(() -> service.cadastrar(pedido("Nome", "Lisboa", "7", "10.999"))));
        assertEquals("nome", campoDoErro(() -> service.cadastrar(pedido("x".repeat(121), "Lisboa", "7", "100"))));
        verify(repository, never()).save(any());
    }

    @Test
    void rejeitaModalAusenteEJanelaInvertida() {
        PacoteViagemRequestDTO base = pedido();
        PacoteViagemRequestDTO semModal = new PacoteViagemRequestDTO(base.nome(), base.destino(), null,
                base.duracaoNoites(), null, null, null, base.valorPorPessoa(), null, null, null, null);
        assertEquals("modalTransporte", campoDoErro(() -> service.cadastrar(semModal)));

        PacoteViagemRequestDTO invertida = new PacoteViagemRequestDTO(base.nome(), base.destino(), null,
                base.duracaoNoites(), base.modalTransporte(), null, null, base.valorPorPessoa(), null,
                HOJE.plusDays(10), HOJE.plusDays(5), null);
        assertEquals("disponivelAte", campoDoErro(() -> service.cadastrar(invertida)));
    }

    @Test
    void atualizarSemAtivoMantemSituacaoAtual() {
        PacoteViagem existente = pacote(false, null, null);

        PacoteViagem salvo = service.atualizar(3L, pedido("Novo nome", "Porto", "5", "4000"));

        assertSame(existente, salvo);
        assertEquals("Novo nome", salvo.getNome());
        assertFalse(salvo.isAtivo());
    }

    @Test
    void atualizarPacoteInexistenteDaNaoEncontrado() {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> service.atualizar(99L, pedido()));
    }

    @Test
    void alterarAtivoExigeValor() {
        pacote(true, null, null);
        assertEquals("ativo", campoDoErro(() -> service.alterarAtivo(3L, null)));
        assertFalse(service.alterarAtivo(3L, false).isAtivo());
    }

    @Test
    void listaDisponiveisEscondeVencidos() {
        PacoteViagem vigente = pacote(true, null, HOJE);
        PacoteViagem vencido = new PacoteViagem();
        vencido.setDisponivelAte(HOJE.minusDays(1));
        PacoteViagem semLimite = new PacoteViagem();
        when(repository.findByAtivoTrueOrderByNomeAsc()).thenReturn(List.of(vigente, vencido, semLimite));

        assertEquals(List.of(vigente, semLimite), service.listarDisponiveis());
    }

    @Test
    void solicitarCriaSolicitacaoComDadosDoPacote() {
        pacote(true, null, null);
        SolicitacaoReserva criada = new SolicitacaoReserva();
        when(solicitacoes.criarSolicitacaoDePacote(any(), any(), any(), any())).thenReturn(criada);
        LocalDate ida = HOJE.plusDays(40);

        SolicitacaoReserva resultado = service.solicitar(3L, pedidoCliente(5L, ida, "2"));

        assertSame(criada, resultado);
        ArgumentCaptor<SolicitacaoReservaRequestDTO> captor = ArgumentCaptor.forClass(SolicitacaoReservaRequestDTO.class);
        verify(solicitacoes).criarSolicitacaoDePacote(captor.capture(), eq(3L), eq("Semana em Lisboa"),
                eq(new BigDecimal("5990.00")));
        SolicitacaoReservaRequestDTO enviado = captor.getValue();
        assertEquals(5L, enviado.clienteId());
        assertEquals("Lisboa", enviado.destino());
        assertEquals(ida, enviado.dataIda());
        assertEquals(ida.plusDays(7), enviado.dataVolta());
        assertEquals(new BigDecimal("2"), enviado.numPassageiros());
    }

    @Test
    void solicitarExigeClienteIdentificado() {
        assertEquals("clienteId", campoDoErro(() -> service.solicitar(3L, pedidoCliente(null, HOJE.plusDays(40), "1"))));
        verifyNoInteractions(solicitacoes);
    }

    @Test
    void solicitarPacoteInativoOuVencidoEhRecusado() {
        pacote(false, null, null);
        assertEquals("pacote", campoDoErro(() -> service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(40), "1"))));

        pacote(true, null, HOJE.minusDays(1));
        assertEquals("pacote", campoDoErro(() -> service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(40), "1"))));
        verifyNoInteractions(solicitacoes);
    }

    @Test
    void solicitarForaDaJanelaDeSaidasEhRecusado() {
        pacote(true, HOJE.plusDays(30), HOJE.plusDays(60));

        assertEquals("dataIda", campoDoErro(() -> service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(29), "1"))));
        assertEquals("dataIda", campoDoErro(() -> service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(61), "1"))));
        assertEquals("dataIda", campoDoErro(() -> service.solicitar(3L, pedidoCliente(5L, null, "1"))));
        verifyNoInteractions(solicitacoes);

        when(solicitacoes.criarSolicitacaoDePacote(any(), any(), any(), any())).thenReturn(new SolicitacaoReserva());
        service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(30), "1"));
        service.solicitar(3L, pedidoCliente(5L, HOJE.plusDays(60), "1"));
        verify(solicitacoes, times(2)).criarSolicitacaoDePacote(any(), any(), any(), any());
    }

    @Test
    void solicitarPacoteInexistenteDaNaoEncontrado() {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class,
                () -> service.solicitar(99L, pedidoCliente(5L, HOJE.plusDays(40), "1")));
    }

    @Test
    void excluirRemoveOPacote() {
        PacoteViagem existente = pacote(true, null, null);
        service.excluir(3L);
        verify(repository).delete(existente);
    }
}