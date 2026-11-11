package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.FornecedorRequestDTO;
import backend.backend.enums.ModalidadePagamento;
import backend.backend.enums.TipoFornecedor;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Fornecedor;
import backend.backend.repository.FornecedorRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class FornecedorServiceTest {

    private static final String CNPJ_A = "11.222.333/0001-81";
    private static final String CNPJ_B = "11.444.777/0001-61";

    private FornecedorRepository repository;
    private FornecedorService service;

    @BeforeEach
    void preparar() {
        repository = mock(FornecedorRepository.class);
        when(repository.saveAndFlush(any(Fornecedor.class))).thenAnswer(inv -> {
            Fornecedor fornecedor = inv.getArgument(0);
            if (fornecedor.getId() == null) {
                fornecedor.setId(10L);
            }
            return fornecedor;
        });
        when(repository.save(any(Fornecedor.class))).thenAnswer(inv -> inv.getArgument(0));
        Clock relogio = Clock.fixed(Instant.parse("2026-11-11T15:00:00Z"), ZoneOffset.UTC);
        service = new FornecedorService(repository, relogio);
    }

    private FornecedorRequestDTO pedido(String nome, String cnpj, BigDecimal percentual) {
        return new FornecedorRequestDTO(nome, cnpj, TipoFornecedor.CONSOLIDADORA, percentual,
                "suporte@alfa.com.br", "(31) 98877-6655", Set.of(ModalidadePagamento.PIX), null);
    }

    private FornecedorRequestDTO pedidoValido() {
        return pedido("  Consolidadora Alfa  ", CNPJ_A, new BigDecimal("12.5"));
    }

    private FornecedorRequestDTO comModalidades(Set<ModalidadePagamento> modalidades) {
        return new FornecedorRequestDTO("Alfa", CNPJ_A, TipoFornecedor.FORNECEDOR, BigDecimal.TEN,
                null, null, modalidades, null);
    }

    private FornecedorRequestDTO comContatos(String email, String telefone) {
        return new FornecedorRequestDTO("Alfa", CNPJ_A, TipoFornecedor.FORNECEDOR, BigDecimal.TEN,
                email, telefone, Set.of(ModalidadePagamento.BOLETO), null);
    }

    private Fornecedor existente(Long id, String nome, boolean ativo) {
        Fornecedor fornecedor = new Fornecedor();
        fornecedor.setId(id);
        fornecedor.setNome(nome);
        fornecedor.setCnpj("11222333000181");
        fornecedor.setTipo(TipoFornecedor.FORNECEDOR);
        fornecedor.setPercentualComissao(new BigDecimal("10.00"));
        fornecedor.setModalidadesPagamento(new HashSet<>(Set.of(ModalidadePagamento.PIX)));
        fornecedor.setAtivo(ativo);
        return fornecedor;
    }

    private String campoDoErro(Runnable acao) {
        return assertThrows(ValidacaoException.class, acao::run).getCampo();
    }

    @Test
    void cadastraComCnpjSoComDigitosNomeSemEspacosEAtivoPorPadrao() {
        Fornecedor salvo = service.cadastrar(pedidoValido());

        assertEquals(10L, salvo.getId());
        assertEquals("Consolidadora Alfa", salvo.getNome());
        assertEquals("11222333000181", salvo.getCnpj());
        assertEquals(TipoFornecedor.CONSOLIDADORA, salvo.getTipo());
        assertEquals(new BigDecimal("12.50"), salvo.getPercentualComissao());
        assertEquals("suporte@alfa.com.br", salvo.getEmailSuporte());
        assertEquals("(31) 98877-6655", salvo.getTelefoneSuporte());
        assertEquals(Set.of(ModalidadePagamento.PIX), salvo.getModalidadesPagamento());
        assertTrue(salvo.isAtivo());
        assertEquals(LocalDateTime.of(2026, 11, 11, 12, 0), salvo.getCriadoEm());
        assertEquals(salvo.getCriadoEm(), salvo.getAtualizadoEm());
    }

    @Test
    void aceitaCnpjComESemMascaraEOutroCnpjValido() {
        assertEquals("11222333000181", service.cadastrar(pedido("Alfa", "11222333000181", BigDecimal.ONE)).getCnpj());
        assertEquals("11444777000161", service.cadastrar(pedido("Beta", CNPJ_B, BigDecimal.ONE)).getCnpj());
        assertEquals("11222333000181", service.cadastrar(pedido("Alfa", " 11 222 333 0001 81 ", BigDecimal.ONE)).getCnpj());
    }

    @Test
    void respeitaOCampoAtivoQuandoInformado() {
        FornecedorRequestDTO inativo = new FornecedorRequestDTO("Alfa", CNPJ_A, TipoFornecedor.FORNECEDOR,
                BigDecimal.TEN, null, null, Set.of(ModalidadePagamento.PIX), false);

        assertFalse(service.cadastrar(inativo).isAtivo());
    }

    @Test
    void emailETelefoneOpcionaisVazioViramNulo() {
        Fornecedor salvo = service.cadastrar(comContatos("  ", ""));

        assertNull(salvo.getEmailSuporte());
        assertNull(salvo.getTelefoneSuporte());
    }

    @Test
    void rejeitaPedidoNuloENomeInvalido() {
        assertNull(assertThrows(ValidacaoException.class, () -> service.cadastrar(null)).getCampo());
        assertEquals("nome", campoDoErro(() -> service.cadastrar(pedido(null, CNPJ_A, BigDecimal.ONE))));
        assertEquals("nome", campoDoErro(() -> service.cadastrar(pedido("   ", CNPJ_A, BigDecimal.ONE))));
        assertEquals("nome", campoDoErro(() -> service.cadastrar(pedido("a".repeat(151), CNPJ_A, BigDecimal.ONE))));
        service.cadastrar(pedido("a".repeat(150), CNPJ_A, BigDecimal.ONE));
        verify(repository, org.mockito.Mockito.times(1)).saveAndFlush(any());
    }

    @Test
    void rejeitaCnpjInvalido() {
        String[] invalidos = {
            null, "", "   ", "11.222.333/0001-82", "11.222.333/0001-80", "1122233300018", "112223330001811",
            "11111111111111", "00000000000000", "11.222.333/0001-8A", "abcdefghijklmn", "11/222/333/0001#81"
        };
        for (String cnpj : invalidos) {
            assertEquals("cnpj", campoDoErro(() -> service.cadastrar(pedido("Alfa", cnpj, BigDecimal.ONE))),
                    "CNPJ: " + cnpj);
        }
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void rejeitaTipoNulo() {
        FornecedorRequestDTO semTipo = new FornecedorRequestDTO("Alfa", CNPJ_A, null, BigDecimal.TEN,
                null, null, Set.of(ModalidadePagamento.PIX), null);

        assertEquals("tipo", campoDoErro(() -> service.cadastrar(semTipo)));
    }

    @Test
    void rejeitaPercentualForaDoIntervaloOuComMaisDeDuasCasas() {
        String[] invalidos = {"-0.01", "-1", "100.01", "101", "12.345", "0.001"};
        for (String valor : invalidos) {
            assertEquals("percentualComissao",
                    campoDoErro(() -> service.cadastrar(pedido("Alfa", CNPJ_A, new BigDecimal(valor)))),
                    "Percentual: " + valor);
        }
        assertEquals("percentualComissao", campoDoErro(() -> service.cadastrar(pedido("Alfa", CNPJ_A, null))));
        ValidacaoException erro = assertThrows(ValidacaoException.class,
                () -> service.cadastrar(pedido("Alfa", CNPJ_A, new BigDecimal("100.01"))));
        assertEquals("O percentual deve estar entre 0 e 100.", erro.getMessage());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void aceitaPercentualNosLimitesECom2Casas() {
        assertEquals(new BigDecimal("0.00"), service.cadastrar(pedido("A", CNPJ_A, BigDecimal.ZERO)).getPercentualComissao());
        assertEquals(new BigDecimal("100.00"),
                service.cadastrar(pedido("A", CNPJ_A, new BigDecimal("100"))).getPercentualComissao());
        assertEquals(new BigDecimal("100.00"),
                service.cadastrar(pedido("A", CNPJ_A, new BigDecimal("100.00"))).getPercentualComissao());
        assertEquals(new BigDecimal("33.33"),
                service.cadastrar(pedido("A", CNPJ_A, new BigDecimal("33.33"))).getPercentualComissao());
        assertEquals(new BigDecimal("12.50"),
                service.cadastrar(pedido("A", CNPJ_A, new BigDecimal("12.500"))).getPercentualComissao());
    }

    @Test
    void rejeitaEmailInvalidoETelefoneLongo() {
        assertEquals("emailSuporte", campoDoErro(() -> service.cadastrar(comContatos("sem-arroba", null))));
        assertEquals("emailSuporte", campoDoErro(() -> service.cadastrar(comContatos("a@b", null))));
        assertEquals("emailSuporte",
                campoDoErro(() -> service.cadastrar(comContatos("a".repeat(150) + "@x.com", null))));
        assertEquals("telefoneSuporte", campoDoErro(() -> service.cadastrar(comContatos(null, "9".repeat(21)))));
        service.cadastrar(comContatos(null, "9".repeat(20)));
    }

    @Test
    void exigeAoMenosUmaModalidadeDePagamento() {
        Set<ModalidadePagamento> comNulo = new HashSet<>();
        comNulo.add(null);

        assertEquals("modalidadesPagamento", campoDoErro(() -> service.cadastrar(comModalidades(null))));
        assertEquals("modalidadesPagamento", campoDoErro(() -> service.cadastrar(comModalidades(Set.of()))));
        assertEquals("modalidadesPagamento", campoDoErro(() -> service.cadastrar(comModalidades(comNulo))));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void guardaTodasAsModalidadesInformadas() {
        Fornecedor salvo = service.cadastrar(comModalidades(Set.of(ModalidadePagamento.values())));

        assertEquals(4, salvo.getModalidadesPagamento().size());
    }

    @Test
    void impedeCnpjJaCadastrado() {
        when(repository.existsByCnpj("11222333000181")).thenReturn(true);

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.cadastrar(pedidoValido()));

        assertEquals("cnpj", erro.getCampo());
        assertEquals("Já existe um fornecedor cadastrado com este CNPJ. Abra o cadastro existente.", erro.getMessage());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void violacaoDaRestricaoDoCnpjNoBancoViraErroDeValidacao() {
        when(repository.saveAndFlush(any(Fornecedor.class))).thenThrow(new DataIntegrityViolationException("erro",
                new RuntimeException("duplicate key value violates unique constraint \"uk_fornecedor_cnpj\" (cnpj)")));

        assertEquals("cnpj", campoDoErro(() -> service.cadastrar(pedidoValido())));
    }

    @Test
    void outraViolacaoDeIntegridadeNaoVirouDuplicidadeDeCnpj() {
        DataIntegrityViolationException original = new DataIntegrityViolationException("erro",
                new RuntimeException("value too long for type character varying(150)"));
        when(repository.saveAndFlush(any(Fornecedor.class))).thenThrow(original);

        DataIntegrityViolationException lancada = assertThrows(DataIntegrityViolationException.class,
                () -> service.cadastrar(pedidoValido()));

        assertSame(original, lancada);
    }

    @Test
    void falhaAoSalvarNaoDevolveSucesso() {
        when(repository.saveAndFlush(any(Fornecedor.class))).thenThrow(new IllegalStateException("banco fora do ar"));

        assertThrows(IllegalStateException.class, () -> service.cadastrar(pedidoValido()));
    }

    @Test
    void edicaoNaoTratoOProprioCnpjComoDuplicado() {
        Fornecedor atual = existente(5L, "Alfa", true);
        when(repository.findById(5L)).thenReturn(Optional.of(atual));
        when(repository.existsByCnpjAndIdNot("11222333000181", 5L)).thenReturn(false);

        Fornecedor editado = service.atualizar(5L, pedido("Alfa Novo", CNPJ_A, new BigDecimal("15")));

        assertEquals("Alfa Novo", editado.getNome());
        assertEquals(new BigDecimal("15.00"), editado.getPercentualComissao());
        assertEquals(LocalDateTime.of(2026, 11, 11, 12, 0), editado.getAtualizadoEm());
        verify(repository, never()).existsByCnpj(anyString());
    }

    @Test
    void edicaoComCnpjDeOutroFornecedorEhRejeitada() {
        Fornecedor atual = existente(5L, "Alfa", true);
        when(repository.findById(5L)).thenReturn(Optional.of(atual));
        when(repository.existsByCnpjAndIdNot("11444777000161", 5L)).thenReturn(true);

        assertEquals("cnpj", campoDoErro(() -> service.atualizar(5L, pedido("Alfa", CNPJ_B, BigDecimal.TEN))));

        assertEquals("11222333000181", atual.getCnpj());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void edicaoSemAtivoMantemASituacaoEComAtivoAltera() {
        Fornecedor inativo = existente(5L, "Alfa", false);
        when(repository.findById(5L)).thenReturn(Optional.of(inativo));

        assertFalse(service.atualizar(5L, pedidoValido()).isAtivo());

        FornecedorRequestDTO ativar = new FornecedorRequestDTO("Alfa", CNPJ_A, TipoFornecedor.FORNECEDOR,
                BigDecimal.TEN, null, null, Set.of(ModalidadePagamento.PIX), true);
        assertTrue(service.atualizar(5L, ativar).isAtivo());
    }

    @Test
    void edicaoInvalidaNaoModificaOFornecedor() {
        Fornecedor atual = existente(5L, "Alfa", true);
        when(repository.findById(5L)).thenReturn(Optional.of(atual));

        assertEquals("percentualComissao",
                campoDoErro(() -> service.atualizar(5L, pedido("Outro", CNPJ_A, new BigDecimal("101")))));

        assertEquals("Alfa", atual.getNome());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void fornecedorInexistenteOuIdInvalido() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarPorId(99L));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.atualizar(99L, pedidoValido()));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.alterarAtivo(99L, true));
        assertEquals("id", campoDoErro(() -> service.buscarPorId(null)));
        assertEquals("id", campoDoErro(() -> service.buscarPorId(0L)));
    }

    @Test
    void ativaEInativa() {
        Fornecedor atual = existente(5L, "Alfa", true);
        when(repository.findById(5L)).thenReturn(Optional.of(atual));

        assertFalse(service.alterarAtivo(5L, false).isAtivo());
        assertTrue(service.alterarAtivo(5L, true).isAtivo());
        assertEquals(LocalDateTime.of(2026, 11, 11, 12, 0), atual.getAtualizadoEm());
    }

    @Test
    void alterarAtivoExigeOValor() {
        assertEquals("ativo", campoDoErro(() -> service.alterarAtivo(5L, null)));
        verify(repository, never()).save(any());
    }

    @Test
    void listaTodosInclusiveInativos() {
        List<Fornecedor> todos = List.of(existente(1L, "Alfa", true), existente(2L, "Beta", false));
        when(repository.findAllByOrderByNomeAsc()).thenReturn(todos);

        assertEquals(todos, service.listar());
    }

    private List<String> nomesSimilares(String busca, Long ignorarId) {
        return service.similares(busca, ignorarId).stream().map(Fornecedor::getNome).toList();
    }

    @Test
    void similaresIgnoraAcentoCaixaEPontuacao() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(
                existente(1L, "Consolidadora Álfa", true), existente(2L, "Beta Viagens", true)));

        assertEquals(List.of("Consolidadora Álfa"), nomesSimilares("CONSOLIDADORA   alfa!", null));
    }

    @Test
    void similaresIgnoraSufixoDeEmpresa() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(
                existente(1L, "Alfa Turismo Ltda", true), existente(2L, "Gama S.A.", true)));

        assertEquals(List.of("Alfa Turismo Ltda"), nomesSimilares("Alfa Turismo", null));
        assertEquals(List.of("Gama S.A."), nomesSimilares("Gama Ltda ME", null));
    }

    @Test
    void similaresEncontraNomeContidoNosDoisSentidos() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(
                existente(1L, "Alfa Viagens e Turismo", true), existente(2L, "Beta", true)));

        assertEquals(List.of("Alfa Viagens e Turismo"), nomesSimilares("Alfa Viagens", null));
        assertEquals(List.of("Alfa Viagens e Turismo"), nomesSimilares("Grupo Alfa Viagens e Turismo Brasil", null));
    }

    @Test
    void similaresNaoUsaBuscaParcialComMenosDeTresLetras() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(
                existente(1L, "Alfa", true), existente(2L, "AB", true)));

        assertEquals(List.of(), nomesSimilares("al", null));
        assertEquals(List.of("AB"), nomesSimilares("ab", null));
    }

    @Test
    void similaresIgnoraOProprioFornecedorNaEdicaoETrataBuscaVazia() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(
                existente(1L, "Alfa", true), existente(2L, "Alfa Turismo", true)));

        assertEquals(List.of("Alfa Turismo"), nomesSimilares("Alfa", 1L));
        assertEquals(List.of(), nomesSimilares(null, null));
        assertEquals(List.of(), nomesSimilares("   ", null));
        assertEquals(List.of(), nomesSimilares("Zeta", null));
    }

    @Test
    void similaresNuncaBloqueiaOCadastro() {
        when(repository.findAllByOrderByNomeAsc()).thenReturn(List.of(existente(1L, "Alfa", true)));

        assertEquals(10L, service.cadastrar(pedido("Alfa", CNPJ_B, BigDecimal.ONE)).getId());
    }
}
