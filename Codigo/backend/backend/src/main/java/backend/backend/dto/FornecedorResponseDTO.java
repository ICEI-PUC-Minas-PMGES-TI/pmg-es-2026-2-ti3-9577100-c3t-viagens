package backend.backend.dto;

import backend.backend.enums.ModalidadePagamento;
import backend.backend.enums.TipoFornecedor;
import backend.backend.model.Fornecedor;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Set;
import java.util.TreeSet;

public record FornecedorResponseDTO(
        Long id,
        String nome,
        String cnpj,
        TipoFornecedor tipo,
        BigDecimal percentualComissao,
        String emailSuporte,
        String telefoneSuporte,
        Set<ModalidadePagamento> modalidadesPagamento,
        boolean ativo,
        LocalDateTime criadoEm,
        LocalDateTime atualizadoEm) {

    public static FornecedorResponseDTO de(Fornecedor fornecedor) {
        return new FornecedorResponseDTO(
                fornecedor.getId(),
                fornecedor.getNome(),
                fornecedor.getCnpj(),
                fornecedor.getTipo(),
                fornecedor.getPercentualComissao(),
                fornecedor.getEmailSuporte(),
                fornecedor.getTelefoneSuporte(),
                new TreeSet<>(fornecedor.getModalidadesPagamento()),
                fornecedor.isAtivo(),
                fornecedor.getCriadoEm(),
                fornecedor.getAtualizadoEm());
    }
}
