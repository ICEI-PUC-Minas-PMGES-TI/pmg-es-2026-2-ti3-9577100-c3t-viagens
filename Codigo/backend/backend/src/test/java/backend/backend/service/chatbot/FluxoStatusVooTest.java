package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios da regra RNF1: o chatbot nunca informa status de voo.
 */
class FluxoStatusVooTest {

    private final FluxoStatusVoo fluxo = new FluxoStatusVoo();

    private ChatbotMensagemRequestDTO req(String mensagem, Map<String, String> contexto) {
        return new ChatbotMensagemRequestDTO(mensagem, contexto, null);
    }

    @Test
    void perguntaDeStatusDoVooRecebeSempreAMesmaRespostaFixa() {
        for (String pergunta : List.of("Qual o status do meu voo?", "meu voo atrasou?", "o voo foi cancelado", "horário do voo")) {
            assertTrue(fluxo.atende(req(pergunta, Map.of())), pergunta);
        }

        ChatbotMensagemResponseDTO resposta = fluxo.responder(req("status do voo", Map.of()));
        assertEquals(List.of(FluxoStatusVoo.MSG_STATUS_VOO), resposta.respostas());
    }

    @Test
    void perguntaSobreDocumentosParaVoarNaoEBloqueada() {
        assertFalse(fluxo.atende(req("preciso de passaporte para o voo internacional?", Map.of())));
        assertFalse(fluxo.atende(req("quero reservar um voo", Map.of())));
    }

    @Test
    void naoInterrompeUmaConversaEmAndamento() {
        // Durante a triagem, um dado digitado nao deve ser tratado como pergunta de status.
        assertFalse(fluxo.atende(req("status voo", Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM"))));
    }

    @Test
    void valeTambemQuandoOFluxoEmAndamentoSoPerguntouQualDestino() {
        assertTrue(fluxo.atende(req("qual o status do voo?", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"))));
    }

    @Test
    void pedidoDeCotacaoNaoEBloqueadoMesmoCitandoVooEHorario() {
        assertFalse(fluxo.atende(req("quero um orçamento de voo, horário de manhã", Map.of())));
        assertFalse(fluxo.atende(req("quero reservar um voo cancelável", Map.of())));
    }

    @Test
    void atrasoSemFalarDeVooNaoRecebeAExplicacaoDeVoo() {
        assertFalse(fluxo.atende(req("meu pagamento está atrasado", Map.of())));
    }

    @Test
    void respostaNaoTrazNenhumStatusDeVoo() {
        String texto = String.join(" ", fluxo.responder(req("status do voo", Map.of())).respostas()).toLowerCase();

        assertTrue(texto.contains("não informamos"));
        assertFalse(texto.contains("no horário"));
        assertFalse(texto.contains("confirmado"));
    }
}
