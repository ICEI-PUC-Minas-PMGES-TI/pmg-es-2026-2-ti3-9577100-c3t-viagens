package backend.backend.config;

import backend.backend.service.TokenAcessoService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class TokenAcessoFilter extends OncePerRequestFilter {

    private final TokenAcessoService tokenAcessoService;

    public TokenAcessoFilter(TokenAcessoService tokenAcessoService) {
        this.tokenAcessoService = tokenAcessoService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        TokenAcessoService.extrairBearer(request.getHeader(HttpHeaders.AUTHORIZATION))
                .flatMap(tokenAcessoService::validar)
                .ifPresent(admin -> {
                    UsernamePasswordAuthenticationToken autenticacao = new UsernamePasswordAuthenticationToken(
                            admin, null, List.of(new SimpleGrantedAuthority("ROLE_" + admin.tipo().name())));
                    SecurityContextHolder.getContext().setAuthentication(autenticacao);
                });

        chain.doFilter(request, response);
    }
}
