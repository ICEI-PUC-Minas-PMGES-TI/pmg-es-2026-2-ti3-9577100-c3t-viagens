package backend.backend.service;

import backend.backend.dto.AdminLoginResponseDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Autenticacao do administrador/atendente (pacote GestaoAdministrativa).
 *
 * O token e opaco, persistido apenas como hash (TokenAcessoService) e validado
 * pelo TokenAcessoFilter nas requisicoes seguintes.
 */
@Service
public class AdminAuthService {

    private static final String CREDENCIAIS_INVALIDAS = "E-mail ou senha inválidos.";

    private final AdministradorRepository administradorRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenAcessoService tokenAcessoService;

    public AdminAuthService(AdministradorRepository administradorRepository, PasswordEncoder passwordEncoder,
            TokenAcessoService tokenAcessoService) {
        this.administradorRepository = administradorRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenAcessoService = tokenAcessoService;
    }

    public AdminLoginResponseDTO autenticar(String email, String senha) {
        if (email == null || email.isBlank()) {
            throw new ValidacaoException("email", "Informe o e-mail.");
        }
        if (senha == null || senha.isBlank()) {
            throw new ValidacaoException("senha", "Informe a senha.");
        }

        Administrador administrador = administradorRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ValidacaoException(null, CREDENCIAIS_INVALIDAS));

        if (!passwordEncoder.matches(senha, administrador.getSenhaHash()) || !administrador.isAtivo()) {
            throw new ValidacaoException(null, CREDENCIAIS_INVALIDAS);
        }

        return new AdminLoginResponseDTO(
                tokenAcessoService.emitir(administrador),
                administrador.getId(),
                administrador.getNome(),
                administrador.getTipo());
    }

    public void encerrar(String cabecalhoAutorizacao) {
        TokenAcessoService.extrairBearer(cabecalhoAutorizacao).ifPresent(tokenAcessoService::revogar);
    }
}
