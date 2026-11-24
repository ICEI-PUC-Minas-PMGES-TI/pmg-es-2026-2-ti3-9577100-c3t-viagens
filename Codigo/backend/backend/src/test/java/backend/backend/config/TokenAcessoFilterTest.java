package backend.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import backend.backend.enums.TipoAdmin;
import backend.backend.service.AdminAutenticado;
import backend.backend.service.TokenAcessoService;
import jakarta.servlet.FilterChain;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

class TokenAcessoFilterTest {

    private TokenAcessoService tokenAcessoService;
    private TokenAcessoFilter filtro;
    private FilterChain cadeia;
    private MockHttpServletRequest requisicao;
    private MockHttpServletResponse resposta;

    @BeforeEach
    void preparar() {
        SecurityContextHolder.clearContext();
        tokenAcessoService = mock(TokenAcessoService.class);
        filtro = new TokenAcessoFilter(tokenAcessoService);
        cadeia = mock(FilterChain.class);
        requisicao = new MockHttpServletRequest("GET", "/api/dashboard/resumo");
        resposta = new MockHttpServletResponse();
    }

    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void tokenValidoAutenticaComOPerfilDoUsuario() throws Exception {
        when(tokenAcessoService.validar("tok")).thenReturn(Optional.of(new AdminAutenticado(4L, TipoAdmin.ADMINISTRADOR)));
        requisicao.addHeader("Authorization", "Bearer tok");

        filtro.doFilter(requisicao, resposta, cadeia);

        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        assertEquals(new AdminAutenticado(4L, TipoAdmin.ADMINISTRADOR), autenticacao.getPrincipal());
        assertTrue(autenticacao.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMINISTRADOR")));
        assertEquals(1, autenticacao.getAuthorities().size());
        verify(cadeia).doFilter(requisicao, resposta);
    }

    @Test
    void atendenteRecebeSoAAutoridadeDeAtendente() throws Exception {
        when(tokenAcessoService.validar("tok")).thenReturn(Optional.of(new AdminAutenticado(8L, TipoAdmin.ATENDENTE)));
        requisicao.addHeader("Authorization", "Bearer tok");

        filtro.doFilter(requisicao, resposta, cadeia);

        assertTrue(SecurityContextHolder.getContext().getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ATENDENTE")));
    }

    @Test
    void tokenInvalidoSegueSemAutenticar() throws Exception {
        when(tokenAcessoService.validar("ruim")).thenReturn(Optional.empty());
        requisicao.addHeader("Authorization", "Bearer ruim");

        filtro.doFilter(requisicao, resposta, cadeia);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verify(cadeia).doFilter(requisicao, resposta);
    }

    @Test
    void semCabecalhoOuComEsquemaDiferenteNemConsultaOServico() throws Exception {
        filtro.doFilter(requisicao, resposta, cadeia);

        MockHttpServletRequest basica = new MockHttpServletRequest("GET", "/api/dashboard/resumo");
        basica.addHeader("Authorization", "Basic abc");
        filtro.doFilter(basica, resposta, cadeia);

        assertNull(SecurityContextHolder.getContext().getAuthentication());
        verifyNoInteractions(tokenAcessoService);
    }
}
