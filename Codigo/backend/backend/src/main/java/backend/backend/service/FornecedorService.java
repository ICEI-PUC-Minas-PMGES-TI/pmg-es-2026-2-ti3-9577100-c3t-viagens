package backend.backend.service;

import backend.backend.dto.FornecedorRequestDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Fornecedor;
import backend.backend.repository.FornecedorRepository;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

@Service
public class FornecedorService {

    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final int TAMANHO_MAX_NOME = 150;
    private static final int TAMANHO_MAX_EMAIL = 150;
    private static final int TAMANHO_MAX_TELEFONE = 20;
    private static final int TAMANHO_CNPJ = 14;
    private static final int TAMANHO_MIN_BUSCA_PARCIAL = 3;
    private static final BigDecimal PERCENTUAL_MAXIMO = new BigDecimal("100");
    private static final String MSG_CNPJ_DUPLICADO =
            "Já existe um fornecedor cadastrado com este CNPJ. Abra o cadastro existente.";
    private static final Pattern EMAIL_REGEX = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern MASCARA_CNPJ = Pattern.compile("[.\\-/\\s]");
    private static final Pattern SUFIXO_EMPRESA = Pattern.compile("( (ltda|me|epp|eireli|sa))+$");
    private static final int[] PESOS_CNPJ_12 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] PESOS_CNPJ_13 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private final FornecedorRepository repository;
    private final Clock clock;

    @Autowired
    public FornecedorService(FornecedorRepository repository) {
        this(repository, Clock.system(FUSO_AGENCIA));
    }

    FornecedorService(FornecedorRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock.withZone(FUSO_AGENCIA);
    }

    public Fornecedor cadastrar(FornecedorRequestDTO dto) {
        validar(dto);
        String cnpj = normalizarCnpj(dto.cnpj());
        if (repository.existsByCnpj(cnpj)) {
            throw new ValidacaoException("cnpj", MSG_CNPJ_DUPLICADO);
        }

        Fornecedor fornecedor = new Fornecedor();
        preencher(fornecedor, dto, cnpj);
        fornecedor.setAtivo(dto.ativo() == null || dto.ativo());
        LocalDateTime agora = LocalDateTime.now(clock);
        fornecedor.setCriadoEm(agora);
        fornecedor.setAtualizadoEm(agora);
        return salvar(fornecedor);
    }

    public Fornecedor atualizar(Long id, FornecedorRequestDTO dto) {
        Fornecedor fornecedor = buscarPorId(id);
        validar(dto);
        String cnpj = normalizarCnpj(dto.cnpj());
        if (repository.existsByCnpjAndIdNot(cnpj, fornecedor.getId())) {
            throw new ValidacaoException("cnpj", MSG_CNPJ_DUPLICADO);
        }

        preencher(fornecedor, dto, cnpj);
        if (dto.ativo() != null) {
            fornecedor.setAtivo(dto.ativo());
        }
        fornecedor.setAtualizadoEm(LocalDateTime.now(clock));
        return salvar(fornecedor);
    }

    public Fornecedor alterarAtivo(Long id, Boolean ativo) {
        if (ativo == null) {
            throw new ValidacaoException("ativo", "Informe se o fornecedor fica ativo ou inativo.");
        }
        Fornecedor fornecedor = buscarPorId(id);
        fornecedor.setAtivo(ativo);
        fornecedor.setAtualizadoEm(LocalDateTime.now(clock));
        return repository.save(fornecedor);
    }

    public List<Fornecedor> listar() {
        return repository.findAllByOrderByNomeAsc();
    }

    public Fornecedor buscarPorId(Long id) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe um fornecedor válido.");
        }
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Fornecedor não encontrado."));
    }

    public List<Fornecedor> similares(String nome, Long ignorarId) {
        String busca = normalizarNome(nome);
        if (busca.isEmpty()) {
            return List.of();
        }
        return repository.findAllByOrderByNomeAsc().stream()
                .filter(f -> !Objects.equals(f.getId(), ignorarId))
                .filter(f -> parecidos(normalizarNome(f.getNome()), busca))
                .toList();
    }

    private boolean parecidos(String existente, String busca) {
        if (existente.isEmpty()) {
            return false;
        }
        if (existente.equals(busca)) {
            return true;
        }
        if (busca.length() < TAMANHO_MIN_BUSCA_PARCIAL || existente.length() < TAMANHO_MIN_BUSCA_PARCIAL) {
            return false;
        }
        return existente.contains(busca) || busca.contains(existente);
    }

    private String normalizarNome(String nome) {
        if (nome == null) {
            return "";
        }
        String semAcento = Normalizer.normalize(nome, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String limpo = semAcento.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim().replaceAll("\\bs a\\b", "sa");
        return SUFIXO_EMPRESA.matcher(limpo).replaceAll("").trim();
    }

    private Fornecedor salvar(Fornecedor fornecedor) {
        try {
            return repository.saveAndFlush(fornecedor);
        } catch (DataIntegrityViolationException e) {
            String causa = String.valueOf(e.getMostSpecificCause().getMessage()).toLowerCase(Locale.ROOT);
            if (causa.contains("cnpj")) {
                throw new ValidacaoException("cnpj", MSG_CNPJ_DUPLICADO);
            }
            throw e;
        }
    }

    private void preencher(Fornecedor fornecedor, FornecedorRequestDTO dto, String cnpj) {
        fornecedor.setNome(dto.nome().trim());
        fornecedor.setCnpj(cnpj);
        fornecedor.setTipo(dto.tipo());
        fornecedor.setPercentualComissao(dto.percentualComissao().setScale(2));
        fornecedor.setEmailSuporte(textoOpcional(dto.emailSuporte()));
        fornecedor.setTelefoneSuporte(textoOpcional(dto.telefoneSuporte()));
        fornecedor.setModalidadesPagamento(new HashSet<>(dto.modalidadesPagamento()));
    }

    private String textoOpcional(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return texto.trim();
    }

    private void validar(FornecedorRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.nome() == null || dto.nome().isBlank()) {
            throw new ValidacaoException("nome", "Informe o nome do fornecedor.");
        }
        if (dto.nome().trim().length() > TAMANHO_MAX_NOME) {
            throw new ValidacaoException("nome", "O nome deve ter no máximo " + TAMANHO_MAX_NOME + " caracteres.");
        }

        normalizarCnpj(dto.cnpj());

        if (dto.tipo() == null) {
            throw new ValidacaoException("tipo", "Selecione o tipo do fornecedor.");
        }

        validarPercentual(dto.percentualComissao());

        if (dto.emailSuporte() != null && !dto.emailSuporte().isBlank()) {
            String email = dto.emailSuporte().trim();
            if (email.length() > TAMANHO_MAX_EMAIL) {
                throw new ValidacaoException("emailSuporte",
                        "O e-mail deve ter no máximo " + TAMANHO_MAX_EMAIL + " caracteres.");
            }
            if (!EMAIL_REGEX.matcher(email).matches()) {
                throw new ValidacaoException("emailSuporte", "Informe um e-mail válido.");
            }
        }

        if (dto.telefoneSuporte() != null && dto.telefoneSuporte().trim().length() > TAMANHO_MAX_TELEFONE) {
            throw new ValidacaoException("telefoneSuporte",
                    "O telefone deve ter no máximo " + TAMANHO_MAX_TELEFONE + " caracteres.");
        }

        Set<?> modalidades = dto.modalidadesPagamento();
        if (modalidades == null || modalidades.isEmpty()) {
            throw new ValidacaoException("modalidadesPagamento", "Selecione ao menos uma modalidade de pagamento.");
        }
        if (modalidades.stream().anyMatch(Objects::isNull)) {
            throw new ValidacaoException("modalidadesPagamento", "Selecione modalidades de pagamento válidas.");
        }
    }

    private void validarPercentual(BigDecimal percentual) {
        if (percentual == null) {
            throw new ValidacaoException("percentualComissao", "Informe o percentual de comissão.");
        }
        if (percentual.signum() < 0 || percentual.compareTo(PERCENTUAL_MAXIMO) > 0) {
            throw new ValidacaoException("percentualComissao", "O percentual deve estar entre 0 e 100.");
        }
        if (percentual.stripTrailingZeros().scale() > 2) {
            throw new ValidacaoException("percentualComissao",
                    "O percentual deve ter no máximo duas casas decimais.");
        }
    }

    private String normalizarCnpj(String cnpj) {
        if (cnpj == null || cnpj.isBlank()) {
            throw new ValidacaoException("cnpj", "Informe o CNPJ do fornecedor.");
        }
        String digitos = MASCARA_CNPJ.matcher(cnpj).replaceAll("");
        if (!digitos.chars().allMatch(c -> c >= '0' && c <= '9') || !cnpjValido(digitos)) {
            throw new ValidacaoException("cnpj", "Informe um CNPJ válido.");
        }
        return digitos;
    }

    private boolean cnpjValido(String cnpj) {
        if (cnpj.length() != TAMANHO_CNPJ || cnpj.chars().distinct().count() == 1) {
            return false;
        }
        return digitoVerificador(cnpj, PESOS_CNPJ_12) == cnpj.charAt(12) - '0'
                && digitoVerificador(cnpj, PESOS_CNPJ_13) == cnpj.charAt(13) - '0';
    }

    private int digitoVerificador(String cnpj, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (cnpj.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
