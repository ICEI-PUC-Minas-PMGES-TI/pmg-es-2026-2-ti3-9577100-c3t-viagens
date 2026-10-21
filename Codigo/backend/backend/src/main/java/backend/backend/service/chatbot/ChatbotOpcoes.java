package backend.backend.service.chatbot;

import java.util.List;

public final class ChatbotOpcoes {

    private ChatbotOpcoes() {
    }

    public static final String CTX_FLUXO = "fluxo";
    public static final String CTX_PASSO = "passo";
    public static final String CTX_FALHAS = "falhas";

    public static final String MENU = "Menu";
    public static final String DESTINOS = "Destinos";
    public static final String COTACAO = "Pedir cotação";
    public static final String ATENDENTE = "Falar com atendente";
    public static final String CANCELAR = "Cancelar";

    public static final String MSG_ENCAMINHAR =
            "Vou te encaminhar para a nossa equipe. Fale com a gente pelo e-mail contato@c3tviagens.com.br "
                    + "ou deixe o seu pedido pela opção \"Solicitar reserva\" do site, que um especialista entra em contato.";

    public static List<String> menu() {
        return List.of(DESTINOS, COTACAO, ATENDENTE);
    }

    public static boolean ehComandoGlobal(String textoNormalizado) {
        return switch (textoNormalizado) {
            case "menu", "ajuda", "cancelar", "voltar", "recomecar", "inicio" -> true;
            default -> false;
        };
    }

    public static boolean ehPedidoCotacao(String textoNormalizado) {
        return ChatbotTexto.casa(textoNormalizado,
                "cotac*", "orcament*", "cotar", "orcar", "reservar", "fazer reserva", "fazer uma reserva",
                "solicitar reserva", "solicitar uma reserva", "pedir reserva", "pedir uma reserva",
                "nova reserva", "quero reserva", "quero uma reserva", "fazer outra solicitacao");
    }

    public static boolean ehSaudacao(String textoNormalizado) {
        return ChatbotTexto.casa(textoNormalizado, "oi", "ola", "bom dia", "boa tarde", "boa noite", "opa", "hey");
    }

    public static boolean ehPedidoAtendente(String textoNormalizado) {
        return ChatbotTexto.casa(textoNormalizado,
                "atendente*", "humano*", "especialista*", "atendimento humano",
                "falar com alguem", "falar com uma pessoa", "falar com pessoa");
    }
}
