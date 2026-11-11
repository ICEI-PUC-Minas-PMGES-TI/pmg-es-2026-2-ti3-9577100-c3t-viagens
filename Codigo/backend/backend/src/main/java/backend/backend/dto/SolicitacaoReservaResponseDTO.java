package backend.backend.dto;

import backend.backend.enums.StatusSolicitacao;
import backend.backend.model.SolicitacaoReserva;
import java.math.BigDecimal;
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
        Long viagemId,
        Long pacoteId,
        String pacoteNome,
        BigDecimal valorEstimado) {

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
                solicitacao.getViagemId(),
                solicitacao.getPacoteId(),
                solicitacao.getPacoteNome(),
                valorEstimado(solicitacao));
    }

    /** Preco por pessoa do pacote vezes os passageiros; nulo quando a solicitacao nao veio de um pacote. */
    private static BigDecimal valorEstimado(SolicitacaoReserva solicitacao) {
        if (solicitacao.getPacoteValorPessoa() == null || solicitacao.getNumPassageiros() == null) {
            return null;
        }
        return solicitacao.getPacoteValorPessoa().multiply(BigDecimal.valueOf(solicitacao.getNumPassageiros()));
    }
}