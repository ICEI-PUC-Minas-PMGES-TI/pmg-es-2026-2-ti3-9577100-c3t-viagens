package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios (sem Spring/banco) do encaminhamento para a equipe.
 */
class FluxoAtendenteTest {

    private final FluxoAtendente fluxo = new FluxoAtendente();

    private ChatbotMensagemRequestDTO req(String mensagem, Map<String, String> contexto) {
        return new ChatbotMensagemRequestDTO(mensagem, contexto, null);
    }

    @Test
    void pedidoDeAtendenteEncaminhaParaAEquipe() {
        for (String pedido : List.of("quero falar com um atendente", "Falar com atendente", "preciso de um humano", "atendimento humano")) {
            assertTrue(fluxo.atende(req(pedido, Map.of())), pedido);
        }

        ChatbotMensagemResponseDTO resposta = fluxo.responder(req("Falar com atendente", Map.of()));

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao());
        assertEquals(List.of(ChatbotOpcoes.MSG_ENCAMINHAR), resposta.respostas());
        assertEquals(List.of(ChatbotOpcoes.MENU), resposta.opcoes());
    }

    @Test
    void interrompeATriagemEmAndamentoEDescartaOContexto() {
        Map<String, String> meioDaTriagem = Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM", ChatbotOpcoes.CTX_PASSO, "IDA", "origem", "BH");

        assertTrue(fluxo.atende(req("quero falar com atendente", meioDaTriagem)));
        assertTrue(fluxo.responder(req("quero falar com atendente", meioDaTriagem)).contexto().isEmpty());
    }

    @Test
    void emailDigitadoNaTriagemNaoEPedidoDeAtendente() {
        Map<String, String> noContato = Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM", ChatbotOpcoes.CTX_PASSO, "CONTATO");

        assertFalse(fluxo.atende(req("atendente.joao@email.com", noContato)));
        assertFalse(fluxo.atende(req("humano@email.com", noContato)));
    }

    @Test
    void naoConfundeOutrasFrasesComPedidoDeAtendente() {
        assertFalse(fluxo.atende(req("somos 2 pessoas", Map.of())));
        assertFalse(fluxo.atende(req("quero uma cotação", Map.of())));
        assertFalse(fluxo.atende(req("documentos para Lisboa", Map.of())));
    }
}
