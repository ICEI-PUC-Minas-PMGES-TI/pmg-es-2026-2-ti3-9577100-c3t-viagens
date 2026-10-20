package backend.backend.dto;

import backend.backend.enums.StatusSolicitacao;
import backend.backend.model.SolicitacaoReserva;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Representacao da solicitacao devolvida pela API, para nao expor a entidade.
 */
public record SolicitacaoReservaResponseDTO(
        Long id,
        Long clienteId,
        String destino,
        LocalDate dataIda,
        LocalDate dataVolta,
        Integer numPassageiros,
        String observacoes,
        StatusSolicitacao status,
        LocalDateTime criadaEm,
        Long viagemId) {

    public static SolicitacaoReservaResponseDTO de(SolicitacaoReserva solicitacao) {
        return new SolicitacaoReservaResponseDTO(
                solicitacao.getId(),
                solicitacao.getClienteId(),
                solicitacao.getDestino(),
                solicitacao.getDataIda(),
                solicitacao.getDataVolta(),
                solicitacao.getNumPassageiros(),
                solicitacao.getObservacoes(),
                solicitacao.getStatus(),
                solicitacao.getCriadaEm(),
                solicitacao.getViagemId());
    }
}
