package backend.backend.dto;

/**
 * Dados devolvidos apos autenticacao bem-sucedida.
 * clienteId e o mesmo id que o frontend guarda em sessao.js e passa
 * a SolicitacaoReserva (SolicitacaoReservaRequestDTO.clienteId).
 */
public record LoginResponseDTO(
        String token,
        Long clienteId,
        String nome) {
}