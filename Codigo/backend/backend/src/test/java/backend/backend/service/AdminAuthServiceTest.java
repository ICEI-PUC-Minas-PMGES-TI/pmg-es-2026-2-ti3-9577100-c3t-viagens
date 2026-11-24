package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.AdminLoginResponseDTO;
import backend.backend.enums.TipoAdmin;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminAuthServiceTest {

    private AdministradorRepository repository;
    private TokenAcessoService tokenAcessoService;
    private PasswordEncoder encoder;
    private AdminAuthService service;
    private Administrador ana;

    @BeforeEach
    void preparar() {
        repository = mock(AdministradorRepository.class);
        tokenAcessoService = mock(TokenAcessoService.class);
        encoder = new BCryptPasswordEncoder(4);

        ana = new Administrador();
        ana.setId(3L);
        ana.setNome("Ana");
        ana.setEmail("ana@c3t.com");
        ana.setTipo(TipoAdmin.ATENDENTE);
        ana.setSenhaHash(encoder.encode("segredo1"));
        when(repository.findByEmail("ana@c3t.com")).thenReturn(Optional.of(ana));
        when(tokenAcessoService.emitir(any(Administrador.class))).thenReturn("token-opaco");

        service = new AdminAuthService(repository, encoder, tokenAcessoService);
    }

    private ValidacaoException erroAoEntrar(String email, String senha) {
        return assertThrows(ValidacaoException.class, () -> service.autenticar(email, senha));
    }

    @Test
    void entraEDevolveOTokenEmitidoComOPerfil() {
        AdminLoginResponseDTO resposta = service.autenticar("  ANA@c3t.com ", "segredo1");

        assertEquals("token-opaco", resposta.token());
        assertEquals(3L, resposta.adminId());
        assertEquals("Ana", resposta.nome());
        assertEquals(TipoAdmin.ATENDENTE, resposta.tipo());
        verify(tokenAcessoService).emitir(ana);
    }

    @Test
    void usuarioAntigoSemCampoAtivoPodeEntrar() {
        assertEquals("token-opaco", service.autenticar("ana@c3t.com", "segredo1").token());
    }

    @Test
    void usuarioDesativadoRecebeAMesmaMensagemGenerica() {
        ana.setAtivo(false);

        ValidacaoException desativado = erroAoEntrar("ana@c3t.com", "segredo1");
        ValidacaoException senhaErrada = erroAoEntrar("ana@c3t.com", "errada");

        assertEquals(senhaErrada.getMessage(), desativado.getMessage());
        assertNull(desativado.getCampo());
        verify(tokenAcessoService, never()).emitir(any());
    }

    @Test
    void senhaErradaOuEmailInexistenteNaoEmitemToken() {
        ValidacaoException senhaErrada = erroAoEntrar("ana@c3t.com", "errada");
        ValidacaoException semUsuario = erroAoEntrar("ninguem@c3t.com", "segredo1");

        assertEquals("E-mail ou senha inválidos.", senhaErrada.getMessage());
        assertEquals(senhaErrada.getMessage(), semUsuario.getMessage());
        verify(tokenAcessoService, never()).emitir(any());
    }

    @Test
    void exigeEmailESenha() {
        assertEquals("email", erroAoEntrar(" ", "segredo1").getCampo());
        assertEquals("senha", erroAoEntrar("ana@c3t.com", null).getCampo());
    }

    @Test
    void encerrarRevogaOTokenDoCabecalho() {
        service.encerrar("Bearer token-opaco");

        verify(tokenAcessoService).revogar("token-opaco");
    }

    @Test
    void encerrarSemCabecalhoValidoNaoFazNada() {
        service.encerrar(null);
        service.encerrar("Basic abc");

        verify(tokenAcessoService, never()).revogar(any());
    }
}
