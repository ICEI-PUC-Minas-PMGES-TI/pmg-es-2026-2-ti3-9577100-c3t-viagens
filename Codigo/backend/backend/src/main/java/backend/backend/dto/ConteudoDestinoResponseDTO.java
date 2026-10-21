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
        LocalDateTime atualizadoEm,
        String fotoUrl) {

    public static ConteudoDestinoResponseDTO de(ConteudoDestino conteudo) {
        return new ConteudoDestinoResponseDTO(
                conteudo.getId(),
                conteudo.getDestino(),
                conteudo.getRequisitosDocumentais(),
                conteudo.getVistos(),
                conteudo.getDicas(),
                conteudo.getAtualizadoEm(),
                urlDaFoto(conteudo));
    }

    /**
     * Caminho (relativo a API) da foto de capa, ou null quando nao ha foto. O parametro v muda a
     * cada novo envio, entao o navegador pode guardar a imagem em cache sem exibir uma versao antiga.
     */
    public static String urlDaFoto(ConteudoDestino conteudo) {
        if (!conteudo.temFoto()) {
            return null;
        }
        long versao = conteudo.getFotoAtualizadaEm() == null
                ? 0
                : conteudo.getFotoAtualizadaEm().atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli();
        return "/api/conteudo-destinos/" + conteudo.getId() + "/foto?v=" + versao;
    }
}