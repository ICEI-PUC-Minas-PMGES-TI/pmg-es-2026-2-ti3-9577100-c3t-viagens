package backend.backend.dto;

/**
 * Credenciais enviadas pelo formulario de login.
 */
public record LoginRequestDTO(
        String email,
        String senha) {
}