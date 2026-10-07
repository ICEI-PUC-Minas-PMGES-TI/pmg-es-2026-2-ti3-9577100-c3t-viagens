package backend.backend.dto;

import backend.backend.model.ConteudoDestino;

/**
 * Item da lista de destinos com conteudo cadastrado: so id e nome, para o cliente escolher
 * o destino e depois consultar o conteudo completo.
 */
public record ConteudoDestinoResumoDTO(Long id, String destino) {

    public static ConteudoDestinoResumoDTO de(ConteudoDestino conteudo) {
        return new ConteudoDestinoResumoDTO(conteudo.getId(), conteudo.getDestino());
    }
}
