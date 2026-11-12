package backend.backend.service;

import backend.backend.dto.UsuarioInternoRequestDTO;
import backend.backend.dto.UsuarioInternoResponseDTO;
import backend.backend.enums.TipoAdmin;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdministradorService {

    static final int TAMANHO_MAX_NOME = 150;
    static final int TAMANHO_MAX_EMAIL = 150;
    static final int TAMANHO_MIN_SENHA = 6;
    static final int TAMANHO_MAX_SENHA_BYTES = 72;

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final String USUARIO_NAO_ENCONTRADO = "Usuário não encontrado.";
    private static final String EMAIL_DUPLICADO = "Já existe um usuário com este e-mail.";

    private final AdministradorRepository administradorRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenAcessoService tokenAcessoService;

    public AdministradorService(AdministradorRepository administradorRepository, PasswordEncoder passwordEncoder,
            TokenAcessoService tokenAcessoService) {
        this.administradorRepository = administradorRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenAcessoService = tokenAcessoService;
    }

    public List<UsuarioInternoResponseDTO> listar(String busca, String perfil) {
        TipoAdmin filtroPerfil = perfil == null || perfil.isBlank() ? null : converterTipo(perfil, "perfil");
        String termo = busca == null ? "" : busca.trim().toLowerCase(Locale.ROOT);

        return administradorRepository.findAll().stream()
                .filter(administrador -> filtroPerfil == null || administrador.getTipo() == filtroPerfil)
                .filter(administrador -> termo.isEmpty()
                        || administrador.getNome().toLowerCase(Locale.ROOT).contains(termo)
                        || administrador.getEmail().toLowerCase(Locale.ROOT).contains(termo))
                .sorted(Comparator.comparing((Administrador administrador) -> administrador.getNome()
                        .toLowerCase(Locale.ROOT)))
                .map(UsuarioInternoResponseDTO::de)
                .toList();
    }

    public UsuarioInternoResponseDTO buscar(Long id) {
        return UsuarioInternoResponseDTO.de(buscarEntidade(id));
    }

    public UsuarioInternoResponseDTO cadastrar(UsuarioInternoRequestDTO dto) {
        String nome = validarNome(dto.nome());
        String email = validarEmail(dto.email());
        TipoAdmin tipo = converterTipo(dto.tipo(), "tipo");
        validarSenha(dto.senha(), true);

        if (administradorRepository.findByEmail(email).isPresent()) {
            throw new ValidacaoException("email", EMAIL_DUPLICADO);
        }

        Administrador administrador = new Administrador();
        administrador.setNome(nome);
        administrador.setEmail(email);
        administrador.setTipo(tipo);
        administrador.setSenhaHash(passwordEncoder.encode(dto.senha()));
        administrador.setAtivo(dto.ativo() == null || dto.ativo());
        administrador.setDataCadastro(LocalDateTime.now());

        return UsuarioInternoResponseDTO.de(salvar(administrador));
    }

    @Transactional
    public UsuarioInternoResponseDTO atualizar(Long id, UsuarioInternoRequestDTO dto, Long solicitanteId) {
        Administrador administrador = buscarEntidade(id);

        String nome = validarNome(dto.nome());
        String email = validarEmail(dto.email());
        TipoAdmin tipo = converterTipo(dto.tipo(), "tipo");
        boolean trocaSenha = dto.senha() != null && !dto.senha().isBlank();
        if (trocaSenha) {
            validarSenha(dto.senha(), true);
        }

        administradorRepository.findByEmail(email)
                .filter(outro -> !outro.getId().equals(administrador.getId()))
                .ifPresent(outro -> {
                    throw new ValidacaoException("email", EMAIL_DUPLICADO);
                });

        boolean mudandoOProprioPerfil = administrador.getId().equals(solicitanteId)
                && administrador.getTipo() == TipoAdmin.ADMINISTRADOR && tipo != TipoAdmin.ADMINISTRADOR;
        if (mudandoOProprioPerfil) {
            throw new ValidacaoException("tipo", "Você não pode mudar o seu próprio perfil.");
        }

        boolean estavaAtivo = administrador.isAtivo();
        boolean ficaAtivo = dto.ativo() == null ? estavaAtivo : dto.ativo();
        boolean desativando = estavaAtivo && !ficaAtivo;
        boolean rebaixando = estavaAtivo && ficaAtivo
                && administrador.getTipo() == TipoAdmin.ADMINISTRADOR && tipo != TipoAdmin.ADMINISTRADOR;

        if (desativando) {
            validarDesativacao(administrador, solicitanteId);
        }
        if (rebaixando) {
            validarNaoEOUltimoAdministrador(administrador, "Não é possível rebaixar o último administrador ativo.");
        }

        administrador.setNome(nome);
        administrador.setEmail(email);
        administrador.setTipo(tipo);
        administrador.setAtivo(ficaAtivo);
        if (trocaSenha) {
            administrador.setSenhaHash(passwordEncoder.encode(dto.senha()));
        }

        Administrador salvo = salvar(administrador);
        if (desativando || trocaSenha) {
            tokenAcessoService.revogarTodos(salvo.getId());
        }
        return UsuarioInternoResponseDTO.de(salvo);
    }

    @Transactional
    public UsuarioInternoResponseDTO desativar(Long id, Long solicitanteId) {
        Administrador administrador = buscarEntidade(id);
        if (!administrador.isAtivo()) {
            return UsuarioInternoResponseDTO.de(administrador);
        }

        validarDesativacao(administrador, solicitanteId);

        administrador.setAtivo(false);
        Administrador salvo = salvar(administrador);
        tokenAcessoService.revogarTodos(salvo.getId());
        return UsuarioInternoResponseDTO.de(salvo);
    }

    public UsuarioInternoResponseDTO ativar(Long id) {
        Administrador administrador = buscarEntidade(id);
        if (administrador.isAtivo()) {
            return UsuarioInternoResponseDTO.de(administrador);
        }

        administrador.setAtivo(true);
        return UsuarioInternoResponseDTO.de(salvar(administrador));
    }

    private Administrador buscarEntidade(Long id) {
        return administradorRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(USUARIO_NAO_ENCONTRADO));
    }

    private Administrador salvar(Administrador administrador) {
        try {
            return administradorRepository.saveAndFlush(administrador);
        } catch (DataIntegrityViolationException e) {
            if (violaRestricaoDoEmail(e)) {
                throw new ValidacaoException("email", EMAIL_DUPLICADO);
            }
            throw e;
        }
    }

    private boolean violaRestricaoDoEmail(DataIntegrityViolationException e) {
        String causa = e.getMostSpecificCause().getMessage();
        return causa != null && causa.toLowerCase(Locale.ROOT).contains("(email)=");
    }

    private void validarDesativacao(Administrador administrador, Long solicitanteId) {
        if (administrador.getId().equals(solicitanteId)) {
            throw new ValidacaoException(null, "Você não pode desativar o seu próprio usuário.");
        }
        validarNaoEOUltimoAdministrador(administrador, "Não é possível desativar o último administrador ativo.");
    }

    private void validarNaoEOUltimoAdministrador(Administrador administrador, String mensagem) {
        if (administrador.getTipo() != TipoAdmin.ADMINISTRADOR) {
            return;
        }
        boolean existeOutroAtivo = administradorRepository.findAtivosPorTipoComBloqueio(TipoAdmin.ADMINISTRADOR)
                .stream()
                .anyMatch(outro -> !outro.getId().equals(administrador.getId()));
        if (!existeOutroAtivo) {
            throw new ValidacaoException(null, mensagem);
        }
    }

    private String validarNome(String nome) {
        if (nome == null || nome.isBlank()) {
            throw new ValidacaoException("nome", "Informe o nome completo.");
        }
        String limpo = nome.trim();
        if (limpo.length() > TAMANHO_MAX_NOME) {
            throw new ValidacaoException("nome", "O nome deve ter no máximo " + TAMANHO_MAX_NOME + " caracteres.");
        }
        return limpo;
    }

    private String validarEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ValidacaoException("email", "Informe o e-mail.");
        }
        String limpo = email.trim().toLowerCase(Locale.ROOT);
        if (limpo.length() > TAMANHO_MAX_EMAIL) {
            throw new ValidacaoException("email", "O e-mail deve ter no máximo " + TAMANHO_MAX_EMAIL + " caracteres.");
        }
        if (!EMAIL.matcher(limpo).matches()) {
            throw new ValidacaoException("email", "Informe um e-mail válido.");
        }
        return limpo;
    }

    private void validarSenha(String senha, boolean obrigatoria) {
        if (senha == null || senha.isBlank()) {
            if (obrigatoria) {
                throw new ValidacaoException("senha", "Informe a senha.");
            }
            return;
        }
        if (senha.length() < TAMANHO_MIN_SENHA) {
            throw new ValidacaoException("senha", "A senha deve ter pelo menos " + TAMANHO_MIN_SENHA + " caracteres.");
        }
        if (senha.getBytes(StandardCharsets.UTF_8).length > TAMANHO_MAX_SENHA_BYTES) {
            throw new ValidacaoException("senha", "A senha é longa demais. Use no máximo " + TAMANHO_MAX_SENHA_BYTES
                    + " bytes.");
        }
    }

    private TipoAdmin converterTipo(String valor, String campo) {
        if (valor == null || valor.isBlank()) {
            throw new ValidacaoException(campo, "Selecione o perfil do usuário.");
        }
        try {
            return TipoAdmin.valueOf(valor.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new ValidacaoException(campo, "Perfil inválido. Use ADMINISTRADOR ou ATENDENTE.");
        }
    }
}
