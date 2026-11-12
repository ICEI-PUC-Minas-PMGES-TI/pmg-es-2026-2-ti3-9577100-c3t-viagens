package backend.backend.config;

import backend.backend.enums.TipoAdmin;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import java.time.LocalDateTime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria o administrador inicial na primeira execucao, para que exista um
 * e-mail/senha para entrar em /login sem precisar inserir nada no banco na mao.
 *
 * As credenciais vem de app.admin.* (application.properties), que por sua vez
 * podem ser sobrescritas no .env (ADMIN_NOME, ADMIN_EMAIL, ADMIN_SENHA).
 * Se ja existir um administrador com esse e-mail, nada e alterado — assim uma
 * senha trocada depois direto no banco nao e sobrescrita a cada reinicio.
 */
@Component
public class AdminInicializador implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicializador.class);

    private final AdministradorRepository administradorRepository;
    private final PasswordEncoder passwordEncoder;
    private final String nome;
    private final String email;
    private final String senha;

    public AdminInicializador(
            AdministradorRepository administradorRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.nome}") String nome,
            @Value("${app.admin.email}") String email,
            @Value("${app.admin.senha}") String senha) {
        this.administradorRepository = administradorRepository;
        this.passwordEncoder = passwordEncoder;
        this.nome = nome;
        this.email = email;
        this.senha = senha;
    }

    @Override
    public void run(String... args) {
        String emailNormalizado = email.trim().toLowerCase();

        if (administradorRepository.findByEmail(emailNormalizado).isPresent()) {
            return;
        }

        Administrador administrador = new Administrador();
        administrador.setNome(nome.trim());
        administrador.setEmail(emailNormalizado);
        administrador.setSenhaHash(passwordEncoder.encode(senha));
        administrador.setTipo(TipoAdmin.ADMINISTRADOR);
        administrador.setAtivo(true);
        administrador.setDataCadastro(LocalDateTime.now());
        administradorRepository.save(administrador);

        log.info("Administrador inicial criado: {}", emailNormalizado);
    }
}
