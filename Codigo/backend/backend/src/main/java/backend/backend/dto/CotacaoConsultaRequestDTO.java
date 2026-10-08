package backend.backend.dto;

import java.time.LocalDate;

/**
 * Dados informados pelo Atendente para consultar tarifas (UC05).
 * "filtros" e texto livre com os filtros de interesse do cliente
 * (ex.: "sem escala, bagagem incluida") e e repassado ao provedor.
 */
public record CotacaoConsultaRequestDTO(
        String origem,
        String destino,
        LocalDate dataIda,
        LocalDate dataVolta,
        String filtros) {
}
