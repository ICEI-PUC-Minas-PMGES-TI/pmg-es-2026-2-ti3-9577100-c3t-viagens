package backend.backend.service;

import backend.backend.dto.LoginResponseDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Autenticacao do cliente. Usa o ClienteRepository somente para leitura
 * (findByEmail), conforme o diagrama de classes (pacote LoginDeCliente).
 *
 * O token gerado e opaco (UUID), sem validacao em requisicoes futuras: o
 * modulo de login ainda nao precisa de um mecanismo de autorizacao completo
 * (JWT), so de confirmar a identidade do cliente e devolver o clienteId que o
 * frontend ja guarda em sessao.js.
 */
@Service
public class AuthService {

    private final ClienteRepository clienteRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(ClienteRepository clienteRepository, PasswordEncoder passwordEncoder) {
        this.clienteRepository = clienteRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public LoginResponseDTO autenticar(String email, String senha) {
        if (email == null || email.isBlank()) {
            throw new ValidacaoException("email", "Informe o e-mail.");
        }
        if (senha == null || senha.isBlank()) {
            throw new ValidacaoException("senha", "Informe a senha.");
        }

        Cliente cliente = clienteRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ValidacaoException(null, "E-mail ou senha inválidos."));

        if (!passwordEncoder.matches(senha, cliente.getSenhaHash())) {
            throw new ValidacaoException(null, "E-mail ou senha inválidos.");
        }

        String token = gerarToken(cliente);
        return new LoginResponseDTO(token, cliente.getId(), cliente.getNome());
    }

    public String gerarToken(Cliente cliente) {
        return UUID.randomUUID().toString();
    }
}