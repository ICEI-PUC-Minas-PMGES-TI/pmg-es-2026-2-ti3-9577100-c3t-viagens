package backend.backend.dto;

import backend.backend.enums.ModalidadePagamento;
import backend.backend.enums.TipoFornecedor;
import java.math.BigDecimal;
import java.util.Set;

public record FornecedorRequestDTO(
        String nome,
        String cnpj,
        TipoFornecedor tipo,
        BigDecimal percentualComissao,
        String emailSuporte,
        String telefoneSuporte,
        Set<ModalidadePagamento> modalidadesPagamento,
        Boolean ativo) {
}
