package backend.backend.dto;

import java.math.BigDecimal;

/** Valor monetario de vendas confirmadas no mes do cadastro da viagem. */
public record ValorMensalDashboardDTO(String rotulo, BigDecimal valor) {}
