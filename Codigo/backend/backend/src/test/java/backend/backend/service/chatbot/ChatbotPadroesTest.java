package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.List;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

class ChatbotPadroesTest {

    private boolean casa(Pattern padrao, String mensagem) {
        return ChatbotTexto.casa(ChatbotTexto.normalizar(mensagem), padrao);
    }

    private boolean inteira(Pattern padrao, String mensagem) {
        return ChatbotTexto.respostaInteira(ChatbotTexto.normalizar(mensagem), padrao);
    }

    private void todasCasam(Pattern padrao, List<String> mensagens) {
        for (String mensagem : mensagens) {
            assertTrue(casa(padrao, mensagem), mensagem);
        }
    }

    private void nenhumaCasa(Pattern padrao, List<String> mensagens) {
        for (String mensagem : mensagens) {
            assertFalse(casa(padrao, mensagem), mensagem);
        }
    }

    @Test
    void cotacaoReconheceVariacoesEErrosDeDigitacao() {
        todasCasam(ChatbotPadroes.COTACAO, List.of("cotação", "cotaçao", "cotacao", "cotasao", "cotassao", "kotacao",
                "cotaaaacao", "cotações", "cotar", "orçamento", "orcamentos", "orsamento", "orçar",
                "quero reservar", "quero uma reserva", "fazer reserva", "fazer uma reserva", "nova reserva",
                "pedir uma reserva", "solicitar reserva", "Fazer outra solicitação"));
    }

    @Test
    void cotacaoNaoConfundeComPerguntasSobreReservaExistente() {
        nenhumaCasa(ChatbotPadroes.COTACAO, List.of("minha reserva foi confirmada?", "status da minha reserva",
                "cancelar reserva", "tenho uma reserva em Lisboa", "reserva de voo atrasado", "documentos para Lisboa",
                "oi", "reservado", "quota"));
    }

    @Test
    void atendenteReconheceVariacoes() {
        todasCasam(ChatbotPadroes.ATENDENTE, List.of("falar com atendente", "atendente", "atendentes", "atendete",
                "preciso de um humano", "atendimento humano", "quero um especialista", "falar com uma pessoa",
                "falar com a gente"));
    }

    @Test
    void atendenteNaoConfundeComOutrasFrases() {
        nenhumaCasa(ChatbotPadroes.ATENDENTE, List.of("somos 2 pessoas", "quero uma cotação", "documentos para Lisboa",
                "atendimento ao cliente", "humanidade"));
    }

    @Test
    void saudacaoReconheceAlongamentos() {
        todasCasam(ChatbotPadroes.SAUDACAO, List.of("oi", "oii", "ooi", "oiiiii", "olá", "ola", "olaaaa", "Bom dia",
                "boa tarde pessoal", "boa noite", "opa", "hey"));
        nenhumaCasa(ChatbotPadroes.SAUDACAO, List.of("oitenta", "voo", "dolar", "colar", "documentos"));
    }

    @Test
    void statusDeVooReconheceVariacoes() {
        todasCasam(ChatbotPadroes.VOO, List.of("voo", "vôo", "voos", "vooo", "malha aérea"));
        nenhumaCasa(ChatbotPadroes.VOO, List.of("vou viajar", "você", "vovó", "vo viajar", "vo chegar atrasado"));
        todasCasam(ChatbotPadroes.SITUACAO_DO_VOO, List.of("status", "estatus", "situação", "atraso", "atrasado", "atrazado",
                "atrasou", "horário", "cancelado", "cancelou", "partiu", "pontual"));
        nenhumaCasa(ChatbotPadroes.SITUACAO_DO_VOO, List.of("cancelar", "atrativo", "quero reservar"));
    }

    @Test
    void assuntosReconhecemVariacoesEErrosDeDigitacao() {
        todasCasam(ChatbotPadroes.ASSUNTO_DOCUMENTOS, List.of("doc", "docs", "documento", "documentos", "documentação",
                "documentacao", "passaporte", "requisitos", "exigências"));
        nenhumaCasa(ChatbotPadroes.ASSUNTO_DOCUMENTOS, List.of("docente", "documentário", "indocumentado", "vistos"));
        todasCasam(ChatbotPadroes.ASSUNTO_VISTOS, List.of("visto", "vistos", "vizto", "vezto"));
        nenhumaCasa(ChatbotPadroes.ASSUNTO_VISTOS, List.of("vistoria", "revisto", "visita", "vista"));
        todasCasam(ChatbotPadroes.ASSUNTO_DICAS, List.of("dica", "dicas", "dika", "Dicas de viagem"));
        nenhumaCasa(ChatbotPadroes.ASSUNTO_DICAS, List.of("dicionário", "medicas"));
        todasCasam(ChatbotPadroes.ASSUNTO_GERAL, List.of("destinos", "documentos", "vistos", "dicas"));
    }

    @Test
    void alongamentoDePalavrasSemLetraDobradaContinuaSendoReconhecido() {
        todasCasam(ChatbotPadroes.AGRADECIMENTO_OU_CONFIRMACAO, List.of("obrigadooo", "obrigadoo", "obrigaaaado", "valeuuu"));
        todasCasam(ChatbotPadroes.ATENDENTE, List.of("atendentee", "atendenteee", "humanooo"));
        todasCasam(ChatbotPadroes.ASSUNTO_VISTOS, List.of("vistooo", "vistoos", "visstos"));
        todasCasam(ChatbotPadroes.ASSUNTO_DICAS, List.of("dicaaas", "diicas"));
        todasCasam(ChatbotPadroes.SITUACAO_DO_VOO, List.of("horarioooo", "statuss", "atrasooo"));
        todasCasam(ChatbotPadroes.ASSUNTO_DOCUMENTOS, List.of("documentooos", "docss"));
    }

    @Test
    void outraReservaOuReservaExistenteNaoViraCotacao() {
        nenhumaCasa(ChatbotPadroes.COTACAO, List.of("minha outra reserva foi cancelada?", "a reserva da outra viagem", "reserva atrasou"));
    }

    @Test
    void nomeDeDestinoToleraLetrasRepetidasEAcentos() {
        Pattern lisboa = ChatbotPadroes.paraDestino(ChatbotTexto.normalizar("Lisboa"));
        todasCasam(lisboa, List.of("lisboa", "LISBOA", "documentos para lisbooa", "lisbboa", "e para Lisboa?"));
        nenhumaCasa(lisboa, List.of("lisbo", "lisbon", "novalisboa"));

        Pattern saoPaulo = ChatbotPadroes.paraDestino(ChatbotTexto.normalizar("São Paulo"));
        todasCasam(saoPaulo, List.of("sao paulo", "são paulo", "documentos para são pauloo"));
        nenhumaCasa(saoPaulo, List.of("paulo", "sao"));
    }

    @Test
    void respostasInteirasNaoAceitamFrasesMaiores() {
        for (String mensagem : List.of("sim", "Sim!", "simm", "confirmar", "pode enviar", "confirmo")) {
            assertTrue(inteira(ChatbotPadroes.RESPOSTA_SIM, mensagem), mensagem);
        }
        for (String mensagem : List.of("sim, mas troque o destino", "confirmar com outra data", "simples", "talvez")) {
            assertFalse(inteira(ChatbotPadroes.RESPOSTA_SIM, mensagem), mensagem);
        }
        for (String mensagem : List.of("não", "nao", "naoo", "não quero")) {
            assertTrue(inteira(ChatbotPadroes.RESPOSTA_NAO, mensagem), mensagem);
        }
        assertFalse(inteira(ChatbotPadroes.RESPOSTA_NAO, "não sei se quero"));
        for (String mensagem : List.of("só ida", "So ida", "somente ida", "apenas ida", "sem volta", "só a ida", "não volto")) {
            assertTrue(inteira(ChatbotPadroes.SO_IDA, mensagem), mensagem);
        }
        for (String mensagem : List.of("não é só ida, volto 10/12/2026", "ida e volta", "só ida e volta")) {
            assertFalse(inteira(ChatbotPadroes.SO_IDA, mensagem), mensagem);
        }
    }

    @Test
    void reducaoDeLetrasRepetidasSoAfetaTresOuMais() {
        assertEquals("cotaacao", ChatbotTexto.reduzirRepeticoes("cotaaaacao"));
        assertEquals("passagem", ChatbotTexto.reduzirRepeticoes("passagem"));
        assertEquals("carro", ChatbotTexto.reduzirRepeticoes("carro"));
        assertEquals("oo", ChatbotTexto.reduzirRepeticoes("ooooo"));
    }

    @Test
    void entradasLongasNaoTravamNenhumPadrao() {
        List<Pattern> padroes = List.of(ChatbotPadroes.COTACAO, ChatbotPadroes.ATENDENTE, ChatbotPadroes.SAUDACAO,
                ChatbotPadroes.VOO, ChatbotPadroes.SITUACAO_DO_VOO, ChatbotPadroes.ASSUNTO_DOCUMENTOS,
                ChatbotPadroes.ASSUNTO_VISTOS, ChatbotPadroes.ASSUNTO_DICAS, ChatbotPadroes.ASSUNTO_GERAL,
                ChatbotPadroes.AGRADECIMENTO_OU_CONFIRMACAO, ChatbotPadroes.RESPOSTA_SIM, ChatbotPadroes.RESPOSTA_NAO,
                ChatbotPadroes.SO_IDA, ChatbotPadroes.paraDestino("lisboa"));
        List<String> entradas = List.of("a".repeat(300), "o".repeat(300), "s".repeat(300), "doc ".repeat(75),
                "ni".repeat(150), "fazer ".repeat(50), "atend".repeat(60), "cota".repeat(75) + "x");

        for (Pattern padrao : padroes) {
            for (String entrada : entradas) {
                assertTimeoutPreemptively(Duration.ofSeconds(1), () -> {
                    ChatbotTexto.casa(entrada, padrao);
                    ChatbotTexto.respostaInteira(entrada, padrao);
                });
            }
        }
    }
}
