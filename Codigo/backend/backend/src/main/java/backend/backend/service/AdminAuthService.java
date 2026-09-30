package backend.backend.service;

import backend.backend.dto.AdminLoginResponseDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Autenticacao do administrador/atendente (pacote GestaoAdministrativa).
 *
 * Igual ao AuthService do cliente: o token e opaco (UUID) e ainda nao e
 * validado nas requisicoes seguintes.
 */
@Service
public class AdminAuthService {

    private static final String CREDENCIAIS_INVALIDAS = "E-mail ou senha inválidos.";

    private final AdministradorRepository administradorRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminAuthService(AdministradorRepository administradorRepository, PasswordEncoder passwordEncoder) {
        this.administradorRepository = administradorRepository;
        this.passwordEncoder = passwordEncoder;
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

        if (!passwordEncoder.matches(senha, administrador.getSenhaHash())) {
            throw new ValidacaoException(null, CREDENCIAIS_INVALIDAS);
        }

        return new AdminLoginResponseDTO(
                gerarToken(administrador),
                administrador.getId(),
                administrador.getNome(),
                administrador.getTipo());
    }

    public String gerarToken(Administrador administrador) {
        return UUID.randomUUID().toString();
    }
}
