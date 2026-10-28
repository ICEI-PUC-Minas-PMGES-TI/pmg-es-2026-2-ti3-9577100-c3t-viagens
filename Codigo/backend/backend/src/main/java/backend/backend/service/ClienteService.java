package backend.backend.service;

import backend.backend.dto.ClienteInternoRequestDTO;
import backend.backend.dto.ClienteRequestDTO;
import backend.backend.dto.ClienteUpdateDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.repository.ClienteRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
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
    private static final int TAMANHO_MAX_PREFERENCIAS = 500;
    private static final int TAMANHO_MAX_TELEFONE = 20;
    private static final int TAMANHO_CPF = 11;
    private static final String MSG_EMAIL_DUPLICADO = "Já existe um cliente cadastrado com este e-mail.";
    private static final String MSG_DOCUMENTO_DUPLICADO =
            "Já existe um cliente cadastrado com este CPF. Abra o cadastro existente.";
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
        validarPreferencias(dto.preferencias());
        validarTelefone(dto.telefone());

        return registrar(dto.nome(), dto.email(), dto.telefone(), dto.documento(), dto.preferencias(),
                () -> passwordEncoder.encode(dto.senha()));
    }

    public Cliente cadastrarInterno(ClienteInternoRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        validarNome(dto.nome());
        validarEmail(dto.email());
        validarPreferencias(dto.preferencias());
        validarTelefone(dto.telefone());

        return registrar(dto.nome(), dto.email(), dto.telefone(), dto.documento(), dto.preferencias(),
                () -> passwordEncoder.encode(UUID.randomUUID().toString()));
    }

    private Cliente registrar(String nome, String email, String telefone, String documentoInformado,
            String preferencias, Supplier<String> senhaHash) {
        String emailNormalizado = email.trim().toLowerCase();
        if (emailJaExiste(emailNormalizado)) {
            throw new ValidacaoException("email", MSG_EMAIL_DUPLICADO);
        }

        String documento = normalizarDocumento(documentoInformado);
        if (documento != null && clienteRepository.existsByDocumento(documento)) {
            throw new ValidacaoException("documento", MSG_DOCUMENTO_DUPLICADO);
        }

        Cliente cliente = new Cliente();
        cliente.setNome(nome.trim());
        cliente.setEmail(emailNormalizado);
        cliente.setSenhaHash(senhaHash.get());
        cliente.setTelefone(normalizarTelefone(telefone));
        cliente.setDocumento(documento);
        cliente.setPreferencias(normalizarPreferencias(preferencias));
        cliente.setDataCadastro(LocalDateTime.now());

        return salvar(cliente);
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
        validarPreferencias(dto.preferencias());
        validarTelefone(dto.telefone());

        String emailNormalizado = dto.email().trim().toLowerCase();
        boolean emailAlterado = !emailNormalizado.equalsIgnoreCase(cliente.getEmail());
        if (emailAlterado && emailJaExiste(emailNormalizado)) {
            throw new ValidacaoException("email", MSG_EMAIL_DUPLICADO);
        }

        // So checa duplicidade se o documento mudou (igual ao e-mail acima).
        String documento = normalizarDocumento(dto.documento());
        boolean documentoAlterado = documento != null && !documento.equals(cliente.getDocumento());
        if (documentoAlterado && clienteRepository.existsByDocumento(documento)) {
            throw new ValidacaoException("documento", MSG_DOCUMENTO_DUPLICADO);
        }

        cliente.setNome(dto.nome().trim());
        cliente.setEmail(emailNormalizado);
        cliente.setTelefone(normalizarTelefone(dto.telefone()));
        if (documento != null) {
            cliente.setDocumento(documento);
        }
        cliente.setPreferencias(normalizarPreferencias(dto.preferencias()));

        if (dto.senha() != null && !dto.senha().isBlank()) {
            validarSenha(dto.senha());
            cliente.setSenhaHash(passwordEncoder.encode(dto.senha()));
        }

        return salvar(cliente);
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

    /**
     * A checagem de duplicidade acima e check-then-act: duas requisicoes simultaneas com o
     * mesmo CPF podem passar por ela. A constraint unique do banco barra a segunda, e aqui
     * essa violacao vira o mesmo erro de validacao em vez de um 500.
     */
    private Cliente salvar(Cliente cliente) {
        try {
            return clienteRepository.saveAndFlush(cliente);
        } catch (DataIntegrityViolationException e) {
            String causa = String.valueOf(e.getMostSpecificCause().getMessage()).toLowerCase();
            if (causa.contains("email")) {
                throw new ValidacaoException("email", MSG_EMAIL_DUPLICADO);
            }
            throw new ValidacaoException("documento", MSG_DOCUMENTO_DUPLICADO);
        }
    }

    private void validarTelefone(String telefone) {
        if (telefone != null && telefone.trim().length() > TAMANHO_MAX_TELEFONE) {
            throw new ValidacaoException("telefone",
                    "O telefone deve ter no máximo " + TAMANHO_MAX_TELEFONE + " caracteres.");
        }
    }

    private void validarPreferencias(String preferencias) {
        if (preferencias != null && preferencias.trim().length() > TAMANHO_MAX_PREFERENCIAS) {
            throw new ValidacaoException("preferencias",
                    "As preferências devem ter no máximo " + TAMANHO_MAX_PREFERENCIAS + " caracteres.");
        }
    }

    private String normalizarPreferencias(String preferencias) {
        if (preferencias == null || preferencias.isBlank()) {
            return null;
        }
        return preferencias.trim();
    }

    /**
     * Documento e opcional. Quando informado, aceita mascara (000.000.000-00),
     * mas e validado e guardado so com os 11 digitos do CPF.
     */
    private String normalizarDocumento(String documento) {
        if (documento == null || documento.isBlank()) {
            return null;
        }
        // Aceita so digitos, ponto, hifen e espacos (a mascara); qualquer outro caractere e invalido.
        String digitos = documento.replaceAll("[.\\-\\s]", "");
        if (!digitos.chars().allMatch(Character::isDigit) || !cpfValido(digitos)) {
            throw new ValidacaoException("documento", "Informe um CPF válido.");
        }
        return digitos;
    }

    private boolean cpfValido(String cpf) {
        if (cpf.length() != TAMANHO_CPF || cpf.chars().distinct().count() == 1) {
            return false;
        }
        return digitoVerificador(cpf, 9) == cpf.charAt(9) - '0'
                && digitoVerificador(cpf, 10) == cpf.charAt(10) - '0';
    }

    /** Calcula o digito verificador do CPF a partir dos primeiros "quantidade" digitos. */
    private int digitoVerificador(String cpf, int quantidade) {
        int soma = 0;
        for (int i = 0; i < quantidade; i++) {
            soma += (cpf.charAt(i) - '0') * (quantidade + 1 - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }

    private String normalizarTelefone(String telefone) {
        if (telefone == null || telefone.isBlank()) {
            return null;
        }
        return telefone.trim();
    }
}