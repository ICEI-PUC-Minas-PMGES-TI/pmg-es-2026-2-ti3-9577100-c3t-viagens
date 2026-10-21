package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios (sem Spring/banco) da consulta de destinos do chatbot (UC15).
 */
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
        // So os blocos preenchidos: sem visto nem dicas cadastrados.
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

    @Test
    void destinoSemConteudoMostraAMensagemDeContatoDoCadastro() {
        when(destinoService.buscarPorDestino("Narnia")).thenThrow(new RecursoNaoEncontradoException("Ainda não temos informações. Entre em contato."));
        ChatbotMensagemRequestDTO resposta = req("Narnia", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"));

        ChatbotMensagemResponseDTO r = fluxo.responder(resposta);

        assertEquals(List.of("Ainda não temos informações. Entre em contato."), r.respostas());
        assertTrue(r.contexto().isEmpty());
    }

    @Test
    void textoInvalidoDepoisDePerguntarQualDestinoPerguntaDeNovo() {
        when(destinoService.buscarPorDestino("a".repeat(121))).thenThrow(new ValidacaoException("destino", "grande"));

        ChatbotMensagemResponseDTO r = fluxo.responder(req("a".repeat(121), Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS")));

        assertEquals(List.of(FluxoDestinos.MSG_PERGUNTA_DESTINO), r.respostas());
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
        org.mockito.Mockito.verify(destinoService, org.mockito.Mockito.never()).listar();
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

        // O backend devolve o texto como foi cadastrado; quem exibe trata como texto.
        assertTrue(resposta.contains("validade > 6 meses <b>x</b>"));
    }
}
