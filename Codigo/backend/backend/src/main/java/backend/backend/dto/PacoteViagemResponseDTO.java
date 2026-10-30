package backend.backend.dto;

import backend.backend.enums.ModalTransporte;
import backend.backend.model.PacoteViagem;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Pacote completo, com os dados internos (fornecedor, ativo). Uso do painel administrativo. */
public record PacoteViagemResponseDTO(
        Long id,
        String nome,
        String destino,
        String descricao,
        Integer duracaoNoites,
        ModalTransporte modalTransporte,
        String companhia,
        String fornecedorNome,
        BigDecimal valorPorPessoa,
        String itensIncluidos,
        LocalDate disponivelDe,
        LocalDate disponivelAte,
        boolean ativo,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm) {

    public static PacoteViagemResponseDTO de(PacoteViagem pacote) {
        return new PacoteViagemResponseDTO(
                pacote.getId(),
                pacote.getNome(),
                pacote.getDestino(),
                pacote.getDescricao(),
                pacote.getDuracaoNoites(),
                pacote.getModalTransporte(),
                pacote.getCompanhia(),
                pacote.getFornecedorNome(),
                pacote.getValorPorPessoa(),
                pacote.getItensIncluidos(),
                pacote.getDisponivelDe(),
                pacote.getDisponivelAte(),
                pacote.isAtivo(),
                pacote.getCriadoEm(),
                pacote.getAtualizadoEm());
    }
}