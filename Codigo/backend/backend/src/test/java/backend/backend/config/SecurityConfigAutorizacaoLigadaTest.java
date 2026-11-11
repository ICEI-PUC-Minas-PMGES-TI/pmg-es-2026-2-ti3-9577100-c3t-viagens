package backend.backend.config;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import backend.backend.controller.AdministradorController;
import backend.backend.enums.TipoAdmin;
import backend.backend.service.AdminAutenticado;
import backend.backend.service.AdministradorService;
import backend.backend.service.TokenAcessoService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@WebMvcTest(controllers = AdministradorController.class)
@Import({SecurityConfig.class, SegurancaSondaTestConfig.class})
@TestPropertySource(properties = "app.seguranca.autorizacao-ativa=true")
class SecurityConfigAutorizacaoLigadaTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TokenAcessoService tokenAcessoService;

    @MockitoBean
    private AdministradorService administradorService;

    @BeforeEach
    void preparar() {
        when(tokenAcessoService.validar("tok-admin"))
                .thenReturn(Optional.of(new AdminAutenticado(1L, TipoAdmin.ADMINISTRADOR)));
        when(tokenAcessoService.validar("tok-atendente"))
                .thenReturn(Optional.of(new AdminAutenticado(2L, TipoAdmin.ATENDENTE)));
    }

    private MockHttpServletRequestBuilder comAdmin(MockHttpServletRequestBuilder requisicao) {
        return requisicao.header("Authorization", "Bearer tok-admin");
    }

    private MockHttpServletRequestBuilder comAtendente(MockHttpServletRequestBuilder requisicao) {
        return requisicao.header("Authorization", "Bearer tok-atendente");
    }

    private void exigeLogin(MockHttpServletRequestBuilder requisicao) throws Exception {
        mockMvc.perform(requisicao)
                .andExpect(status().isUnauthorized())
                .andExpect(content().json("{\"mensagem\":\"Faça login para continuar.\"}"));
    }

    @Test
    void rotasSomenteDoAdministradorRecusamAtendenteESemLogin() throws Exception {
        for (String rota : new String[] {"/api/relatorios/gerencial", "/api/receitas/resumo",
                "/api/financeiro/clientes", "/api/admin/usuarios"}) {
            exigeLogin(get(rota));
            mockMvc.perform(comAtendente(get(rota)))
                    .andExpect(status().isForbidden())
                    .andExpect(content().json("{\"mensagem\":\"Você não tem permissão para esta ação.\"}"));
        }
        mockMvc.perform(comAdmin(get("/api/relatorios/gerencial"))).andExpect(status().isOk());
        mockMvc.perform(comAdmin(get("/api/receitas/resumo"))).andExpect(status().isOk());
        mockMvc.perform(comAdmin(put("/api/financeiro/viagens/1/pagamento"))).andExpect(status().isOk());
        mockMvc.perform(comAdmin(get("/api/admin/usuarios"))).andExpect(status().isOk());
    }

    @Test
    void rotasDoPainelAceitamQualquerPerfilInternoMasExigemLogin() throws Exception {
        MockHttpServletRequestBuilder[] protegidas = {
                get("/api/dashboard/resumo"),
                get("/api/lembretes-checkin"),
                get("/api/pacotes/admin"),
                get("/api/pacotes/admin/3"),
                post("/api/pacotes"),
                put("/api/pacotes/3"),
                patch("/api/pacotes/3/ativo"),
                delete("/api/pacotes/3"),
                post("/api/conteudo-destinos"),
                put("/api/conteudo-destinos/3"),
                put("/api/conteudo-destinos/3/foto"),
                delete("/api/conteudo-destinos/3"),
                post("/api/clientes/interno"),
                post("/api/vouchers"),
                post("/api/vouchers/3/reenviar"),
                patch("/api/solicitacoes-reserva/3/status"),
                post("/api/solicitacoes-reserva/3/confirmacao"),
        };
        for (MockHttpServletRequestBuilder requisicao : protegidas) {
            exigeLogin(requisicao);
        }
        for (MockHttpServletRequestBuilder requisicao : new MockHttpServletRequestBuilder[] {
                get("/api/dashboard/resumo"), get("/api/lembretes-checkin"), post("/api/pacotes"),
                patch("/api/solicitacoes-reserva/3/status"), post("/api/clientes/interno"),
                post("/api/vouchers/3/reenviar"), delete("/api/conteudo-destinos/3")}) {
            mockMvc.perform(comAtendente(requisicao)).andExpect(status().isOk());
        }
        mockMvc.perform(comAdmin(get("/api/pacotes/admin"))).andExpect(status().isOk());
    }

    @Test
    void fornecedoresEComissoesSeguemOPerfil() throws Exception {
        for (MockHttpServletRequestBuilder requisicao : new MockHttpServletRequestBuilder[] {
                get("/api/fornecedores"), get("/api/fornecedores/3"), get("/api/fornecedores/similares"),
                post("/api/fornecedores"), put("/api/fornecedores/3"), patch("/api/fornecedores/3/ativo"),
                get("/api/comissoes/viagem/3"), post("/api/comissoes/viagem/3/calcular"),
                post("/api/comissoes/viagem/3/ajuste")}) {
            exigeLogin(requisicao);
        }
        for (MockHttpServletRequestBuilder requisicao : new MockHttpServletRequestBuilder[] {
                get("/api/fornecedores"), get("/api/fornecedores/similares"),
                get("/api/comissoes/viagem/3"), post("/api/comissoes/viagem/3/calcular")}) {
            mockMvc.perform(comAtendente(requisicao)).andExpect(status().isOk());
        }
        for (MockHttpServletRequestBuilder requisicao : new MockHttpServletRequestBuilder[] {
                post("/api/fornecedores"), put("/api/fornecedores/3"), patch("/api/fornecedores/3/ativo"),
                post("/api/comissoes/viagem/3/ajuste")}) {
            mockMvc.perform(comAtendente(requisicao))
                    .andExpect(status().isForbidden())
                    .andExpect(content().json("{\"mensagem\":\"Você não tem permissão para esta ação.\"}"));
            mockMvc.perform(requisicao.headers(h -> h.set("Authorization", "Bearer tok-admin")))
                    .andExpect(status().isOk());
        }
    }

    @Test
    void rotasPublicasEDaAreaDoClienteContinuamAbertas() throws Exception {
        MockHttpServletRequestBuilder[] abertas = {
                post("/api/auth/login"),
                post("/api/auth/redefinir-senha"),
                post("/api/admin/auth/login"),
                post("/api/admin/auth/logout"),
                get("/api/pacotes"),
                post("/api/pacotes/3/solicitacoes"),
                get("/api/conteudo-destinos"),
                get("/api/conteudo-destinos/3/foto"),
                post("/api/cotacoes/consultar"),
                post("/api/chatbot/mensagem"),
                post("/api/clientes"),
                post("/api/solicitacoes-reserva"),
        };
        for (MockHttpServletRequestBuilder requisicao : abertas) {
            mockMvc.perform(requisicao).andExpect(status().isOk());
        }
    }

    @Test
    void rotasSoDoPainelQueEramMistasAgoraExigemPerfilInterno() throws Exception {
        MockHttpServletRequestBuilder[] fechadas = {
                get("/api/clientes"),
                delete("/api/clientes/3"),
                post("/api/viagens"),
                put("/api/viagens/3"),
                patch("/api/viagens/3/cancelar"),
                get("/api/vouchers").param("statusEnvio", "FALHA"),
        };
        for (MockHttpServletRequestBuilder requisicao : fechadas) {
            exigeLogin(requisicao);
            mockMvc.perform(comAtendente(requisicao)).andExpect(status().isOk());
            mockMvc.perform(comAdmin(requisicao)).andExpect(status().isOk());
        }
    }

    @Test
    void listaDeVouchersSoFechaQuandoPedeOStatusDeEnvio() throws Exception {
        mockMvc.perform(get("/api/vouchers").param("clienteId", "5")).andExpect(status().isOk());
        mockMvc.perform(get("/api/vouchers")).andExpect(status().isOk());
        exigeLogin(get("/api/vouchers").param("statusEnvio", "FALHA").param("clienteId", "5"));
        exigeLogin(get("/api/vouchers").param("statusEnvio", ""));
    }

    @Test
    void rotasUsadasPelaAreaDoClienteContinuamAbertas() throws Exception {
        MockHttpServletRequestBuilder[] abertas = {
                get("/api/viagens").param("clienteId", "5"),
                get("/api/viagens/3"),
                get("/api/clientes/3"),
                put("/api/clientes/3"),
                get("/api/solicitacoes-reserva").param("clienteId", "5"),
                get("/api/solicitacoes-reserva/3"),
                put("/api/solicitacoes-reserva/3"),
                delete("/api/solicitacoes-reserva/3"),
                get("/api/vouchers").param("clienteId", "5"),
                get("/api/vouchers/3/documento").param("clienteId", "5"),
                get("/api/alertas-preco").param("clienteId", "5"),
                post("/api/alertas-preco"),
                patch("/api/alertas-preco/3/cancelar").param("clienteId", "5"),
        };
        for (MockHttpServletRequestBuilder requisicao : abertas) {
            mockMvc.perform(requisicao).andExpect(status().isOk());
        }
    }

    @Test
    void paginaDeErroNaoViraLoginObrigatorio() throws Exception {
        int status = mockMvc.perform(get("/error")).andReturn().getResponse().getStatus();

        assertNotEquals(401, status);
        assertNotEquals(403, status);
    }

    @Test
    void preflightDoNavegadorPassaSemTokenComAFlagLigada() throws Exception {
        for (String rota : new String[] {"/api/dashboard/resumo", "/api/financeiro/clientes", "/api/admin/usuarios"}) {
            mockMvc.perform(options(rota)
                            .header("Origin", "http://localhost:5173")
                            .header("Access-Control-Request-Method", "GET")
                            .header("Access-Control-Request-Headers", "authorization,content-type"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        }
    }

    @Test
    void erroDeFormatoNaoViraLoginObrigatorioNemVaza500() throws Exception {
        mockMvc.perform(comAdmin(get("/api/admin/usuarios/abc")))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("{\"mensagem\":\"Valor inválido na requisição.\"}"));
    }

    @Test
    void erroInternoDevolve500NeutroSemDetalhes() throws Exception {
        when(administradorService.buscar(1L)).thenThrow(new IllegalStateException("detalhe-interno-secreto"));

        mockMvc.perform(comAdmin(get("/api/admin/usuarios/1")))
                .andExpect(status().isInternalServerError())
                .andExpect(content().json("{\"mensagem\":\"Não foi possível concluir a operação. Tente novamente em instantes.\"}"))
                .andExpect(content().string(not(containsString("detalhe-interno-secreto"))));
    }

    @Test
    void tokenInvalidoEmRotaProtegidaRecebe401() throws Exception {
        exigeLogin(get("/api/dashboard/resumo").header("Authorization", "Bearer invalido"));
    }

    @Test
    void rotasForaDeApiExigemAutenticacao() throws Exception {
        mockMvc.perform(get("/qualquer-coisa")).andExpect(status().isUnauthorized());
    }
}
