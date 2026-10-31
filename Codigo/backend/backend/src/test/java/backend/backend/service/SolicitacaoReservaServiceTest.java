package backend.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.dto.ViagemRequestDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.model.Viagem;
import backend.backend.repository.SolicitacaoReservaRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class SolicitacaoReservaServiceTest {
    private SolicitacaoReservaRepository repository;
    private ClienteService clientes;
    private ViagemService viagens;
    private SolicitacaoReservaService service;

    @BeforeEach
    void preparar() {
        repository = mock(SolicitacaoReservaRepository.class);
        clientes = mock(ClienteService.class);
        viagens = mock(ViagemService.class);
        service = new SolicitacaoReservaService(repository, clientes, viagens);
        when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private SolicitacaoReservaRequestDTO pedido(Long cliente, String passageiros) {
        return new SolicitacaoReservaRequestDTO(cliente, "Recife", LocalDate.now().plusDays(30),
                null, passageiros == null ? null : new BigDecimal(passageiros), null);
    }

    private ViagemRequestDTO viagem(Long cliente) {
        return new ViagemRequestDTO(cliente, "Recife", LocalDate.now().plusDays(30), null,
                ModalTransporte.AEREO, "Companhia", "Fornecedor", new BigDecimal("1500.00"));
    }

    private SolicitacaoReserva existente(Long cliente, StatusSolicitacao status) {
        SolicitacaoReserva solicitacao = new SolicitacaoReserva();
        solicitacao.setId(7L);
        solicitacao.setClienteId(cliente);
        solicitacao.setStatus(status);
        when(repository.buscarParaAtualizar(7L)).thenReturn(Optional.of(solicitacao));
        return solicitacao;
    }

    @Test
    void triagemPublicaNaoExigeCliente() {
        var criada = service.criarSolicitacao(pedido(null, "2"));
        assertNull(criada.getClienteId());
        assertEquals(StatusSolicitacao.PENDENTE, criada.getStatus());
        verifyNoInteractions(clientes);
    }

    @Test
    void clienteInformadoPrecisaExistir() {
        when(clientes.buscarPorId(999L)).thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado."));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.criarSolicitacao(pedido(999L, "2")));
        verify(repository, never()).save(any());
        service.criarSolicitacao(pedido(1L, "2"));
        verify(clientes).buscarPorId(1L);
    }

    @Test
    void rejeitaIdDeClienteInvalido() {
        assertEquals("clienteId", assertThrows(ValidacaoException.class,
                () -> service.criarSolicitacao(pedido(0L, "2"))).getCampo());
        verifyNoInteractions(clientes);
    }

    @Test
    void edicaoPreservaClienteQuandoOmitidoOuIgual() {
        var solicitacao = existente(1L, StatusSolicitacao.PENDENTE);
        service.atualizar(7L, pedido(null, "3"));
        assertEquals(1L, solicitacao.getClienteId());
        assertEquals(3, solicitacao.getNumPassageiros());
        service.atualizar(7L, pedido(1L, "4"));
        assertEquals(1L, solicitacao.getClienteId());
    }

    @Test
    void edicaoNaoTransfereClienteNemVinculaTriagemPublica() {
        for (Long cliente : new Long[] {null, 1L}) {
            var solicitacao = existente(cliente, StatusSolicitacao.EM_ANALISE);
            assertEquals("clienteId", assertThrows(ValidacaoException.class,
                    () -> service.atualizar(7L, pedido(2L, "2"))).getCampo());
            assertEquals(cliente, solicitacao.getClienteId());
        }
        verify(repository, never()).save(any());
    }

    @Test
    void rejeitaPassageirosFracionadosAusentesOuForaDoIntervaloNaCriacaoEEdicao() {
        existente(1L, StatusSolicitacao.PENDENTE);
        for (String numero : new String[] {null, "1.2", "1.5", "29.999", "0", "-1", "31", "99999999999999999"}) {
            assertEquals("numPassageiros", assertThrows(ValidacaoException.class,
                    () -> service.criarSolicitacao(pedido(1L, numero))).getCampo());
            assertEquals("numPassageiros", assertThrows(ValidacaoException.class,
                    () -> service.atualizar(7L, pedido(1L, numero))).getCampo());
        }
        verify(repository, never()).save(any());
    }

    @Test
    void aceitaQuantidadesInteirasSemTruncar() {
        for (String numero : new String[] {"1", "2", "30", "2.0"}) {
            assertEquals(new BigDecimal(numero).intValueExact(),
                    service.criarSolicitacao(pedido(null, numero)).getNumPassageiros());
        }
    }

    @Test
    void permiteSomenteTransicoesDefinidasSemConfirmarPorPatch() {
        for (var origem : StatusSolicitacao.values()) {
            for (var destino : StatusSolicitacao.values()) {
                var solicitacao = existente(1L, origem);
                boolean permitida = (origem == StatusSolicitacao.PENDENTE && destino == StatusSolicitacao.EM_ANALISE)
                        || ((origem == StatusSolicitacao.PENDENTE || origem == StatusSolicitacao.EM_ANALISE)
                        && destino == StatusSolicitacao.CANCELADA);
                if (permitida) {
                    assertEquals(destino, service.atualizarStatus(7L, destino).getStatus());
                } else {
                    assertThrows(ValidacaoException.class, () -> service.atualizarStatus(7L, destino),
                            origem + " -> " + destino);
                    assertEquals(origem, solicitacao.getStatus());
                }
            }
        }
    }

    @Test
    void encerradasNaoPodemSerEditadasExcluidasOuConfirmadas() {
        for (var status : new StatusSolicitacao[] {StatusSolicitacao.CONFIRMADA, StatusSolicitacao.CANCELADA}) {
            existente(1L, status);
            assertThrows(ValidacaoException.class, () -> service.atualizar(7L, pedido(1L, "2")));
            assertThrows(ValidacaoException.class, () -> service.excluir(7L));
            assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(1L)));
        }
        verify(repository, never()).save(any());
        verify(repository, never()).delete(any());
        verifyNoInteractions(viagens);
    }

    @Test
    void permiteEditarEExcluirSolicitacoesAbertas() {
        for (var status : new StatusSolicitacao[] {StatusSolicitacao.PENDENTE, StatusSolicitacao.EM_ANALISE}) {
            var solicitacao = existente(1L, status);
            assertEquals(status, service.atualizar(7L, pedido(null, "2")).getStatus());
            service.excluir(7L);
            verify(repository).delete(solicitacao);
        }
    }

    @Test
    void confirmacaoExigeAnaliseEClienteOriginal() {
        existente(1L, StatusSolicitacao.PENDENTE);
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(1L)));
        existente(1L, StatusSolicitacao.EM_ANALISE);
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(2L)));
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(null)));
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, null));
        verifyNoInteractions(viagens);
    }

    @Test
    void confirmaComViagemEVinculaPublicaSemDuplicar() {
        for (Long cliente : new Long[] {null, 1L}) {
            var solicitacao = existente(cliente, StatusSolicitacao.EM_ANALISE);
            var viagem = new Viagem();
            viagem.setId(10L);
            viagem.setClienteId(1L);
            when(viagens.cadastrar(any())).thenReturn(viagem);
            assertSame(viagem, service.confirmar(7L, viagem(1L)));
            assertEquals(StatusSolicitacao.CONFIRMADA, solicitacao.getStatus());
            assertEquals(1L, solicitacao.getClienteId());
            assertEquals(10L, solicitacao.getViagemId());
            assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(1L)));
        }
        verify(viagens, times(2)).cadastrar(any());
    }

    @Test
    void falhaAoCadastrarViagemNaoConfirmaSolicitacao() {
        var solicitacao = existente(null, StatusSolicitacao.EM_ANALISE);
        when(viagens.cadastrar(any())).thenThrow(new ValidacaoException("companhia", "Informe a companhia."));
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(1L)));
        assertEquals(StatusSolicitacao.EM_ANALISE, solicitacao.getStatus());
        assertNull(solicitacao.getClienteId());
        assertNull(solicitacao.getViagemId());
        verify(repository, never()).save(any());
    }

    @Test
    void naoConfirmaSolicitacaoComVinculoPreexistente() {
        existente(1L, StatusSolicitacao.EM_ANALISE).setViagemId(10L);
        assertThrows(ValidacaoException.class, () -> service.confirmar(7L, viagem(1L)));
        verifyNoInteractions(viagens);
    }

    @Test
    void idInvalidoOuInexistenteNaoMudaDados() {
        assertThrows(ValidacaoException.class, () -> service.confirmar(0L, viagem(1L)));
        assertThrows(ValidacaoException.class, () -> service.excluir(null));
        when(repository.buscarParaAtualizar(999L)).thenReturn(Optional.empty());
        assertThrows(RecursoNaoEncontradoException.class, () -> service.confirmar(999L, viagem(1L)));
        verifyNoInteractions(viagens);
    }
}
