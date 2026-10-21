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
 * Testes unitarios (sem Spring/banco) dos cumprimentos e comandos do chatbot.
 */
class FluxoSaudacaoTest {

    private final FluxoSaudacao fluxo = new FluxoSaudacao();

    private ChatbotMensagemRequestDTO req(String mensagem) {
        return new ChatbotMensagemRequestDTO(mensagem, Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"), null);
    }

    @Test
    void cumprimentoMostraBoasVindasEMenu() {
        for (String oi : List.of("Oi", "Olá!", "bom dia", "Boa tarde")) {
            assertTrue(fluxo.atende(req(oi)), oi);
        }

        ChatbotMensagemResponseDTO resposta = fluxo.responder(req("oi"));

        assertEquals(List.of(FluxoSaudacao.MSG_BOAS_VINDAS), resposta.respostas());
        assertEquals(ChatbotOpcoes.menu(), resposta.opcoes());
    }

    @Test
    void menuEAjudaEncerramQualquerConversaEmAndamento() {
        assertTrue(fluxo.atende(req("menu")));
        assertTrue(fluxo.atende(req("Ajuda")));
        assertTrue(fluxo.responder(req("menu")).contexto().isEmpty());
    }

    @Test
    void cancelarConfirmaOCancelamento() {
        assertEquals(List.of(FluxoSaudacao.MSG_CANCELADO), fluxo.responder(req("Cancelar")).respostas());
    }

    @Test
    void pedidoDeAtendenteEncaminhaParaAEquipe() {
        assertTrue(fluxo.atende(req("Falar com atendente")));

        ChatbotMensagemResponseDTO resposta = fluxo.responder(req("Falar com atendente"));

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao());
        assertEquals(List.of(ChatbotOpcoes.MSG_ENCAMINHAR), resposta.respostas());
        assertTrue(resposta.contexto().isEmpty());
    }

    @Test
    void reservaEFazerOutraSolicitacaoTambemSaoPedidosDeCotacao() {
        assertTrue(fluxo.atende(req("quero fazer uma reserva")));
        assertTrue(fluxo.atende(req("Fazer outra solicitação")));
    }

    @Test
    void pedidoDeCotacaoOrientaParaOFormularioDoSite() {
        assertTrue(fluxo.atende(req("Pedir cotação")));

        assertEquals(List.of(FluxoSaudacao.MSG_COTACAO), fluxo.responder(req("Pedir cotação")).respostas());
    }

    @Test
    void textoQueNaoEDoSeuAssuntoNaoEAtendido() {
        assertFalse(fluxo.atende(req("blablabla")));
        assertFalse(fluxo.atende(req("quanto custa a diária")));
        // "oi" so vale como palavra inteira
        assertFalse(fluxo.atende(req("comoi")));
    }
}
