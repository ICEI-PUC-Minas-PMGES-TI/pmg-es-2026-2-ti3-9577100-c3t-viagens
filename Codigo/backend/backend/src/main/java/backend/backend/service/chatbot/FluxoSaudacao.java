package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Ultimo fluxo: cumprimentos e comandos que voltam ao inicio (menu, ajuda, cancelar...).
 *
 * Tambem cobre, de forma simples, "falar com atendente" e "pedir cotacao". Quando os fluxos
 * proprios existem (FluxoAtendente e FluxoTriagem, de numero menor em @Order) eles respondem
 * antes e este nunca chega a ser usado nesses casos; sem eles, o chatbot continua util: orienta
 * o cliente para o formulario do site ou para o contato da agencia.
 *
 * Sempre devolve contexto vazio: comandos como "menu" e "cancelar" encerram qualquer conversa em
 * andamento.
 */
@Component
@Order(40)
public class FluxoSaudacao implements ChatbotFluxo {

    static final String MSG_BOAS_VINDAS =
            "Olá! Eu sou o assistente virtual da C3T Viagens. Posso mostrar os documentos, vistos e dicas dos "
                    + "destinos ou ajudar com um pedido de cotação. Se preferir, chamo alguém da equipe.";
    static final String MSG_CANCELADO = "Tudo bem, cancelei. Posso ajudar em mais alguma coisa?";
    static final String MSG_COTACAO =
            "Para pedir uma cotação, use a opção \"Solicitar reserva\" do site: é só informar destino, datas e "
                    + "número de passageiros. Se preferir, fale com a nossa equipe.";

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());
        return ChatbotOpcoes.ehComandoGlobal(texto)
                || ChatbotOpcoes.ehPedidoAtendente(texto)
                || ehCotacao(texto)
                || ehSaudacao(texto);
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());

        if (ChatbotOpcoes.ehPedidoAtendente(texto)) {
            return new ChatbotMensagemResponseDTO(
                    List.of(ChatbotOpcoes.MSG_ENCAMINHAR),
                    List.of(ChatbotOpcoes.MENU),
                    Map.of(),
                    AcaoChatbot.ENCAMINHAR_ATENDENTE);
        }
        if (ehCotacao(texto)) {
            return ChatbotMensagemResponseDTO.simples(
                    List.of(MSG_COTACAO), List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.DESTINOS, ChatbotOpcoes.MENU));
        }
        if ("cancelar".equals(texto)) {
            return ChatbotMensagemResponseDTO.simples(List.of(MSG_CANCELADO), ChatbotOpcoes.menu());
        }
        return ChatbotMensagemResponseDTO.simples(List.of(MSG_BOAS_VINDAS), ChatbotOpcoes.menu());
    }

    private boolean ehCotacao(String texto) {
        return ChatbotOpcoes.ehPedidoCotacao(texto);
    }

    private boolean ehSaudacao(String texto) {
        return ChatbotTexto.casa(texto, "oi", "ola", "bom dia", "boa tarde", "boa noite", "opa", "hey");
    }
}
