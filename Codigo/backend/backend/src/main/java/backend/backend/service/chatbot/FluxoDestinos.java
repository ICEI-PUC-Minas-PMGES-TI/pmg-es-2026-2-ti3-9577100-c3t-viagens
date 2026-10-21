package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(30)
public class FluxoDestinos implements ChatbotFluxo {

    static final String FLUXO = "DESTINOS";
    static final String PASSO_AGUARDA_DESTINO = "AGUARDA_DESTINO";
    static final int MAX_BOTOES_DESTINO = 8;
    static final int MAX_PALAVRAS_NOME_DESTINO = 5;
    static final int MAX_CARACTERES_NOME_DESTINO = 120;
    static final int MAX_PALAVRAS_APOS_PREPOSICAO = 3;

    static final String MSG_PERGUNTA_DESTINO = "Sobre qual destino você quer saber?";
    static final String MSG_PERGUNTA_DESTINO_MAIS =
            "Sobre qual destino você quer saber? Mostrei alguns; se o seu não estiver na lista, digite o nome.";
    static final String MSG_SEM_DESTINOS =
            "Ainda não temos informações de destinos cadastradas. " + ChatbotOpcoes.MSG_ENCAMINHAR;
    static final String MSG_AVISO_FINAL =
            "Confirme sempre as exigências atualizadas com a companhia ou o consulado antes de viajar.";

    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String[] PALAVRAS_CHAVE_ASSUNTO =
            {"destino*", "document*", "requisito*", "exigencia*", "visto*", "passaporte*", "dica*"};
    private static final Set<String> PREPOSICOES = Set.of("para", "pra", "pro", "em", "de", "do", "da", "no", "na");
    private static final Set<String> PALAVRAS_SEM_DESTINO = Set.of(
            "a", "o", "as", "os", "um", "uma", "eu", "me", "mim", "meu", "minha", "meus", "minhas", "esse", "essa",
            "este", "esta", "isso", "isto", "la", "ai", "aqui", "viajar", "viagem", "viagens", "ir", "turismo",
            "voce", "voces", "que", "qual", "quais", "preciso", "quero", "saber", "ver", "ter", "tem", "mais",
            "primeira", "primeiro", "proxima", "proximo", "outra", "outro", "ferias", "trabalho", "estudo", "intercambio",
            "brasileiro", "brasileiros", "estrangeiro", "crianca", "criancas", "menor", "menores", "e", "ou");

    private record Consulta(ChatbotMensagemRequestDTO requisicao, List<ConteudoDestino> destinos) {
    }

    private final ConteudoDestinoService conteudoDestinoService;
    private volatile Consulta ultimaConsulta;

    public FluxoDestinos(ConteudoDestinoService conteudoDestinoService) {
        this.conteudoDestinoService = conteudoDestinoService;
    }

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        Map<String, String> contexto = requisicao.contexto();
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());

        if (ChatbotOpcoes.ehComandoGlobal(texto) || ChatbotOpcoes.ehPedidoAtendente(texto)
                || ChatbotOpcoes.ehPedidoCotacao(texto)) {
            return false;
        }

        if (contexto.containsKey(ChatbotOpcoes.CTX_FLUXO)) {
            if (!FLUXO.equals(contexto.get(ChatbotOpcoes.CTX_FLUXO))) {
                return false;
            }
            return atendeAguardandoDestino(requisicao, texto);
        }

        if (ChatbotTexto.casa(texto, PALAVRAS_CHAVE_ASSUNTO)) {
            return true;
        }
        return achar(texto, destinos(requisicao)) != null;
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());
        boolean aguardandoDestino = FLUXO.equals(requisicao.contexto().get(ChatbotOpcoes.CTX_FLUXO));

        List<ConteudoDestino> destinos = destinos(requisicao);
        ConteudoDestino achado = achar(texto, destinos);
        if (achado != null) {
            return conteudo(achado, texto);
        }

        if (destinos.isEmpty()) {
            return ChatbotMensagemResponseDTO.simples(List.of(MSG_SEM_DESTINOS), List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
        }

        if (ChatbotTexto.casa(texto, PALAVRAS_CHAVE_ASSUNTO)) {
            return citaDestinoDesconhecido(texto) ? semConteudo() : perguntarDestino(destinos);
        }
        if (aguardandoDestino) {
            return semConteudo();
        }
        return perguntarDestino(destinos);
    }

    private boolean atendeAguardandoDestino(ChatbotMensagemRequestDTO requisicao, String texto) {
        if (ChatbotTexto.casa(texto, PALAVRAS_CHAVE_ASSUNTO)) {
            return true;
        }
        if (achar(texto, destinos(requisicao)) != null) {
            return true;
        }
        if (texto.isEmpty() || ChatbotOpcoes.ehSaudacao(texto) || ChatbotTexto.casa(texto, "obrigad*", "valeu", "sim", "nao", "ok", "tudo bem")) {
            return false;
        }
        return texto.length() <= MAX_CARACTERES_NOME_DESTINO && texto.split(" ").length <= MAX_PALAVRAS_NOME_DESTINO;
    }

    private List<ConteudoDestino> destinos(ChatbotMensagemRequestDTO requisicao) {
        Consulta consulta = ultimaConsulta;
        if (consulta != null && consulta.requisicao() == requisicao) {
            return consulta.destinos();
        }
        List<ConteudoDestino> destinos = conteudoDestinoService.listar();
        ultimaConsulta = new Consulta(requisicao, destinos);
        return destinos;
    }

    private boolean citaDestinoDesconhecido(String textoNormalizado) {
        String[] palavras = textoNormalizado.split(" ");
        int inicio = -1;
        for (int i = 0; i < palavras.length; i++) {
            if (PREPOSICOES.contains(palavras[i])) {
                inicio = i + 1;
            }
        }
        if (inicio < 0 || palavras.length - inicio > MAX_PALAVRAS_APOS_PREPOSICAO) {
            return false;
        }
        for (int i = inicio; i < palavras.length; i++) {
            String palavra = palavras[i];
            if (!PALAVRAS_SEM_DESTINO.contains(palavra) && !palavra.startsWith("viaj")
                    && !ChatbotTexto.casa(palavra, PALAVRAS_CHAVE_ASSUNTO)) {
                return true;
            }
        }
        return false;
    }

    private ChatbotMensagemResponseDTO semConteudo() {
        return ChatbotMensagemResponseDTO.simples(
                List.of(ConteudoDestinoService.MSG_SEM_CONTEUDO),
                List.of(ChatbotOpcoes.DESTINOS, ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
    }

    private ChatbotMensagemResponseDTO perguntarDestino(List<ConteudoDestino> destinos) {
        List<String> opcoes = new ArrayList<>(destinos.stream().limit(MAX_BOTOES_DESTINO).map(ConteudoDestino::getDestino).toList());
        opcoes.add(ChatbotOpcoes.MENU);
        String pergunta = destinos.size() > MAX_BOTOES_DESTINO ? MSG_PERGUNTA_DESTINO_MAIS : MSG_PERGUNTA_DESTINO;
        return new ChatbotMensagemResponseDTO(
                List.of(pergunta),
                opcoes,
                Map.of(ChatbotOpcoes.CTX_FLUXO, FLUXO, ChatbotOpcoes.CTX_PASSO, PASSO_AGUARDA_DESTINO),
                AcaoChatbot.NENHUMA);
    }

    private ChatbotMensagemResponseDTO conteudo(ConteudoDestino destino, String textoNormalizado) {
        boolean querDocumentos = ChatbotTexto.casa(textoNormalizado, "document*", "requisito*", "exigencia*", "passaporte*");
        boolean querVistos = ChatbotTexto.casa(textoNormalizado, "visto*");
        boolean querDicas = ChatbotTexto.casa(textoNormalizado, "dica*");
        boolean pediuAlgum = querDocumentos || querVistos || querDicas;

        List<String> avisos = new ArrayList<>();
        List<String> blocos = new ArrayList<>();
        if (pediuAlgum) {
            adicionar(blocos, avisos, destino, "documentos", "Documentos exigidos para ", destino.getRequisitosDocumentais(), querDocumentos);
            adicionar(blocos, avisos, destino, "vistos", "Vistos para ", destino.getVistos(), querVistos);
            adicionar(blocos, avisos, destino, "dicas", "Dicas para ", destino.getDicas(), querDicas);
        }
        if (blocos.isEmpty()) {
            adicionar(blocos, new ArrayList<>(), destino, "documentos", "Documentos exigidos para ", destino.getRequisitosDocumentais(), true);
            adicionar(blocos, new ArrayList<>(), destino, "vistos", "Vistos para ", destino.getVistos(), true);
            adicionar(blocos, new ArrayList<>(), destino, "dicas", "Dicas para ", destino.getDicas(), true);
        }
        if (blocos.isEmpty()) {
            return semConteudo();
        }

        List<String> respostas = new ArrayList<>(avisos);
        respostas.addAll(blocos);
        String atualizado = destino.getAtualizadoEm() == null ? "" : "Informações atualizadas em " + destino.getAtualizadoEm().format(FORMATO_DATA) + ". ";
        respostas.add(atualizado + MSG_AVISO_FINAL);

        return ChatbotMensagemResponseDTO.simples(respostas, ChatbotOpcoes.menu());
    }

    private void adicionar(List<String> blocos, List<String> avisos, ConteudoDestino destino, String assunto,
            String titulo, String texto, boolean pedido) {
        if (!pedido) {
            return;
        }
        if (texto == null || texto.isBlank()) {
            avisos.add("Ainda não temos informações de " + assunto + " cadastradas para " + destino.getDestino() + ".");
            return;
        }
        blocos.add(titulo + destino.getDestino() + ":\n" + texto.strip());
    }

    ConteudoDestino achar(String textoNormalizado, List<ConteudoDestino> destinos) {
        ConteudoDestino melhor = null;
        int tamanhoMelhor = 0;
        for (ConteudoDestino destino : destinos) {
            String nome = ChatbotTexto.normalizar(destino.getDestino());
            if (!nome.isEmpty() && nome.length() > tamanhoMelhor && ChatbotTexto.casa(textoNormalizado, nome)) {
                melhor = destino;
                tamanhoMelhor = nome.length();
            }
        }
        return melhor;
    }
}
