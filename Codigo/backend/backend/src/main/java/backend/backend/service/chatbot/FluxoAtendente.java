package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import java.util.List;
import java.util.Map;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * "Falar com atendente": quando o cliente pede uma pessoa da agencia, o chatbot orienta como
 * falar com a equipe e para de conduzir qualquer conversa.
 *
 * Roda ANTES de todos os outros fluxos (@Order 10), inclusive no meio da triagem: o cliente nunca
 * fica preso a uma pergunta quando pede ajuda humana. O contexto devolvido e vazio, entao a
 * triagem em andamento e descartada.
 *
 * Nao ha fila de atendimento nem tela nova: o encaminhamento e a orientacao de contato
 * (ChatbotOpcoes.MSG_ENCAMINHAR) e a acao ENCAMINHAR_ATENDENTE, que o frontend usa para mostrar o
 * link de contato. Nao cria solicitacao de reserva, porque faltariam as datas.
 *
 * Limite conhecido: negacao nao e tratada ("nao quero atendente" tambem encaminha).
 */
@Component
@Order(10)
public class FluxoAtendente implements ChatbotFluxo {

    @Override
    public boolean atende(ChatbotMensagemRequestDTO requisicao) {
        // Um e-mail digitado na triagem ("atendente.x@...") nao e um pedido de atendente.
        if (requisicao.mensagem().contains("@")) {
            return false;
        }
        return ChatbotOpcoes.ehPedidoAtendente(ChatbotTexto.normalizar(requisicao.mensagem()));
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        return new ChatbotMensagemResponseDTO(
                List.of(ChatbotOpcoes.MSG_ENCAMINHAR),
                List.of(ChatbotOpcoes.MENU),
                Map.of(),
                AcaoChatbot.ENCAMINHAR_ATENDENTE);
    }
}
