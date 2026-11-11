package backend.backend.dto;

import backend.backend.model.Fornecedor;

public record FornecedorResumoDTO(Long id, String nome, String cnpj) {

    public static FornecedorResumoDTO de(Fornecedor fornecedor) {
        return new FornecedorResumoDTO(fornecedor.getId(), fornecedor.getNome(), fornecedor.getCnpj());
    }
}
