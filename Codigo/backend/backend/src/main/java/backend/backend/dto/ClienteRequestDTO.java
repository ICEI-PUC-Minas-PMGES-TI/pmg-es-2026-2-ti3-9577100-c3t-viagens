package backend.backend.dto;

/**
 * Campos enviados pelo formulario de cadastro de cliente.
 * A senha chega em texto puro nesta camada e e transformada em hash no ClienteService.
 */
public record ClienteRequestDTO(
        String nome,
        String email,
        String senha,
        String telefone,
        String documento,
        String preferencias) {
}