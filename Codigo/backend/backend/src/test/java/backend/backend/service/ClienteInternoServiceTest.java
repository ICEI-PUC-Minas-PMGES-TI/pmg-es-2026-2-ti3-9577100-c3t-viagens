package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ClienteInternoRequestDTO;
import backend.backend.dto.ClienteRequestDTO;
import backend.backend.dto.LoginResponseDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class ClienteInternoServiceTest {

    private static final String CPF_VALIDO = "52998224725";

    private ClienteRepository repository;
    private PasswordEncoder encoder;
    private ClienteService service;
    private AtomicReference<Cliente> gravado;

    @BeforeEach
    void preparar() {
        gravado = new AtomicReference<>();
        repository = mock(ClienteRepository.class);
        encoder = new BCryptPasswordEncoder(4);
        when(repository.saveAndFlush(any(Cliente.class))).thenAnswer(invocacao -> {
            Cliente cliente = invocacao.getArgument(0);
            cliente.setId(1L);
            gravado.set(cliente);
            return cliente;
        });
        when(repository.findByEmail(anyString()))
                .thenAnswer(invocacao -> Optional.ofNullable(gravado.get())
                        .filter(cliente -> cliente.getEmail().equals(invocacao.getArgument(0))));
        service = new ClienteService(repository, encoder);
    }

    private ClienteInternoRequestDTO cadastro(String nome, String email, String telefone, String documento,
            String preferencias) {
        return new ClienteInternoRequestDTO(nome, email, telefone, documento, preferencias);
    }

    private ClienteInternoRequestDTO cadastroValido() {
        return cadastro("Maria Souza", "maria@email.com", "(31) 99999-1234", "529.982.247-25", "janela");
    }

    private ValidacaoException erroAoCadastrar(ClienteInternoRequestDTO dto) {
        return assertThrows(ValidacaoException.class, () -> service.cadastrarInterno(dto));
    }

    @Test
    void cadastraSemInformarSenhaEGuardaSoOCpfComDigitos() {
        Cliente salvo = service.cadastrarInterno(cadastroValido());

        assertEquals(1L, salvo.getId());
        assertEquals("Maria Souza", salvo.getNome());
        assertEquals("maria@email.com", salvo.getEmail());
        assertEquals(CPF_VALIDO, salvo.getDocumento());
        assertEquals("janela", salvo.getPreferencias());
        assertNotNull(salvo.getDataCadastro());
        assertNotNull(salvo.getSenhaHash());
    }

    @Test
    void cpfTelefoneEPreferenciasSaoOpcionais() {
        Cliente salvo = service.cadastrarInterno(cadastro("Maria", "maria@email.com", "  ", null, "  "));

        assertNull(salvo.getDocumento());
        assertNull(salvo.getTelefone());
        assertNull(salvo.getPreferencias());
    }

    @Test
    void normalizaOEmail() {
        Cliente salvo = service.cadastrarInterno(cadastro("Maria", "  MARIA@Email.COM ", null, null, null));

        assertEquals("maria@email.com", salvo.getEmail());
    }

    @Test
    void clienteCadastradoPeloPainelNaoTemSenhaConhecida() {
        Cliente salvo = service.cadastrarInterno(cadastroValido());

        for (String tentativa : new String[] {"123456", "senha", "maria@email.com", "Maria Souza", "52998224725", " "}) {
            assertFalse(encoder.matches(tentativa, salvo.getSenhaHash()), tentativa);
        }
    }

    @Test
    void cadaCadastroGeraUmaSenhaInacessivelDiferente() {
        Cliente primeiro = service.cadastrarInterno(cadastro("Ana", "ana@email.com", null, null, null));
        String hashPrimeiro = primeiro.getSenhaHash();
        Cliente segundo = service.cadastrarInterno(cadastro("Bia", "bia@email.com", null, null, null));

        assertNotEquals(hashPrimeiro, segundo.getSenhaHash());
    }

    @Test
    void clienteInternoNaoConsegueEntrarComQualquerSenha() {
        service.cadastrarInterno(cadastroValido());
        AuthService auth = new AuthService(repository, encoder);

        for (String senha : new String[] {"123456", "senha123", "52998224725"}) {
            ValidacaoException erro = assertThrows(ValidacaoException.class,
                    () -> auth.autenticar("maria@email.com", senha), senha);
            assertEquals("E-mail ou senha inválidos.", erro.getMessage());
        }
    }

    @Test
    void clienteInternoDefinePropriaSenhaPorEmailECpfEDepoisEntra() {
        Cliente salvo = service.cadastrarInterno(cadastroValido());
        RecuperacaoSenhaService recuperacao = new RecuperacaoSenhaService(repository, encoder);
        AuthService auth = new AuthService(repository, encoder);

        recuperacao.redefinir("maria@email.com", "529.982.247-25", "minhaSenha1");
        LoginResponseDTO login = auth.autenticar("maria@email.com", "minhaSenha1");

        assertEquals(salvo.getId(), login.clienteId());
        assertEquals("Maria Souza", login.nome());
    }

    @Test
    void emailJaCadastradoNaoCriaOutroCliente() {
        when(repository.existsByEmail("maria@email.com")).thenReturn(true);

        ValidacaoException erro = erroAoCadastrar(cadastroValido());

        assertEquals("email", erro.getCampo());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void cpfJaCadastradoNaoCriaOutroCliente() {
        when(repository.existsByDocumento(CPF_VALIDO)).thenReturn(true);

        ValidacaoException erro = erroAoCadastrar(cadastroValido());

        assertEquals("documento", erro.getCampo());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void rejeitaDadosInvalidosApontandoOCampo() {
        assertEquals("nome", erroAoCadastrar(cadastro("  ", "maria@email.com", null, null, null)).getCampo());
        assertEquals("nome", erroAoCadastrar(cadastro("x".repeat(151), "maria@email.com", null, null, null)).getCampo());
        assertEquals("email", erroAoCadastrar(cadastro("Maria", "maria-sem-arroba", null, null, null)).getCampo());
        assertEquals("email", erroAoCadastrar(cadastro("Maria", null, null, null, null)).getCampo());
        assertEquals("documento", erroAoCadastrar(cadastro("Maria", "maria@email.com", null, "52998224726", null)).getCampo());
        assertEquals("documento", erroAoCadastrar(cadastro("Maria", "maria@email.com", null, "11111111111", null)).getCampo());
        assertEquals("preferencias",
                erroAoCadastrar(cadastro("Maria", "maria@email.com", null, null, "x".repeat(501))).getCampo());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void rejeitaTelefoneMaiorQueOLimiteDaColuna() {
        assertEquals("telefone",
                erroAoCadastrar(cadastro("Maria", "maria@email.com", "1".repeat(21), null, null)).getCampo());
        assertNull(service.cadastrarInterno(
                cadastro("Maria", "maria@email.com", "1".repeat(20), null, null)).getDocumento());
    }

    @Test
    void corpoNuloEhRecusado() {
        assertNull(erroAoCadastrar(null).getCampo());
    }

    @Test
    void violacaoDeUnicidadeDoEmailNoBancoViraErroDeEmail() {
        when(repository.saveAndFlush(any(Cliente.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key value: Key (email)=(maria@email.com) already exists."));

        assertEquals("email", erroAoCadastrar(cadastroValido()).getCampo());
    }

    @Test
    void violacaoDeUnicidadeDoCpfNoBancoContinuaViraErroDeCpf() {
        when(repository.saveAndFlush(any(Cliente.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key value: Key (documento)=(52998224725) already exists."));

        assertEquals("documento", erroAoCadastrar(cadastroValido()).getCampo());
    }

    @Test
    void cadastroPublicoContinuaExigindoSenha() {
        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.cadastrar(
                new ClienteRequestDTO("Maria", "maria@email.com", null, null, null, null)));

        assertEquals("senha", erro.getCampo());
        assertNull(gravado.get());
    }
}
