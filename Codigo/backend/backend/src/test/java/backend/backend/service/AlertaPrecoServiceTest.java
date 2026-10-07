package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.AlertaPrecoRequestDTO;
import backend.backend.enums.StatusAlertaPreco;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.AlertaPreco;
import backend.backend.repository.AlertaPrecoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios (sem Spring/banco) das regras do alerta de preco (UC12).
 */
class AlertaPrecoServiceTest {

    private static final Long CLIENTE = 1L;

    private AlertaPrecoRepository repository;
    private ClienteService clienteService;
    private AlertaPrecoService service;

    @BeforeEach
    void preparar() {
        repository = mock(AlertaPrecoRepository.class);
        clienteService = mock(ClienteService.class);
        when(repository.save(any(AlertaPreco.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new AlertaPrecoService(repository, clienteService);
    }

    private AlertaPrecoRequestDTO pedido(BigDecimal meta, LocalDate validade) {
        return new AlertaPrecoRequestDTO(CLIENTE, "Belo Horizonte", "Lisboa", meta, validade);
    }

    private AlertaPreco alerta(long id, Long clienteId, StatusAlertaPreco status, LocalDate validade) {
        AlertaPreco alerta = new AlertaPreco();
        alerta.setId(id);
        alerta.setClienteId(clienteId);
        alerta.setOrigem("Belo Horizonte");
        alerta.setDestino("Lisboa");
        alerta.setValorMeta(new BigDecimal("3000.00"));
        alerta.setValidade(validade);
        alerta.setStatus(status);
        return alerta;
    }

    private String campoDoErro(AlertaPrecoRequestDTO dto) {
        return assertThrows(ValidacaoException.class, () -> service.criar(dto)).getCampo();
    }

    // ---- criar ----

    @Test
    void criaAlertaAtivoParaClienteExistente() {
        LocalDate validade = LocalDate.now().plusDays(30);

        AlertaPreco criado = service.criar(pedido(new BigDecimal("2500.50"), validade));

        assertEquals(StatusAlertaPreco.ATIVO, criado.getStatus());
        assertEquals(new BigDecimal("2500.50"), criado.getValorMeta());
        assertEquals(validade, criado.getValidade());
        verify(clienteService).buscarPorId(CLIENTE);
    }

    @Test
    void rejeitaValorMetaInvalido() {
        LocalDate validade = LocalDate.now().plusDays(30);

        assertEquals("valorMeta", campoDoErro(pedido(null, validade)));
        assertEquals("valorMeta", campoDoErro(pedido(BigDecimal.ZERO, validade)));
        assertEquals("valorMeta", campoDoErro(pedido(new BigDecimal("-10"), validade)));
        assertEquals("valorMeta", campoDoErro(pedido(new BigDecimal("10.999"), validade)));
        assertEquals("valorMeta", campoDoErro(pedido(new BigDecimal("10000000000"), validade)));
    }

    @Test
    void aceitaValorMetaComZerosAMais() {
        AlertaPreco criado = service.criar(pedido(new BigDecimal("100.000"), LocalDate.now().plusDays(5)));

        assertEquals(StatusAlertaPreco.ATIVO, criado.getStatus());
        // Escala normalizada para 2 casas, como a coluna do banco.
        assertEquals(new BigDecimal("100.00"), criado.getValorMeta());
    }

    @Test
    void rejeitaValidadeInvalida() {
        BigDecimal meta = new BigDecimal("1000");

        assertEquals("validade", campoDoErro(pedido(meta, null)));
        assertEquals("validade", campoDoErro(pedido(meta, LocalDate.now().minusDays(1))));
        assertEquals("validade", campoDoErro(pedido(meta, LocalDate.now().plusDays(366))));
    }

    @Test
    void rejeitaTrechoInvalido() {
        LocalDate validade = LocalDate.now().plusDays(30);
        BigDecimal meta = new BigDecimal("1000");

        assertEquals("origem", campoDoErro(new AlertaPrecoRequestDTO(CLIENTE, " ", "Lisboa", meta, validade)));
        assertEquals("destino", campoDoErro(new AlertaPrecoRequestDTO(CLIENTE, "Lisboa", null, meta, validade)));
        assertEquals("destino", campoDoErro(new AlertaPrecoRequestDTO(CLIENTE, "Lisboa", "lisboa", meta, validade)));
        assertEquals("clienteId", campoDoErro(new AlertaPrecoRequestDTO(null, "Rio", "Lisboa", meta, validade)));
    }

    @Test
    void clienteInexistenteNaoCriaAlerta() {
        when(clienteService.buscarPorId(CLIENTE)).thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado."));

        assertThrows(RecursoNaoEncontradoException.class,
                () -> service.criar(pedido(new BigDecimal("1000"), LocalDate.now().plusDays(5))));
        verify(repository, never()).save(any());
    }

    // ---- listar / expirar ----

    @Test
    void listarExpiraSoOsAtivosVencidos() {
        LocalDate hoje = LocalDate.now();
        AlertaPreco vencido = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, hoje.minusDays(1));
        AlertaPreco valido = alerta(2, CLIENTE, StatusAlertaPreco.ATIVO, hoje);
        AlertaPreco cancelado = alerta(3, CLIENTE, StatusAlertaPreco.CANCELADO, hoje.minusDays(10));
        when(repository.findByClienteIdOrderByCriadoEmDesc(CLIENTE)).thenReturn(List.of(vencido, valido, cancelado));

        List<AlertaPreco> lista = service.listarPorCliente(CLIENTE);

        assertEquals(3, lista.size());
        assertEquals(StatusAlertaPreco.EXPIRADO, vencido.getStatus());
        assertEquals(StatusAlertaPreco.ATIVO, valido.getStatus());
        assertEquals(StatusAlertaPreco.CANCELADO, cancelado.getStatus());
        verify(repository).saveAll(List.of(vencido));
    }

    @Test
    void listarSemClienteDaErro() {
        assertThrows(ValidacaoException.class, () -> service.listarPorCliente(null));
    }

    // ---- cancelar ----

    @Test
    void cancelaAlertaAtivoDoProprioCliente() {
        AlertaPreco ativo = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, LocalDate.now().plusDays(5));
        when(repository.findById(1L)).thenReturn(Optional.of(ativo));

        AlertaPreco cancelado = service.cancelar(1L, CLIENTE);

        assertEquals(StatusAlertaPreco.CANCELADO, cancelado.getStatus());
    }

    @Test
    void alertaDeOutroClienteRespondeNaoEncontrado() {
        AlertaPreco deOutro = alerta(1, 99L, StatusAlertaPreco.ATIVO, LocalDate.now().plusDays(5));
        when(repository.findById(1L)).thenReturn(Optional.of(deOutro));

        assertThrows(RecursoNaoEncontradoException.class, () -> service.cancelar(1L, CLIENTE));
        assertEquals(StatusAlertaPreco.ATIVO, deOutro.getStatus());
    }

    @Test
    void naoCancelaAlertaJaCancelado() {
        AlertaPreco jaCancelado = alerta(1, CLIENTE, StatusAlertaPreco.CANCELADO, LocalDate.now().plusDays(5));
        when(repository.findById(1L)).thenReturn(Optional.of(jaCancelado));

        assertEquals("status", assertThrows(ValidacaoException.class, () -> service.cancelar(1L, CLIENTE)).getCampo());
    }

    @Test
    void naoCancelaAlertaVencidoMasRegistraAExpiracao() {
        AlertaPreco vencido = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, LocalDate.now().minusDays(1));
        when(repository.findById(1L)).thenReturn(Optional.of(vencido));

        assertThrows(ValidacaoException.class, () -> service.cancelar(1L, CLIENTE));
        assertEquals(StatusAlertaPreco.EXPIRADO, vencido.getStatus());
        verify(repository).save(vencido);
    }

    // ---- avaliar ----

    @Test
    void tarifaIgualOuMenorQueAMetaAtingeOAlerta() {
        AlertaPreco ativo = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, LocalDate.now().plusDays(5));

        assertTrue(service.avaliar(ativo, new BigDecimal("3000.0")));
        assertEquals(StatusAlertaPreco.ATINGIDO, ativo.getStatus());
    }

    @Test
    void tarifaAcimaDaMetaNaoAtingeOAlerta() {
        AlertaPreco ativo = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, LocalDate.now().plusDays(5));

        assertFalse(service.avaliar(ativo, new BigDecimal("3000.01")));
        assertEquals(StatusAlertaPreco.ATIVO, ativo.getStatus());
    }

    @Test
    void alertaVencidoExpiraEmVezDeSerAtingido() {
        AlertaPreco vencido = alerta(1, CLIENTE, StatusAlertaPreco.ATIVO, LocalDate.now().minusDays(1));

        assertFalse(service.avaliar(vencido, new BigDecimal("100")));
        assertEquals(StatusAlertaPreco.EXPIRADO, vencido.getStatus());
    }

    @Test
    void alertaCanceladoNaoEhAvaliado() {
        AlertaPreco cancelado = alerta(1, CLIENTE, StatusAlertaPreco.CANCELADO, LocalDate.now().plusDays(5));

        assertFalse(service.avaliar(cancelado, new BigDecimal("100")));
        assertEquals(StatusAlertaPreco.CANCELADO, cancelado.getStatus());
    }
}
