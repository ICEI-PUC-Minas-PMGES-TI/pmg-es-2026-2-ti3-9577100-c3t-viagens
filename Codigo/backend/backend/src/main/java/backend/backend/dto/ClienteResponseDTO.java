package backend.backend.dto;

import backend.backend.model.Cliente;
import java.time.LocalDateTime;

/**
 * Representacao do cliente devolvida pela API. Nunca inclui a senha/hash.
 */
public record ClienteResponseDTO(
        Long id,
        String nome,
        String email,
        String telefone,
        String documento,
        String preferencias,
        LocalDateTime dataCadastro) {

    public static ClienteResponseDTO de(Cliente cliente) {
        return new ClienteResponseDTO(
                cliente.getId(),
                cliente.getNome(),
                cliente.getEmail(),
                cliente.getTelefone(),
                cliente.getDocumento(),
                cliente.getPreferencias(),
                cliente.getDataCadastro());
    }
}