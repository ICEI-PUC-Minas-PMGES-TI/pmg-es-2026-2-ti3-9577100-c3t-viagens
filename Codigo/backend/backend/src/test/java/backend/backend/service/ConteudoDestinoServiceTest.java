package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ConteudoDestinoRequestDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.repository.ConteudoDestinoRepository;
import backend.backend.repository.FotoDestinoRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Testes unitarios (sem Spring/banco) do conteudo informativo de destinos (UC15).
 */
class ConteudoDestinoServiceTest {

    private ConteudoDestinoRepository repository;
    private FotoDestinoRepository fotoRepository;
    private ConteudoDestinoService service;

    @BeforeEach
    void preparar() {
        repository = mock(ConteudoDestinoRepository.class);
        when(repository.saveAndFlush(any(ConteudoDestino.class))).thenAnswer(inv -> inv.getArgument(0));
        fotoRepository = mock(FotoDestinoRepository.class);
        service = new ConteudoDestinoService(repository, fotoRepository);
    }

    private ConteudoDestinoRequestDTO pedido(String destino, String requisitos, String vistos, String dicas) {
        return new ConteudoDestinoRequestDTO(destino, requisitos, vistos, dicas);
    }

    private ConteudoDestino existente(long id, String destino) {
        ConteudoDestino conteudo = new ConteudoDestino();
        conteudo.setId(id);
        conteudo.setDestino(destino);
        conteudo.setDicas("dica");
        return conteudo;
    }

    private String campoDoErro(Runnable acao) {
        return assertThrows(ValidacaoException.class, acao::run).getCampo();
    }

    // ---- cadastrar ----

    @Test
    void cadastraComTrimEPreencheADataDeAtualizacao() {
        ConteudoDestino salvo = service.cadastrar(pedido("  Paris ", " Passaporte válido ", "  ", null));

        assertEquals("Paris", salvo.getDestino());
        assertEquals("Passaporte válido", salvo.getRequisitosDocumentais());
        assertNull(salvo.getVistos());
        assertNull(salvo.getDicas());
        assertNotNull(salvo.getAtualizadoEm());
    }

    @Test
    void aceitaApenasUmDosTresTextos() {
        ConteudoDestino salvo = service.cadastrar(pedido("Lisboa", null, null, "Leve adaptador de tomada"));

        assertEquals("Leve adaptador de tomada", salvo.getDicas());
    }

    @Test
    void mantemCaracteresEspeciaisComoTextoPuro() {
        ConteudoDestino salvo = service.cadastrar(pedido("Roma", "validade > 6 meses", null, null));

        assertEquals("validade > 6 meses", salvo.getRequisitosDocumentais());
    }

    @Test
    void rejeitaDestinoVazioOuGrande() {
        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido(" ", "x", null, null))));
        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido("a".repeat(121), "x", null, null))));
        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido(null, "x", null, null))));
    }

    @Test
    void rejeitaTextoAcimaDoLimite() {
        assertEquals("dicas", campoDoErro(() -> service.cadastrar(pedido("Paris", null, null, "x".repeat(4001)))));
        service.cadastrar(pedido("Paris", null, null, "x".repeat(4000)));
    }

    @Test
    void rejeitaOsTresTextosVazios() {
        assertEquals("requisitosDocumentais", campoDoErro(() -> service.cadastrar(pedido("Paris", " ", "", null))));
        assertThrows(ValidacaoException.class, () -> service.cadastrar(null));
    }

    @Test
    void rejeitaDestinoDuplicadoIgnorandoMaiusculas() {
        when(repository.findByDestinoChave("paris")).thenReturn(Optional.of(existente(1, "Paris")));

        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido("PARIS", "x", null, null))));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void gravaAChaveNormalizadaEIgnoraEspacoUnicodeNasPontas() {
        ConteudoDestino salvo = service.cadastrar(pedido("\u2003 São Paulo\u2003", "x", null, null));

        assertEquals("São Paulo", salvo.getDestino());
        assertEquals("são paulo", salvo.getDestinoChave());
    }

    @Test
    void espacoUnicodeNaPontaNaoEscapaDaChecagemDeDuplicidade() {
        when(repository.findByDestinoChave("paris")).thenReturn(Optional.of(existente(1, "Paris")));

        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido("Paris\u2003", "x", null, null))));
    }

    @Test
    void violacaoDeUnicidadeDoBancoViraErroDeDuplicidade() {
        when(repository.saveAndFlush(any(ConteudoDestino.class))).thenThrow(new DataIntegrityViolationException("unique"));

        assertEquals("destino", campoDoErro(() -> service.cadastrar(pedido("Paris", "x", null, null))));
    }

    // ---- buscar ----

    @Test
    void buscaPorDestinoIgnorandoMaiusculasEEspacos() {
        ConteudoDestino paris = existente(1, "Paris");
        when(repository.findByDestinoChave("paris")).thenReturn(Optional.of(paris));

        assertEquals(paris, service.buscarPorDestino("  paris "));
    }

    @Test
    void buscaSemResultadoLancaNaoEncontradoComASugestaoDeContato() {
        when(repository.findByDestinoChave("narnia")).thenReturn(Optional.empty());

        RecursoNaoEncontradoException erro =
                assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarPorDestino("Narnia"));

        assertEquals(ConteudoDestinoService.MSG_SEM_CONTEUDO, erro.getMessage());
    }

    @Test
    void buscaComDestinoGrandeDemaisDaErroDeValidacao() {
        assertEquals("destino", campoDoErro(() -> service.buscarPorDestino("a".repeat(121))));
    }

    @Test
    void buscaEmBrancoDaErroDeValidacao() {
        assertEquals("destino", campoDoErro(() -> service.buscarPorDestino("  ")));
        assertEquals("destino", campoDoErro(() -> service.buscarPorDestino(null)));
    }

    // ---- atualizar ----

    @Test
    void atualizarSemMudarONomeNaoContaComoDuplicado() {
        ConteudoDestino paris = existente(1, "Paris");
        when(repository.findById(1L)).thenReturn(Optional.of(paris));
        when(repository.findByDestinoChave("paris")).thenReturn(Optional.of(paris));

        ConteudoDestino salvo = service.atualizar(1L, pedido("Paris", "Novo requisito", null, null));

        assertEquals("Novo requisito", salvo.getRequisitosDocumentais());
    }

    @Test
    void renomearParaONomeDeOutroRegistroEhRejeitado() {
        when(repository.findById(1L)).thenReturn(Optional.of(existente(1, "Paris")));
        when(repository.findByDestinoChave("roma")).thenReturn(Optional.of(existente(2, "Roma")));

        assertEquals("destino", campoDoErro(() -> service.atualizar(1L, pedido("Roma", "x", null, null))));
    }

    @Test
    void atualizarInexistenteDa404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.atualizar(99L, pedido("Paris", "x", null, null)));
    }

    // ---- excluir ----

    @Test
    void excluiORegistro() {
        ConteudoDestino paris = existente(1, "Paris");
        when(repository.findById(1L)).thenReturn(Optional.of(paris));

        service.excluir(1L);

        verify(repository).delete(paris);
        verify(fotoRepository).deleteById(1L);
    }

    @Test
    void excluirInexistenteDa404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.excluir(99L));
        verify(repository, never()).delete(any());
    }
}