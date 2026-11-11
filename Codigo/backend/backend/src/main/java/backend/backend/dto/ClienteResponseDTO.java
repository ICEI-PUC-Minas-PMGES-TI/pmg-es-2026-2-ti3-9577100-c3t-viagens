package backend.backend.dto;

import backend.backend.model.Cliente;
import java.time.LocalDateTime;

/**
 * Representacao do cliente devolvida pela API. Nunca inclui a senha/hash nem o CPF completo.
 */
public record ClienteResponseDTO(
        Long id,
        String nome,
        String email,
        String telefone,
        String documentoMascarado,
        String preferencias,
        LocalDateTime dataCadastro) {

    public static ClienteResponseDTO de(Cliente cliente) {
        return new ClienteResponseDTO(
                cliente.getId(),
                cliente.getNome(),
                cliente.getEmail(),
                cliente.getTelefone(),
                mascararDocumento(cliente.getDocumento()),
                cliente.getPreferencias(),
                cliente.getDataCadastro());
    }

    static String mascararDocumento(String documento) {
        if (documento == null || documento.isBlank()) {
            return null;
        }
        if (documento.length() < 3) {
            return "***.***.***-**";
        }
        return "***.***.***-" + documento.substring(documento.length() - 2);
    }
}