package backend.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record ComparativoTrimestreDashboardDTO(String rotulo, List<BigDecimal> values) {}
