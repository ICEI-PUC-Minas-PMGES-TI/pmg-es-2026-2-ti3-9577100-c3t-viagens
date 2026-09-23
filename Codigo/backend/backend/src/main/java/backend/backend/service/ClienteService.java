package backend.backend.service;

import backend.backend.dto.ClienteRequestDTO;
import backend.backend.dto.ClienteUpdateDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do cadastro de cliente (CRUD).
 */
@Service
public class ClienteService {

    private static final int TAMANHO_MAX_NOME = 150;
    private static final int TAMANHO_MAX_EMAIL = 150;
    private static final int TAMANHO_MIN_SENHA = 6;
    private static final Pattern EMAIL_REGEX = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final ClienteRepository clienteRepository;
    private final PasswordEncoder passwordEncoder;

    public ClienteService(ClienteRepository clienteRepository, PasswordEncoder passwordEncoder) {
        this.clienteRepository = clienteRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public Cliente cadastrar(ClienteRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        validarNome(dto.nome());
        validarEmail(dto.email());
        validarSenha(dto.senha());

        String emailNormalizado = dto.email().trim().toLowerCase();
        if (emailJaExiste(emailNormalizado)) {
            throw new ValidacaoException("email", "Já existe um cliente cadastrado com este e-mail.");
        }

        Cliente cliente = new Cliente();
        cliente.setNome(dto.nome().trim());
        cliente.setEmail(emailNormalizado);
        cliente.setSenhaHash(passwordEncoder.encode(dto.senha()));
        cliente.setTelefone(normalizarTelefone(dto.telefone()));
        cliente.setDataCadastro(LocalDateTime.now());

        return clienteRepository.save(cliente);
    }

    public boolean emailJaExiste(String email) {
        if (email == null) {
            return false;
        }
        return clienteRepository.existsByEmail(email.trim().toLowerCase());
    }

    public List<Cliente> listar() {
        return clienteRepository.findAll();
    }

    public Cliente buscarPorId(Long id) {
        if (id == null) {
            throw new ValidacaoException("id", "Informe o cliente.");
        }
        return clienteRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Cliente não encontrado."));
    }

    public Cliente atualizar(Long id, ClienteUpdateDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        Cliente cliente = buscarPorId(id);

        validarNome(dto.nome());
        validarEmail(dto.email());

        String emailNormalizado = dto.email().trim().toLowerCase();
        boolean emailAlterado = !emailNormalizado.equalsIgnoreCase(cliente.getEmail());
        if (emailAlterado && emailJaExiste(emailNormalizado)) {
            throw new ValidacaoException("email", "Já existe um cliente cadastrado com este e-mail.");
        }

        cliente.setNome(dto.nome().trim());
        cliente.setEmail(emailNormalizado);
        cliente.setTelefone(normalizarTelefone(dto.telefone()));

        if (dto.senha() != null && !dto.senha().isBlank()) {
            validarSenha(dto.senha());
            cliente.setSenhaHash(passwordEncoder.encode(dto.senha()));
        }

        return clienteRepository.save(cliente);
    }

    public void excluir(Long id) {
        Cliente cliente = buscarPorId(id);
        clienteRepository.delete(cliente);
    }

    private void validarNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new ValidacaoException("nome", "Informe o nome do cliente.");
        }
        if (nome.trim().length() > TAMANHO_MAX_NOME) {
            throw new ValidacaoException("nome", "O nome deve ter no máximo " + TAMANHO_MAX_NOME + " caracteres.");
        }
    }

    private void validarEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ValidacaoException("email", "Informe o e-mail.");
        }
        if (email.trim().length() > TAMANHO_MAX_EMAIL) {
            throw new ValidacaoException("email", "O e-mail deve ter no máximo " + TAMANHO_MAX_EMAIL + " caracteres.");
        }
        if (!EMAIL_REGEX.matcher(email.trim()).matches()) {
            throw new ValidacaoException("email", "Informe um e-mail válido.");
        }
    }

    private void validarSenha(String senha) {
        if (senha == null || senha.isBlank()) {
            throw new ValidacaoException("senha", "Informe a senha.");
        }
        if (senha.length() < TAMANHO_MIN_SENHA) {
            throw new ValidacaoException("senha", "A senha deve ter no mínimo " + TAMANHO_MIN_SENHA + " caracteres.");
        }
    }

    private String normalizarTelefone(String telefone) {
        if (telefone == null || telefone.isBlank()) {
            return null;
        }
        return telefone.trim();
    }
}