package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import backend.backend.dto.CotacaoConsultaRequestDTO;
import backend.backend.dto.CotacaoConsultaResponseDTO;
import backend.backend.dto.TarifaDTO;
import backend.backend.enums.StatusConsultaCotacao;
import backend.backend.exception.CotacaoIndisponivelException;
import backend.backend.exception.ValidacaoException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios (sem Spring/banco) da consulta de cotacao (UC05).
 */
class CotacaoServiceTest {

    private CotacaoProvider provider;
    private CotacaoService service;

    @BeforeEach
    void preparar() {
        provider = mock(CotacaoProvider.class);
        service = new CotacaoService(provider);
    }

    private CotacaoConsultaRequestDTO consulta(String origem, String destino, LocalDate ida, LocalDate volta) {
        return new CotacaoConsultaRequestDTO(origem, destino, ida, volta, null);
    }

    private CotacaoConsultaRequestDTO consultaValida() {
        LocalDate ida = LocalDate.now().plusDays(30);
        return consulta("Belo Horizonte", "Salvador", ida, ida.plusDays(7));
    }

    private String campoDoErro(CotacaoConsultaRequestDTO dto) {
        return assertThrows(ValidacaoException.class, () -> service.consultar(dto)).getCampo();
    }

    @Test
    void devolveTarifasQuandoOProvedorEncontra() {
        TarifaDTO tarifa = new TarifaDTO("Azul", new BigDecimal("899.90"), "Disponível");
        when(provider.consultar(any())).thenReturn(List.of(tarifa));

        CotacaoConsultaResponseDTO resposta = service.consultar(consultaValida());

        assertEquals(StatusConsultaCotacao.OK, resposta.status());
        assertEquals(List.of(tarifa), resposta.tarifas());
    }

    @Test
    void semTarifasDevolveSemResultados() {
        when(provider.consultar(any())).thenReturn(List.of());

        CotacaoConsultaResponseDTO resposta = service.consultar(consultaValida());

        assertEquals(StatusConsultaCotacao.SEM_RESULTADOS, resposta.status());
        assertTrue(resposta.tarifas().isEmpty());
    }

    @Test
    void apiIndisponivelDevolveAvisoESugereFluxoManual() {
        when(provider.consultar(any())).thenThrow(new CotacaoIndisponivelException("fora do ar"));

        CotacaoConsultaResponseDTO resposta = service.consultar(consultaValida());

        assertEquals(StatusConsultaCotacao.INDISPONIVEL, resposta.status());
        assertEquals(CotacaoService.MSG_INDISPONIVEL, resposta.mensagem());
        assertTrue(resposta.tarifas().isEmpty());
    }

    @Test
    void provedorPadraoSempreEstaIndisponivel() {
        CotacaoService comPadrao = new CotacaoService(new CotacaoIndisponivelProvider());

        assertEquals(StatusConsultaCotacao.INDISPONIVEL, comPadrao.consultar(consultaValida()).status());
    }

    @Test
    void rejeitaOrigemOuDestinoVazios() {
        LocalDate ida = LocalDate.now().plusDays(10);

        assertEquals("origem", campoDoErro(consulta(" ", "Salvador", ida, null)));
        assertEquals("destino", campoDoErro(consulta("Belo Horizonte", null, ida, null)));
    }

    @Test
    void rejeitaOrigemIgualAoDestino() {
        LocalDate ida = LocalDate.now().plusDays(10);

        assertEquals("destino", campoDoErro(consulta("Salvador", " salvador ", ida, null)));
    }

    @Test
    void rejeitaDatasInvalidas() {
        assertEquals("dataIda", campoDoErro(consulta("Belo Horizonte", "Salvador", null, null)));
        assertEquals("dataIda",
                campoDoErro(consulta("Belo Horizonte", "Salvador", LocalDate.now().minusDays(1), null)));

        LocalDate ida = LocalDate.now().plusDays(10);
        assertEquals("dataVolta", campoDoErro(consulta("Belo Horizonte", "Salvador", ida, ida)));
    }

    @Test
    void rejeitaCorpoNulo() {
        assertThrows(ValidacaoException.class, () -> service.consultar(null));
    }
}
