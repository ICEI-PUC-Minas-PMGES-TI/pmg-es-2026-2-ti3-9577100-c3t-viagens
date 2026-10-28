package backend.backend.config;

import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Configuracao provisoria de seguranca e CORS.
 *
 * O spring-boot-starter-security esta no classpath e, sem esta classe, qualquer
 * requisicao da API responde 401. Por enquanto as rotas /api/** ficam abertas e
 * o frontend (Vite) e liberado no CORS. Quando o modulo de Login/Auth do
 * diagrama for implementado, esta classe deve passar a exigir o token JWT.
 *
 * O PasswordEncoder (BCrypt) e usado por ClienteService (cadastro/atualizacao)
 * e AuthService (login) para nunca gravar a senha em texto puro.
 */
@Configuration
public class SecurityConfig {

    private final List<String> origensPermitidas;

    public SecurityConfig(@Value("${app.cors.allowed-origins}") String origensPermitidas) {
        this.origensPermitidas = Arrays.stream(origensPermitidas.split(","))
                .map(String::trim)
                .filter(origem -> !origem.isEmpty())
                .toList();
        for (String origem : this.origensPermitidas) {
            if (origem.equals("*") || origem.endsWith("/")) {
                throw new IllegalArgumentException(
                        "Origem de CORS invalida: informe a URL completa, sem barra no final e sem curinga.");
            }
        }
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/**").permitAll()
                        .anyRequest().authenticated());

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origensPermitidas);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}