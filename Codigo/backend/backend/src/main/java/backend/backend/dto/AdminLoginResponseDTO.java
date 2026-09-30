package backend.backend.dto;

import backend.backend.enums.TipoAdmin;

/**
 * Dados devolvidos apos o login do administrador/atendente.
 * Tem DTO proprio (em vez de LoginResponseDTO) para nao devolver o id do
 * administrador no campo "clienteId", que o frontend usa nas solicitacoes.
 */
public record AdminLoginResponseDTO(
        String token,
        Long adminId,
        String nome,
        TipoAdmin tipo) {
}
