package backend.backend.service;

import backend.backend.model.Administrador;
import backend.backend.model.TokenAcesso;
import backend.backend.repository.AdministradorRepository;
import backend.backend.repository.TokenAcessoRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TokenAcessoService {

    public static final Duration VALIDADE = Duration.ofHours(8);

    private static final String PREFIXO_BEARER = "Bearer ";
    private static final int BYTES_DO_TOKEN = 32;
    private static final int TAMANHO_MAXIMO_RECEBIDO = 128;

    private final TokenAcessoRepository tokenAcessoRepository;
    private final AdministradorRepository administradorRepository;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    @Autowired
    public TokenAcessoService(TokenAcessoRepository tokenAcessoRepository,
            AdministradorRepository administradorRepository) {
        this(tokenAcessoRepository, administradorRepository, Clock.systemUTC());
    }

    TokenAcessoService(TokenAcessoRepository tokenAcessoRepository, AdministradorRepository administradorRepository,
            Clock clock) {
        this.tokenAcessoRepository = tokenAcessoRepository;
        this.administradorRepository = administradorRepository;
        this.clock = clock;
    }

    public static Optional<String> extrairBearer(String cabecalho) {
        if (cabecalho == null || !cabecalho.regionMatches(true, 0, PREFIXO_BEARER, 0, PREFIXO_BEARER.length())) {
            return Optional.empty();
        }
        String token = cabecalho.substring(PREFIXO_BEARER.length()).trim();
        return token.isEmpty() ? Optional.empty() : Optional.of(token);
    }

    public String emitir(Administrador administrador) {
        byte[] bytes = new byte[BYTES_DO_TOKEN];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        LocalDateTime agora = LocalDateTime.now(clock);
        TokenAcesso registro = new TokenAcesso();
        registro.setTokenHash(hash(token));
        registro.setAdminId(administrador.getId());
        registro.setCriadoEm(agora);
        registro.setExpiraEm(agora.plus(VALIDADE));
        registro.setRevogado(false);
        tokenAcessoRepository.save(registro);

        return token;
    }

    public Optional<AdminAutenticado> validar(String token) {
        if (token == null || token.isBlank() || token.length() > TAMANHO_MAXIMO_RECEBIDO) {
            return Optional.empty();
        }

        return tokenAcessoRepository.findByTokenHash(hash(token))
                .filter(registro -> !registro.isRevogado())
                .filter(registro -> registro.getExpiraEm().isAfter(LocalDateTime.now(clock)))
                .flatMap(registro -> administradorRepository.findById(registro.getAdminId()))
                .filter(Administrador::isAtivo)
                .map(administrador -> new AdminAutenticado(administrador.getId(), administrador.getTipo()));
    }

    public void revogar(String token) {
        if (token == null || token.isBlank() || token.length() > TAMANHO_MAXIMO_RECEBIDO) {
            return;
        }
        tokenAcessoRepository.findByTokenHash(hash(token)).ifPresent(registro -> {
            registro.setRevogado(true);
            tokenAcessoRepository.save(registro);
        });
    }

    @Transactional
    public void revogarTodos(Long adminId) {
        tokenAcessoRepository.revogarTodosDoAdmin(adminId);
    }

    static String hash(String token) {
        try {
            byte[] resumo = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumo);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível.", e);
        }
    }
}
