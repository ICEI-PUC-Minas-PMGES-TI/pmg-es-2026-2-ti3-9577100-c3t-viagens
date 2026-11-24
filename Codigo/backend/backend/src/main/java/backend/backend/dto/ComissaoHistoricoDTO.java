package backend.backend.dto;

import backend.backend.enums.TipoHistoricoComissao;
import backend.backend.model.ComissaoHistorico;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ComissaoHistoricoDTO(
        Long id,
        TipoHistoricoComissao tipo,
        LocalDateTime registradoEm,
        BigDecimal baseCalculo,
        BigDecimal percentualRegra,
        BigDecimal percentualAjuste,
        BigDecimal percentualAplicado,
        BigDecimal valor,
        String justificativa,
        String responsavel) {

    public static ComissaoHistoricoDTO de(ComissaoHistorico historico) {
        return new ComissaoHistoricoDTO(
                historico.getId(),
                historico.getTipo(),
                historico.getRegistradoEm(),
                historico.getBaseCalculo(),
                historico.getPercentualRegra(),
                historico.getPercentualAjuste(),
                historico.getPercentualAplicado(),
                historico.getValor(),
                historico.getJustificativa(),
                historico.getResponsavel());
    }
}
