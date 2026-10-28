package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Testes unitarios (sem Spring/banco) da redefinicao de senha por e-mail + CPF. */
class RecuperacaoSenhaServiceTest {

    private static final String EMAIL = "maria@email.com";
    private static final String CPF = "52998224725";

    private ClienteRepository repository;
    private PasswordEncoder encoder;
    private RecuperacaoSenhaService service;
    private Cliente cliente;

    @BeforeEach
    void preparar() {
        repository = mock(ClienteRepository.class);
        encoder = mock(PasswordEncoder.class);
        when(encoder.encode(any())).thenReturn("novoHash");

        cliente = new Cliente();
        cliente.setEmail(EMAIL);
        cliente.setDocumento(CPF);
        cliente.setSenhaHash("hashAntigo");
        when(repository.findByEmail(EMAIL)).thenReturn(Optional.of(cliente));

        service = new RecuperacaoSenhaService(repository, encoder);
    }

    @Test
    void redefineSenhaQuandoEmailECpfConferem() {
        service.redefinir(" MARIA@email.com ", "529.982.247-25", "senhaNova1");

        assertEquals("novoHash", cliente.getSenhaHash());
        verify(repository).save(cliente);
    }

    @Test
    void recusaCpfIncorretoComMensagemGenerica() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.redefinir(EMAIL, "11144477735", "senhaNova1"));

        assertEquals("hashAntigo", cliente.getSenhaHash());
        verify(repository, never()).save(any());
        assertEquals(null, erro.getCampo());
    }

    @Test
    void emailInexistenteTemMesmaMensagemDeCpfErrado() {
        when(repository.findByEmail("ninguem@email.com")).thenReturn(Optional.empty());

        ValidacaoException semCliente = assertThrows(ValidacaoException.class,
                () -> service.redefinir("ninguem@email.com", CPF, "senhaNova1"));
        ValidacaoException cpfErrado = assertThrows(ValidacaoException.class,
                () -> service.redefinir(EMAIL, "11144477735", "senhaNova1"));

        assertEquals(cpfErrado.getMessage(), semCliente.getMessage());
    }

    @Test
    void clienteSemCpfCadastradoNaoPodeRedefinir() {
        cliente.setDocumento(null);

        assertThrows(ValidacaoException.class, () -> service.redefinir(EMAIL, CPF, "senhaNova1"));
        verify(repository, never()).save(any());
    }

    @Test
    void recusaSenhaCurta() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.redefinir(EMAIL, CPF, "123"));

        assertEquals("novaSenha", erro.getCampo());
        verify(repository, never()).save(any());
    }

    @Test
    void bloqueiaAposCincoTentativasErradas() {
        for (int i = 0; i < RecuperacaoSenhaService.MAX_TENTATIVAS; i++) {
            assertThrows(ValidacaoException.class,
                    () -> service.redefinir(EMAIL, "11144477735", "senhaNova1"));
        }

        // Mesmo com o CPF correto, continua bloqueado.
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.redefinir(EMAIL, CPF, "senhaNova1"));

        assertEquals("hashAntigo", cliente.getSenhaHash());
        verify(repository, never()).save(any());
        assertEquals(true, erro.getMessage().contains("Aguarde"));
    }
}