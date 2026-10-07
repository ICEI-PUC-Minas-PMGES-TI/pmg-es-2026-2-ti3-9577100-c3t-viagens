package backend.backend.service;

import backend.backend.dto.CotacaoConsultaRequestDTO;
import backend.backend.dto.TarifaDTO;
import backend.backend.exception.CotacaoIndisponivelException;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Provedor padrao enquanto nenhuma consolidadora tem API homologada: sempre
 * responde "indisponivel", o que leva o Atendente ao fluxo manual de cotacao.
 *
 * Ao adicionar um provedor real, marque-o com @Primary (ou remova este
 * componente), senao o Spring encontrara duas implementacoes de CotacaoProvider.
 */
@Component
public class CotacaoIndisponivelProvider implements CotacaoProvider {

    @Override
    public List<TarifaDTO> consultar(CotacaoConsultaRequestDTO consulta) {
        throw new CotacaoIndisponivelException("Nenhuma consolidadora com API homologada.");
    }
}
