package backend.backend.dto;

public record UsuarioInternoRequestDTO(
        String nome,
        String email,
        String tipo,
        String senha,
        Boolean ativo) {
}
