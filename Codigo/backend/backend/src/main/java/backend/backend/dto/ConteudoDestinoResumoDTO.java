package backend.backend.dto;

import backend.backend.model.ConteudoDestino;

/**
 * Item da lista de destinos com conteudo cadastrado: id, nome e o caminho da foto de capa (null
 * se nao houver), para o cliente escolher o destino e depois consultar o conteudo completo.
 */
public record ConteudoDestinoResumoDTO(Long id, String destino, String fotoUrl) {

    public static ConteudoDestinoResumoDTO de(ConteudoDestino conteudo) {
        return new ConteudoDestinoResumoDTO(
                conteudo.getId(), conteudo.getDestino(), ConteudoDestinoResponseDTO.urlDaFoto(conteudo));
    }
}