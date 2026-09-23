package backend.backend.dto;

/** Um item de ranking (ex.: destino mais vendido) com a sua contagem no período. */
public record RankingItemDTO(String rotulo, long valor) {
}
