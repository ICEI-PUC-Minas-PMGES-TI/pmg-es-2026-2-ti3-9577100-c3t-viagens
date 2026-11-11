package backend.backend.config;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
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

@WebMvcTest(controllers = AdministradorController.class)
@Import({SecurityConfig.class, SegurancaSondaTestConfig.class})
@TestPropertySource(properties = "app.seguranca.autorizacao-ativa=false")
class SecurityConfigAutorizacaoDesligadaTest {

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

    @Test
    void rotasDoPainelContinuamAbertasComAFlagDesligada() throws Exception {
        mockMvc.perform(get("/api/dashboard/resumo")).andExpect(status().isOk());
        mockMvc.perform(get("/api/financeiro/clientes")).andExpect(status().isOk());
        mockMvc.perform(get("/api/relatorios/gerencial")).andExpect(status().isOk());
        mockMvc.perform(post("/api/pacotes")).andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/login")).andExpect(status().isOk());
    }

    @Test
    void tokenInvalidoNaoImpedeAsRotasAbertas() throws Exception {
        mockMvc.perform(get("/api/dashboard/resumo").header("Authorization", "Bearer qualquer"))
                .andExpect(status().isOk());
    }

    @Test
    void gestaoDeUsuariosExigeLoginMesmoComAFlagDesligada() throws Exception {
        mockMvc.perform(get("/api/admin/usuarios"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(content().json("{\"mensagem\":\"Faça login para continuar.\"}"));
        mockMvc.perform(get("/api/admin/usuarios").header("Authorization", "Bearer qualquer"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void gestaoDeUsuariosRecusaAtendente() throws Exception {
        mockMvc.perform(get("/api/admin/usuarios").header("Authorization", "Bearer tok-atendente"))
                .andExpect(status().isForbidden())
                .andExpect(content().json("{\"mensagem\":\"Você não tem permissão para esta ação.\"}"));
    }

    @Test
    void gestaoDeUsuariosAceitaAdministrador() throws Exception {
        mockMvc.perform(get("/api/admin/usuarios").header("Authorization", "Bearer tok-admin"))
                .andExpect(status().isOk());
    }

    @Test
    void desativarUsaOIdDoUsuarioAutenticadoComoSolicitante() throws Exception {
        mockMvc.perform(patch("/api/admin/usuarios/9/desativar").header("Authorization", "Bearer tok-admin"))
                .andExpect(status().isOk());

        verify(administradorService).desativar(eq(9L), eq(1L));
    }

    @Test
    void rotasQueFechamComAFlagLigadaContinuamAbertasComAFlagDesligada() throws Exception {
        mockMvc.perform(get("/api/clientes")).andExpect(status().isOk());
        mockMvc.perform(delete("/api/clientes/3")).andExpect(status().isOk());
        mockMvc.perform(post("/api/viagens")).andExpect(status().isOk());
        mockMvc.perform(put("/api/viagens/3")).andExpect(status().isOk());
        mockMvc.perform(patch("/api/viagens/3/cancelar")).andExpect(status().isOk());
        mockMvc.perform(get("/api/vouchers").param("statusEnvio", "FALHA")).andExpect(status().isOk());
    }

    @Test
    void paginaDeErroNaoViraLoginObrigatorio() throws Exception {
        int status = mockMvc.perform(get("/error")).andReturn().getResponse().getStatus();

        assertNotEquals(401, status);
    }

    @Test
    void erroDeFormatoDevolve400EErroInternoDevolve500NeutroEmJson() throws Exception {
        mockMvc.perform(get("/api/admin/usuarios/abc").header("Authorization", "Bearer tok-admin"))
                .andExpect(status().isBadRequest())
                .andExpect(content().json("{\"mensagem\":\"Valor inválido na requisição.\"}"));

        when(administradorService.buscar(1L)).thenThrow(new IllegalStateException("detalhe-interno-secreto"));
        mockMvc.perform(get("/api/admin/usuarios/1").header("Authorization", "Bearer tok-admin"))
                .andExpect(status().isInternalServerError())
                .andExpect(content().json("{\"mensagem\":\"Não foi possível concluir a operação. Tente novamente em instantes.\"}"))
                .andExpect(content().string(not(containsString("detalhe-interno-secreto"))));
    }

    @Test
    void metodoNaoSuportadoNaoViraErro500() throws Exception {
        mockMvc.perform(post("/api/admin/usuarios/9/desativar").header("Authorization", "Bearer tok-admin"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(content().json("{\"mensagem\":\"Método não permitido.\"}"));
    }

    @Test
    void atualizarRepassaOIdDoSolicitante() throws Exception {
        mockMvc.perform(put("/api/admin/usuarios/9")
                        .header("Authorization", "Bearer tok-admin")
                        .contentType("application/json")
                        .content("{\"nome\":\"Ana\",\"email\":\"ana@c3t.com\",\"tipo\":\"ATENDENTE\"}"))
                .andExpect(status().isOk());

        verify(administradorService).atualizar(eq(9L), any(), eq(1L));
    }
}
