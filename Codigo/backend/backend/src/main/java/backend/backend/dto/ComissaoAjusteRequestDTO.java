package backend.backend.dto;

import java.math.BigDecimal;

public record ComissaoAjusteRequestDTO(BigDecimal percentual, String justificativa, String responsavel) {
}
