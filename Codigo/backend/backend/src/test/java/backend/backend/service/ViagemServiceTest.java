package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.event.ViagemCadastradaEvent;
import org.springframework.context.ApplicationEventPublisher;
import backend.backend.dto.ViagemResponseDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Fornecedor;
import backend.backend.model.Viagem;
import backend.backend.repository.FornecedorRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

/**
 * Testes unitarios (sem Spring/banco) do cadastro, edicao e cancelamento de viagem (UC03).
 */
class ViagemServiceTest {

    private static final Long CLIENTE = 1L;

    private ViagemRepository repository;
    private ClienteService clienteService;
    private FornecedorRepository fornecedorRepository;
    private ApplicationEventPublisher eventos;
    private ViagemService service;

    @BeforeEach
    void preparar() {
        repository = mock(ViagemRepository.class);
        clienteService = mock(ClienteService.class);
        fornecedorRepository = mock(FornecedorRepository.class);
        eventos = mock(ApplicationEventPublisher.class);
        // Simula o banco: a viagem salva ganha um id.
        when(repository.save(any(Viagem.class))).thenAnswer(inv -> {
            Viagem viagem = inv.getArgument(0);
            if (viagem.getId() == null) {
                viagem.setId(10L);
            }
            return viagem;
        });
        service = new ViagemService(repository, clienteService, fornecedorRepository, eventos);
    }

    private ViagemRequestDTO pedido(Long clienteId, LocalDate ida, LocalDate volta, BigDecimal valor) {
        return new ViagemRequestDTO(clienteId, " Lisboa ", ida, volta, ModalTransporte.AEREO, "LATAM", "Consolidadora X", valor);
    }

    private ViagemRequestDTO pedidoValido() {
        LocalDate ida = LocalDate.now().plusDays(30);
        return pedido(CLIENTE, ida, ida.plusDays(7), new BigDecimal("2500.00"));
    }

    private Viagem existente(StatusViagem status, LocalDate ida) {
        Viagem viagem = new Viagem();
        viagem.setId(5L);
        viagem.setClienteId(CLIENTE);
        viagem.setDestino("Paris");
        viagem.setDataIda(ida);
        viagem.setDataVolta(ida.plusDays(5));
        viagem.setModalTransporte(ModalTransporte.AEREO);
        viagem.setCompanhia("Azul");
        viagem.setFornecedorNome("Consolidadora Y");
        viagem.setValor(new BigDecimal("1000.00"));
        viagem.setStatus(status);
        return viagem;
    }

    private String campoDoErro(Runnable acao) {
        return assertThrows(ValidacaoException.class, acao::run).getCampo();
    }

    // ---- cadastrar ----

    @Test
    void cadastraComoConfirmadaESemEspacosSobrando() {
        Viagem salva = service.cadastrar(pedidoValido());

        assertEquals(StatusViagem.CONFIRMADA, salva.getStatus());
        assertEquals("Lisboa", salva.getDestino());
        assertNotNull(salva.getCriadaEm());
    }

    @Test
    void cadastroPublicaEventoDepoisDeSalvarAViagem() {
        Viagem salva = service.cadastrar(pedidoValido());

        InOrder ordem = inOrder(repository, eventos);
        ordem.verify(repository).save(any(Viagem.class));
        ordem.verify(eventos).publishEvent(new ViagemCadastradaEvent(10L));
        assertEquals(10L, salva.getId());
        assertEquals(StatusViagem.CONFIRMADA, salva.getStatus());
    }

    @Test
    void cadastroInvalidoOuComClienteInexistenteNaoPublicaEvento() {
        assertThrows(ValidacaoException.class, () ->
                service.cadastrar(pedido(CLIENTE, LocalDate.now().minusDays(1), null, BigDecimal.TEN)));

        when(clienteService.buscarPorId(CLIENTE)).thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado."));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.cadastrar(pedidoValido()));

        verifyNoInteractions(eventos);
    }

    @Test
    void editarECancelarNaoPublicamEventoDeCadastro() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        service.atualizar(5L, pedidoValido());
        service.cancelar(5L);

        verifyNoInteractions(eventos);
    }

    @Test
    void cadastroDeDadosInvalidosRejeitaAntesDeSalvar() {
        LocalDate hoje = LocalDate.now();

        assertEquals("dataIda", campoDoErro(() ->
                service.cadastrar(pedido(CLIENTE, hoje.minusDays(1), null, BigDecimal.TEN))));
        assertEquals("dataVolta", campoDoErro(() ->
                service.cadastrar(pedido(CLIENTE, hoje.plusDays(5), hoje.plusDays(5), BigDecimal.TEN))));
        assertEquals("valor", campoDoErro(() ->
                service.cadastrar(pedido(CLIENTE, hoje.plusDays(5), null, BigDecimal.ZERO))));
    }

    @Test
    void cadastroComClienteInexistenteNaoSalva() {
        when(clienteService.buscarPorId(CLIENTE)).thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado."));

        assertThrows(RecursoNaoEncontradoException.class, () -> service.cadastrar(pedidoValido()));
        verify(repository, never()).save(any());
    }

    // ---- buscarPorId ----

    @Test
    void buscaViagemExistente() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        assertEquals(viagem, service.buscarPorId(5L));
    }

    @Test
    void buscaInexistenteDa404ENuloDaErroDeValidacao() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarPorId(999L));
        assertThrows(ValidacaoException.class, () -> service.buscarPorId(null));
    }

    // ---- atualizar ----

    @Test
    void atualizaOsCamposEMantemOCliente() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));
        ViagemRequestDTO novo = pedido(null, LocalDate.now().plusDays(40), LocalDate.now().plusDays(50), new BigDecimal("3000"));

        Viagem salva = service.atualizar(5L, novo);

        assertEquals("Lisboa", salva.getDestino());
        assertEquals(new BigDecimal("3000.00"), salva.getValor());
        assertEquals(CLIENTE, salva.getClienteId());
        verify(repository).save(viagem);
    }

    @Test
    void idaNoPassadoMantidaEhAceitaMasNovaIdaNoPassadoNao() {
        LocalDate passada = LocalDate.now().minusDays(3);
        Viagem viagem = existente(StatusViagem.CONFIRMADA, passada);
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        // Mesma data de ida (ja no passado): editar outros campos funciona.
        Viagem salva = service.atualizar(5L, pedido(CLIENTE, passada, passada.plusDays(5), new BigDecimal("900")));
        assertEquals(new BigDecimal("900.00"), salva.getValor());

        // Outra data no passado: rejeitada.
        assertEquals("dataIda", campoDoErro(() ->
                service.atualizar(5L, pedido(CLIENTE, LocalDate.now().minusDays(1), null, BigDecimal.TEN))));
    }

    @Test
    void edicaoRejeitaVoltaAnteriorAIda() {
        when(repository.findById(5L)).thenReturn(Optional.of(existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10))));
        LocalDate ida = LocalDate.now().plusDays(20);

        assertEquals("dataVolta", campoDoErro(() ->
                service.atualizar(5L, pedido(CLIENTE, ida, ida.minusDays(1), BigDecimal.TEN))));
    }

    @Test
    void naoEditaViagemCancelada() {
        when(repository.findById(5L)).thenReturn(Optional.of(existente(StatusViagem.CANCELADA, LocalDate.now().plusDays(10))));

        assertEquals("status", campoDoErro(() -> service.atualizar(5L, pedidoValido())));
        verify(repository, never()).save(any());
    }

    @Test
    void naoTrocaOClienteDaViagem() {
        when(repository.findById(5L)).thenReturn(Optional.of(existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10))));
        LocalDate ida = LocalDate.now().plusDays(20);

        assertEquals("clienteId", campoDoErro(() ->
                service.atualizar(5L, pedido(99L, ida, ida.plusDays(2), BigDecimal.TEN))));
    }

    @Test
    void atualizarInexistenteDa404() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.atualizar(999L, pedidoValido()));
    }

    // ---- cancelar ----

    @Test
    void cancelaViagemConfirmada() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        assertEquals(StatusViagem.CANCELADA, service.cancelar(5L).getStatus());
        verify(repository).save(viagem);
    }

    @Test
    void cancelarDeNovoDaErroSemSalvar() {
        when(repository.findById(5L)).thenReturn(Optional.of(existente(StatusViagem.CANCELADA, LocalDate.now().plusDays(10))));

        assertEquals("status", campoDoErro(() -> service.cancelar(5L)));
        verify(repository, never()).save(any());
    }

    @Test
    void cancelarInexistenteDa404() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.cancelar(999L));
    }

    @Test
    void viagemAntigaSemStatusContaComoConfirmadaEPodeSerCancelada() {
        Viagem legada = existente(null, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(legada));

        assertEquals(StatusViagem.CONFIRMADA, legada.getStatus());
        assertEquals(StatusViagem.CANCELADA, service.cancelar(5L).getStatus());
    }

    @Test
    void respostaDaApiNuncaTemStatusNulo() {
        Viagem legada = existente(null, LocalDate.now().plusDays(10));

        assertEquals(StatusViagem.CONFIRMADA, ViagemResponseDTO.de(legada).status());
    }

    @Test
    void idsInvalidosNaoConsultamNemGravam() {
        for (Long id : new Long[] {null, 0L, -1L}) {
            assertEquals("clienteId", campoDoErro(() -> service.cadastrar(
                    pedido(id, LocalDate.now().plusDays(30), null, BigDecimal.TEN))));
            assertEquals("id", campoDoErro(() -> service.buscarPorId(id)));
            assertEquals("clienteId", campoDoErro(() -> service.listarPorCliente(id)));
        }
        verifyNoInteractions(clienteService, repository, eventos);
    }

    @Test
    void rejeitaFracaoDeCentavoEValorAcimaDaColunaSemSalvarNemEmitir() {
        for (String valor : new String[] {"0.001", "100.001", "1.0000000000000000001", "9999999999.990000001", "10000000000"}) {
            assertEquals("valor", campoDoErro(() -> service.cadastrar(
                    pedido(CLIENTE, LocalDate.now().plusDays(30), null, new BigDecimal(valor)))));
        }
        verifyNoInteractions(clienteService, repository, eventos);
    }

    @Test
    void aceitaLimitesEGravaCentavosSemArredondar() {
        for (String valor : new String[] {"0.01", "10.2", "10.2300", "9999999999.99"}) {
            Viagem salva = service.cadastrar(pedido(CLIENTE, LocalDate.now().plusDays(30), null, new BigDecimal(valor)));
            assertEquals(new BigDecimal(valor).setScale(2), salva.getValor());
            assertEquals(2, salva.getValor().scale());
        }
    }

    @Test
    void edicaoComValorInvalidoNaoModificaAViagem() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));
        for (String valor : new String[] {"0.001", "10000000000"}) {
            assertEquals("valor", campoDoErro(() -> service.atualizar(5L,
                    pedido(CLIENTE, LocalDate.now().plusDays(30), null, new BigDecimal(valor)))));
            assertEquals("Paris", viagem.getDestino());
            assertEquals(new BigDecimal("1000.00"), viagem.getValor());
        }
        verify(repository, never()).save(any());
        verifyNoInteractions(eventos);
    }

    @Test
    void dataComercialEhSaoPauloMesmoQuandoServidorEstaNoDiaSeguinte() {
        Clock relogio = Clock.fixed(Instant.parse("2026-10-20T02:30:00Z"), ZoneOffset.UTC);
        ViagemService comRelogio = new ViagemService(repository, clienteService, fornecedorRepository, eventos, relogio);
        Viagem salva = comRelogio.cadastrar(pedido(CLIENTE, LocalDate.of(2026, 10, 19), null, BigDecimal.TEN));
        assertEquals(LocalDate.of(2026, 10, 19), salva.getCriadaEm().toLocalDate());
        assertEquals("dataIda", campoDoErro(() -> comRelogio.cadastrar(
                pedido(CLIENTE, LocalDate.of(2026, 10, 18), null, BigDecimal.TEN))));
    }

    @Test
    void mantemVoltaOpcionalERejeitaAnosForaDoFormatoDaInterface() {
        service.cadastrar(pedido(CLIENTE, LocalDate.now().plusDays(30), null, BigDecimal.TEN));
        assertEquals("dataIda", campoDoErro(() -> service.cadastrar(
                pedido(CLIENTE, LocalDate.of(10000, 1, 1), null, BigDecimal.TEN))));
        assertEquals("dataVolta", campoDoErro(() -> service.cadastrar(
                pedido(CLIENTE, LocalDate.now().plusDays(30), LocalDate.of(10000, 1, 1), BigDecimal.TEN))));
    }

    private Fornecedor fornecedor(Long id, String nome, boolean ativo) {
        Fornecedor fornecedor = new Fornecedor();
        fornecedor.setId(id);
        fornecedor.setNome(nome);
        fornecedor.setAtivo(ativo);
        return fornecedor;
    }

    private ViagemRequestDTO pedidoComFornecedor(Long fornecedorId, String fornecedorNome) {
        LocalDate ida = LocalDate.now().plusDays(30);
        return new ViagemRequestDTO(CLIENTE, "Lisboa", ida, ida.plusDays(7), ModalTransporte.AEREO, "LATAM",
                fornecedorNome, new BigDecimal("2500.00"), fornecedorId);
    }

    @Test
    void cadastroComFornecedorCopiaONomeEIgnoraOTextoEnviado() {
        when(fornecedorRepository.findById(7L)).thenReturn(Optional.of(fornecedor(7L, "Consolidadora Alfa", true)));

        Viagem salva = service.cadastrar(pedidoComFornecedor(7L, "Texto qualquer"));

        assertEquals(7L, salva.getFornecedorId());
        assertEquals("Consolidadora Alfa", salva.getFornecedorNome());
    }

    @Test
    void cadastroComFornecedorNaoPrecisaDoNomeEmTexto() {
        when(fornecedorRepository.findById(7L)).thenReturn(Optional.of(fornecedor(7L, "Consolidadora Alfa", true)));

        Viagem salva = service.cadastrar(pedidoComFornecedor(7L, null));

        assertEquals("Consolidadora Alfa", salva.getFornecedorNome());
    }

    @Test
    void cadastroComFornecedorInexistenteOuInvalidoEhRejeitado() {
        when(fornecedorRepository.findById(99L)).thenReturn(Optional.empty());

        assertEquals("fornecedorId", campoDoErro(() -> service.cadastrar(pedidoComFornecedor(99L, "X"))));
        assertEquals("fornecedorId", campoDoErro(() -> service.cadastrar(pedidoComFornecedor(0L, "X"))));
        assertEquals("fornecedorId", campoDoErro(() -> service.cadastrar(pedidoComFornecedor(-3L, "X"))));
        verify(repository, never()).save(any());
        verifyNoInteractions(eventos);
    }

    @Test
    void cadastroComFornecedorInativoEhRejeitado() {
        when(fornecedorRepository.findById(7L)).thenReturn(Optional.of(fornecedor(7L, "Consolidadora Alfa", false)));

        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.cadastrar(pedidoComFornecedor(7L, "X")));

        assertEquals("fornecedorId", erro.getCampo());
        assertEquals("Fornecedor inativo não pode ser vinculado a novas viagens.", erro.getMessage());
        verify(repository, never()).save(any());
    }

    @Test
    void semFornecedorIdExigeONomeEmTexto() {
        assertEquals("fornecedorNome", campoDoErro(() -> service.cadastrar(pedidoComFornecedor(null, null))));
        assertEquals("fornecedorNome", campoDoErro(() -> service.cadastrar(pedidoComFornecedor(null, "   "))));
        verifyNoInteractions(fornecedorRepository);
    }

    @Test
    void semFornecedorIdMantemOFluxoAntigoComTextoLivre() {
        Viagem salva = service.cadastrar(pedidoValido());

        assertNull(salva.getFornecedorId());
        assertEquals("Consolidadora X", salva.getFornecedorNome());
        verifyNoInteractions(fornecedorRepository);
    }

    @Test
    void edicaoPodeVincularUmFornecedorAtivo() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));
        when(fornecedorRepository.findById(7L)).thenReturn(Optional.of(fornecedor(7L, "Consolidadora Alfa", true)));

        Viagem editada = service.atualizar(5L, pedidoComFornecedor(7L, "ignorado"));

        assertEquals(7L, editada.getFornecedorId());
        assertEquals("Consolidadora Alfa", editada.getFornecedorNome());
    }

    @Test
    void edicaoMantemVinculoComFornecedorInativoESeuNomeOriginal() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        viagem.setFornecedorId(7L);
        viagem.setFornecedorNome("Nome antigo");
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));
        when(fornecedorRepository.findById(7L)).thenReturn(Optional.of(fornecedor(7L, "Nome novo", false)));

        Viagem editada = service.atualizar(5L, pedidoComFornecedor(7L, "ignorado"));

        assertEquals(7L, editada.getFornecedorId());
        assertEquals("Nome antigo", editada.getFornecedorNome());
    }

    @Test
    void edicaoTrocandoParaFornecedorInativoEhRejeitadaSemAlterarAViagem() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        viagem.setFornecedorId(7L);
        viagem.setFornecedorNome("Consolidadora Alfa");
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));
        when(fornecedorRepository.findById(8L)).thenReturn(Optional.of(fornecedor(8L, "Outra", false)));

        assertEquals("fornecedorId", campoDoErro(() -> service.atualizar(5L, pedidoComFornecedor(8L, "X"))));

        assertEquals(7L, viagem.getFornecedorId());
        assertEquals("Consolidadora Alfa", viagem.getFornecedorNome());
        verify(repository, never()).save(any());
    }

    @Test
    void edicaoSemFornecedorIdDesvinculaEUsaOTextoLivre() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        viagem.setFornecedorId(7L);
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        Viagem editada = service.atualizar(5L, pedidoComFornecedor(null, " Consolidadora Z "));

        assertNull(editada.getFornecedorId());
        assertEquals("Consolidadora Z", editada.getFornecedorNome());
    }

    @Test
    void edicaoSemFornecedorIdENemTextoEhRejeitada() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        viagem.setFornecedorId(7L);
        when(repository.findById(5L)).thenReturn(Optional.of(viagem));

        assertEquals("fornecedorNome", campoDoErro(() -> service.atualizar(5L, pedidoComFornecedor(null, null))));
        assertEquals(7L, viagem.getFornecedorId());
    }

    @Test
    void respostaDevolveOFornecedorId() {
        Viagem viagem = existente(StatusViagem.CONFIRMADA, LocalDate.now().plusDays(10));
        viagem.setFornecedorId(7L);

        assertEquals(7L, ViagemResponseDTO.de(viagem).fornecedorId());
        assertNull(ViagemResponseDTO.de(existente(StatusViagem.CONFIRMADA, LocalDate.now())).fornecedorId());
    }
}
