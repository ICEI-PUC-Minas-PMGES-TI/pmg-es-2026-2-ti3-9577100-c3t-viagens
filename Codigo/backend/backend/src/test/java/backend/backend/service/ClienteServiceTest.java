package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ClienteRequestDTO;
import backend.backend.dto.ClienteUpdateDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Testes unitarios (sem Spring/banco) das regras de documento e preferencias
 * do cadastro de cliente (UC01).
 */
class ClienteServiceTest {

    private static final String CPF_VALIDO = "52998224725";

    private ClienteRepository repository;
    private ClienteService service;

    @BeforeEach
    void preparar() {
        repository = mock(ClienteRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(any())).thenReturn("hash");
        when(repository.saveAndFlush(any(Cliente.class))).thenAnswer(inv -> inv.getArgument(0));
        service = new ClienteService(repository, encoder);
    }

    private ClienteRequestDTO cadastro(String documento, String preferencias) {
        return new ClienteRequestDTO("Maria", "maria@email.com", "123456", null, documento, preferencias);
    }

    private ValidacaoException erroAoCadastrar(String documento, String preferencias) {
        return assertThrows(ValidacaoException.class, () -> service.cadastrar(cadastro(documento, preferencias)));
    }

    @Test
    void cadastraComCpfMascaradoGuardandoSoDigitos() {
        Cliente salvo = service.cadastrar(cadastro("529.982.247-25", "  janela  "));

        assertEquals(CPF_VALIDO, salvo.getDocumento());
        assertEquals("janela", salvo.getPreferencias());
    }

    @Test
    void documentoEPreferenciasSaoOpcionais() {
        Cliente salvo = service.cadastrar(cadastro("  ", null));

        assertNull(salvo.getDocumento());
        assertNull(salvo.getPreferencias());
    }

    @Test
    void rejeitaCpfComDigitoVerificadorErrado() {
        assertEquals("documento", erroAoCadastrar("52998224726", null).getCampo());
    }

    @Test
    void rejeitaCpfComSequenciaRepetidaOuTamanhoErrado() {
        assertEquals("documento", erroAoCadastrar("11111111111", null).getCampo());
        assertEquals("documento", erroAoCadastrar("1234", null).getCampo());
    }

    @Test
    void rejeitaCpfDuplicadoNoCadastro() {
        when(repository.existsByDocumento(CPF_VALIDO)).thenReturn(true);

        assertEquals("documento", erroAoCadastrar("529.982.247-25", null).getCampo());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void rejeitaDocumentoComCaracteresEstranhos() {
        assertEquals("documento", erroAoCadastrar("abc52998224725xyz", null).getCampo());
    }

    @Test
    void violacaoDeUnicidadeDoBancoViraErroDeCpfDuplicado() {
        when(repository.saveAndFlush(any(Cliente.class))).thenThrow(new DataIntegrityViolationException("unique"));

        assertEquals("documento", erroAoCadastrar(CPF_VALIDO, null).getCampo());
    }

    @Test
    void rejeitaPreferenciasAcimaDoLimite() {
        assertEquals("preferencias", erroAoCadastrar(null, "x".repeat(501)).getCampo());
    }

    @Test
    void atualizacaoComMesmoCpfNaoContaComoDuplicado() {
        Cliente existente = new Cliente();
        existente.setId(1L);
        existente.setEmail("maria@email.com");
        existente.setDocumento(CPF_VALIDO);
        when(repository.findById(1L)).thenReturn(Optional.of(existente));
        when(repository.existsByDocumento(CPF_VALIDO)).thenReturn(true);

        Cliente salvo = service.atualizar(1L,
                new ClienteUpdateDTO("Maria", "maria@email.com", null, null, "529.982.247-25", null));

        assertEquals(CPF_VALIDO, salvo.getDocumento());
    }

    private Cliente clienteExistenteComCpf() {
        Cliente existente = new Cliente();
        existente.setId(1L);
        existente.setEmail("maria@email.com");
        existente.setDocumento(CPF_VALIDO);
        when(repository.findById(1L)).thenReturn(Optional.of(existente));
        return existente;
    }

    @Test
    void atualizacaoSemCpfMantemOCpfCadastrado() {
        clienteExistenteComCpf();

        Cliente semCpf = service.atualizar(1L, new ClienteUpdateDTO("Maria", "maria@email.com", null, null, null, null));
        assertEquals(CPF_VALIDO, semCpf.getDocumento());

        Cliente cpfEmBranco = service.atualizar(1L, new ClienteUpdateDTO("Maria", "maria@email.com", null, null, "   ", null));
        assertEquals(CPF_VALIDO, cpfEmBranco.getDocumento());
    }

    @Test
    void atualizacaoComCpfNovoValidoTrocaOCpf() {
        clienteExistenteComCpf();
        when(repository.existsByDocumento("11144477735")).thenReturn(false);

        Cliente salvo = service.atualizar(1L,
                new ClienteUpdateDTO("Maria", "maria@email.com", null, null, "111.444.777-35", null));

        assertEquals("11144477735", salvo.getDocumento());
    }

    @Test
    void atualizacaoComCpfInvalidoRecusaEMantemOAtual() {
        Cliente existente = clienteExistenteComCpf();

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.atualizar(1L,
                new ClienteUpdateDTO("Maria", "maria@email.com", null, null, "52998224726", null)));

        assertEquals("documento", erro.getCampo());
        assertEquals(CPF_VALIDO, existente.getDocumento());
    }

    @Test
    void atualizacaoRejeitaCpfDeOutroCliente() {
        Cliente existente = new Cliente();
        existente.setId(1L);
        existente.setEmail("maria@email.com");
        when(repository.findById(1L)).thenReturn(Optional.of(existente));
        when(repository.existsByDocumento(CPF_VALIDO)).thenReturn(true);

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.atualizar(1L,
                new ClienteUpdateDTO("Maria", "maria@email.com", null, null, CPF_VALIDO, null)));

        assertEquals("documento", erro.getCampo());
    }
}
