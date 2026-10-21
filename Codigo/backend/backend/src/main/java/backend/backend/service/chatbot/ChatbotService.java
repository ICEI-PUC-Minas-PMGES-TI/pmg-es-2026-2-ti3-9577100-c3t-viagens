package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.exception.ValidacaoException;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Motor do chatbot de atendimento: valida a mensagem, escolhe o fluxo que sabe responder e,
 * se nenhum souber, responde com uma mensagem de contingencia.
 *
 * Nao usa IA: cada fluxo (ChatbotFluxo) reconhece o assunto por palavras-chave e responde com
 * conteudo cadastrado ou com perguntas fixas. O servidor nao guarda a conversa; o frontend
 * devolve o "contexto" a cada mensagem. Como o contexto vem do navegador, aqui so se limita o
 * tamanho (chaves, valores) e os fluxos revalidam tudo o que usam.
 *
 * O Spring injeta todos os fluxos na ordem de @Order; este servico usa o primeiro que atende.
 * Sem logs de mensagem nem de contexto: podem conter dados pessoais.
 */
@Service
public class ChatbotService {

    static final int TAMANHO_MAX_MENSAGEM = 300;
    static final int MAX_CHAVES_CONTEXTO = 12;
    static final int TAMANHO_MAX_VALOR_CONTEXTO = 300;
    static final int FALHAS_PARA_ENCAMINHAR = 2;

    private static final Pattern CHAVE_VALIDA = Pattern.compile("^[a-zA-Z]{1,30}$");

    static final String MSG_NAO_ENTENDI =
            "Desculpe, não entendi. Posso ajudar com informações de destinos ou com um pedido de cotação.";

    private final List<ChatbotFluxo> fluxos;

    public ChatbotService(List<ChatbotFluxo> fluxos) {
        this.fluxos = fluxos;
    }

    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO dto) {
        ChatbotMensagemRequestDTO requisicao = validar(dto);

        for (ChatbotFluxo fluxo : fluxos) {
            if (fluxo.atende(requisicao)) {
                return fluxo.responder(requisicao);
            }
        }
        return naoEntendi(requisicao);
    }

    /**
     * Nenhum fluxo atendeu. Na primeira vez pede para reformular; na segunda seguida encaminha
     * para a equipe, para o cliente nao ficar preso em respostas sem sentido.
     */
    private ChatbotMensagemResponseDTO naoEntendi(ChatbotMensagemRequestDTO requisicao) {
        int falhas = lerFalhas(requisicao.contexto()) + 1;

        if (falhas >= FALHAS_PARA_ENCAMINHAR) {
            return new ChatbotMensagemResponseDTO(
                    List.of(ChatbotOpcoes.MSG_ENCAMINHAR),
                    List.of(ChatbotOpcoes.MENU),
                    Map.of(),
                    AcaoChatbot.ENCAMINHAR_ATENDENTE);
        }

        return new ChatbotMensagemResponseDTO(
                List.of(MSG_NAO_ENTENDI),
                ChatbotOpcoes.menu(),
                Map.of(ChatbotOpcoes.CTX_FALHAS, String.valueOf(falhas)),
                AcaoChatbot.NENHUMA);
    }

    private int lerFalhas(Map<String, String> contexto) {
        try {
            return Math.max(0, Integer.parseInt(contexto.getOrDefault(ChatbotOpcoes.CTX_FALHAS, "0")));
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    /** Valida o tamanho da mensagem e do contexto e devolve uma copia segura (mensagem sem espacos nas pontas). */
    private ChatbotMensagemRequestDTO validar(ChatbotMensagemRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }
        if (dto.mensagem() == null || dto.mensagem().isBlank()) {
            throw new ValidacaoException("mensagem", "Digite uma mensagem.");
        }
        String mensagem = dto.mensagem().trim();
        if (mensagem.length() > TAMANHO_MAX_MENSAGEM) {
            throw new ValidacaoException("mensagem",
                    "A mensagem deve ter no máximo " + TAMANHO_MAX_MENSAGEM + " caracteres.");
        }

        Map<String, String> contexto = dto.contexto() == null ? Map.of() : dto.contexto();
        if (contexto.size() > MAX_CHAVES_CONTEXTO) {
            throw new ValidacaoException("contexto", "Contexto da conversa inválido.");
        }
        for (Map.Entry<String, String> item : contexto.entrySet()) {
            String chave = item.getKey();
            String valor = item.getValue();
            if (chave == null || !CHAVE_VALIDA.matcher(chave).matches()
                    || valor == null || valor.length() > TAMANHO_MAX_VALOR_CONTEXTO) {
                throw new ValidacaoException("contexto", "Contexto da conversa inválido.");
            }
        }

        return new ChatbotMensagemRequestDTO(mensagem, Map.copyOf(contexto), dto.clienteId());
    }
}
