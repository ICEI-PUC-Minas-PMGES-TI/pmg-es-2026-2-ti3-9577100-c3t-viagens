package backend.backend.dto;

/**
 * Campos enviados pelo Administrador ao cadastrar ou editar o conteudo de um destino (UC15).
 * Os tres textos sao opcionais, mas pelo menos um deve ser preenchido.
 */
public record ConteudoDestinoRequestDTO(
        String destino,
        String requisitosDocumentais,
        String vistos,
        String dicas) {
}
