package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ClienteFinanceiroDTO;
import backend.backend.dto.PagamentoRequestDTO;
import backend.backend.dto.PagamentoResponseDTO;
import backend.backend.enums.FormaPagamento;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusPagamento;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.model.Pagamento;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.model.Viagem;
import backend.backend.repository.ClienteRepository;
import backend.backend.repository.PagamentoRepository;
import backend.backend.repository.SolicitacaoReservaRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Testes unitarios (sem Spring/banco) do financeiro: lista de clientes e lancamento do pagamento.
 */
class FinanceiroServiceTest {

    // 28/10/2026 12:00 no fuso da agencia (America/Sao_Paulo).
    private static final Clock RELOGIO = Clock.fixed(Instant.parse("2026-10-28T15:00:00Z"), ZoneOffset.UTC);
    private static final LocalDate HOJE = LocalDate.of(2026, 10, 28);

    private PagamentoRepository pagamentoRepository;
    private ViagemRepository viagemRepository;
    private ClienteRepository clienteRepository;
    private SolicitacaoReservaRepository solicitacaoRepository;
    private FinanceiroService service;

    @BeforeEach
    void preparar() {
        pagamentoRepository = mock(PagamentoRepository.class);
        viagemRepository = mock(ViagemRepository.class);
        clienteRepository = mock(ClienteRepository.class);
        solicitacaoRepository = mock(SolicitacaoReservaRepository.class);
        // Simula o banco: o pagamento salvo ganha um id.
        when(pagamentoRepository.saveAndFlush(any(Pagamento.class))).thenAnswer(inv -> {
            Pagamento pagamento = inv.getArgument(0);
            if (pagamento.getId() == null) {
                pagamento.setId(100L);
            }
            return pagamento;
        });
        when(pagamentoRepository.findByViagemId(any())).thenReturn(Optional.empty());
        service = new FinanceiroService(pagamentoRepository, viagemRepository, clienteRepository,
                solicitacaoRepository, RELOGIO);
    }

    private Viagem viagem(Long id, Long clienteId, StatusViagem status) {
        Viagem viagem = new Viagem();
        viagem.setId(id);
        viagem.setClienteId(clienteId);
        viagem.setDestino("Lisboa");
        viagem.setDataIda(HOJE.plusDays(30));
        viagem.setDataVolta(HOJE.plusDays(37));
        viagem.setModalTransporte(ModalTransporte.AEREO);
        viagem.setCompanhia("LATAM");
        viagem.setFornecedorNome("Consolidadora X");
        viagem.setValor(new BigDecimal("2500.00"));
        viagem.setCriadaEm(LocalDateTime.of(2026, 10, 1, 10, 0));
        viagem.setStatus(status);
        return viagem;
    }

    private Cliente cliente(Long id, String nome) {
        Cliente cliente = new Cliente();
        cliente.setId(id);
        cliente.setNome(nome);
        cliente.setEmail(nome.toLowerCase() + "@email.com");
        return cliente;
    }

    private SolicitacaoReserva reserva(Long id, Long clienteId) {
        SolicitacaoReserva reserva = new SolicitacaoReserva();
        reserva.setId(id);
        reserva.setClienteId(clienteId);
        reserva.setDestino("Paris");
        reserva.setDataIda(HOJE.plusDays(60));
        reserva.setNumPassageiros(2);
        reserva.setStatus(StatusSolicitacao.PENDENTE);
        reserva.setCriadaEm(LocalDateTime.of(2026, 10, 2, 9, 0));
        return reserva;
    }

    private PagamentoRequestDTO pedido(BigDecimal valor, FormaPagamento forma, LocalDate vencimento,
            StatusPagamento status) {
        return new PagamentoRequestDTO(valor, forma, vencimento, status);
    }

    private PagamentoRequestDTO pedidoValido() {
        return pedido(new BigDecimal("2300.50"), FormaPagamento.PIX, HOJE.plusDays(10), StatusPagamento.PENDENTE);
    }

    private Pagamento pagamentoExistente(StatusPagamento status, LocalDate vencimento) {
        Pagamento pagamento = new Pagamento();
        pagamento.setId(7L);
        pagamento.setViagemId(5L);
        pagamento.setClienteId(1L);
        pagamento.setValorFinal(new BigDecimal("1000.00"));
        pagamento.setFormaPagamento(FormaPagamento.BOLETO);
        pagamento.setDataVencimento(vencimento);
        pagamento.setStatus(status);
        pagamento.setCriadoEm(LocalDateTime.of(2026, 10, 3, 8, 0));
        pagamento.setAtualizadoEm(LocalDateTime.of(2026, 10, 3, 8, 0));
        return pagamento;
    }

    // ---------- salvar ----------

    @Test
    void salvaNovoPagamentoComOsDadosDoModal() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));

        PagamentoResponseDTO resposta = service.salvar(5L, pedidoValido());

        assertEquals(100L, resposta.id());
        assertEquals(5L, resposta.viagemId());
        assertEquals(1L, resposta.clienteId());
        assertEquals(new BigDecimal("2300.50"), resposta.valorFinal());
        assertEquals(FormaPagamento.PIX, resposta.formaPagamento());
        assertEquals(HOJE.plusDays(10), resposta.dataVencimento());
        assertEquals(StatusPagamento.PENDENTE, resposta.status());
        assertFalse(resposta.vencido());
        assertEquals(LocalDateTime.of(2026, 10, 28, 12, 0), resposta.criadoEm());
    }

    @Test
    void valorSemCasasDecimaisSaiComDuasCasas() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));

        PagamentoResponseDTO resposta = service.salvar(5L,
                pedido(new BigDecimal("2300"), FormaPagamento.CARTAO, HOJE, StatusPagamento.PAGO));

        assertEquals(new BigDecimal("2300.00"), resposta.valorFinal());
    }

    @Test
    void atualizaPagamentoExistenteSemCriarOutro() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));
        when(pagamentoRepository.findByViagemId(5L))
                .thenReturn(Optional.of(pagamentoExistente(StatusPagamento.PENDENTE, HOJE.plusDays(3))));

        PagamentoResponseDTO resposta = service.salvar(5L,
                pedido(new BigDecimal("900.00"), FormaPagamento.CARTAO, HOJE.plusDays(20), StatusPagamento.PAGO));

        assertEquals(7L, resposta.id());
        assertEquals(new BigDecimal("900.00"), resposta.valorFinal());
        assertEquals(FormaPagamento.CARTAO, resposta.formaPagamento());
        assertEquals(StatusPagamento.PAGO, resposta.status());
        // A data de criacao original e mantida; so a de atualizacao muda.
        assertEquals(LocalDateTime.of(2026, 10, 3, 8, 0), resposta.criadoEm());
        assertEquals(LocalDateTime.of(2026, 10, 28, 12, 0), resposta.atualizadoEm());
    }

    @Test
    void viagemInexistenteDa404() {
        when(viagemRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.salvar(99L, pedidoValido()));
        verify(pagamentoRepository, never()).saveAndFlush(any());
    }

    @Test
    void rejeitaIdDeViagemInvalidoECorpoNulo() {
        assertThrows(ValidacaoException.class, () -> service.salvar(null, pedidoValido()));
        assertThrows(ValidacaoException.class, () -> service.salvar(0L, pedidoValido()));
        assertThrows(ValidacaoException.class, () -> service.salvar(5L, null));
    }

    @Test
    void rejeitaCamposInvalidosApontandoOCampo() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));
        LocalDate venc = HOJE.plusDays(5);

        assertCampo("valorFinal", pedido(null, FormaPagamento.PIX, venc, StatusPagamento.PENDENTE));
        assertCampo("valorFinal", pedido(BigDecimal.ZERO, FormaPagamento.PIX, venc, StatusPagamento.PENDENTE));
        assertCampo("valorFinal", pedido(new BigDecimal("-1.00"), FormaPagamento.PIX, venc, StatusPagamento.PENDENTE));
        assertCampo("valorFinal", pedido(new BigDecimal("10.001"), FormaPagamento.PIX, venc, StatusPagamento.PENDENTE));
        assertCampo("valorFinal",
                pedido(new BigDecimal("10000000000.00"), FormaPagamento.PIX, venc, StatusPagamento.PENDENTE));
        assertCampo("formaPagamento", pedido(new BigDecimal("10.00"), null, venc, StatusPagamento.PENDENTE));
        assertCampo("dataVencimento",
                pedido(new BigDecimal("10.00"), FormaPagamento.PIX, null, StatusPagamento.PENDENTE));
        assertCampo("status", pedido(new BigDecimal("10.00"), FormaPagamento.PIX, venc, null));

        verify(pagamentoRepository, never()).saveAndFlush(any());
    }

    @Test
    void valorComZerosAMaisNaoEMaisQueDuasCasas() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));

        PagamentoResponseDTO resposta = service.salvar(5L,
                pedido(new BigDecimal("10.500"), FormaPagamento.PIX, HOJE, StatusPagamento.PENDENTE));

        assertEquals(new BigDecimal("10.50"), resposta.valorFinal());
    }

    @Test
    void viagemCanceladaSoAceitaPagamentoCancelado() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CANCELADA)));

        assertCampo("status", pedidoValido());

        PagamentoResponseDTO resposta = service.salvar(5L,
                pedido(new BigDecimal("2300.50"), FormaPagamento.PIX, HOJE, StatusPagamento.CANCELADO));
        assertEquals(StatusPagamento.CANCELADO, resposta.status());
    }

    @Test
    void conflitoDeGravacaoSimultaneaViraErroDeValidacao() {
        when(viagemRepository.findById(5L)).thenReturn(Optional.of(viagem(5L, 1L, StatusViagem.CONFIRMADA)));
        when(pagamentoRepository.saveAndFlush(any(Pagamento.class)))
                .thenThrow(new DataIntegrityViolationException("viagem_id duplicado"));

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.salvar(5L, pedidoValido()));
        assertEquals("viagemId", erro.getCampo());
    }

    // ---------- vencido ----------

    @Test
    void pendenteComVencimentoPassadoEstaVencido() {
        when(pagamentoRepository.findByViagemId(5L))
                .thenReturn(Optional.of(pagamentoExistente(StatusPagamento.PENDENTE, HOJE.minusDays(1))));

        assertTrue(service.buscarPorViagem(5L).vencido());
    }

    @Test
    void vencendoHojeOuJaPagoNaoEstaVencido() {
        when(pagamentoRepository.findByViagemId(5L))
                .thenReturn(Optional.of(pagamentoExistente(StatusPagamento.PENDENTE, HOJE)));
        assertFalse(service.buscarPorViagem(5L).vencido());

        when(pagamentoRepository.findByViagemId(5L))
                .thenReturn(Optional.of(pagamentoExistente(StatusPagamento.PAGO, HOJE.minusDays(30))));
        assertFalse(service.buscarPorViagem(5L).vencido());
    }

    @Test
    void buscarPorViagemSemPagamentoDa404() {
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarPorViagem(5L));
        assertThrows(ValidacaoException.class, () -> service.buscarPorViagem(null));
    }

    // ---------- listarClientes ----------

    @Test
    void listaClientesComReservasViagensEPagamentos() {
        when(clienteRepository.findAll()).thenReturn(List.of(
                cliente(2L, "bruno"), cliente(1L, "Ana"), cliente(3L, "Sem Nada")));
        when(solicitacaoRepository.findAll()).thenReturn(List.of(reserva(20L, 2L)));
        when(viagemRepository.findAll()).thenReturn(List.of(
                viagem(5L, 1L, StatusViagem.CONFIRMADA), viagem(6L, 1L, StatusViagem.CONFIRMADA)));
        when(pagamentoRepository.findAll()).thenReturn(List.of(pagamentoExistente(StatusPagamento.PENDENTE, HOJE)));

        List<ClienteFinanceiroDTO> lista = service.listarClientes();

        // Ordem alfabetica, sem diferenciar maiuscula, e sem o cliente que nao tem reserva nem viagem.
        assertEquals(2, lista.size());
        ClienteFinanceiroDTO ana = lista.get(0);
        ClienteFinanceiroDTO bruno = lista.get(1);
        assertEquals("Ana", ana.nome());
        assertEquals("bruno", bruno.nome());

        assertEquals(0, ana.reservas().size());
        assertEquals(2, ana.viagens().size());
        assertEquals(1, bruno.reservas().size());
        assertEquals(0, bruno.viagens().size());

        // Viagem 5 tem pagamento; viagem 6 ainda nao.
        var viagem5 = ana.viagens().stream().filter(v -> v.viagem().id() == 5L).findFirst().orElseThrow();
        var viagem6 = ana.viagens().stream().filter(v -> v.viagem().id() == 6L).findFirst().orElseThrow();
        assertEquals(7L, viagem5.pagamento().id());
        assertNull(viagem6.pagamento());
    }

    @Test
    void listaVaziaQuandoNaoHaClientes() {
        when(clienteRepository.findAll()).thenReturn(List.of());
        when(solicitacaoRepository.findAll()).thenReturn(List.of());
        when(viagemRepository.findAll()).thenReturn(List.of());
        when(pagamentoRepository.findAll()).thenReturn(List.of());

        assertTrue(service.listarClientes().isEmpty());
    }

    private void assertCampo(String campo, PagamentoRequestDTO dto) {
        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.salvar(5L, dto));
        assertEquals(campo, erro.getCampo());
    }
}