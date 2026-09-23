package backend.backend.dto;

import java.time.LocalDate;

/**
 * Campos enviados pelo formulario de solicitacao de reserva.
 * O clienteId e opcional enquanto o modulo de login nao esta disponivel:
 * quando o cliente esta autenticado, o frontend envia o id retornado no login.
 */
public record SolicitacaoReservaRequestDTO(
        Long clienteId,
        String destino,
        LocalDate dataIda,
        LocalDate dataVolta,
        Integer numPassageiros,
        String observacoes) {
}
