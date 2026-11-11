package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import backend.backend.dto.ComissaoResponseDTO;
import backend.backend.enums.StatusComissao;
import backend.backend.enums.StatusViagem;
import backend.backend.enums.TipoHistoricoComissao;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Comissao;
import backend.backend.model.ComissaoHistorico;
import backend.backend.model.Fornecedor;
import backend.backend.model.Viagem;
import backend.backend.repository.ComissaoHistoricoRepository;
import backend.backend.repository.ComissaoRepository;
import backend.backend.repository.FornecedorRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

class ComissaoServiceTest {

    private static final Long VIAGEM_ID = 7L;
    private static final Long FORNECEDOR_ID = 3L;

    private ViagemRepository viagemRepository;
    private FornecedorRepository fornecedorRepository;
    private ComissaoRepository comissaoRepository;
    private ComissaoHistoricoRepository historicoRepository;
    private ComissaoRegistro registro;
    private ComissaoService service;

    @BeforeEach
    void preparar() {
        viagemRepository = mock(ViagemRepository.class);
        fornecedorRepository = mock(FornecedorRepository.class);
        comissaoRepository = mock(ComissaoRepository.class);
        historicoRepository = mock(ComissaoHistoricoRepository.class);
        registro = mock(ComissaoRegistro.class);
        service = new ComissaoService(
                viagemRepository, fornecedorRepository, comissaoRepository, historicoRepository, registro);

        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.empty());
        when(historicoRepository.findByComissaoIdOrderByRegistradoEmDescIdDesc(any())).thenReturn(List.of());
        viagemExiste(viagem("5990.00", FORNECEDOR_ID));
        fornecedorExiste(fornecedor("12.50"));
    }

    private Viagem viagem(String valor, Long fornecedorId) {
        Viagem viagem = new Viagem();
        viagem.setId(VIAGEM_ID);
        viagem.setClienteId(1L);
        viagem.setDestino("Lisboa");
        viagem.setValor(valor == null ? null : new BigDecimal(valor));
        viagem.setFornecedorId(fornecedorId);
        viagem.setFornecedorNome("Consolidadora Alfa");
        viagem.setStatus(StatusViagem.CONFIRMADA);
        return viagem;
    }

    private Fornecedor fornecedor(String percentual) {
        Fornecedor fornecedor = new Fornecedor();
        fornecedor.setId(FORNECEDOR_ID);
        fornecedor.setNome("Consolidadora Alfa");
        fornecedor.setPercentualComissao(percentual == null ? null : new BigDecimal(percentual));
        return fornecedor;
    }

    private Comissao comissaoSalva(String base, String regra, String aplicado, String ajuste) {
        Comissao comissao = new Comissao();
        comissao.setId(50L);
        comissao.setViagemId(VIAGEM_ID);
        comissao.setFornecedorId(FORNECEDOR_ID);
        comissao.setBaseCalculo(new BigDecimal(base));
        comissao.setPercentualRegra(new BigDecimal(regra));
        comissao.setPercentualAplicado(new BigDecimal(aplicado));
        comissao.setPercentualAjuste(ajuste == null ? null : new BigDecimal(ajuste));
        comissao.setValor(new BigDecimal("748.75"));
        comissao.setCalculadaEm(LocalDateTime.of(2026, 11, 10, 9, 0));
        comissao.setAtualizadaEm(LocalDateTime.of(2026, 11, 10, 9, 0));
        return comissao;
    }

    private void viagemExiste(Viagem viagem) {
        when(viagemRepository.findById(VIAGEM_ID)).thenReturn(Optional.of(viagem));
    }

    private void fornecedorExiste(Fornecedor fornecedor) {
        when(fornecedorRepository.findById(FORNECEDOR_ID)).thenReturn(Optional.of(fornecedor));
    }

    private CalculoComissao calcularEObter(String valorViagem, String percentual) {
        viagemExiste(viagem(valorViagem, FORNECEDOR_ID));
        fornecedorExiste(fornecedor(percentual));
        service.calcular(VIAGEM_ID, "Ana");
        ArgumentCaptor<CalculoComissao> captor = ArgumentCaptor.forClass(CalculoComissao.class);
        verify(registro).registrarCalculo(captor.capture(), anyString());
        return captor.getValue();
    }

    @Test
    void calculaComissaoComBaseEPercentualDoFornecedor() {
        CalculoComissao calculo = calcularEObter("5990.00", "12.50");

        assertEquals(new BigDecimal("5990.00"), calculo.baseCalculo());
        assertEquals(new BigDecimal("12.50"), calculo.percentualRegra());
        assertEquals(new BigDecimal("12.50"), calculo.percentualAplicado());
        assertEquals(new BigDecimal("748.75"), calculo.valor());
        assertNull(calculo.percentualAjuste());
        assertNull(calculo.justificativa());
        assertEquals(FORNECEDOR_ID, calculo.fornecedorId());
        assertEquals(VIAGEM_ID, calculo.viagemId());
    }

    @Test
    void arredondaMeioCentavoParaCima() {
        assertEquals(new BigDecimal("0.01"), calcularEObter("0.01", "50.00").valor());
    }

    @Test
    void arredondaFracaoMenorQueMeioCentavoParaBaixo() {
        assertEquals(new BigDecimal("0.00"), calcularEObter("0.01", "10.00").valor());
    }

    @Test
    void calculaPercentualComDuasCasasDecimais() {
        assertEquals(new BigDecimal("33.33"), calcularEObter("100.00", "33.33").valor());
    }

    @Test
    void cemPorCentoDevolveABaseNoLimiteDaColuna() {
        assertEquals(new BigDecimal("9999999999.99"), calcularEObter("9999999999.99", "100.00").valor());
    }

    @Test
    void zeroPorCentoEhRegraValidaEGeraComissaoZerada() {
        CalculoComissao calculo = calcularEObter("5990.00", "0.00");

        assertEquals(new BigDecimal("0.00"), calculo.valor());
        assertEquals(new BigDecimal("0.00"), calculo.percentualAplicado());
    }

    @Test
    void usaEscalaDoisNaBaseEmRegraComMenosCasas() {
        CalculoComissao calculo = calcularEObter("100", "10");

        assertEquals(new BigDecimal("100.00"), calculo.baseCalculo());
        assertEquals(new BigDecimal("10.00"), calculo.percentualRegra());
        assertEquals(new BigDecimal("10.00"), calculo.valor());
    }

    @Test
    void naoCalculaViagemSemFornecedorVinculado() {
        viagemExiste(viagem("5990.00", null));

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "Ana"));

        assertEquals("fornecedorId", erro.getCampo());
        verifyNoInteractions(registro);
    }

    @Test
    void naoCalculaQuandoFornecedorVinculadoNaoExiste() {
        when(fornecedorRepository.findById(FORNECEDOR_ID)).thenReturn(Optional.empty());

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "Ana"));

        assertEquals("fornecedorId", erro.getCampo());
        verifyNoInteractions(registro);
    }

    @Test
    void naoCalculaViagemSemValorValido() {
        for (String valor : new String[] {null, "0.00", "-1.00"}) {
            viagemExiste(viagem(valor, FORNECEDOR_ID));

            ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "Ana"));

            assertEquals("valor", erro.getCampo());
        }
        verifyNoInteractions(registro);
    }

    @Test
    void naoCalculaQuandoOPercentualDoFornecedorEhInvalido() {
        for (String percentual : new String[] {null, "-0.01", "100.01"}) {
            fornecedorExiste(fornecedor(percentual));

            ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "Ana"));

            assertEquals("percentualComissao", erro.getCampo());
        }
        verifyNoInteractions(registro);
    }

    @Test
    void viagemInexistenteResponde404() {
        when(viagemRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.consultar(99L));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.calcular(99L, "Ana"));
        assertThrows(RecursoNaoEncontradoException.class,
                () -> service.ajustar(99L, new BigDecimal("10"), "Promoção do mês", "Ana"));
    }

    @Test
    void viagemCanceladaBloqueiaCalculoRecalculoEAjuste() {
        Viagem cancelada = viagem("5990.00", FORNECEDOR_ID);
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagemExiste(cancelada);

        assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "Ana"));
        assertThrows(ValidacaoException.class, () -> service.ajustar(VIAGEM_ID, new BigDecimal("10"), "Promoção do mês", "Ana"));
        verifyNoInteractions(registro);
    }

    @Test
    void consultaDeViagemCanceladaSemComissaoDevolvePendenteEMarcaCancelada() {
        Viagem cancelada = viagem("5990.00", FORNECEDOR_ID);
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagemExiste(cancelada);

        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertEquals(StatusComissao.PENDENTE, resposta.status());
        assertTrue(resposta.viagemCancelada());
        assertEquals("Viagem cancelada não tem comissão.", resposta.motivo());
    }

    @Test
    void consultaDeViagemCanceladaComComissaoMantemOsValoresEMarcaCancelada() {
        Viagem cancelada = viagem("5990.00", FORNECEDOR_ID);
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagemExiste(cancelada);
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertEquals(StatusComissao.CALCULADA, resposta.status());
        assertTrue(resposta.viagemCancelada());
        assertEquals(new BigDecimal("748.75"), resposta.valor());
    }

    @Test
    void consultaSemFornecedorDevolvePendenteExplicavelSemGravar() {
        viagemExiste(viagem("5990.00", null));

        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertEquals(StatusComissao.PENDENTE, resposta.status());
        assertEquals("fornecedorId", resposta.campo());
        assertNull(resposta.valor());
        assertTrue(resposta.historico().isEmpty());
        verifyNoInteractions(registro);
    }

    @Test
    void consultaDeViagemCalculavelSemComissaoExplicaQueFaltaCalcular() {
        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertEquals(StatusComissao.PENDENTE, resposta.status());
        assertNull(resposta.campo());
        assertEquals(new BigDecimal("12.50"), resposta.percentualRegra());
        assertFalse(resposta.viagemCancelada());
    }

    @Test
    void consultaDevolveComissaoHistoricoEFornecedor() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));
        ComissaoHistorico primeiro = new ComissaoHistorico();
        primeiro.setId(1L);
        primeiro.setTipo(TipoHistoricoComissao.CALCULO);
        primeiro.setResponsavel("Sistema");
        when(historicoRepository.findByComissaoIdOrderByRegistradoEmDescIdDesc(50L)).thenReturn(List.of(primeiro));

        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertEquals(StatusComissao.CALCULADA, resposta.status());
        assertEquals("Consolidadora Alfa", resposta.fornecedorNome());
        assertEquals(new BigDecimal("748.75"), resposta.valor());
        assertEquals(1, resposta.historico().size());
        assertEquals("Sistema", resposta.historico().get(0).responsavel());
        assertFalse(resposta.desatualizada());
    }

    @Test
    void marcaDesatualizadaQuandoOValorDaViagemMudou() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5000.00", "12.50", "12.50", null)));

        assertTrue(service.consultar(VIAGEM_ID).desatualizada());
    }

    @Test
    void marcaDesatualizadaQuandoOPercentualDoFornecedorMudou() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "10.00", "10.00", null)));

        assertTrue(service.consultar(VIAGEM_ID).desatualizada());
    }

    @Test
    void marcaDesatualizadaQuandoOFornecedorDaViagemMudou() {
        Comissao antiga = comissaoSalva("5990.00", "12.50", "12.50", null);
        antiga.setFornecedorId(99L);
        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.of(antiga));

        assertTrue(service.consultar(VIAGEM_ID).desatualizada());
    }

    @Test
    void ajusteAtivoNaoMarcaDesatualizadaPorSiSo() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "15.00", "15.00")));

        ComissaoResponseDTO resposta = service.consultar(VIAGEM_ID);

        assertFalse(resposta.desatualizada());
        assertEquals(new BigDecimal("15.00"), resposta.percentualAjuste());
    }

    @Test
    void calcularViagemJaCalculadaRecalculaSemDuplicar() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5000.00", "10.00", "10.00", null)));

        service.calcular(VIAGEM_ID, "Ana");

        verify(registro, times(1)).registrarCalculo(any(CalculoComissao.class), anyString());
    }

    @Test
    void calcularExigeResponsavelValido() {
        for (String responsavel : new String[] {null, "", "   "}) {
            ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, responsavel));
            assertEquals("responsavel", erro.getCampo());
        }
        ValidacaoException longo = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, "a".repeat(101)));
        assertEquals("responsavel", longo.getCampo());
        verifyNoInteractions(registro);
    }

    @Test
    void calcularGuardaOResponsavelSemEspacos() {
        service.calcular(VIAGEM_ID, "  Ana Souza  ");

        verify(registro).registrarCalculo(any(CalculoComissao.class), org.mockito.ArgumentMatchers.eq("Ana Souza"));
    }

    private static final String COLISAO_VIAGEM =
            "could not execute statement [ERROR: duplicate key value violates unique constraint \"uk_comissao_viagem\""
                    + " Detail: Key (viagem_id)=(7) already exists.]";

    @Test
    void repeteAGravacaoQuandoOutraRequisicaoCalculouAoMesmoTempo() {
        doThrow(new DataIntegrityViolationException(COLISAO_VIAGEM))
                .doReturn(new Comissao())
                .when(registro).registrarCalculo(any(CalculoComissao.class), anyString());

        service.calcular(VIAGEM_ID, "Ana");

        verify(registro, times(2)).registrarCalculo(any(CalculoComissao.class), anyString());
    }

    @Test
    void repeteAGravacaoQuandoACausaDaColisaoEstaEncadeada() {
        doThrow(new DataIntegrityViolationException("erro ao gravar", new RuntimeException(COLISAO_VIAGEM)))
                .doReturn(new Comissao())
                .when(registro).registrarCalculo(any(CalculoComissao.class), anyString());

        service.calcular(VIAGEM_ID, "Ana");

        verify(registro, times(2)).registrarCalculo(any(CalculoComissao.class), anyString());
    }

    @Test
    void propagaOErroSeASegundaGravacaoTambemColidir() {
        doThrow(new DataIntegrityViolationException(COLISAO_VIAGEM))
                .when(registro).registrarCalculo(any(CalculoComissao.class), anyString());

        assertThrows(DataIntegrityViolationException.class, () -> service.calcular(VIAGEM_ID, "Ana"));
        verify(registro, times(2)).registrarCalculo(any(CalculoComissao.class), anyString());
    }

    @Test
    void naoRepeteQuandoOErroDeIntegridadeNaoEDaUnicidadeDaViagem() {
        for (String mensagem : new String[] {
                "null value in column \"fornecedor_id\" violates not-null constraint",
                "null value in column \"viagem_id\" violates not-null constraint",
                "value too long for type character varying(300)",
                "duplicate key value violates unique constraint \"uk_outra\" Detail: Key (cnpj)=(1) already exists."}) {
            org.mockito.Mockito.reset(registro);
            doThrow(new DataIntegrityViolationException(mensagem))
                    .when(registro).registrarCalculo(any(CalculoComissao.class), anyString());

            assertThrows(DataIntegrityViolationException.class, () -> service.calcular(VIAGEM_ID, "Ana"));
            verify(registro, times(1)).registrarCalculo(any(CalculoComissao.class), anyString());
        }
    }

    @Test
    void naoRepeteQuandoOErroDeIntegridadeNaoTemMensagem() {
        doThrow(new DataIntegrityViolationException(null))
                .when(registro).registrarCalculo(any(CalculoComissao.class), anyString());

        assertThrows(DataIntegrityViolationException.class, () -> service.calcular(VIAGEM_ID, "Ana"));
        verify(registro, times(1)).registrarCalculo(any(CalculoComissao.class), anyString());
    }

    @Test
    void reconheceAColisaoDeViagemSoPelaUnicidade() {
        assertTrue(ComissaoService.colisaoDeViagemUnica(new RuntimeException(COLISAO_VIAGEM)));
        assertTrue(ComissaoService.colisaoDeViagemUnica(new RuntimeException("x", new RuntimeException(COLISAO_VIAGEM))));
        assertTrue(ComissaoService.colisaoDeViagemUnica(
                new RuntimeException("UNIQUE index violation: VIAGEM_ID")));
        assertFalse(ComissaoService.colisaoDeViagemUnica(new RuntimeException("viagem_id nulo")));
        assertFalse(ComissaoService.colisaoDeViagemUnica(new RuntimeException()));
        assertFalse(ComissaoService.colisaoDeViagemUnica(null));
    }

    @Test
    void viagemNaoInformadaOuInvalidaEhRecusadaComoNosOutrosServicos() {
        for (Long invalido : new Long[] {null, 0L, -1L}) {
            ValidacaoException consulta = assertThrows(ValidacaoException.class, () -> service.consultar(invalido));
            ValidacaoException calculo = assertThrows(ValidacaoException.class, () -> service.calcular(invalido, "Ana"));
            ValidacaoException ajuste = assertThrows(ValidacaoException.class,
                    () -> service.ajustar(invalido, new BigDecimal("10"), "Promoção do mês", "Ana"));
            for (ValidacaoException erro : new ValidacaoException[] {consulta, calculo, ajuste}) {
                assertEquals("viagemId", erro.getCampo());
                assertEquals("Informe a viagem.", erro.getMessage());
            }
        }
        verifyNoInteractions(viagemRepository, registro);
    }

    @Test
    void responsavelNuloNoCalculoEhRecusadoSemLancarOutroErro() {
        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.calcular(VIAGEM_ID, null));

        assertEquals("responsavel", erro.getCampo());
    }

    @Test
    void calculoAutomaticoGravaComResponsavelSistema() {
        service.calcularAutomatico(VIAGEM_ID);

        ArgumentCaptor<CalculoComissao> captor = ArgumentCaptor.forClass(CalculoComissao.class);
        verify(registro).registrarCalculo(captor.capture(), org.mockito.ArgumentMatchers.eq("Sistema"));
        assertEquals(new BigDecimal("748.75"), captor.getValue().valor());
    }

    @Test
    void calculoAutomaticoIgnoraViagemSemFornecedorSemGravarNemLancar() {
        viagemExiste(viagem("5990.00", null));

        service.calcularAutomatico(VIAGEM_ID);

        verifyNoInteractions(registro);
    }

    @Test
    void calculoAutomaticoIgnoraViagemCanceladaEComissaoJaExistente() {
        Viagem cancelada = viagem("5990.00", FORNECEDOR_ID);
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagemExiste(cancelada);
        service.calcularAutomatico(VIAGEM_ID);

        viagemExiste(viagem("5990.00", FORNECEDOR_ID));
        when(comissaoRepository.findByViagemId(VIAGEM_ID)).thenReturn(Optional.of(new Comissao()));
        service.calcularAutomatico(VIAGEM_ID);

        verifyNoInteractions(registro);
    }

    @Test
    void ajustaComPercentualPromocionalGuardandoARegraOriginal() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        service.ajustar(VIAGEM_ID, new BigDecimal("15"), "  Promoção de fim de ano  ", " Ana ");

        ArgumentCaptor<CalculoComissao> captor = ArgumentCaptor.forClass(CalculoComissao.class);
        verify(registro).registrarAjuste(captor.capture(), org.mockito.ArgumentMatchers.eq("Ana"));
        CalculoComissao calculo = captor.getValue();
        assertEquals(new BigDecimal("12.50"), calculo.percentualRegra());
        assertEquals(new BigDecimal("15.00"), calculo.percentualAjuste());
        assertEquals(new BigDecimal("15.00"), calculo.percentualAplicado());
        assertEquals(new BigDecimal("898.50"), calculo.valor());
        assertEquals("Promoção de fim de ano", calculo.justificativa());
    }

    @Test
    void ajusteExigePercentualValido() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        for (String percentual : new String[] {"-0.01", "100.01", "10.001"}) {
            ValidacaoException erro = assertThrows(ValidacaoException.class,
                    () -> service.ajustar(VIAGEM_ID, new BigDecimal(percentual), "Promoção do mês", "Ana"));
            assertEquals("percentual", erro.getCampo());
        }
        ValidacaoException nulo = assertThrows(ValidacaoException.class,
                () -> service.ajustar(VIAGEM_ID, null, "Promoção do mês", "Ana"));
        assertEquals("percentual", nulo.getCampo());
        verify(registro, never()).registrarAjuste(any(CalculoComissao.class), anyString());
    }

    @Test
    void ajusteAceitaOsLimitesZeroECem() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        service.ajustar(VIAGEM_ID, new BigDecimal("0"), "Sem comissão no período", "Ana");
        service.ajustar(VIAGEM_ID, new BigDecimal("100"), "Repasse integral no período", "Ana");

        verify(registro, times(2)).registrarAjuste(any(CalculoComissao.class), anyString());
    }

    @Test
    void ajusteExigeJustificativaEntreCincoETrezentosCaracteres() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        for (String justificativa : new String[] {null, "", "    ", "abcd", "  abc  ", "a".repeat(301)}) {
            ValidacaoException erro = assertThrows(ValidacaoException.class,
                    () -> service.ajustar(VIAGEM_ID, new BigDecimal("10"), justificativa, "Ana"));
            assertEquals("justificativa", erro.getCampo());
        }
        service.ajustar(VIAGEM_ID, new BigDecimal("10"), "a".repeat(300), "Ana");
        service.ajustar(VIAGEM_ID, new BigDecimal("10"), "abcde", "Ana");
        verify(registro, times(2)).registrarAjuste(any(CalculoComissao.class), anyString());
    }

    @Test
    void ajusteExigeResponsavelValido() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));

        for (String responsavel : new String[] {null, "", "  ", "a".repeat(101)}) {
            ValidacaoException erro = assertThrows(ValidacaoException.class,
                    () -> service.ajustar(VIAGEM_ID, new BigDecimal("10"), "Promoção do mês", responsavel));
            assertEquals("responsavel", erro.getCampo());
        }
        verify(registro, never()).registrarAjuste(any(CalculoComissao.class), anyString());
    }

    @Test
    void ajusteExigeComissaoJaCalculada() {
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.ajustar(VIAGEM_ID, new BigDecimal("10"), "Promoção do mês", "Ana"));

        assertEquals("comissao", erro.getCampo());
        verifyNoInteractions(registro);
    }

    @Test
    void ajusteNaoVaiAdianteQuandoOFornecedorPerdeuARegra() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "12.50", null)));
        viagemExiste(viagem("5990.00", null));

        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.ajustar(VIAGEM_ID, new BigDecimal("10"), "Promoção do mês", "Ana"));

        assertEquals("fornecedorId", erro.getCampo());
        verify(registro, never()).registrarAjuste(any(CalculoComissao.class), anyString());
    }

    @Test
    void recalcularComAjusteAtivoVoltaARegraDoFornecedor() {
        when(comissaoRepository.findByViagemId(VIAGEM_ID))
                .thenReturn(Optional.of(comissaoSalva("5990.00", "12.50", "15.00", "15.00")));

        CalculoComissao calculo = calcularEObter("5990.00", "12.50");

        assertNull(calculo.percentualAjuste());
        assertNull(calculo.justificativa());
        assertEquals(new BigDecimal("12.50"), calculo.percentualAplicado());
        assertEquals(new BigDecimal("748.75"), calculo.valor());
    }
}
