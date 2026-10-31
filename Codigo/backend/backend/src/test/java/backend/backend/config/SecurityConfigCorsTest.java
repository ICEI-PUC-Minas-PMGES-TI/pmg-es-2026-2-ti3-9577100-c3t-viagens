package backend.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

class SecurityConfigCorsTest {

    private CorsConfiguration configuracaoPara(String origens) {
        HttpServletRequest requisicao = new MockHttpServletRequest("GET", "/api/destinos");
        return new SecurityConfig(origens).corsConfigurationSource().getCorsConfiguration(requisicao);
    }

    @Test
    void usaAsOrigensDaConfiguracao() {
        CorsConfiguration config = configuracaoPara("https://c3t.onrender.com");

        assertEquals(List.of("https://c3t.onrender.com"), config.getAllowedOrigins());
        assertEquals("https://c3t.onrender.com", config.checkOrigin("https://c3t.onrender.com"));
        assertNull(config.checkOrigin("https://outro-site.com"));
    }

    @Test
    void aceitaVariasOrigensSeparadasPorVirgulaIgnorandoEspacosEVazios() {
        CorsConfiguration config = configuracaoPara(" http://localhost:5173 , ,https://c3t.onrender.com,");

        assertEquals(List.of("http://localhost:5173", "https://c3t.onrender.com"), config.getAllowedOrigins());
    }

    @Test
    void padraoDeDesenvolvimentoLiberaOViteLocal() {
        CorsConfiguration config = configuracaoPara("http://localhost:5173,http://127.0.0.1:5173");

        assertNotNull(config.checkOrigin("http://localhost:5173"));
        assertNotNull(config.checkOrigin("http://127.0.0.1:5173"));
        assertNull(config.checkOrigin("https://c3t.onrender.com"));
    }

    @Test
    void semOrigemConfiguradaNaoLiberaNinguem() {
        CorsConfiguration config = configuracaoPara("");

        assertNull(config.checkOrigin("http://localhost:5173"));
    }

    @Test
    void recusaCuringaEOrigemComBarraNoFinal() {
        assertThrows(IllegalArgumentException.class, () -> new SecurityConfig("*"));
        assertThrows(IllegalArgumentException.class, () -> new SecurityConfig("https://c3t.onrender.com/"));
        assertThrows(IllegalArgumentException.class, () -> new SecurityConfig("http://localhost:5173,*"));
    }

    @Test
    void metodosDaApiContinuamLiberados() {
        CorsConfiguration config = configuracaoPara("https://c3t.onrender.com");

        assertEquals(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"), config.getAllowedMethods());
    }
}
