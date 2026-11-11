package backend.backend.dto;

public record ClienteInternoRequestDTO(
        String nome,
        String email,
        String telefone,
        String documento,
        String preferencias) {
}
