package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.exception.ValidacaoException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class ChatbotServiceTest {

    private static ChatbotFluxo fluxo(String gatilho, String resposta) {
        return new ChatbotFluxo() {
            @Override
            public boolean atende(ChatbotMensagemRequestDTO requisicao) {
                return gatilho.equals(requisicao.mensagem());
            }

            @Override
            public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
                return ChatbotMensagemResponseDTO.simples(List.of(resposta), List.of());
            }
        };
    }

    private ChatbotMensagemRequestDTO req(String mensagem, Map<String, String> contexto) {
        return new ChatbotMensagemRequestDTO(mensagem, contexto, null);
    }

    private String campoDoErro(ChatbotService service, ChatbotMensagemRequestDTO dto) {
        return assertThrows(ValidacaoException.class, () -> service.responder(dto)).getCampo();
    }

    @Test
    void usaOPrimeiroFluxoQueAtende() {
        ChatbotService service = new ChatbotService(List.of(fluxo("oi", "primeiro"), fluxo("oi", "segundo")));

        assertEquals(List.of("primeiro"), service.responder(req("oi", Map.of())).respostas());
    }

    @Test
    void mensagemComEspacosNasPontasEAparada() {
        ChatbotService service = new ChatbotService(List.of(fluxo("oi", "ola")));

        assertEquals(List.of("ola"), service.responder(req("   oi  ", null)).respostas());
    }

    @Test
    void rejeitaMensagemNulaVaziaOuGrande() {
        ChatbotService service = new ChatbotService(List.of());

        assertThrows(ValidacaoException.class, () -> service.responder(null));
        assertEquals("mensagem", campoDoErro(service, req(null, Map.of())));
        assertEquals("mensagem", campoDoErro(service, req("   ", Map.of())));
        assertEquals("mensagem", campoDoErro(service, req("a".repeat(301), Map.of())));
        service.responder(req("a".repeat(300), Map.of()));
    }

    @Test
    void rejeitaContextoGrandeOuComChaveInvalida() {
        ChatbotService service = new ChatbotService(List.of());

        Map<String, String> muitasChaves = new HashMap<>();
        for (char c = 'a'; c < 'a' + 13; c++) {
            muitasChaves.put("k" + c, "x");
        }
        assertEquals("contexto", campoDoErro(service, req("oi", muitasChaves)));
        assertEquals("contexto", campoDoErro(service, req("oi", Map.of("chave invalida!", "x"))));
        assertEquals("contexto", campoDoErro(service, req("oi", Map.of("passo", "x".repeat(301)))));

        Map<String, String> valorNulo = new HashMap<>();
        valorNulo.put("passo", null);
        assertEquals("contexto", campoDoErro(service, req("oi", valorNulo)));
    }

    @Test
    void semFluxoPrimeiraFalhaPedeParaReformularEContaAFalha() {
        ChatbotService service = new ChatbotService(List.of(fluxo("oi", "ola")));

        ChatbotMensagemResponseDTO resposta = service.responder(req("blablabla", Map.of()));

        assertEquals(List.of(ChatbotService.MSG_NAO_ENTENDI), resposta.respostas());
        assertEquals(AcaoChatbot.NENHUMA, resposta.acao());
        assertEquals("1", resposta.contexto().get(ChatbotOpcoes.CTX_FALHAS));
        assertEquals(ChatbotOpcoes.menu(), resposta.opcoes());
    }

    @Test
    void segundaFalhaSeguidaEncaminhaParaAEquipe() {
        ChatbotService service = new ChatbotService(List.of());

        ChatbotMensagemResponseDTO resposta =
                service.responder(req("blablabla", Map.of(ChatbotOpcoes.CTX_FALHAS, "1")));

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao());
        assertEquals(List.of(ChatbotOpcoes.MSG_ENCAMINHAR), resposta.respostas());
        assertTrue(resposta.contexto().isEmpty());
    }

    @Test
    void contadorDeFalhasAdulteradoNaoQuebra() {
        ChatbotService service = new ChatbotService(List.of());

        ChatbotMensagemResponseDTO resposta = service.responder(req("x", Map.of(ChatbotOpcoes.CTX_FALHAS, "abc")));
        assertEquals("1", resposta.contexto().get(ChatbotOpcoes.CTX_FALHAS));

        ChatbotMensagemResponseDTO negativo = service.responder(req("x", Map.of(ChatbotOpcoes.CTX_FALHAS, "-5")));
        assertEquals("1", negativo.contexto().get(ChatbotOpcoes.CTX_FALHAS));
    }

    @Test
    void contadorNoLimiteDoIntNaoImpedeOEncaminhamento() {
        ChatbotService service = new ChatbotService(List.of());

        for (String valor : List.of("2147483647", "2", "1")) {
            ChatbotMensagemResponseDTO resposta = service.responder(req("x", Map.of(ChatbotOpcoes.CTX_FALHAS, valor)));
            assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao(), valor);
        }
        ChatbotMensagemResponseDTO grande = service.responder(req("x", Map.of(ChatbotOpcoes.CTX_FALHAS, "99999999999")));
        assertEquals("1", grande.contexto().get(ChatbotOpcoes.CTX_FALHAS));
        ChatbotMensagemResponseDTO maisUm = service.responder(req("x", Map.of(ChatbotOpcoes.CTX_FALHAS, "-2147483648")));
        assertEquals("1", maisUm.contexto().get(ChatbotOpcoes.CTX_FALHAS));
    }

    @Test
    void fluxoQueAtendeZeraAsFalhas() {
        ChatbotService service = new ChatbotService(List.of(fluxo("oi", "ola")));

        ChatbotMensagemResponseDTO resposta = service.responder(req("oi", Map.of(ChatbotOpcoes.CTX_FALHAS, "1")));

        assertTrue(resposta.contexto().isEmpty());
    }
}
