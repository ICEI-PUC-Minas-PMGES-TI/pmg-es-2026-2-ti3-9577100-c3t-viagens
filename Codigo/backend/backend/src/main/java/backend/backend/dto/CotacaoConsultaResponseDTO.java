package backend.backend.dto;

import backend.backend.enums.StatusConsultaCotacao;
import java.util.List;

/**
 * Resultado de uma consulta de cotacao. Em INDISPONIVEL e SEM_RESULTADOS a lista
 * de tarifas vem vazia e "mensagem" explica o que o Atendente deve fazer.
 */
public record CotacaoConsultaResponseDTO(
        StatusConsultaCotacao status,
        String mensagem,
        List<TarifaDTO> tarifas) {
}
