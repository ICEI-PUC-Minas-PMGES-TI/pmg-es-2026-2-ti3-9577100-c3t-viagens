package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class FluxoDestinosTest {

    private ConteudoDestinoService destinoService;
    private FluxoDestinos fluxo;

    @BeforeEach
    void preparar() {
        destinoService = mock(ConteudoDestinoService.class);
        fluxo = new FluxoDestinos(destinoService);
        when(destinoService.listar()).thenReturn(List.of(
                destino("Lisboa", "Passaporte válido por 6 meses.", "Sem visto para até 90 dias.", "Leve adaptador de tomada."),
                destino("São Paulo", "RG ou CNH.", null, null),
                destino("Rio", "RG.", null, null)));
    }

    private ConteudoDestino destino(String nome, String documentos, String vistos, String dicas) {
        ConteudoDestino conteudo = new ConteudoDestino();
        conteudo.setDestino(nome);
        conteudo.setRequisitosDocumentais(documentos);
        conteudo.setVistos(vistos);
        conteudo.setDicas(dicas);
        conteudo.setAtualizadoEm(LocalDateTime.of(2026, 10, 5, 9, 0));
        return conteudo;
    }

    private ChatbotMensagemRequestDTO req(String mensagem) {
        return req(mensagem, Map.of());
    }

    private ChatbotMensagemRequestDTO req(String mensagem, Map<String, String> contexto) {
        return new ChatbotMensagemRequestDTO(mensagem, contexto, null);
    }

    private String texto(ChatbotMensagemResponseDTO resposta) {
        return String.join("\n", resposta.respostas());
    }

    @Test
    void citarUmDestinoMostraSoOQueFoiCadastrado() {
        ChatbotMensagemRequestDTO pergunta = req("e para Lisboa?");
        assertTrue(fluxo.atende(pergunta));

        String resposta = texto(fluxo.responder(pergunta));

        assertTrue(resposta.contains("Documentos exigidos para Lisboa"));
        assertTrue(resposta.contains("Vistos para Lisboa"));
        assertTrue(resposta.contains("Dicas para Lisboa"));
        assertTrue(resposta.contains("Informações atualizadas em 05/10/2026"));
    }

    @Test
    void destinoSemAcentoEncontraODestinoComAcento() {
        ChatbotMensagemRequestDTO pergunta = req("documentos para sao paulo");

        assertTrue(fluxo.atende(pergunta));
        String resposta = texto(fluxo.responder(pergunta));
        assertTrue(resposta.contains("Documentos exigidos para São Paulo"));
        assertTrue(resposta.contains("RG ou CNH."));
        assertFalse(resposta.contains("Vistos para"));
        assertFalse(resposta.contains("Dicas para"));
    }

    @Test
    void pedirSoUmAssuntoMostraSoEsseAssunto() {
        String resposta = texto(fluxo.responder(req("preciso de visto para lisboa")));

        assertTrue(resposta.contains("Vistos para Lisboa"));
        assertFalse(resposta.contains("Documentos exigidos"));
        assertFalse(resposta.contains("Dicas para"));
    }

    @Test
    void assuntoQueODestinoNaoTemMostraOQueExistir() {
        String resposta = texto(fluxo.responder(req("vistos de são paulo")));

        assertTrue(resposta.contains("Documentos exigidos para São Paulo"));
    }

    @Test
    void doisDestinosCitadosVenceONomeMaisLongo() {
        when(destinoService.listar()).thenReturn(List.of(
                destino("São", "curto", null, null),
                destino("São Paulo", "completo", null, null)));

        assertTrue(texto(fluxo.responder(req("documentos são paulo"))).contains("completo"));
    }

    @Test
    void perguntaSemDestinoPerguntaQualEGuardaIssoNoContexto() {
        ChatbotMensagemRequestDTO pergunta = req("quais documentos eu preciso?");
        assertTrue(fluxo.atende(pergunta));

        ChatbotMensagemResponseDTO resposta = fluxo.responder(pergunta);

        assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO), resposta.respostas());
        assertEquals("DESTINOS", resposta.contexto().get(ChatbotOpcoes.CTX_FLUXO));
        assertTrue(resposta.opcoes().containsAll(List.of("Lisboa", "São Paulo", "Rio", ChatbotOpcoes.MENU)));
        assertEquals(AcaoChatbot.NENHUMA, resposta.acao());
    }

    @Test
    void depoisDePerguntarQualDestinoARespostaCurtaFunciona() {
        ChatbotMensagemRequestDTO resposta = req("Lisboa", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"));

        assertTrue(fluxo.atende(resposta));
        assertTrue(texto(fluxo.responder(resposta)).contains("Documentos exigidos para Lisboa"));
    }

    private static final Map<String, String> AGUARDANDO = Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS");

    @Test
    void destinoSemConteudoMostraAMensagemDeContatoDoCadastro() {
        ChatbotMensagemRequestDTO resposta = req("Narnia", AGUARDANDO);

        assertTrue(fluxo.atende(resposta));
        ChatbotMensagemResponseDTO r = fluxo.responder(resposta);

        assertEquals(List.of(ConteudoDestinoService.MSG_SEM_CONTEUDO), r.respostas());
        assertTrue(r.contexto().isEmpty());
    }

    @Test
    void pedidoSobreDestinoNaoCadastradoDizQueNaoHaConteudo() {
        for (String pergunta : List.of("documentos para Tóquio", "preciso de visto pra Narnia", "dicas de Nova York")) {
            ChatbotMensagemRequestDTO r = req(pergunta);
            assertTrue(fluxo.atende(r), pergunta);
            assertEquals(List.of(ConteudoDestinoService.MSG_SEM_CONTEUDO), fluxo.responder(r).respostas(), pergunta);
        }
    }

    @Test
    void pedidoSemCitarDestinoContinuaPerguntandoQual() {
        for (String pergunta : List.of("quais documentos eu preciso?", "preciso de visto para viajar", "documentos para a minha viagem", "dicas",
                "documentos para minha primeira viagem", "visto para brasileiros viajarem", "documentos para crianca viajar com adulto")) {
            assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO), fluxo.responder(req(pergunta)).respostas(), pergunta);
        }
    }

    @Test
    void saudacaoOuPerguntaDuranteAEsperaDoDestinoNaoViraNomeDeDestino() {
        assertFalse(fluxo.atende(req("oi", AGUARDANDO)));
        assertFalse(fluxo.atende(req("bom dia", AGUARDANDO)));
        assertFalse(fluxo.atende(req("a".repeat(121), AGUARDANDO)));
        assertFalse(fluxo.atende(req("eu gostaria de saber o que fazer agora", AGUARDANDO)));
        for (String texto : List.of("obrigado", "sim", "não", "ok", "tudo bem", "???")) {
            assertFalse(fluxo.atende(req(texto, AGUARDANDO)), texto);
        }
    }

    @Test
    void perguntaDeAssuntoDuranteAEsperaDoDestinoPerguntaDeNovo() {
        ChatbotMensagemRequestDTO r = req("quais documentos?", AGUARDANDO);

        assertTrue(fluxo.atende(r));
        assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO), fluxo.responder(r).respostas());
    }

    @Test
    void destinoDigitadoDuranteAEsperaCasaSemDependerDeAcentoNemCaixa() {
        for (String digitado : List.of("LISBOA", "lisboa", "são paulo, por favor", "SAO PAULO")) {
            ChatbotMensagemRequestDTO r = req(digitado, AGUARDANDO);
            assertTrue(fluxo.atende(r), digitado);
            assertTrue(texto(fluxo.responder(r)).contains("Documentos exigidos para"), digitado);
        }
    }

    @Test
    void pedirSoVistosQuandoNaoHaVistosAvisaEMostraOResto() {
        String resposta = texto(fluxo.responder(req("vistos para são paulo")));

        assertTrue(resposta.contains("Ainda não temos informações de vistos cadastradas para São Paulo."));
        assertTrue(resposta.contains("RG ou CNH."));
    }

    @Test
    void pedirDocumentosEVistosComSoUmCadastradoAvisaDoQueFalta() {
        when(destinoService.listar()).thenReturn(List.of(destino("Paris", "Passaporte.", null, "Leve casaco.")));

        String resposta = texto(fluxo.responder(req("documentos e vistos para paris")));

        assertTrue(resposta.contains("Ainda não temos informações de vistos cadastradas para Paris."));
        assertTrue(resposta.contains("Documentos exigidos para Paris"));
        assertFalse(resposta.contains("Dicas para"));
    }

    @Test
    void destinoSemNenhumTextoNaoDevolveSoORodape() {
        when(destinoService.listar()).thenReturn(List.of(destino("Vazio", null, " ", null)));

        ChatbotMensagemResponseDTO r = fluxo.responder(req("documentos vazio"));

        assertEquals(List.of(ConteudoDestinoService.MSG_SEM_CONTEUDO), r.respostas());
    }

    @Test
    void maisDestinosQueBotoesAvisaQueExistemOutros() {
        List<ConteudoDestino> muitos = new java.util.ArrayList<>();
        for (int i = 1; i <= FluxoDestinos.MAX_BOTOES_DESTINO + 1; i++) {
            muitos.add(destino("Cidade" + i, "doc", null, null));
        }
        when(destinoService.listar()).thenReturn(muitos);

        ChatbotMensagemResponseDTO r = fluxo.responder(req("quais documentos?"));

        assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO_MAIS), r.respostas());
        assertEquals(FluxoDestinos.MAX_BOTOES_DESTINO + 1, r.opcoes().size());
    }

    @Test
    void comOitoDestinosOuMenosUsaAPerguntaSimples() {
        ChatbotMensagemResponseDTO r = fluxo.responder(req("quais documentos?"));

        assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO), r.respostas());
    }

    @Test
    void consultaOBancoUmaSoVezPorMensagem() {
        ChatbotMensagemRequestDTO pergunta = req("e para Lisboa?");

        fluxo.atende(pergunta);
        fluxo.responder(pergunta);

        verify(destinoService, times(1)).listar();
    }

    @Test
    void mensagemNovaConsultaOBancoDeNovoParaNaoMostrarConteudoVelho() {
        fluxo.responder(req("documentos lisboa"));
        fluxo.responder(req("documentos lisboa"));

        verify(destinoService, times(2)).listar();
    }

    @Test
    void semDestinosCadastradosOrientaAContatarAEquipe() {
        when(destinoService.listar()).thenReturn(List.of());

        ChatbotMensagemResponseDTO r = fluxo.responder(req("quais documentos?"));

        assertEquals(List.of(FluxoDestinos.MSG_SEM_DESTINOS), r.respostas());
    }

    @Test
    void naoConsultaOBancoParaMensagensQueTemFluxoProprio() {
        for (String mensagem : List.of("menu", "ajuda", "falar com atendente", "quero uma cotação", "quero fazer uma reserva")) {
            assertFalse(fluxo.atende(req(mensagem)), mensagem);
        }
        verify(destinoService, never()).listar();
    }

    @Test
    void perguntandoQualDestinoOPedidoDeCotacaoNaoFicaPreso() {
        assertFalse(fluxo.atende(req("quero uma cotação", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"))));
    }

    @Test
    void naoAtendeCotacaoNemOutraConversaEmAndamentoNemComandos() {
        assertFalse(fluxo.atende(req("quero uma cotação para Lisboa")));
        assertFalse(fluxo.atende(req("Lisboa", Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM"))));
        assertFalse(fluxo.atende(req("menu", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"))));
        assertFalse(fluxo.atende(req("falar com atendente", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"))));
        assertFalse(fluxo.atende(req("bom dia")));
    }

    @Test
    void textoDoCadastroNaoViraHtmlEFicaComoTextoPuro() {
        when(destinoService.listar()).thenReturn(List.of(destino("Roma", "validade > 6 meses <b>x</b>", null, null)));

        String resposta = texto(fluxo.responder(req("documentos roma")));

        assertTrue(resposta.contains("validade > 6 meses <b>x</b>"));
    }
}
