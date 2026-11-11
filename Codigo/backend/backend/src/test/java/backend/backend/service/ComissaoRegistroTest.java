package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.enums.TipoHistoricoComissao;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Comissao;
import backend.backend.model.ComissaoHistorico;
import backend.backend.repository.ComissaoHistoricoRepository;
import backend.backend.repository.ComissaoRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

class ComissaoRegistroTest {

    private static final Long VIAGEM_ID = 7L;
    private static final LocalDateTime AGORA = LocalDateTime.of(2026, 11, 11, 15, 0);

    private ComissaoRepository comissaoRepository;
    private ComissaoHistoricoRepository historicoRepository;
    private ComissaoRegistro registro;

    @BeforeEach
    void preparar() {
        comissaoRepository = mock(ComissaoRepository.class);
        historicoRepository = mock(ComissaoHistoricoRepository.class);
        when(comissaoRepository.saveAndFlush(any(Comissao.class))).thenAnswer(inv -> {
            Comissao comissao = inv.getArgument(0);
            if (comissao.getId() == null) {
                comissao.setId(50L);
            }
            return comissao;
        });
        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.empty());
        Clock relogio = Clock.fixed(Instant.parse("2026-11-11T15:00:00Z"), ZoneOffset.UTC);
        registro = new ComissaoRegistro(comissaoRepository, historicoRepository, relogio);
    }

    private CalculoComissao calculoSemAjuste() {
        return new CalculoComissao(VIAGEM_ID, 3L, new BigDecimal("5990.00"), new BigDecimal("12.50"),
                null, null, new BigDecimal("12.50"), new BigDecimal("748.75"));
    }

    private CalculoComissao calculoComAjuste() {
        return new CalculoComissao(VIAGEM_ID, 3L, new BigDecimal("5990.00"), new BigDecimal("12.50"),
                new BigDecimal("15.00"), "Promoção de fim de ano", new BigDecimal("15.00"), new BigDecimal("898.50"));
    }

    private Comissao existente() {
        Comissao comissao = new Comissao();
        comissao.setId(50L);
        comissao.setViagemId(VIAGEM_ID);
        comissao.setFornecedorId(3L);
        comissao.setBaseCalculo(new BigDecimal("5000.00"));
        comissao.setPercentualRegra(new BigDecimal("10.00"));
        comissao.setPercentualAplicado(new BigDecimal("15.00"));
        comissao.setPercentualAjuste(new BigDecimal("15.00"));
        comissao.setJustificativa("Promoção antiga");
        comissao.setValor(new BigDecimal("750.00"));
        comissao.setCalculadaEm(LocalDateTime.of(2026, 11, 1, 8, 0));
        comissao.setAtualizadaEm(LocalDateTime.of(2026, 11, 1, 8, 0));
        return comissao;
    }

    private ComissaoHistorico historicoGravado() {
        ArgumentCaptor<ComissaoHistorico> captor = ArgumentCaptor.forClass(ComissaoHistorico.class);
        verify(historicoRepository).save(captor.capture());
        return captor.getValue();
    }

    @Test
    void primeiroCalculoCriaComissaoEHistoricoDoTipoCalculo() {
        Comissao salva = registro.registrarCalculo(calculoSemAjuste(), "Sistema");

        assertEquals(VIAGEM_ID, salva.getViagemId());
        assertEquals(3L, salva.getFornecedorId());
        assertEquals(new BigDecimal("748.75"), salva.getValor());
        assertEquals(AGORA, salva.getCalculadaEm());
        assertEquals(AGORA, salva.getAtualizadaEm());
        assertNull(salva.getPercentualAjuste());

        ComissaoHistorico historico = historicoGravado();
        assertEquals(TipoHistoricoComissao.CALCULO, historico.getTipo());
        assertEquals(50L, historico.getComissaoId());
        assertEquals("Sistema", historico.getResponsavel());
        assertEquals(new BigDecimal("12.50"), historico.getPercentualRegra());
        assertEquals(new BigDecimal("748.75"), historico.getValor());
        assertEquals(AGORA, historico.getRegistradoEm());
    }

    @Test
    void recalculoAtualizaALinhaExistenteEncerraOAjusteERegistraHistorico() {
        Comissao antiga = existente();
        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.of(antiga));

        Comissao salva = registro.registrarCalculo(calculoSemAjuste(), "Ana");

        assertSame(antiga, salva);
        assertEquals(LocalDateTime.of(2026, 11, 1, 8, 0), salva.getCalculadaEm());
        assertEquals(AGORA, salva.getAtualizadaEm());
        assertNull(salva.getPercentualAjuste());
        assertNull(salva.getJustificativa());
        assertEquals(new BigDecimal("12.50"), salva.getPercentualAplicado());
        assertEquals(new BigDecimal("748.75"), salva.getValor());

        ComissaoHistorico historico = historicoGravado();
        assertEquals(TipoHistoricoComissao.RECALCULO, historico.getTipo());
        assertEquals("Ana", historico.getResponsavel());
        assertNull(historico.getPercentualAjuste());
    }

    @Test
    void ajusteGuardaRegraOriginalAjusteJustificativaEResponsavel() {
        Comissao antiga = existente();
        antiga.setPercentualAjuste(null);
        antiga.setJustificativa(null);
        antiga.setPercentualAplicado(new BigDecimal("10.00"));
        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.of(antiga));

        Comissao salva = registro.registrarAjuste(calculoComAjuste(), "Ana");

        assertEquals(new BigDecimal("12.50"), salva.getPercentualRegra());
        assertEquals(new BigDecimal("15.00"), salva.getPercentualAjuste());
        assertEquals(new BigDecimal("15.00"), salva.getPercentualAplicado());
        assertEquals("Promoção de fim de ano", salva.getJustificativa());
        assertEquals(new BigDecimal("898.50"), salva.getValor());

        ComissaoHistorico historico = historicoGravado();
        assertEquals(TipoHistoricoComissao.AJUSTE, historico.getTipo());
        assertEquals(new BigDecimal("12.50"), historico.getPercentualRegra());
        assertEquals(new BigDecimal("15.00"), historico.getPercentualAjuste());
        assertEquals("Promoção de fim de ano", historico.getJustificativa());
        assertEquals("Ana", historico.getResponsavel());
    }

    @Test
    void ajusteSemComissaoExistenteEhRecusadoSemGravar() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> registro.registrarAjuste(calculoComAjuste(), "Ana"));

        assertEquals("comissao", erro.getCampo());
        verify(comissaoRepository, never()).saveAndFlush(any(Comissao.class));
        verify(historicoRepository, never()).save(any(ComissaoHistorico.class));
    }

    @Test
    void conflitoDeUnicidadeNaoGravaHistorico() {
        when(comissaoRepository.saveAndFlush(any(Comissao.class)))
                .thenThrow(new DataIntegrityViolationException("viagem_id duplicado"));

        assertThrows(DataIntegrityViolationException.class,
                () -> registro.registrarCalculo(calculoSemAjuste(), "Sistema"));

        verify(historicoRepository, never()).save(any(ComissaoHistorico.class));
    }
}
