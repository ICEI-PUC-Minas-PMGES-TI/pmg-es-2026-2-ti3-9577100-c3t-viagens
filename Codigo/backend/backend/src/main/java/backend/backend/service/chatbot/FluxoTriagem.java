package backend.backend.service.chatbot;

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
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Triagem inicial pelo chat (UC04): faz as perguntas uma a uma (origem, destino, datas,
 * passageiros, orcamento e, para visitante, um contato) e, no fim, registra uma solicitacao de
 * reserva para a agencia, a mesma do formulario do site.
 *
 * O servidor nao guarda a conversa: o passo atual e os dados ja coletados ficam no "contexto",
 * que o frontend devolve a cada mensagem. Como o contexto vem do navegador, NADA nele e confiavel:
 * so as chaves conhecidas sao lidas e, na confirmacao, todos os campos sao validados de novo. A
 * validacao final tambem e a do SolicitacaoReservaService; se ele recusar, o fluxo volta ao passo
 * do campo com erro.
 *
 * Origem, orcamento e contato nao tem campo na solicitacao: vao em "observacoes", como texto livre
 * ("Origem: X | Orcamento: Y | Contato: Z | via chatbot"). O contato so e pedido a quem nao esta
 * logado (sem ele a agencia nao teria como responder) e so e usado para responder ao pedido.
 *
 * ATENCAO (LGPD): para visitante sem login, o contato digitado fica em "observacoes". Enquanto os
 * endpoints de solicitacao de reserva nao exigirem login, esse texto pode ser lido por qualquer
 * pessoa que chame PATCH/PUT /api/solicitacoes-reserva/{id} com um id. Para nao coletar contato de
 * visitante, ligue chatbot.triagem.exigir-login=true (application.properties ou .env): o visitante
 * e orientado a entrar ou criar conta, e so quem esta logado faz a triagem pelo chat.
 *
 * Roda no @Order 20, depois do FluxoAtendente (que interrompe a triagem se o cliente pedir uma
 * pessoa) e antes do FluxoDestinos. "menu", "cancelar" e "voltar" nao sao atendidos aqui: o
 * FluxoSaudacao os trata e devolve o contexto vazio, encerrando a triagem.
 */
@Component
@Order(20)
public class FluxoTriagem implements ChatbotFluxo {

    static final String FLUXO = "TRIAGEM";

    static final String ORIGEM = "ORIGEM";
    static final String DESTINO = "DESTINO";
    static final String IDA = "IDA";
    static final String VOLTA = "VOLTA";
    static final String PASSAGEIROS = "PASSAGEIROS";
    static final String ORCAMENTO = "ORCAMENTO";
    static final String CONTATO = "CONTATO";
    static final String CONFIRMA = "CONFIRMA";

    // Chaves dos dados coletados no contexto (a unica parte do contexto que este fluxo le).
    static final String K_ORIGEM = "origem";
    static final String K_DESTINO = "destino";
    static final String K_IDA = "ida";
    static final String K_VOLTA = "volta";
    static final String K_PASSAGEIROS = "passageiros";
    static final String K_ORCAMENTO = "orcamento";
    static final String K_CONTATO = "contato";
    private static final List<String> CHAVES_DADOS =
            List.of(K_ORIGEM, K_DESTINO, K_IDA, K_VOLTA, K_PASSAGEIROS, K_ORCAMENTO, K_CONTATO);

    // Botoes rapidos proprios da triagem.
    static final String SO_IDA = "Só ida";
    static final String NAO_SEI = "Ainda não sei";
    static final String CONFIRMAR = "Confirmar";
    static final String FAZER_OUTRA = "Fazer outra solicitação";

    // Mesmos limites do SolicitacaoReservaService (que e quem valida de verdade).
    static final int MAX_ORIGEM = 80;
    static final int MAX_DESTINO = 120;
    static final int MAX_ORCAMENTO = 60;
    static final int MAX_CONTATO = 80;
    static final int MIN_PASSAGEIROS = 1;
    static final int MAX_PASSAGEIROS = 30;
    static final int MAX_OBSERVACOES = 500;
    // Limites de data razoaveis (o servico so checa "nao anterior a hoje").
    static final int MAX_DIAS_ATE_A_IDA = 730;
    static final int MAX_DIAS_DA_VOLTA = 365;

    private static final DateTimeFormatter FORMATO_DIGITADO =
            DateTimeFormatter.ofPattern("d/M/uuuu").withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter FORMATO_EXIBIDO = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern TELEFONE = Pattern.compile("^[0-9 ()+.\\-]{10,25}$");
    private static final Pattern NUMERO = Pattern.compile("^\\d{1,3}$");

    static final String MSG_RECOMECAR =
            "Não consegui continuar de onde paramos. Vamos recomeçar: de qual cidade você vai partir?";

    private final SolicitacaoReservaService solicitacaoReservaService;
    private final boolean exigirLogin;

    public FluxoTriagem(
            SolicitacaoReservaService solicitacaoReservaService,
            @Value("${chatbot.triagem.exigir-login:false}") boolean exigirLogin) {
        this.solicitacaoReservaService = solicitacaoReservaService;
        this.exigirLogin = exigirLogin;
    }

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        String fluxo = requisicao.contexto().get(ChatbotOpcoes.CTX_FLUXO);
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());

        if (FLUXO.equals(fluxo)) {
            // Triagem em andamento: continua, a menos que o cliente use um comando de sair.
            return !ChatbotOpcoes.ehComandoGlobal(texto);
        }
        // Sem triagem em andamento (ou com outra conversa que so perguntou algo, como "qual destino?"):
        // um pedido de cotacao ou reserva inicia a triagem.
        return ChatbotOpcoes.ehPedidoCotacao(texto);
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        if (!FLUXO.equals(requisicao.contexto().get(ChatbotOpcoes.CTX_FLUXO))) {
            if (exigirLogin && requisicao.clienteId() == null) {
                return ChatbotMensagemResponseDTO.simples(
                        List.of("Para pedir uma cotação pelo chat, entre na sua conta (/login) ou crie uma (/cadastro): é rápido. "
                                + "Se preferir, fale com a nossa equipe."),
                        List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
            }
            return perguntar(ORIGEM, new HashMap<>(),
                    "Vamos montar o seu pedido de cotação. De qual cidade você vai partir?", List.of());
        }

        Map<String, String> dados = dadosConhecidos(requisicao.contexto());
        String mensagem = requisicao.mensagem();
        boolean visitante = requisicao.clienteId() == null;

        return switch (requisicao.contexto().getOrDefault(ChatbotOpcoes.CTX_PASSO, "")) {
            case ORIGEM -> passoOrigem(mensagem, dados);
            case DESTINO -> passoDestino(mensagem, dados);
            case IDA -> passoIda(mensagem, dados);
            case VOLTA -> passoVolta(mensagem, dados);
            case PASSAGEIROS -> passoPassageiros(mensagem, dados);
            case ORCAMENTO -> passoOrcamento(mensagem, dados, visitante);
            case CONTATO -> passoContato(mensagem, dados);
            case CONFIRMA -> passoConfirma(mensagem, dados, requisicao.clienteId());
            default -> recomecar();
        };
    }

    // ------------------------------------------------------------------ passos

    private ChatbotMensagemResponseDTO passoOrigem(String mensagem, Map<String, String> dados) {
        String origem = textoValido(mensagem, 2, MAX_ORIGEM);
        if (origem == null) {
            return perguntar(ORIGEM, dados, "Informe a cidade de origem (de 2 a " + MAX_ORIGEM + " caracteres).", List.of());
        }
        dados.put(K_ORIGEM, origem);
        return perguntar(DESTINO, dados, "E para onde você quer ir?", List.of());
    }

    private ChatbotMensagemResponseDTO passoDestino(String mensagem, Map<String, String> dados) {
        String destino = textoValido(mensagem, 2, MAX_DESTINO);
        if (destino == null) {
            return perguntar(DESTINO, dados, "Informe o destino (de 2 a " + MAX_DESTINO + " caracteres).", List.of());
        }
        dados.put(K_DESTINO, destino);
        return perguntar(IDA, dados, "Qual a data de ida? Escreva no formato dd/mm/aaaa, por exemplo 25/12/2026.", List.of());
    }

    private ChatbotMensagemResponseDTO passoIda(String mensagem, Map<String, String> dados) {
        LocalDate ida = lerData(mensagem);
        if (ida == null) {
            return perguntar(IDA, dados, "Não entendi a data. Escreva no formato dd/mm/aaaa, por exemplo 25/12/2026.", List.of());
        }
        if (ida.isBefore(LocalDate.now())) {
            return perguntar(IDA, dados, "A data de ida não pode ser anterior a hoje. Qual a data de ida?", List.of());
        }
        if (ida.isAfter(LocalDate.now().plusDays(MAX_DIAS_ATE_A_IDA))) {
            return perguntar(IDA, dados, "A data de ida deve ser de até 2 anos a partir de hoje. Qual a data de ida?", List.of());
        }
        dados.put(K_IDA, ida.toString());
        return perguntar(VOLTA, dados, "Qual a data de volta? Se for só ida, escolha a opção.", List.of(SO_IDA));
    }

    private ChatbotMensagemResponseDTO passoVolta(String mensagem, Map<String, String> dados) {
        // Igualdade com a frase inteira: "nao e so ida, volto 10/01/2027" nao vale como so ida.
        String respostaNormalizada = ChatbotTexto.normalizar(mensagem);
        if (List.of("so ida", "somente ida", "apenas ida", "sem volta").contains(respostaNormalizada)) {
            dados.put(K_VOLTA, "");
            return perguntarPassageiros(dados);
        }
        LocalDate ida = lerIso(dados.get(K_IDA));
        if (ida == null) {
            return recomecar();
        }
        LocalDate volta = lerData(mensagem);
        if (volta == null) {
            return perguntar(VOLTA, dados, "Não entendi a data. Use dd/mm/aaaa ou escolha \"" + SO_IDA + "\".", List.of(SO_IDA));
        }
        if (!volta.isAfter(ida)) {
            return perguntar(VOLTA, dados, "A volta deve ser depois da ida (" + ida.format(FORMATO_EXIBIDO) + "). Qual a data de volta?", List.of(SO_IDA));
        }
        if (volta.isAfter(ida.plusDays(MAX_DIAS_DA_VOLTA))) {
            return perguntar(VOLTA, dados, "A volta deve ser em até 1 ano depois da ida. Qual a data de volta?", List.of(SO_IDA));
        }
        dados.put(K_VOLTA, volta.toString());
        return perguntarPassageiros(dados);
    }

    private ChatbotMensagemResponseDTO perguntarPassageiros(Map<String, String> dados) {
        return perguntar(PASSAGEIROS, dados, "Quantos passageiros? (de " + MIN_PASSAGEIROS + " a " + MAX_PASSAGEIROS + ")",
                List.of("1", "2", "3", "4"));
    }

    private ChatbotMensagemResponseDTO passoPassageiros(String mensagem, Map<String, String> dados) {
        String texto = mensagem.strip();
        if (!NUMERO.matcher(texto).matches()) {
            return perguntar(PASSAGEIROS, dados, "Informe o número de passageiros, de " + MIN_PASSAGEIROS + " a " + MAX_PASSAGEIROS + ".", List.of("1", "2", "3", "4"));
        }
        int passageiros = Integer.parseInt(texto);
        if (passageiros > MAX_PASSAGEIROS) {
            return perguntar(PASSAGEIROS, dados,
                    "Para mais de " + MAX_PASSAGEIROS + " passageiros, fale com um especialista da equipe. "
                            + "Se foi engano, informe um número de " + MIN_PASSAGEIROS + " a " + MAX_PASSAGEIROS + ".",
                    List.of(ChatbotOpcoes.ATENDENTE));
        }
        if (passageiros < MIN_PASSAGEIROS) {
            return perguntar(PASSAGEIROS, dados, "A viagem precisa de pelo menos 1 passageiro.", List.of("1", "2", "3", "4"));
        }
        dados.put(K_PASSAGEIROS, String.valueOf(passageiros));
        return perguntar(ORCAMENTO, dados, "Qual o orçamento aproximado? Se ainda não sabe, escolha a opção.", List.of(NAO_SEI));
    }

    private ChatbotMensagemResponseDTO passoOrcamento(String mensagem, Map<String, String> dados, boolean visitante) {
        String orcamento = textoValido(mensagem, 1, MAX_ORCAMENTO);
        if (orcamento == null) {
            return perguntar(ORCAMENTO, dados, "Informe um valor aproximado (até " + MAX_ORCAMENTO + " caracteres) ou escolha \"" + NAO_SEI + "\".", List.of(NAO_SEI));
        }
        dados.put(K_ORCAMENTO, orcamento);
        if (visitante) {
            return perguntar(CONTATO, dados,
                    "Para a agência poder responder, deixe um e-mail ou WhatsApp. "
                            + "Usaremos esse contato apenas para responder a este pedido.", List.of());
        }
        return confirmar(dados, false);
    }

    private ChatbotMensagemResponseDTO passoContato(String mensagem, Map<String, String> dados) {
        String contato = textoValido(mensagem, 5, MAX_CONTATO);
        if (contato == null || !contatoValido(contato)) {
            return perguntar(CONTATO, dados, "Informe um e-mail válido ou um telefone com DDD.", List.of());
        }
        dados.put(K_CONTATO, contato);
        return confirmar(dados, true);
    }

    private ChatbotMensagemResponseDTO passoConfirma(String mensagem, Map<String, String> dados, Long clienteId) {
        String texto = ChatbotTexto.normalizar(mensagem);
        // Igualdade com a frase inteira: "sim, mas troque o destino" NAO confirma.
        if (texto.equals("nao")) {
            return ChatbotMensagemResponseDTO.simples(
                    List.of("Tudo bem, não enviei o pedido. Posso ajudar em mais alguma coisa?"), ChatbotOpcoes.menu());
        }
        if (!texto.equals("confirmar") && !texto.equals("sim")) {
            return perguntar(CONFIRMA, dados, "Responda \"" + CONFIRMAR + "\" para enviar o pedido ou \"" + ChatbotOpcoes.CANCELAR + "\".", List.of(CONFIRMAR));
        }
        return criar(dados, clienteId);
    }

    // ------------------------------------------------------------------ confirmacao e criacao

    private ChatbotMensagemResponseDTO confirmar(Map<String, String> dados, boolean comContato) {
        LocalDate volta = lerIso(dados.get(K_VOLTA));
        StringBuilder resumo = new StringBuilder("Confira os dados do seu pedido:")
                .append("\nOrigem: ").append(dados.get(K_ORIGEM))
                .append("\nDestino: ").append(dados.get(K_DESTINO))
                .append("\nIda: ").append(formatarIso(dados.get(K_IDA)))
                .append("\nVolta: ").append(volta == null ? "só ida" : volta.format(FORMATO_EXIBIDO))
                .append("\nPassageiros: ").append(dados.get(K_PASSAGEIROS))
                .append("\nOrçamento: ").append(dados.get(K_ORCAMENTO));
        if (comContato) {
            resumo.append("\nContato: ").append(dados.get(K_CONTATO));
        }
        resumo.append("\nPosso enviar?");
        return perguntar(CONFIRMA, dados, resumo.toString(), List.of(CONFIRMAR));
    }

    /** Revalida TUDO a partir do contexto (que pode ter sido adulterado) e so entao chama o servico. */
    private ChatbotMensagemResponseDTO criar(Map<String, String> dados, Long clienteId) {
        String origem = dados.get(K_ORIGEM);
        String destino = dados.get(K_DESTINO);
        String orcamento = dados.get(K_ORCAMENTO);
        String contato = dados.get(K_CONTATO);
        LocalDate ida = lerIso(dados.get(K_IDA));
        String voltaTexto = dados.get(K_VOLTA);
        LocalDate volta = lerIso(voltaTexto);
        Integer passageiros = lerPassageiros(dados.get(K_PASSAGEIROS));

        boolean voltaOk = voltaTexto != null && (voltaTexto.isEmpty() || volta != null);
        boolean contatoOk = clienteId != null || (contato != null && contatoValido(contato));
        if (!textoOk(origem, 2, MAX_ORIGEM) || !textoOk(destino, 2, MAX_DESTINO) || !textoOk(orcamento, 1, MAX_ORCAMENTO)
                || ida == null || !voltaOk || passageiros == null || !contatoOk) {
            return recomecar();
        }

        StringBuilder observacoes = new StringBuilder("Origem: ").append(origem)
                .append(" | Orçamento: ").append(orcamento);
        if (clienteId == null) {
            observacoes.append(" | Contato: ").append(contato);
        }
        observacoes.append(" | via chatbot");

        SolicitacaoReserva criada;
        try {
            criada = solicitacaoReservaService.criarSolicitacao(new SolicitacaoReservaRequestDTO(
                    clienteId, destino, ida, volta, BigDecimal.valueOf(passageiros), observacoes.toString()));
        } catch (ValidacaoException e) {
            // O servico e quem decide: mostra o motivo e volta ao passo do campo com erro.
            return perguntar(passoDoCampo(e.getCampo()), dados, e.getMessage(), List.of());
        } catch (RecursoNaoEncontradoException e) {
            // Cliente da sessao nao existe mais (cadastro removido): nao ha o que corrigir na conversa.
            return new ChatbotMensagemResponseDTO(
                    List.of("Não encontrei o seu cadastro. Entre novamente no site ou fale com a nossa equipe."),
                    List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU),
                    Map.of(),
                    AcaoChatbot.NENHUMA);
        }

        String acompanhar = clienteId == null ? "" : " Você também acompanha em \"Minhas solicitações\".";
        return new ChatbotMensagemResponseDTO(
                List.of("Pronto! Registrei sua solicitação sob o número #" + criada.getId()
                        + ". Um especialista da C3T entra em contato." + acompanhar),
                List.of(FAZER_OUTRA, ChatbotOpcoes.ATENDENTE),
                Map.of(),
                AcaoChatbot.SOLICITACAO_CRIADA);
    }

    private String passoDoCampo(String campo) {
        if (campo == null) {
            return CONFIRMA;
        }
        return switch (campo) {
            case "destino" -> DESTINO;
            case "dataIda" -> IDA;
            case "dataVolta" -> VOLTA;
            case "numPassageiros" -> PASSAGEIROS;
            default -> CONFIRMA;
        };
    }

    // ------------------------------------------------------------------ utilitarios

    /** Resposta com a pergunta do passo; o contexto novo e montado aqui, so com chaves conhecidas. */
    private ChatbotMensagemResponseDTO perguntar(String passo, Map<String, String> dados, String texto, List<String> opcoes) {
        Map<String, String> contexto = new HashMap<>(dados);
        contexto.put(ChatbotOpcoes.CTX_FLUXO, FLUXO);
        contexto.put(ChatbotOpcoes.CTX_PASSO, passo);

        List<String> botoes = new ArrayList<>(opcoes);
        botoes.add(ChatbotOpcoes.CANCELAR);
        return new ChatbotMensagemResponseDTO(List.of(texto), botoes, contexto, AcaoChatbot.NENHUMA);
    }

    private ChatbotMensagemResponseDTO recomecar() {
        return perguntar(ORIGEM, new HashMap<>(), MSG_RECOMECAR, List.of());
    }

    /** Copia so as chaves de dados conhecidas do contexto recebido (o resto e ignorado). */
    private Map<String, String> dadosConhecidos(Map<String, String> contexto) {
        Map<String, String> dados = new HashMap<>();
        for (String chave : CHAVES_DADOS) {
            if (contexto.containsKey(chave)) {
                dados.put(chave, contexto.get(chave));
            }
        }
        return dados;
    }

    /** Texto sem espacos nas pontas, sem caracteres de controle e dentro do tamanho; nulo se invalido. */
    private String textoValido(String texto, int minimo, int maximo) {
        if (texto == null) {
            return null;
        }
        String limpo = texto.strip();
        return textoOk(limpo, minimo, maximo) ? limpo : null;
    }

    private boolean textoOk(String texto, int minimo, int maximo) {
        return texto != null
                && texto.length() >= minimo
                && texto.length() <= maximo
                && texto.chars().noneMatch(Character::isISOControl)
                // invisiveis (bidi, largura zero) e o separador "|" que forjaria campos em "observacoes"
                && texto.chars().noneMatch(c -> Character.getType(c) == Character.FORMAT)
                && texto.indexOf('|') < 0;
    }

    private boolean contatoValido(String contato) {
        return EMAIL.matcher(contato).matches()
                || (TELEFONE.matcher(contato).matches() && contato.replaceAll("\\D", "").length() >= 10);
    }

    private LocalDate lerData(String texto) {
        try {
            return LocalDate.parse(texto.strip(), FORMATO_DIGITADO);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private LocalDate lerIso(String texto) {
        if (texto == null || texto.isEmpty()) {
            return null;
        }
        try {
            return LocalDate.parse(texto);
        } catch (DateTimeParseException e) {
            return null;
        }
    }

    private Integer lerPassageiros(String texto) {
        if (texto == null || !NUMERO.matcher(texto).matches()) {
            return null;
        }
        int valor = Integer.parseInt(texto);
        return valor >= MIN_PASSAGEIROS && valor <= MAX_PASSAGEIROS ? valor : null;
    }

    private String formatarIso(String iso) {
        LocalDate data = lerIso(iso);
        return data == null ? "" : data.format(FORMATO_EXIBIDO);
    }
}
