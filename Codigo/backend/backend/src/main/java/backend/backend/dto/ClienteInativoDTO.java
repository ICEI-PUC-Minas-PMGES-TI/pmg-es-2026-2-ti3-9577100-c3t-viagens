package backend.backend.dto;

/**
 * Cliente sem atividade recente (sem solicitacao de reserva nos ultimos 60
 * dias, contando a partir do cadastro quando nunca solicitou nada) — uma
 * oportunidade de reativacao.
 */
public record ClienteInativoDTO(Long id, String cliente, Long diasSemAtividade, long totalSolicitacoes) {
}
