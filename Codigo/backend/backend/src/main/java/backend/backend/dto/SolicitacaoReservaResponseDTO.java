package backend.backend.dto;

import backend.backend.enums.StatusSolicitacao;
import backend.backend.model.SolicitacaoReserva;
import java.time.LocalDate;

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
        StatusSolicitacao status) {

    public static SolicitacaoReservaResponseDTO de(SolicitacaoReserva solicitacao) {
        return new SolicitacaoReservaResponseDTO(
                solicitacao.getId(),
                solicitacao.getClienteId(),
                solicitacao.getDestino(),
                solicitacao.getDataIda(),
                solicitacao.getDataVolta(),
                solicitacao.getNumPassageiros(),
                solicitacao.getObservacoes(),
                solicitacao.getStatus());
    }
}
