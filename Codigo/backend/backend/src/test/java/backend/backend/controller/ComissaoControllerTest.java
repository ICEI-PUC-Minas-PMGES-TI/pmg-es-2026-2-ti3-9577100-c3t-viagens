package backend.backend.controller;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.ComissaoAjusteRequestDTO;
import backend.backend.dto.ComissaoCalculoRequestDTO;
import backend.backend.dto.ComissaoResponseDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.service.ComissaoService;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class ComissaoControllerTest {

    private final ComissaoService service = mock(ComissaoService.class);
    private final ComissaoController controller = new ComissaoController(service);

    @Test
    void calcularRepassaOResponsavelDoCorpo() {
        ComissaoResponseDTO resposta = mock(ComissaoResponseDTO.class);
        when(service.calcular(7L, "Ana")).thenReturn(resposta);

        ResponseEntity<ComissaoResponseDTO> retorno = controller.calcular(7L, new ComissaoCalculoRequestDTO("Ana"));

        assertEquals(HttpStatus.OK, retorno.getStatusCode());
        verify(service).calcular(7L, "Ana");
    }

    @Test
    void corpoNuloNoCalculoNaoDaErroInternoESegueParaAValidacaoDoServico() {
        when(service.calcular(7L, null)).thenThrow(new ValidacaoException("responsavel", "Informe o responsável."));

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> controller.calcular(7L, null));

        assertEquals("responsavel", erro.getCampo());
        verify(service).calcular(7L, null);
    }

    @Test
    void corpoNuloNoAjusteNaoDaErroInternoESegueParaAValidacaoDoServico() {
        when(service.ajustar(7L, null, null, null)).thenThrow(new ValidacaoException("responsavel", "Informe o responsável."));

        assertThrows(ValidacaoException.class, () -> controller.ajustar(7L, null));
        verify(service).ajustar(7L, null, null, null);
    }

    @Test
    void ajusteRepassaTodosOsCamposDoCorpo() {
        ComissaoResponseDTO resposta = mock(ComissaoResponseDTO.class);
        when(service.ajustar(any(Long.class), any(BigDecimal.class), any(String.class), any(String.class))).thenReturn(resposta);

        assertDoesNotThrow(() -> controller.ajustar(
                7L, new ComissaoAjusteRequestDTO(new BigDecimal("15"), "Promoção do mês", "Ana")));

        verify(service).ajustar(7L, new BigDecimal("15"), "Promoção do mês", "Ana");
    }

    @Test
    void consultarDevolveOk() {
        ComissaoResponseDTO resposta = mock(ComissaoResponseDTO.class);
        when(service.consultar(7L)).thenReturn(resposta);

        assertEquals(HttpStatus.OK, controller.consultar(7L).getStatusCode());
    }
}
