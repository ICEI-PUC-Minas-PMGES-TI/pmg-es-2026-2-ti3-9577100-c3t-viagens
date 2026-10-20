package backend.backend.service;

import backend.backend.dto.CotacaoConsultaRequestDTO;
import backend.backend.dto.TarifaDTO;
import backend.backend.exception.CotacaoIndisponivelException;
import java.util.List;

/**
 * Porta de entrada para a API de uma consolidadora (UC05).
 *
 * A integracao real esta fora do escopo da primeira versao (Documento de Visao):
 * hoje so existe CotacaoIndisponivelProvider. Quando uma consolidadora for
 * homologada, basta criar outra implementacao desta interface, sem mexer no
 * CotacaoService nem no controller.
 */
public interface CotacaoProvider {

    /**
     * Consulta as tarifas.
     *
     * @return tarifas encontradas; lista vazia quando nao ha disponibilidade
     * @throws CotacaoIndisponivelException se a API nao responder no tempo limite. Toda falha de
     *         integracao (timeout, erro de leitura da resposta etc.) deve ser traduzida para esta
     *         excecao; o CotacaoService so trata este tipo.
     */
    List<TarifaDTO> consultar(CotacaoConsultaRequestDTO consulta);
}
