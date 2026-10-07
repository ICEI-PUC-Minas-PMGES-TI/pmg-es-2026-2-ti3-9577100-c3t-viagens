package backend.backend.service;

import backend.backend.dto.CotacaoConsultaRequestDTO;
import backend.backend.dto.CotacaoConsultaResponseDTO;
import backend.backend.dto.TarifaDTO;
import backend.backend.enums.StatusConsultaCotacao;
import backend.backend.exception.CotacaoIndisponivelException;
import backend.backend.exception.ValidacaoException;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio da consulta de cotacao via API (UC05).
 *
 * "API indisponivel" e "nenhuma tarifa encontrada" sao fluxos alternativos do
 * caso de uso, entao voltam como resposta normal (status + mensagem), nao como erro.
 */
@Service
public class CotacaoService {

    private static final int TAMANHO_MAX_LOCAL = 120;
    private static final int TAMANHO_MAX_FILTROS = 300;

    static final String MSG_INDISPONIVEL =
            "A consulta automática de tarifas está indisponível no momento. "
                    + "Siga pelo fluxo manual de triagem/cotação.";
    static final String MSG_SEM_RESULTADOS =
            "Não há tarifas disponíveis para os filtros informados. Ajuste os filtros e consulte novamente.";

    private final CotacaoProvider cotacaoProvider;

    public CotacaoService(CotacaoProvider cotacaoProvider) {
        this.cotacaoProvider = cotacaoProvider;
    }

    public CotacaoConsultaResponseDTO consultar(CotacaoConsultaRequestDTO dto) {
        validar(dto);

        List<TarifaDTO> tarifas;
        try {
            tarifas = cotacaoProvider.consultar(dto);
        } catch (CotacaoIndisponivelException e) {
            return new CotacaoConsultaResponseDTO(StatusConsultaCotacao.INDISPONIVEL, MSG_INDISPONIVEL, List.of());
        }

        if (tarifas == null || tarifas.isEmpty()) {
            return new CotacaoConsultaResponseDTO(StatusConsultaCotacao.SEM_RESULTADOS, MSG_SEM_RESULTADOS, List.of());
        }

        return new CotacaoConsultaResponseDTO(StatusConsultaCotacao.OK, null, tarifas);
    }

    private void validar(CotacaoConsultaRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.origem() == null || dto.origem().isBlank()) {
            throw new ValidacaoException("origem", "Informe a origem.");
        }
        if (dto.origem().trim().length() > TAMANHO_MAX_LOCAL) {
            throw new ValidacaoException("origem",
                    "A origem deve ter no máximo " + TAMANHO_MAX_LOCAL + " caracteres.");
        }

        if (dto.destino() == null || dto.destino().isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino.");
        }
        if (dto.destino().trim().length() > TAMANHO_MAX_LOCAL) {
            throw new ValidacaoException("destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_LOCAL + " caracteres.");
        }
        if (dto.origem().trim().equalsIgnoreCase(dto.destino().trim())) {
            throw new ValidacaoException("destino", "O destino deve ser diferente da origem.");
        }

        if (dto.dataIda() == null) {
            throw new ValidacaoException("dataIda", "Informe a data de ida.");
        }
        if (dto.dataIda().isBefore(LocalDate.now())) {
            throw new ValidacaoException("dataIda", "A data de ida não pode ser anterior a hoje.");
        }

        if (dto.dataVolta() != null && !dto.dataVolta().isAfter(dto.dataIda())) {
            throw new ValidacaoException("dataVolta", "A data de volta deve ser posterior à data de ida.");
        }

        if (dto.filtros() != null && dto.filtros().trim().length() > TAMANHO_MAX_FILTROS) {
            throw new ValidacaoException("filtros",
                    "Os filtros devem ter no máximo " + TAMANHO_MAX_FILTROS + " caracteres.");
        }
    }
}
