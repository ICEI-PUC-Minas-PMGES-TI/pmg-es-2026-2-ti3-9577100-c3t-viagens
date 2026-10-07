package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import backend.backend.dto.ReceitaResumoDTO;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Viagem;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Testes unitarios (sem Spring/banco) das receitas mensais e anuais (UC08).
 */
class ReceitaServiceTest {

    private ViagemRepository repository;
    private ReceitaService service;

    @BeforeEach
    void preparar() {
        repository = mock(ViagemRepository.class);
        service = new ReceitaService(repository);
    }

    private Viagem viagem(LocalDateTime criadaEm, String valor) {
        Viagem viagem = new Viagem();
        viagem.setCriadaEm(criadaEm);
        viagem.setValor(valor == null ? null : new BigDecimal(valor));
        return viagem;
    }

    private void viagens(Viagem... viagens) {
        when(repository.findAll()).thenReturn(List.of(viagens));
    }

    @Test
    void semViagensDevolveDozeMesesZeradosComDuasCasas() {
        viagens();

        ReceitaResumoDTO resumo = service.resumo(2026);

        assertEquals(12, resumo.meses().size());
        assertEquals(new BigDecimal("0.00"), resumo.totalAno());
        assertEquals(new BigDecimal("0.00"), resumo.totalAnoAnterior());
        assertTrue(resumo.meses().stream().allMatch(m -> m.valor().equals(new BigDecimal("0.00"))));
        assertEquals("Jan", resumo.meses().get(0).rotulo());
        assertEquals("Dez", resumo.meses().get(11).rotulo());
        assertEquals(12, resumo.meses().get(11).mes());
    }

    @Test
    void somaEmBigDecimalSemErroDeDouble() {
        viagens(
                viagem(LocalDateTime.of(2026, 3, 10, 9, 0), "0.10"),
                viagem(LocalDateTime.of(2026, 3, 25, 9, 0), "0.20"));

        ReceitaResumoDTO resumo = service.resumo(2026);

        assertEquals(new BigDecimal("0.30"), resumo.meses().get(2).valor());
        assertEquals(new BigDecimal("0.30"), resumo.totalAno());
    }

    @Test
    void agrupaPorMesESomaOTotalDoAno() {
        viagens(
                viagem(LocalDateTime.of(2026, 1, 5, 9, 0), "1000.00"),
                viagem(LocalDateTime.of(2026, 1, 20, 9, 0), "500.50"),
                viagem(LocalDateTime.of(2026, 12, 1, 9, 0), "2000"));

        ReceitaResumoDTO resumo = service.resumo(2026);

        assertEquals(new BigDecimal("1500.50"), resumo.meses().get(0).valor());
        assertEquals(new BigDecimal("2000.00"), resumo.meses().get(11).valor());
        assertEquals(new BigDecimal("3500.50"), resumo.totalAno());
    }

    @Test
    void viradaDeAnoVaiParaOAnoCerto() {
        viagens(
                viagem(LocalDateTime.of(2026, 12, 31, 23, 59, 59), "100.00"),
                viagem(LocalDateTime.of(2027, 1, 1, 0, 0, 0), "50.00"));

        ReceitaResumoDTO de2026 = service.resumo(2026);
        ReceitaResumoDTO de2027 = service.resumo(2027);

        assertEquals(new BigDecimal("100.00"), de2026.totalAno());
        assertEquals(new BigDecimal("50.00"), de2027.totalAno());
        // O que foi de 2026 aparece como "ano anterior" em 2027.
        assertEquals(new BigDecimal("100.00"), de2027.totalAnoAnterior());
    }

    @Test
    void anoAnteriorNaoEntraNoTotalDoAno() {
        viagens(
                viagem(LocalDateTime.of(2025, 6, 1, 9, 0), "700.00"),
                viagem(LocalDateTime.of(2026, 6, 1, 9, 0), "300.00"));

        ReceitaResumoDTO resumo = service.resumo(2026);

        assertEquals(new BigDecimal("300.00"), resumo.totalAno());
        assertEquals(new BigDecimal("700.00"), resumo.totalAnoAnterior());
    }

    @Test
    void ignoraViagemSemDataOuSemValor() {
        viagens(
                viagem(null, "100.00"),
                viagem(LocalDateTime.of(2026, 2, 1, 9, 0), null),
                viagem(LocalDateTime.of(2026, 2, 2, 9, 0), "10.00"));

        assertEquals(new BigDecimal("10.00"), service.resumo(2026).totalAno());
    }

    @Test
    void viagemCanceladaNaoContaComoReceita() {
        Viagem cancelada = viagem(LocalDateTime.of(2026, 4, 1, 9, 0), "999.00");
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagens(cancelada, viagem(LocalDateTime.of(2026, 4, 2, 9, 0), "100.00"));

        assertEquals(new BigDecimal("100.00"), service.resumo(2026).totalAno());
    }

    @Test
    void anoNuloUsaOAnoAtual() {
        viagens();

        assertEquals(LocalDate.now().getYear(), service.resumo(null).ano());
    }

    @Test
    void aceitaOsLimitesDaFaixa() {
        viagens();

        assertEquals(2000, service.resumo(2000).ano());
        assertEquals(2100, service.resumo(2100).ano());
    }

    @Test
    void rejeitaAnoForaDaFaixa() {
        assertEquals("ano", assertThrows(ValidacaoException.class, () -> service.resumo(1999)).getCampo());
        assertEquals("ano", assertThrows(ValidacaoException.class, () -> service.resumo(2101)).getCampo());
    }
}
