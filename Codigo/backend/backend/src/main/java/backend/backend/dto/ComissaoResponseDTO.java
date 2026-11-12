package backend.backend.dto;

import backend.backend.enums.StatusComissao;
import backend.backend.model.Comissao;
import backend.backend.model.Fornecedor;
import backend.backend.model.Viagem;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record ComissaoResponseDTO(
        Long viagemId,
        String viagemDestino,
        BigDecimal valorViagem,
        Long clienteId,
        StatusComissao status,
        String motivo,
        String campo,
        boolean viagemCancelada,
        boolean desatualizada,
        Long fornecedorId,
        String fornecedorNome,
        BigDecimal baseCalculo,
        BigDecimal percentualRegra,
        BigDecimal percentualAplicado,
        BigDecimal valor,
        BigDecimal percentualAjuste,
        String justificativa,
        LocalDateTime calculadaEm,
        LocalDateTime atualizadaEm,
        List<ComissaoHistoricoDTO> historico) {

    public static ComissaoResponseDTO calculada(
            Viagem viagem,
            Fornecedor fornecedor,
            Comissao comissao,
            boolean viagemCancelada,
            boolean desatualizada,
            List<ComissaoHistoricoDTO> historico) {
        return new ComissaoResponseDTO(
                viagem.getId(),
                viagem.getDestino(),
                viagem.getValor(),
                viagem.getClienteId(),
                StatusComissao.CALCULADA,
                null,
                null,
                viagemCancelada,
                desatualizada,
                comissao.getFornecedorId(),
                nomeDoFornecedor(viagem, fornecedor),
                comissao.getBaseCalculo(),
                comissao.getPercentualRegra(),
                comissao.getPercentualAplicado(),
                comissao.getValor(),
                comissao.getPercentualAjuste(),
                comissao.getJustificativa(),
                comissao.getCalculadaEm(),
                comissao.getAtualizadaEm(),
                historico);
    }

    public static ComissaoResponseDTO pendente(
            Viagem viagem,
            Fornecedor fornecedor,
            boolean viagemCancelada,
            String motivo,
            String campo) {
        return new ComissaoResponseDTO(
                viagem.getId(),
                viagem.getDestino(),
                viagem.getValor(),
                viagem.getClienteId(),
                StatusComissao.PENDENTE,
                motivo,
                campo,
                viagemCancelada,
                false,
                viagem.getFornecedorId(),
                nomeDoFornecedor(viagem, fornecedor),
                null,
                fornecedor == null ? null : fornecedor.getPercentualComissao(),
                null,
                null,
                null,
                null,
                null,
                null,
                List.of());
    }

    private static String nomeDoFornecedor(Viagem viagem, Fornecedor fornecedor) {
        return fornecedor != null ? fornecedor.getNome() : viagem.getFornecedorNome();
    }
}
