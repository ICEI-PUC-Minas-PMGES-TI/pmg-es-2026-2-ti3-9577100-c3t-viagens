package backend.backend.config;

import backend.backend.service.TokenAcessoService;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Arrays;
import java.util.List;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Configuracao de seguranca e CORS.
 *
 * O TokenAcessoFilter autentica quem envia "Authorization: Bearer <token>" (token opaco
 * emitido no login do administrador/atendente). A autorizacao por perfil e controlada pela
 * propriedade app.seguranca.autorizacao-ativa (AUTORIZACAO_ATIVA no .env):
 * desligada, as rotas /api/** continuam abertas, exceto /api/admin/usuarios/**, que sempre
 * exige o perfil ADMINISTRADOR; ligada, as rotas exclusivas do painel passam a exigir o perfil.
 * Rotas usadas ao mesmo tempo pela area do cliente e pelo painel continuam abertas.
 *
 * O PasswordEncoder (BCrypt) e usado por ClienteService (cadastro/atualizacao)
 * e AuthService (login) para nunca gravar a senha em texto puro.
 */
@Configuration
public class SecurityConfig {

    private static final String PERFIL_ADMINISTRADOR = "ADMINISTRADOR";
    private static final String PERFIL_ATENDENTE = "ATENDENTE";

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
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            TokenAcessoService tokenAcessoService,
            @Value("${app.seguranca.autorizacao-ativa:false}") boolean autorizacaoAtiva) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(new TokenAcessoFilter(tokenAcessoService), UsernamePasswordAuthenticationFilter.class)
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint((request, response, excecao) -> responderErro(
                                response, HttpServletResponse.SC_UNAUTHORIZED, "Faça login para continuar."))
                        .accessDeniedHandler((request, response, excecao) -> responderErro(
                                response, HttpServletResponse.SC_FORBIDDEN, "Você não tem permissão para esta ação.")))
                .authorizeHttpRequests(auth -> definirRegras(auth, autorizacaoAtiva));

        return http.build();
    }

    static void definirRegras(
            AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry auth,
            boolean autorizacaoAtiva) {
        auth
                .requestMatchers("/error").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/api/**").permitAll()
                .requestMatchers("/api/admin/usuarios/**").hasRole(PERFIL_ADMINISTRADOR)
                .requestMatchers("/api/admin/auth/**", "/api/auth/**").permitAll();

        if (autorizacaoAtiva) {
            auth
                    .requestMatchers("/api/relatorios/**", "/api/receitas/**", "/api/financeiro/**")
                    .hasRole(PERFIL_ADMINISTRADOR)
                    .requestMatchers("/api/dashboard/**", "/api/lembretes-checkin/**", "/api/pacotes/admin/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/pacotes")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PUT, "/api/pacotes/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PATCH, "/api/pacotes/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.DELETE, "/api/pacotes/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/conteudo-destinos/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PUT, "/api/conteudo-destinos/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.DELETE, "/api/conteudo-destinos/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/clientes/interno")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.GET, "/api/clientes")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.DELETE, "/api/clientes/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/viagens")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PUT, "/api/viagens/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PATCH, "/api/viagens/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.GET, "/api/vouchers")
                    .access(SecurityConfig::listaDeVouchersPorStatus)
                    .requestMatchers(HttpMethod.POST, "/api/vouchers", "/api/vouchers/*/reenviar")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/fornecedores")
                    .hasRole(PERFIL_ADMINISTRADOR)
                    .requestMatchers(HttpMethod.PUT, "/api/fornecedores/**")
                    .hasRole(PERFIL_ADMINISTRADOR)
                    .requestMatchers(HttpMethod.PATCH, "/api/fornecedores/**")
                    .hasRole(PERFIL_ADMINISTRADOR)
                    .requestMatchers(HttpMethod.GET, "/api/fornecedores", "/api/fornecedores/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/comissoes/viagem/*/ajuste")
                    .hasRole(PERFIL_ADMINISTRADOR)
                    .requestMatchers("/api/comissoes/**")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.PATCH, "/api/solicitacoes-reserva/*/status")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE)
                    .requestMatchers(HttpMethod.POST, "/api/solicitacoes-reserva/*/confirmacao")
                    .hasAnyRole(PERFIL_ADMINISTRADOR, PERFIL_ATENDENTE);
        }

        auth
                .requestMatchers("/api/**").permitAll()
                .anyRequest().authenticated();
    }

    private static AuthorizationDecision listaDeVouchersPorStatus(
            Supplier<? extends Authentication> autenticacao, RequestAuthorizationContext contexto) {
        if (contexto.getRequest().getParameter("statusEnvio") == null) {
            return new AuthorizationDecision(true);
        }
        Authentication atual = autenticacao.get();
        boolean interno = atual != null && atual.isAuthenticated() && atual.getAuthorities().stream()
                .anyMatch(autoridade -> autoridade.getAuthority().equals("ROLE_" + PERFIL_ADMINISTRADOR)
                        || autoridade.getAuthority().equals("ROLE_" + PERFIL_ATENDENTE));
        return new AuthorizationDecision(interno);
    }

    private static void responderErro(HttpServletResponse response, int status, String mensagem) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"campo\":null,\"mensagem\":\"" + mensagem + "\"}");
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