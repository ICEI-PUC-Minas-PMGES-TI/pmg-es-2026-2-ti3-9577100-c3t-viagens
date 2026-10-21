package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.MensagemEnvioDTO;
import backend.backend.event.ViagemCadastradaEvent;
import backend.backend.dto.VoucherDocumentoDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusEnvioVoucher;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.EnvioIndisponivelException;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.model.Viagem;
import backend.backend.model.Voucher;
import backend.backend.repository.ViagemRepository;
import backend.backend.repository.VoucherRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;

/**
 * Testes unitarios (sem Spring/banco) da emissao de voucher (UC06).
 */
class VoucherServiceTest {

    private static final Long VIAGEM = 7L;
    private static final Long CLIENTE = 1L;
    private static final String EMAIL = "maria@email.com";

    private VoucherRepository voucherRepository;
    private ViagemRepository viagemRepository;
    private ClienteService clienteService;
    private CanalEnvio canal;
    private VoucherService service;

    @BeforeEach
    void preparar() {
        voucherRepository = mock(VoucherRepository.class);
        viagemRepository = mock(ViagemRepository.class);
        clienteService = mock(ClienteService.class);
        canal = mock(CanalEnvio.class);

        when(voucherRepository.save(any(Voucher.class))).thenAnswer(inv -> inv.getArgument(0));
        when(viagemRepository.findById(VIAGEM)).thenReturn(Optional.of(viagem("Lisboa")));
        when(clienteService.buscarPorId(CLIENTE)).thenReturn(cliente());

        service = new VoucherService(voucherRepository, viagemRepository, clienteService, canal);
    }

    private Viagem viagem(String destino) {
        Viagem viagem = new Viagem();
        viagem.setId(VIAGEM);
        viagem.setClienteId(CLIENTE);
        viagem.setDestino(destino);
        viagem.setDataIda(LocalDate.of(2026, 12, 20));
        viagem.setDataVolta(LocalDate.of(2026, 12, 30));
        viagem.setModalTransporte(ModalTransporte.AEREO);
        viagem.setCompanhia("LATAM");
        viagem.setFornecedorNome("Consolidadora Secreta");
        viagem.setValor(new BigDecimal("1500"));
        return viagem;
    }

    private Cliente cliente() {
        Cliente cliente = new Cliente();
        cliente.setId(CLIENTE);
        cliente.setNome("Maria Souza");
        cliente.setEmail(EMAIL);
        return cliente;
    }

    private Voucher voucherExistente(StatusEnvioVoucher status) {
        Voucher voucher = new Voucher();
        voucher.setId(10L);
        voucher.setViagemId(VIAGEM);
        voucher.setClienteId(CLIENTE);
        voucher.setCodigo("C3T-2026-0007");
        voucher.setGeradoEm(LocalDateTime.now());
        voucher.setStatusEnvio(status);
        voucher.setTentativas(1);
        return voucher;
    }

    @Test
    void eventoDeCadastroDisparaEmissaoAutomatica() {
        service.aoCadastrarViagem(new ViagemCadastradaEvent(VIAGEM));
        verify(canal).enviar(any(MensagemEnvioDTO.class));
    }

    @Test
    void falhaNaEmissaoPorEventoNaoQuebraCadastroConcluido() {
        assertDoesNotThrow(() -> service.aoCadastrarViagem(new ViagemCadastradaEvent(999L)));
        verify(canal, never()).enviar(any());
    }

    // ---- emitir ----

    @Test
    void emiteEEnviaComSucesso() {
        Voucher voucher = service.emitir(VIAGEM);

        assertEquals(StatusEnvioVoucher.ENVIADO, voucher.getStatusEnvio());
        assertEquals(1, voucher.getTentativas());
        assertNull(voucher.getUltimoErro());
        assertEquals(VIAGEM, voucher.getViagemId());

        ArgumentCaptor<MensagemEnvioDTO> mensagem = ArgumentCaptor.forClass(MensagemEnvioDTO.class);
        verify(canal).enviar(mensagem.capture());
        assertEquals(EMAIL, mensagem.getValue().destinatarioEmail());
    }

    @Test
    void codigoSegueOPadraoComAnoEIdDaViagem() {
        Voucher voucher = service.emitir(VIAGEM);

        assertEquals(String.format("C3T-%d-0007", voucher.getGeradoEm().getYear()), voucher.getCodigo());
        assertEquals("C3T-2026-0007", VoucherService.gerarCodigo(LocalDateTime.of(2026, 3, 1, 10, 0), 7L));
    }

    @Test
    void falhaNoCanalDeixaOVoucherEmFalhaSemDadosPessoais() {
        doThrow(new EnvioIndisponivelException("erro para " + EMAIL)).when(canal).enviar(any());

        Voucher voucher = service.emitir(VIAGEM);

        assertEquals(StatusEnvioVoucher.FALHA, voucher.getStatusEnvio());
        assertEquals(1, voucher.getTentativas());
        assertFalse(voucher.getUltimoErro().contains(EMAIL));
        assertTrue(voucher.getUltimoErro().length() <= 200);
    }

    @Test
    void canalPadraoNaoConfiguradoResultaEmFalhaSemGastarTentativas() {
        service = new VoucherService(voucherRepository, viagemRepository, clienteService, new CanalEnvioNaoConfigurado());

        Voucher voucher = service.emitir(VIAGEM);

        assertEquals(StatusEnvioVoucher.FALHA, voucher.getStatusEnvio());
        assertEquals(0, voucher.getTentativas());
    }

    @Test
    void reenvioTemTetoDeTentativas() {
        Voucher esgotado = voucherExistente(StatusEnvioVoucher.FALHA);
        esgotado.setTentativas(VoucherService.MAX_TENTATIVAS);
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(esgotado));

        assertThrows(ValidacaoException.class, () -> service.reenviar(10L));
        verify(canal, never()).enviar(any());
    }

    @Test
    void assuntoDaMensagemNaoTemQuebraDeLinha() {
        MensagemEnvioDTO mensagem = new MensagemEnvioDTO("a@b.com", "Lisboa\r\nBcc: x@y.com", "corpo", null, null);

        assertFalse(mensagem.assunto().contains("\n"));
        assertFalse(mensagem.assunto().contains("\r"));
    }

    @Test
    void emitirDeNovoDevolveOExistenteSemEnviar() {
        Voucher existente = voucherExistente(StatusEnvioVoucher.ENVIADO);
        when(voucherRepository.findByViagemId(VIAGEM)).thenReturn(Optional.of(existente));

        assertSame(existente, service.emitir(VIAGEM));
        verify(canal, never()).enviar(any());
        verify(voucherRepository, never()).save(any());
    }

    @Test
    void corridaNaGravacaoDevolveOVoucherDaOutraRequisicao() {
        Voucher daOutra = voucherExistente(StatusEnvioVoucher.PENDENTE);
        when(voucherRepository.findByViagemId(VIAGEM)).thenReturn(Optional.empty(), Optional.of(daOutra));
        when(voucherRepository.save(any(Voucher.class))).thenThrow(new DataIntegrityViolationException("unique"));

        assertSame(daOutra, service.emitir(VIAGEM));
        verify(canal, never()).enviar(any());
    }

    @Test
    void viagemNulaOuInexistenteNaoEmite() {
        assertThrows(ValidacaoException.class, () -> service.emitir(null));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.emitir(999L));
    }

    @Test
    void emitirAutomaticoNuncaLanca() {
        assertDoesNotThrow(() -> service.emitirAutomatico(999L));
        assertDoesNotThrow(() -> service.emitirAutomatico(null));
    }

    @Test
    void viagemCanceladaNaoGeraNemEntregaNemReenviaVoucher() {
        Viagem cancelada = viagem("Lisboa");
        cancelada.setStatus(StatusViagem.CANCELADA);
        when(viagemRepository.findById(VIAGEM)).thenReturn(Optional.of(cancelada));
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(voucherExistente(StatusEnvioVoucher.FALHA)));

        assertThrows(ValidacaoException.class, () -> service.emitir(VIAGEM));
        assertThrows(ValidacaoException.class, () -> service.baixar(10L, CLIENTE));
        assertThrows(ValidacaoException.class, () -> service.reenviar(10L));
        verify(canal, never()).enviar(any());
    }

    // ---- reenviar ----

    @Test
    void reenviarVoucherEmFalhaEnviaEIncrementaTentativas() {
        Voucher falha = voucherExistente(StatusEnvioVoucher.FALHA);
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(falha));

        Voucher resultado = service.reenviar(10L);

        assertEquals(StatusEnvioVoucher.ENVIADO, resultado.getStatusEnvio());
        assertEquals(2, resultado.getTentativas());
    }

    @Test
    void reenviarVoucherJaEnviadoNaoEnviaDeNovo() {
        Voucher enviado = voucherExistente(StatusEnvioVoucher.ENVIADO);
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(enviado));

        assertSame(enviado, service.reenviar(10L));
        verify(canal, never()).enviar(any());
    }

    // ---- listar ----

    @Test
    void listarExigeAoMenosUmFiltro() {
        assertThrows(ValidacaoException.class, () -> service.listar(null, null));
    }

    @Test
    void listarPorClienteEFiltroDeStatus() {
        Voucher enviado = voucherExistente(StatusEnvioVoucher.ENVIADO);
        Voucher falha = voucherExistente(StatusEnvioVoucher.FALHA);
        when(voucherRepository.findByClienteIdOrderByGeradoEmDesc(CLIENTE)).thenReturn(List.of(enviado, falha));

        assertEquals(2, service.listar(CLIENTE, null).size());
        assertEquals(List.of(falha), service.listar(CLIENTE, StatusEnvioVoucher.FALHA));
    }

    @Test
    void listarSoPorStatusUsaOFiltroDoRepositorio() {
        Voucher falha = voucherExistente(StatusEnvioVoucher.FALHA);
        when(voucherRepository.findByStatusEnvioOrderByGeradoEmDesc(StatusEnvioVoucher.FALHA)).thenReturn(List.of(falha));

        assertEquals(List.of(falha), service.listar(null, StatusEnvioVoucher.FALHA));
    }

    // ---- baixar ----

    @Test
    void baixarComClienteErradoRespondeNaoEncontrado() {
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(voucherExistente(StatusEnvioVoucher.ENVIADO)));

        assertThrows(RecursoNaoEncontradoException.class, () -> service.baixar(10L, 99L));
        assertThrows(ValidacaoException.class, () -> service.baixar(10L, null));
    }

    @Test
    void documentoTemSoDadosEstaticosEValorComDuasCasas() {
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(voucherExistente(StatusEnvioVoucher.ENVIADO)));

        VoucherDocumentoDTO documento = service.baixar(10L, CLIENTE);

        assertEquals("voucher-C3T-2026-0007.html", documento.nomeArquivo());
        assertTrue(documento.html().contains("R$ 1500,00"));
        assertTrue(documento.html().contains("Maria Souza"));
        assertTrue(documento.html().contains("20/12/2026"));
        // Nada de dados internos nem status de voo (RNF1).
        assertFalse(documento.html().contains("Consolidadora Secreta"));
        assertFalse(documento.html().toLowerCase().contains("status"));
    }

    @Test
    void documentoEscapaTextoDoUsuario() {
        when(viagemRepository.findById(VIAGEM)).thenReturn(Optional.of(viagem("<script>alert(1)</script>")));
        when(voucherRepository.findById(10L)).thenReturn(Optional.of(voucherExistente(StatusEnvioVoucher.ENVIADO)));

        String html = service.baixar(10L, CLIENTE).html();

        assertFalse(html.contains("<script>"));
        assertTrue(html.contains("&lt;script&gt;"));
    }
}
