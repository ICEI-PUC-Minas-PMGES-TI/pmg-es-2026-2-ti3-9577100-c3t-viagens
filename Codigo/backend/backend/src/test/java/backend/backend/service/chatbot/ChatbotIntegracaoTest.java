package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import backend.backend.controller.ChatbotController;
import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.exception.ApiExceptionHandler;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

/**
 * Testes sem banco e sem subir a aplicacao: conferem (1) que o Spring injeta os fluxos na ordem de
 * @Order e (2) o JSON do contrato do endpoint, de que o frontend e os outros fluxos dependem.
 */
class ChatbotIntegracaoTest {

    private static ConteudoDestinoService destinoServiceComLisboa() {
        ConteudoDestinoService servico = mock(ConteudoDestinoService.class);
        ConteudoDestino lisboa = new ConteudoDestino();
        lisboa.setDestino("Lisboa");
        lisboa.setRequisitosDocumentais("Passaporte válido.");
        lisboa.setAtualizadoEm(LocalDateTime.of(2026, 10, 5, 9, 0));
        Mockito.when(servico.listar()).thenReturn(List.of(lisboa));
        return servico;
    }

    private static AnnotationConfigApplicationContext contexto() {
        AnnotationConfigApplicationContext ctx = new AnnotationConfigApplicationContext();
        // Registrados fora da ordem de proposito: quem decide e o @Order.
        ctx.register(FluxoSaudacao.class, FluxoDestinos.class, FluxoStatusVoo.class, ChatbotService.class);
        ctx.registerBean(ConteudoDestinoService.class, () -> destinoServiceComLisboa());
        ctx.refresh();
        return ctx;
    }

    @Test
    void springInjetaOsFluxosNaOrdemCombinada() {
        try (AnnotationConfigApplicationContext ctx = contexto()) {
            assertEquals(3, ctx.getBeansOfType(ChatbotFluxo.class).size());

            // O ChatbotService recebe a lista ordenada: StatusVoo (5), Destinos (30), Saudacao (40).
            // "status do voo para Lisboa" cita um destino cadastrado, mas a regra do voo (RNF1) vem primeiro.
            ChatbotService servico = ctx.getBean(ChatbotService.class);
            assertTrue(servico.responder(new ChatbotMensagemRequestDTO("status do voo para Lisboa", null, null))
                    .respostas().get(0).startsWith("Por aqui não informamos"));
            assertTrue(servico.responder(new ChatbotMensagemRequestDTO("documentos para Lisboa", null, null))
                    .respostas().get(0).startsWith("Documentos exigidos para Lisboa"));
            assertTrue(servico.responder(new ChatbotMensagemRequestDTO("bom dia", null, null))
                    .respostas().get(0).startsWith("Olá!"));
        }
    }

    @Test
    void endpointRespeitaOContratoJson() throws Exception {
        try (AnnotationConfigApplicationContext ctx = contexto()) {
            MockMvc mvc = MockMvcBuilders.standaloneSetup(new ChatbotController(ctx.getBean(ChatbotService.class)))
                    .setControllerAdvice(new ApiExceptionHandler())
                    .build();

            mvc.perform(post("/api/chatbot/mensagem")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"mensagem\":\"oi\",\"contexto\":{},\"clienteId\":null}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.respostas[0]").exists())
                    .andExpect(jsonPath("$.opcoes[0]").value("Destinos"))
                    .andExpect(jsonPath("$.contexto").isMap())
                    .andExpect(jsonPath("$.acao").value("NENHUMA"));
        }
    }

    @Test
    void mensagemVaziaDevolve400NoFormatoDeErroDoProjeto() throws Exception {
        try (AnnotationConfigApplicationContext ctx = contexto()) {
            MockMvc mvc = MockMvcBuilders.standaloneSetup(new ChatbotController(ctx.getBean(ChatbotService.class)))
                    .setControllerAdvice(new ApiExceptionHandler())
                    .build();

            mvc.perform(post("/api/chatbot/mensagem")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"mensagem\":\"  \",\"contexto\":{}}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.campo").value("mensagem"))
                    .andExpect(jsonPath("$.mensagem").exists());
        }
    }
}
