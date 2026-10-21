package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ChatbotTextoTest {

    @Test
    void normalizaAcentoCaixaEPontuacao() {
        assertEquals("sao paulo", ChatbotTexto.normalizar("  SÃO   Paulo!! "));
        assertEquals("voce ja foi", ChatbotTexto.normalizar("Você já foi?"));
        assertEquals("", ChatbotTexto.normalizar(null));
        assertEquals("", ChatbotTexto.normalizar("?!..."));
    }

    @Test
    void casaPorPalavraInteiraENaoPorPedaco() {
        assertTrue(ChatbotTexto.casaTexto("preciso de visto", "visto"));
        assertFalse(ChatbotTexto.casaTexto("ele tinha revisto o plano", "visto"));
        assertFalse(ChatbotTexto.casaTexto("vistoria", "visto"));
    }

    @Test
    void asteriscoCasaPorPrefixo() {
        assertTrue(ChatbotTexto.casaTexto("quais documentos?", "document*"));
        assertTrue(ChatbotTexto.casaTexto("Documentação exigida", "document*"));
        assertFalse(ChatbotTexto.casaTexto("indocumentado", "document*"));
    }

    @Test
    void fraseCasaComAsPalavrasSeguidas() {
        assertTrue(ChatbotTexto.casaTexto("Quero falar com atendente, por favor", "falar com atendente"));
        assertFalse(ChatbotTexto.casaTexto("falar depois com o atendente", "falar com atendente"));
    }

    @Test
    void textoVazioOuNuloNaoCasa() {
        assertFalse(ChatbotTexto.casa("", "oi"));
        assertFalse(ChatbotTexto.casa(null, "oi"));
    }

    @Test
    void pedidoDeAtendenteNaoConfundeComPessoasDaTriagem() {
        assertTrue(ChatbotOpcoes.ehPedidoAtendente(ChatbotTexto.normalizar("Falar com atendente")));
        assertTrue(ChatbotOpcoes.ehPedidoAtendente(ChatbotTexto.normalizar("quero um humano")));
        assertFalse(ChatbotOpcoes.ehPedidoAtendente(ChatbotTexto.normalizar("somos 2 pessoas")));
    }

    @Test
    void pedidoDeCotacaoReconheceReservaECotacaoMasNaoOutrosAssuntos() {
        for (String frase : java.util.List.of("quero uma cotação", "Pedir cotação", "orçamento para Paris", "quero fazer uma reserva",
                "solicitar reserva", "quero cotar", "Fazer outra solicitação")) {
            assertTrue(ChatbotOpcoes.ehPedidoCotacao(ChatbotTexto.normalizar(frase)), frase);
        }
        assertFalse(ChatbotOpcoes.ehPedidoCotacao(ChatbotTexto.normalizar("documentos para Lisboa")));
        assertFalse(ChatbotOpcoes.ehPedidoCotacao(ChatbotTexto.normalizar("oi")));
    }

    @Test
    void perguntasSobreReservaExistenteNaoSaoPedidoDeCotacao() {
        for (String frase : java.util.List.of("quero reservar", "quero uma reserva para Paris", "nova reserva", "pedir uma reserva")) {
            assertTrue(ChatbotOpcoes.ehPedidoCotacao(ChatbotTexto.normalizar(frase)), frase);
        }
        for (String frase : java.util.List.of("minha reserva foi confirmada?", "status da minha reserva", "cancelar reserva",
                "tenho uma reserva em Lisboa", "reserva de voo atrasado")) {
            assertFalse(ChatbotOpcoes.ehPedidoCotacao(ChatbotTexto.normalizar(frase)), frase);
        }
    }

    @Test
    void saudacoes() {
        assertTrue(ChatbotOpcoes.ehSaudacao("oi"));
        assertTrue(ChatbotOpcoes.ehSaudacao("bom dia pessoal"));
        assertFalse(ChatbotOpcoes.ehSaudacao("documentos para lisboa"));
    }

    @Test
    void comandosGlobais() {
        assertTrue(ChatbotOpcoes.ehComandoGlobal("menu"));
        assertTrue(ChatbotOpcoes.ehComandoGlobal("cancelar"));
        assertFalse(ChatbotOpcoes.ehComandoGlobal("menu principal"));
    }
}
