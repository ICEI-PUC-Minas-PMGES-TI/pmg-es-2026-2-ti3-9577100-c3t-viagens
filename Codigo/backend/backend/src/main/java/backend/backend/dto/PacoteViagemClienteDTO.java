package backend.backend.dto;

import backend.backend.enums.ModalTransporte;
import backend.backend.model.PacoteViagem;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Pacote como o cliente ve: sem fornecedor (dado interno) e sem controle administrativo. */
public record PacoteViagemClienteDTO(
        Long id,
        String nome,
        String destino,
        String descricao,
        Integer duracaoNoites,
        ModalTransporte modalTransporte,
        String companhia,
        BigDecimal valorPorPessoa,
        String itensIncluidos,
        LocalDate disponivelDe,
        LocalDate disponivelAte) {

    public static PacoteViagemClienteDTO de(PacoteViagem pacote) {
        return new PacoteViagemClienteDTO(
                pacote.getId(),
                pacote.getNome(),
                pacote.getDestino(),
                pacote.getDescricao(),
                pacote.getDuracaoNoites(),
                pacote.getModalTransporte(),
                pacote.getCompanhia(),
                pacote.getValorPorPessoa(),
                pacote.getItensIncluidos(),
                pacote.getDisponivelDe(),
                pacote.getDisponivelAte());
    }
}