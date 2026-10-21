package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.model.ConteudoDestino;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.service.ConteudoDestinoService;
import backend.backend.service.SolicitacaoReservaService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

/**
 * Teste das cinco partes do chatbot juntas, ligadas pelo Spring como na aplicacao (sem banco e sem
 * subir o servidor): a ordem de @Order entre FluxoStatusVoo, FluxoAtendente, FluxoTriagem,
 * FluxoDestinos e FluxoSaudacao, e como cada uma convive com a conversa em andamento.
 *
 * Fica junto da parte da triagem porque so compila quando as tres entregas (motor, triagem e
 * atendente) estao no projeto.
 */
class ChatbotConversaCompletaTest {

    private static final DateTimeFormatter BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private AnnotationConfigApplicationContext ctx;
    private ChatbotService chatbot;
    private SolicitacaoReservaService solicitacoes;
    private Map<String, String> contexto;

    @BeforeEach
    void preparar() {
        ConteudoDestinoService destinos = mock(ConteudoDestinoService.class);
        ConteudoDestino saoPaulo = new ConteudoDestino();
        saoPaulo.setDestino("São Paulo");
        saoPaulo.setRequisitosDocumentais("RG ou CNH.");
        saoPaulo.setAtualizadoEm(LocalDateTime.of(2026, 10, 5, 9, 0));
        when(destinos.listar()).thenReturn(List.of(saoPaulo));

        solicitacoes = mock(SolicitacaoReservaService.class);
        SolicitacaoReserva criada = new SolicitacaoReserva();
        criada.setId(77L);
        when(solicitacoes.criarSolicitacao(any())).thenReturn(criada);

        ctx = new AnnotationConfigApplicationContext();
        // Registrados fora de ordem de proposito: quem decide e o @Order.
        ctx.register(FluxoSaudacao.class, FluxoDestinos.class, FluxoTriagem.class, FluxoAtendente.class,
                FluxoStatusVoo.class, ChatbotService.class);
        ctx.registerBean(ConteudoDestinoService.class, () -> destinos);
        ctx.registerBean(SolicitacaoReservaService.class, () -> solicitacoes);
        ctx.refresh();

        chatbot = ctx.getBean(ChatbotService.class);
        contexto = new HashMap<>();
    }

    @AfterEach
    void encerrar() {
        ctx.close();
    }

    private ChatbotMensagemResponseDTO diz(String mensagem) {
        ChatbotMensagemResponseDTO resposta =
                chatbot.responder(new ChatbotMensagemRequestDTO(mensagem, Map.copyOf(contexto), null));
        contexto = new HashMap<>(resposta.contexto());
        return resposta;
    }

    private String texto(ChatbotMensagemResponseDTO resposta) {
        return String.join("\n", resposta.respostas());
    }

    private String passo() {
        return contexto.get(ChatbotOpcoes.CTX_PASSO);
    }

    @Test
    void cumprimentoMenuEPedidoDeCotacaoIniciaATriagemDeVerdade() {
        assertTrue(texto(diz("Menu")).startsWith("Olá!"));

        // O FluxoTriagem (20) vem antes do FluxoSaudacao (40), que so orientaria para o formulario.
        ChatbotMensagemResponseDTO resposta = diz("Pedir cotação");

        assertEquals("TRIAGEM", contexto.get(ChatbotOpcoes.CTX_FLUXO));
        assertEquals(FluxoTriagem.ORIGEM, passo());
        assertTrue(texto(resposta).contains("De qual cidade"));
    }

    @Test
    void fazerOutraSolicitacaoEReservaIniciamATriagem() {
        diz("quero fazer uma reserva");
        assertEquals(FluxoTriagem.ORIGEM, passo());

        contexto = new HashMap<>();
        diz(FluxoTriagem.FAZER_OUTRA);
        assertEquals(FluxoTriagem.ORIGEM, passo());
    }

    @Test
    void cotacaoDuranteAPerguntaQualDestinoIniciaATriagemEStatusDeVooAindaVale() {
        diz("quais documentos eu preciso?");
        assertEquals("DESTINOS", contexto.get(ChatbotOpcoes.CTX_FLUXO));

        assertEquals(List.of(FluxoStatusVoo.MSG_STATUS_VOO), diz("qual o status do meu voo?").respostas());

        contexto = new HashMap<>(Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS", ChatbotOpcoes.CTX_PASSO, "AGUARDA_DESTINO"));
        diz("quero uma cotação");
        assertEquals("TRIAGEM", contexto.get(ChatbotOpcoes.CTX_FLUXO));
        assertEquals(FluxoTriagem.ORIGEM, passo());
    }

    @Test
    void pedirAtendenteNoMeioDaTriagemInterrompeEDescartaOContexto() {
        diz("Pedir cotação");
        diz("Belo Horizonte");
        assertEquals(FluxoTriagem.DESTINO, passo());

        ChatbotMensagemResponseDTO resposta = diz("quero falar com atendente");

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao());
        assertTrue(contexto.isEmpty());
        // A proxima mensagem ja nao e tratada como resposta da triagem.
        diz("Lisboa");
        assertTrue(contexto.get(ChatbotOpcoes.CTX_FLUXO) == null || !"TRIAGEM".equals(contexto.get(ChatbotOpcoes.CTX_FLUXO)));
    }

    @Test
    void menuECancelarNoMeioDaTriagemEncerramNaHora() {
        diz("Pedir cotação");
        diz("Belo Horizonte");

        ChatbotMensagemResponseDTO menu = diz("menu");
        assertTrue(texto(menu).startsWith("Olá!"));
        assertTrue(contexto.isEmpty());

        diz("Pedir cotação");
        ChatbotMensagemResponseDTO cancelado = diz("Cancelar");
        assertEquals(List.of(FluxoSaudacao.MSG_CANCELADO), cancelado.respostas());
        assertTrue(contexto.isEmpty());
    }

    @Test
    void destinoCadastradoDigitadoNaTriagemContinuaSendoRespostaDaTriagem() {
        diz("Pedir cotação");
        diz("Belo Horizonte");

        // "São Paulo" tem conteudo cadastrado, mas aqui e o destino da viagem, nao uma duvida.
        ChatbotMensagemResponseDTO resposta = diz("São Paulo");

        assertEquals(FluxoTriagem.IDA, passo());
        assertTrue(texto(resposta).contains("data de ida"));
        assertEquals("São Paulo", contexto.get(FluxoTriagem.K_DESTINO));
    }

    @Test
    void pergunteSobreDocumentosForaDaTriagemVaiParaOsDestinos() {
        ChatbotMensagemResponseDTO resposta = diz("quais documentos para são paulo?");

        assertTrue(texto(resposta).contains("Documentos exigidos para São Paulo"));
        assertTrue(contexto.isEmpty());
    }

    @Test
    void statusDeVooTemPrioridadeSobreDestinoEAtendente() {
        ChatbotMensagemResponseDTO resposta = diz("qual o status do meu voo para São Paulo?");

        assertEquals(List.of(FluxoStatusVoo.MSG_STATUS_VOO), resposta.respostas());
    }

    @Test
    void pedirAtendenteForaDeQualquerConversaEncaminha() {
        ChatbotMensagemResponseDTO resposta = diz("Falar com atendente");

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, resposta.acao());
        assertEquals(List.of(ChatbotOpcoes.MSG_ENCAMINHAR), resposta.respostas());
    }

    @Test
    void conversaCompletaDaTriagemRegistraASolicitacao() {
        diz("quero um orçamento");
        diz("Belo Horizonte");
        diz("Lisboa");
        diz(LocalDate.now().plusDays(30).format(BR));
        diz(FluxoTriagem.SO_IDA);
        diz("2");
        diz("até 8 mil");
        diz("maria@email.com");
        assertEquals(FluxoTriagem.CONFIRMA, passo());
        verify(solicitacoes, never()).criarSolicitacao(any());

        ChatbotMensagemResponseDTO resposta = diz("Confirmar");

        verify(solicitacoes).criarSolicitacao(any());
        assertEquals(AcaoChatbot.SOLICITACAO_CRIADA, resposta.acao());
        assertTrue(texto(resposta).contains("#77"));
        assertTrue(contexto.isEmpty());
    }

    @Test
    void textoSemSentidoDuasVezesEncaminhaParaAEquipe() {
        ChatbotMensagemResponseDTO primeira = diz("asdkjh qwerty");
        assertEquals(ChatbotService.MSG_NAO_ENTENDI, texto(primeira));

        ChatbotMensagemResponseDTO segunda = diz("zxcvbn");

        assertEquals(AcaoChatbot.ENCAMINHAR_ATENDENTE, segunda.acao());
    }
}
