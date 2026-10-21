package backend.backend.service.chatbot;

import backend.backend.dto.ChatbotMensagemRequestDTO;
import backend.backend.dto.ChatbotMensagemResponseDTO;
import backend.backend.enums.AcaoChatbot;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(30)
public class FluxoDestinos implements ChatbotFluxo {

    static final String FLUXO = "DESTINOS";
    static final String PASSO_AGUARDA_DESTINO = "AGUARDA_DESTINO";
    static final int MAX_BOTOES_DESTINO = 8;

    static final String MSG_PERGUNTA_DESTINO = "Sobre qual destino você quer saber?";
    static final String MSG_SEM_DESTINOS =
            "Ainda não temos informações de destinos cadastradas. " + ChatbotOpcoes.MSG_ENCAMINHAR;
    static final String MSG_AVISO_FINAL =
            "Confirme sempre as exigências atualizadas com a companhia ou o consulado antes de viajar.";

    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ConteudoDestinoService conteudoDestinoService;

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
            return FLUXO.equals(contexto.get(ChatbotOpcoes.CTX_FLUXO));
        }

        if (ChatbotTexto.casa(texto, "destino*", "document*", "requisito*", "exigencia*", "visto*", "passaporte*", "dica*")) {
            return true;
        }
        return achar(texto, conteudoDestinoService.listar()) != null;
    }

    @Override
    public ChatbotMensagemResponseDTO responder(ChatbotMensagemRequestDTO requisicao) {
        String texto = ChatbotTexto.normalizar(requisicao.mensagem());
        boolean aguardandoDestino = FLUXO.equals(requisicao.contexto().get(ChatbotOpcoes.CTX_FLUXO));

        List<ConteudoDestino> destinos = conteudoDestinoService.listar();
        ConteudoDestino achado = achar(texto, destinos);
        if (achado != null) {
            return conteudo(achado, texto);
        }

        if (aguardandoDestino) {
            return buscarTextoLivre(requisicao.mensagem(), destinos);
        }

        if (destinos.isEmpty()) {
            return ChatbotMensagemResponseDTO.simples(List.of(MSG_SEM_DESTINOS), List.of(ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
        }
        return perguntarDestino(destinos);
    }

    private ChatbotMensagemResponseDTO buscarTextoLivre(String mensagem, List<ConteudoDestino> destinos) {
        try {
            return conteudo(conteudoDestinoService.buscarPorDestino(mensagem), "");
        } catch (RecursoNaoEncontradoException e) {
            return ChatbotMensagemResponseDTO.simples(
                    List.of(e.getMessage()), List.of(ChatbotOpcoes.DESTINOS, ChatbotOpcoes.ATENDENTE, ChatbotOpcoes.MENU));
        } catch (ValidacaoException e) {
            return perguntarDestino(destinos);
        }
    }

    private ChatbotMensagemResponseDTO perguntarDestino(List<ConteudoDestino> destinos) {
        List<String> opcoes = new ArrayList<>(destinos.stream().limit(MAX_BOTOES_DESTINO).map(ConteudoDestino::getDestino).toList());
        opcoes.add(ChatbotOpcoes.MENU);
        return new ChatbotMensagemResponseDTO(
                List.of(MSG_PERGUNTA_DESTINO),
                opcoes,
                Map.of(ChatbotOpcoes.CTX_FLUXO, FLUXO, ChatbotOpcoes.CTX_PASSO, PASSO_AGUARDA_DESTINO),
                AcaoChatbot.NENHUMA);
    }

    private ChatbotMensagemResponseDTO conteudo(ConteudoDestino destino, String textoNormalizado) {
        boolean querDocumentos = ChatbotTexto.casa(textoNormalizado, "document*", "requisito*", "exigencia*", "passaporte*");
        boolean querVistos = ChatbotTexto.casa(textoNormalizado, "visto*");
        boolean querDicas = ChatbotTexto.casa(textoNormalizado, "dica*");
        boolean pediuAlgum = querDocumentos || querVistos || querDicas;

        List<String> respostas = new ArrayList<>();
        adicionar(respostas, "Documentos exigidos para " + destino.getDestino(), destino.getRequisitosDocumentais(), !pediuAlgum || querDocumentos);
        adicionar(respostas, "Vistos para " + destino.getDestino(), destino.getVistos(), !pediuAlgum || querVistos);
        adicionar(respostas, "Dicas para " + destino.getDestino(), destino.getDicas(), !pediuAlgum || querDicas);

        if (respostas.isEmpty()) {
            adicionar(respostas, "Documentos exigidos para " + destino.getDestino(), destino.getRequisitosDocumentais(), true);
            adicionar(respostas, "Vistos para " + destino.getDestino(), destino.getVistos(), true);
            adicionar(respostas, "Dicas para " + destino.getDestino(), destino.getDicas(), true);
        }

        String atualizado = destino.getAtualizadoEm() == null ? "" : "Informações atualizadas em " + destino.getAtualizadoEm().format(FORMATO_DATA) + ". ";
        respostas.add(atualizado + MSG_AVISO_FINAL);

        return ChatbotMensagemResponseDTO.simples(respostas, ChatbotOpcoes.menu());
    }

    private void adicionar(List<String> respostas, String titulo, String texto, boolean incluir) {
        if (incluir && texto != null && !texto.isBlank()) {
            respostas.add(titulo + ":\n" + texto.strip());
        }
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
