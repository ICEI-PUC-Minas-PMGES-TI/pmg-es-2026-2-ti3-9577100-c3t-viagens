package backend.backend.dto;

import backend.backend.model.ConteudoDestino;
import java.time.LocalDateTime;

/**
 * Conteudo completo de um destino devolvido pela API. Os textos sao texto puro e devem ser
 * exibidos como texto, nunca como HTML.
 */
public record ConteudoDestinoResponseDTO(
        Long id,
        String destino,
        String requisitosDocumentais,
        String vistos,
        String dicas,
        LocalDateTime atualizadoEm) {

    public static ConteudoDestinoResponseDTO de(ConteudoDestino conteudo) {
        return new ConteudoDestinoResponseDTO(
                conteudo.getId(),
                conteudo.getDestino(),
                conteudo.getRequisitosDocumentais(),
                conteudo.getVistos(),
                conteudo.getDicas(),
                conteudo.getAtualizadoEm());
    }
}
