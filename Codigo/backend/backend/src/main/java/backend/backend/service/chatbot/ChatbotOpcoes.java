package backend.backend.service.chatbot;

import java.util.List;

/**
 * Textos e chaves compartilhados entre os fluxos do chatbot, para ficarem iguais em todos.
 *
 * Os rotulos dos botoes rapidos sao enviados de volta pelo frontend como a proxima mensagem,
 * entao cada fluxo reconhece o rotulo da mesma forma que reconheceria o texto digitado.
 */
public final class ChatbotOpcoes {

    private ChatbotOpcoes() {
    }

    // Chaves do contexto que mais de um fluxo usa.
    public static final String CTX_FLUXO = "fluxo";
    public static final String CTX_PASSO = "passo";
    public static final String CTX_FALHAS = "falhas";

    // Rotulos dos botoes rapidos.
    public static final String MENU = "Menu";
    public static final String DESTINOS = "Destinos";
    public static final String COTACAO = "Pedir cotação";
    public static final String ATENDENTE = "Falar com atendente";
    public static final String CANCELAR = "Cancelar";

    // Orientacao ao encaminhar para a agencia. O e-mail e o mesmo que aparece no rodape do site.
    public static final String MSG_ENCAMINHAR =
            "Vou te encaminhar para a nossa equipe. Fale com a gente pelo e-mail contato@c3tviagens.com.br "
                    + "ou deixe o seu pedido pela opção \"Solicitar reserva\" do site, que um especialista entra em contato.";

    /** Botoes do menu principal. */
    public static List<String> menu() {
        return List.of(DESTINOS, COTACAO, ATENDENTE);
    }

    /** true se a mensagem e um comando que sempre volta ao inicio (menu, ajuda, cancelar...). */
    public static boolean ehComandoGlobal(String textoNormalizado) {
        return switch (textoNormalizado) {
            case "menu", "ajuda", "cancelar", "voltar", "recomecar", "inicio" -> true;
            default -> false;
        };
    }

    /**
     * true se o cliente quer uma cotacao ou reserva ("cotacao", "orcamento", "reserva", "cotar"...).
     * Fica aqui para os fluxos concordarem sobre o que e um pedido de cotacao: a triagem comeca,
     * e os outros fluxos cedem a vez.
     */
    public static boolean ehPedidoCotacao(String textoNormalizado) {
        return ChatbotTexto.casa(textoNormalizado,
                "cotac*", "orcament*", "reserv*", "cotar", "orcar", "fazer outra solicitacao");
    }

    /** true se o cliente pediu para falar com uma pessoa da agencia. */
    public static boolean ehPedidoAtendente(String textoNormalizado) {
        return ChatbotTexto.casa(textoNormalizado,
                "atendente*", "humano*", "especialista*", "atendimento humano",
                "falar com alguem", "falar com uma pessoa", "falar com pessoa");
    }
}
