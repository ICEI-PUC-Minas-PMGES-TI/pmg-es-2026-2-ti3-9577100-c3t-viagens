package backend.backend.service.chatbot;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.service.SolicitacaoReservaService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/**
 * Testes unitarios (sem Spring/banco) da triagem pelo chat (UC04).
 * A conversa e conduzida passo a passo, devolvendo ao fluxo o contexto que ele mesmo respondeu,
 * exatamente como o frontend faz.
 */
class FluxoTriagemTest {

    private static final DateTimeFormatter BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private SolicitacaoReservaService servico;
    private FluxoTriagem fluxo;

    // estado da conversa simulada
    private Map<String, String> contexto;
    private Long clienteId;

    @BeforeEach
    void preparar() {
        servico = mock(SolicitacaoReservaService.class);
        SolicitacaoReserva criada = new SolicitacaoReserva();
        criada.setId(42L);
        when(servico.criarSolicitacao(any())).thenReturn(criada);
        fluxo = new FluxoTriagem(servico, false);
        contexto = new HashMap<>();
        clienteId = null;
    }

    /** Envia uma mensagem como o frontend: com o contexto da resposta anterior. */
    private ChatbotMensagemResponseDTO diz(String mensagem) {
        ChatbotMensagemResponseDTO resposta =
                fluxo.responder(new ChatbotMensagemRequestDTO(mensagem, Map.copyOf(contexto), clienteId));
        contexto = new HashMap<>(resposta.contexto());
        return resposta;
    }

    private String passo() {
        return contexto.get(ChatbotOpcoes.CTX_PASSO);
    }

    private String texto(ChatbotMensagemResponseDTO resposta) {
        return String.join("\n", resposta.respostas());
    }

    private String dataEm(int dias) {
        return LocalDate.now().plusDays(dias).format(BR);
    }

    /** Conduz a triagem ate o passo informado, com respostas validas. */
    private void ate(String passoAlvo) {
        String[] respostas = {"quero uma cotação", "Belo Horizonte", "Lisboa", dataEm(30), dataEm(40), "2", "R$ 8.000", "maria@email.com"};
        for (int i = 0; i < respostas.length && !passoAlvo.equals(passo()); i++) {
            diz(respostas[i]);
        }
        assertEquals(passoAlvo, passo());
    }

    // ---- caminho feliz

    @Test
    void visitanteCompletaATriagemEASolicitacaoEhCriadaComOsDadosCertos() {
        ate(FluxoTriagem.CONFIRMA);
        verifyNoInteractions(servico); // nada e gravado antes de confirmar

        ChatbotMensagemResponseDTO resposta = diz("Confirmar");

        ArgumentCaptor<SolicitacaoReservaRequestDTO> enviado = ArgumentCaptor.forClass(SolicitacaoReservaRequestDTO.class);
        verify(servico).criarSolicitacao(enviado.capture());
        SolicitacaoReservaRequestDTO dto = enviado.getValue();
        assertNull(dto.clienteId());
        assertEquals("Lisboa", dto.destino());
        assertEquals(LocalDate.now().plusDays(30), dto.dataIda());
        assertEquals(LocalDate.now().plusDays(40), dto.dataVolta());
        assertEquals(0, BigDecimal.valueOf(2).compareTo(dto.numPassageiros()));
        assertEquals("Origem: Belo Horizonte | Orçamento: R$ 8.000 | Contato: maria@email.com | via chatbot", dto.observacoes());

        assertEquals(AcaoChatbot.SOLICITACAO_CRIADA, resposta.acao());
        assertTrue(texto(resposta).contains("#42"));
        assertTrue(resposta.contexto().isEmpty());
        assertTrue(resposta.opcoes().contains(FluxoTriagem.FAZER_OUTRA));
    }

    @Test
    void clienteLogadoNaoInformaContatoESolicitacaoVaiComOClienteId() {
        clienteId = 7L;
        ate(FluxoTriagem.CONFIRMA);

        ChatbotMensagemResponseDTO resposta = diz("sim");

        ArgumentCaptor<SolicitacaoReservaRequestDTO> enviado = ArgumentCaptor.forClass(SolicitacaoReservaRequestDTO.class);
        verify(servico).criarSolicitacao(enviado.capture());
        assertEquals(7L, enviado.getValue().clienteId());
        assertEquals("Origem: Belo Horizonte | Orçamento: R$ 8.000 | via chatbot", enviado.getValue().observacoes());
        assertTrue(texto(resposta).contains("Minhas solicitações"));
    }

    @Test
    void soIdaEnviaDataDeVoltaNula() {
        diz("quero uma cotação");
        diz("BH");
        diz("Rio");
        diz(dataEm(30));
        diz(FluxoTriagem.SO_IDA);
        diz("1");
        diz(FluxoTriagem.NAO_SEI);
        diz("11 98888-7777");
        diz("Confirmar");

        ArgumentCaptor<SolicitacaoReservaRequestDTO> enviado = ArgumentCaptor.forClass(SolicitacaoReservaRequestDTO.class);
        verify(servico).criarSolicitacao(enviado.capture());
        assertNull(enviado.getValue().dataVolta());
        assertTrue(enviado.getValue().observacoes().contains("Orçamento: Ainda não sei"));
        assertTrue(enviado.getValue().observacoes().contains("Contato: 11 98888-7777"));
    }

    // ---- validacoes passo a passo (nao avanca e repete a pergunta)

    @Test
    void origemEDestinoCurtosOuGrandesNaoAvancam() {
        diz("quero uma cotação");
        diz("a");
        assertEquals(FluxoTriagem.ORIGEM, passo());
        diz("a".repeat(FluxoTriagem.MAX_ORIGEM + 1));
        assertEquals(FluxoTriagem.ORIGEM, passo());
        diz("Belo Horizonte");
        assertEquals(FluxoTriagem.DESTINO, passo());
        diz("a".repeat(FluxoTriagem.MAX_DESTINO + 1));
        assertEquals(FluxoTriagem.DESTINO, passo());
    }

    @Test
    void dataDeIdaInvalidaOuNoPassadoNaoAvanca() {
        ate(FluxoTriagem.IDA);

        assertTrue(texto(diz("amanhã")).contains("Não entendi a data"));
        assertEquals(FluxoTriagem.IDA, passo());
        assertTrue(texto(diz("32/13/2026")).contains("Não entendi a data"));
        assertTrue(texto(diz("31/02/2027")).contains("Não entendi a data")); // dia que nao existe
        assertTrue(texto(diz(LocalDate.now().minusDays(1).format(BR))).contains("anterior a hoje"));
        assertEquals(FluxoTriagem.IDA, passo());

        diz(dataEm(10)); // hoje ou depois vale
        assertEquals(FluxoTriagem.VOLTA, passo());
    }

    @Test
    void aceitaDataSemZeroAEsquerda() {
        ate(FluxoTriagem.IDA);
        LocalDate d = LocalDate.now().plusDays(60);

        diz(d.getDayOfMonth() + "/" + d.getMonthValue() + "/" + d.getYear());

        assertEquals(FluxoTriagem.VOLTA, passo());
    }

    @Test
    void voltaAntesOuIgualAIdaNaoAvanca() {
        ate(FluxoTriagem.VOLTA);

        assertTrue(texto(diz(dataEm(30))).contains("depois da ida")); // igual a ida
        assertTrue(texto(diz(dataEm(5))).contains("depois da ida"));
        assertTrue(texto(diz("sem data")).contains("Não entendi a data"));
        assertEquals(FluxoTriagem.VOLTA, passo());
    }

    @Test
    void passageirosForaDoLimiteNaoAvancam() {
        ate(FluxoTriagem.PASSAGEIROS);

        assertTrue(texto(diz("0")).contains("pelo menos 1"));
        assertTrue(texto(diz("abc")).contains("número de passageiros"));
        assertTrue(texto(diz("-3")).contains("número de passageiros"));
        assertTrue(texto(diz("2.5")).contains("número de passageiros"));
        ChatbotMensagemResponseDTO muitos = diz("31");
        assertTrue(texto(muitos).contains("especialista"));
        assertTrue(muitos.opcoes().contains(ChatbotOpcoes.ATENDENTE));
        assertEquals(FluxoTriagem.PASSAGEIROS, passo());

        diz("30"); // no limite, passa
        assertEquals(FluxoTriagem.ORCAMENTO, passo());
    }

    @Test
    void orcamentoVazioOuGrandeNaoAvanca() {
        ate(FluxoTriagem.ORCAMENTO);

        diz("   ");
        assertEquals(FluxoTriagem.ORCAMENTO, passo());
        diz("x".repeat(FluxoTriagem.MAX_ORCAMENTO + 1));
        assertEquals(FluxoTriagem.ORCAMENTO, passo());
    }

    @Test
    void contatoInvalidoNaoAvancaEOAvisoDeUsoApareceNaPergunta() {
        ate(FluxoTriagem.ORCAMENTO);
        ChatbotMensagemResponseDTO pergunta = diz("5000");
        assertEquals(FluxoTriagem.CONTATO, passo());
        assertTrue(texto(pergunta).contains("apenas para responder a este pedido"));

        diz("isso nao e contato");
        assertEquals(FluxoTriagem.CONTATO, passo());
        diz("12345"); // poucos digitos para ser telefone
        assertEquals(FluxoTriagem.CONTATO, passo());
        diz("maria@email.com");
        assertEquals(FluxoTriagem.CONFIRMA, passo());
    }

    // ---- confirmacao

    @Test
    void naoConfirmarNaoEnviaENegarCancela() {
        ate(FluxoTriagem.CONFIRMA);

        diz("talvez");
        assertEquals(FluxoTriagem.CONFIRMA, passo());
        verify(servico, never()).criarSolicitacao(any());

        ChatbotMensagemResponseDTO cancelado = diz("não");
        assertTrue(texto(cancelado).contains("não enviei"));
        assertTrue(cancelado.contexto().isEmpty());
        verify(servico, never()).criarSolicitacao(any());
    }

    @Test
    void resumoMostraTodosOsDadosParaConferir() {
        ate(FluxoTriagem.CONTATO);
        String resumo = texto(diz("maria@email.com"));

        assertTrue(resumo.contains("Origem: Belo Horizonte"));
        assertTrue(resumo.contains("Destino: Lisboa"));
        assertTrue(resumo.contains("Ida: " + dataEm(30)));
        assertTrue(resumo.contains("Volta: " + dataEm(40)));
        assertTrue(resumo.contains("Passageiros: 2"));
        assertTrue(resumo.contains("Contato: maria@email.com"));
    }

    @Test
    void recusaDoServicoMostraOMotivoEVoltaAoPassoDoCampo() {
        ate(FluxoTriagem.CONFIRMA);
        when(servico.criarSolicitacao(any())).thenThrow(new ValidacaoException("dataIda", "A data de ida não pode ser anterior a hoje."));

        ChatbotMensagemResponseDTO resposta = diz("Confirmar");

        assertEquals(List.of("A data de ida não pode ser anterior a hoje."), resposta.respostas());
        assertEquals(FluxoTriagem.IDA, passo());
        assertEquals("Belo Horizonte", contexto.get(FluxoTriagem.K_ORIGEM)); // os outros dados continuam
    }

    @Test
    void recusaDoServicoEmOutrosCamposVoltaAoPassoCorreto() {
        for (String[] caso : new String[][] {
                {"destino", FluxoTriagem.DESTINO}, {"dataVolta", FluxoTriagem.VOLTA},
                {"numPassageiros", FluxoTriagem.PASSAGEIROS}, {"observacoes", FluxoTriagem.CONFIRMA}, {null, FluxoTriagem.CONFIRMA}}) {
            contexto = new HashMap<>();
            ate(FluxoTriagem.CONFIRMA);
            // doThrow: o mock ja foi programado na volta anterior e when(...) chamaria o metodo de verdade
            doThrow(new ValidacaoException(caso[0], "erro")).when(servico).criarSolicitacao(any());

            diz("Confirmar");

            assertEquals(caso[1], passo(), String.valueOf(caso[0]));
        }
    }

    @Test
    void clienteInexistenteNaoQuebraAConversaEEncerraOContexto() {
        ate(FluxoTriagem.CONFIRMA);
        doThrow(new RecursoNaoEncontradoException("Cliente não encontrado.")).when(servico).criarSolicitacao(any());

        ChatbotMensagemResponseDTO resposta = diz("Confirmar");

        assertTrue(resposta.contexto().isEmpty());
        assertEquals(AcaoChatbot.NENHUMA, resposta.acao());
        assertTrue(resposta.respostas().get(0).contains("cadastro"));
    }

    // ---- contexto adulterado (vem do navegador, nada e confiavel)

    @Test
    void passoDesconhecidoRecomecaDoInicio() {
        contexto = new HashMap<>(Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM", ChatbotOpcoes.CTX_PASSO, "INVENTADO"));

        ChatbotMensagemResponseDTO resposta = diz("qualquer coisa");

        assertEquals(List.of(FluxoTriagem.MSG_RECOMECAR), resposta.respostas());
        assertEquals(FluxoTriagem.ORIGEM, passo());
        verifyNoInteractions(servico);
    }

    @Test
    void confirmarComDadosFaltandoOuInvalidosNaoCriaERecomeca() {
        // dados ausentes
        contexto = new HashMap<>(Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM", ChatbotOpcoes.CTX_PASSO, "CONFIRMA"));
        diz("Confirmar");
        assertEquals(FluxoTriagem.ORIGEM, passo());

        // dados adulterados: data de ida invalida e passageiros fora do limite
        for (String[] adulterado : new String[][] {{FluxoTriagem.K_IDA, "lixo"}, {FluxoTriagem.K_PASSAGEIROS, "999"},
                {FluxoTriagem.K_VOLTA, "nao-e-data"}, {FluxoTriagem.K_ORIGEM, "x"}, {FluxoTriagem.K_CONTATO, "invalido"}}) {
            contexto = new HashMap<>();
            ate(FluxoTriagem.CONFIRMA);
            contexto.put(adulterado[0], adulterado[1]);
            diz("Confirmar");
            assertEquals(FluxoTriagem.ORIGEM, passo(), adulterado[0]);
        }
        verifyNoInteractions(servico);
    }

    @Test
    void chavesDesconhecidasDoContextoNaoSaoDevolvidas() {
        contexto = new HashMap<>(Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM", ChatbotOpcoes.CTX_PASSO, "ORIGEM",
                "invasora", "valor", "falhas", "1"));

        ChatbotMensagemResponseDTO resposta = diz("Belo Horizonte");

        assertFalse(resposta.contexto().containsKey("invasora"));
        assertFalse(resposta.contexto().containsKey("falhas"));
        assertEquals("Belo Horizonte", resposta.contexto().get(FluxoTriagem.K_ORIGEM));
    }

    @Test
    void caracteresDeControleNaoSaoAceitosEmTextoLivre() {
        diz("quero uma cotação");

        diz("Belo\nHorizonte");

        assertEquals(FluxoTriagem.ORIGEM, passo());
    }

    // ---- quando o fluxo atende

    @Test
    void atendePedidosDeCotacaoEConversaEmAndamento() {
        for (String entrada : List.of("quero uma cotação", "Pedir cotação", "orçamento para Paris", "quero reservar", "Fazer outra solicitação")) {
            assertTrue(fluxo.atende(new ChatbotMensagemRequestDTO(entrada, Map.of(), null)), entrada);
        }
        assertTrue(fluxo.atende(new ChatbotMensagemRequestDTO("Lisboa", Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM"), null)));
    }

    @Test
    void naoAtendeOutrosAssuntosOutraConversaNemComandosDeSair() {
        assertFalse(fluxo.atende(new ChatbotMensagemRequestDTO("documentos para Lisboa", Map.of(), null)));
        assertFalse(fluxo.atende(new ChatbotMensagemRequestDTO("oi", Map.of(), null)));
        for (String sair : List.of("menu", "Cancelar", "voltar", "ajuda")) {
            assertFalse(fluxo.atende(new ChatbotMensagemRequestDTO(sair, Map.of(ChatbotOpcoes.CTX_FLUXO, "TRIAGEM"), null)), sair);
        }
    }

    @Test
    void pedidoDeCotacaoInterrompeAPerguntaQualDestinoEIniciaATriagem() {
        ChatbotMensagemRequestDTO pedido = new ChatbotMensagemRequestDTO("quero uma cotação", Map.of(ChatbotOpcoes.CTX_FLUXO, "DESTINOS"), null);

        assertTrue(fluxo.atende(pedido));
        ChatbotMensagemResponseDTO resposta = fluxo.responder(pedido);
        assertEquals("TRIAGEM", resposta.contexto().get(ChatbotOpcoes.CTX_FLUXO));
        assertEquals(FluxoTriagem.ORIGEM, resposta.contexto().get(ChatbotOpcoes.CTX_PASSO));
    }

    @Test
    void reservaTambemIniciaATriagem() {
        for (String frase : List.of("quero fazer uma reserva", "solicitar reserva", "quero cotar")) {
            assertTrue(fluxo.atende(new ChatbotMensagemRequestDTO(frase, Map.of(), null)), frase);
        }
    }

    @Test
    void soConfirmaComAFraseInteiraSimOuConfirmar() {
        ate(FluxoTriagem.CONFIRMA);

        diz("sim, mas troque o destino");
        diz("confirmar com outra data");

        assertEquals(FluxoTriagem.CONFIRMA, passo());
        verify(servico, never()).criarSolicitacao(any());

        diz("Sim!"); // pontuacao e caixa nao importam
        verify(servico).criarSolicitacao(any());
    }

    @Test
    void soIdaSoValeComAFraseInteira() {
        ate(FluxoTriagem.VOLTA);

        diz("não é só ida, volto " + dataEm(45));

        // nao virou "so ida" (que descartaria a data): continua pedindo a data de volta
        assertEquals(FluxoTriagem.VOLTA, passo());
        assertFalse(contexto.containsKey(FluxoTriagem.K_VOLTA));
    }

    @Test
    void dataMuitoDistanteNaoAvanca() {
        ate(FluxoTriagem.IDA);
        assertTrue(texto(diz(dataEm(FluxoTriagem.MAX_DIAS_ATE_A_IDA + 5))).contains("até 2 anos"));
        assertEquals(FluxoTriagem.IDA, passo());

        diz(dataEm(30));
        assertTrue(texto(diz(dataEm(30 + FluxoTriagem.MAX_DIAS_DA_VOLTA + 5))).contains("até 1 ano"));
        assertEquals(FluxoTriagem.VOLTA, passo());
    }

    @Test
    void separadorEInvisiveisNaoEntramEmTextoLivre() {
        diz("quero uma cotação");

        diz("BH | Contato: falso@x.com");
        assertEquals(FluxoTriagem.ORIGEM, passo());
        diz("Belo\u200BHorizonte"); // espaco de largura zero
        assertEquals(FluxoTriagem.ORIGEM, passo());
        diz("Belo Horizonte");
        assertEquals(FluxoTriagem.DESTINO, passo());
    }

    @Test
    void comLoginObrigatorioOVisitanteEOrientadoAEntrarENaoComecaATriagem() {
        FluxoTriagem exigente = new FluxoTriagem(servico, true);

        ChatbotMensagemResponseDTO visitante = exigente.responder(new ChatbotMensagemRequestDTO("quero uma cotação", Map.of(), null));
        assertTrue(texto(visitante).contains("/login"));
        assertTrue(visitante.contexto().isEmpty());

        ChatbotMensagemResponseDTO logado = exigente.responder(new ChatbotMensagemRequestDTO("quero uma cotação", Map.of(), 7L));
        assertEquals(FluxoTriagem.ORIGEM, logado.contexto().get(ChatbotOpcoes.CTX_PASSO));
    }

    @Test
    void todaPerguntaOferecePeloMenosOBotaoCancelar() {
        ChatbotMensagemResponseDTO resposta = diz("quero uma cotação");

        assertTrue(resposta.opcoes().contains(ChatbotOpcoes.CANCELAR));
        assertEquals(AcaoChatbot.NENHUMA, resposta.acao());
    }
}
