package backend.backend.dto;

/** Um ponto de uma serie temporal mensal (ex.: reservas por mes, novos clientes por mes). */
public record PontoSerieDTO(String rotulo, long valor) {
}
