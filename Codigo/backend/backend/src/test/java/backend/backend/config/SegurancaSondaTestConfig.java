package backend.backend.config;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.web.servlet.function.RequestPredicates;
import org.springframework.web.servlet.function.RouterFunction;
import org.springframework.web.servlet.function.RouterFunctions;
import org.springframework.web.servlet.function.ServerResponse;

@TestConfiguration
public class SegurancaSondaTestConfig {

    @Bean
    public RouterFunction<ServerResponse> sondaApi() {
        return RouterFunctions.route(
                RequestPredicates.path("/api/**").and(RequestPredicates.path("/api/admin/usuarios/**").negate()),
                requisicao -> ServerResponse.ok().body("ok"));
    }
}
