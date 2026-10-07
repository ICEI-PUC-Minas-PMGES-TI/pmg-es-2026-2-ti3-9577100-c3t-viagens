package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusLembreteCheckin;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.EnvioIndisponivelException;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.model.Cliente;
import backend.backend.model.LembreteCheckin;
import backend.backend.model.Viagem;
import backend.backend.repository.LembreteCheckinRepository;
import backend.backend.repository.ViagemRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/**
 * Testes unitarios (sem Spring/banco) do lembrete de check-in (UC11).
 */
class LembreteCheckinServiceTest {

    private static final LocalDate HOJE = LocalDate.of(2026, 12, 1);

    private LembreteCheckinRepository lembreteRepository;
    private ViagemRepository viagemRepository;
    private ClienteService clienteService;
    private CanalEnvio canal;
    private LembreteCheckinService service;

    @BeforeEach
    void preparar() {
        lembreteRepository = mock(LembreteCheckinRepository.class);
        viagemRepository = mock(ViagemRepository.class);
        clienteService = mock(ClienteService.class);
        canal = mock(CanalEnvio.class);

        when(lembreteRepository.save(any(LembreteCheckin.class))).thenAnswer(inv -> inv.getArgument(0));
        when(clienteService.buscarPorId(1L)).thenReturn(cliente("maria@email.com"));

        service = new LembreteCheckinService(
                lembreteRepository, viagemRepository, clienteService, canal, new PoliticaCheckin());
    }

    private Viagem viagem(long id, ModalTransporte modal, LocalDate ida, String companhia) {
        Viagem viagem = new Viagem();
        viagem.setId(id);
        viagem.setClienteId(1L);
        viagem.setDestino("Lisboa");
        viagem.setDataIda(ida);
        viagem.setModalTransporte(modal);
        viagem.setCompanhia(companhia);
        return viagem;
    }

    private Cliente cliente(String email) {
        Cliente cliente = new Cliente();
        cliente.setId(1L);
        cliente.setNome("Maria Souza");
        cliente.setEmail(email);
        return cliente;
    }

    private void viagens(Viagem... viagens) {
        when(viagemRepository.findAllByOrderByCriadaEmDesc()).thenReturn(List.of(viagens));
    }

    private LembreteCheckin lembrete(long viagemId, StatusLembreteCheckin status, int tentativas) {
        LembreteCheckin lembrete = new LembreteCheckin();
        lembrete.setViagemId(viagemId);
        lembrete.setStatus(status);
        lembrete.setTentativas(tentativas);
        return lembrete;
    }

    // ---- janela ----

    @Test
    void enviaQuandoOCheckinAbreHoje() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(2), "LATAM"));

        assertEquals(1, service.processarDoDia(HOJE));

        ArgumentCaptor<LembreteCheckin> salvo = ArgumentCaptor.forClass(LembreteCheckin.class);
        verify(lembreteRepository).save(salvo.capture());
        assertEquals(StatusLembreteCheckin.ENVIADO, salvo.getValue().getStatus());
        assertEquals(1, salvo.getValue().getTentativas());
    }

    @Test
    void naoEnviaAntesDaAberturaDoCheckin() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(3), "LATAM"));

        assertEquals(0, service.processarDoDia(HOJE));
        verify(canal, never()).enviar(any());
    }

    @Test
    void viagemCadastradaJaDentroDaJanelaRecebeOLembrete() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        assertEquals(1, service.processarDoDia(HOJE));
    }

    @Test
    void ignoraViagemJaPassadaEViagemNaoAerea() {
        viagens(
                viagem(1, ModalTransporte.AEREO, HOJE.minusDays(1), "LATAM"),
                viagem(2, ModalTransporte.RODOVIARIO, HOJE.plusDays(1), "Gontijo"));

        assertEquals(0, service.processarDoDia(HOJE));
        verify(canal, never()).enviar(any());
    }

    @Test
    void ignoraViagemCancelada() {
        Viagem cancelada = viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM");
        cancelada.setStatus(StatusViagem.CANCELADA);
        viagens(cancelada);

        assertEquals(0, service.processarDoDia(HOJE));
        verify(canal, never()).enviar(any());
    }

    // ---- politica por companhia ----

    @Test
    void companhiaSemPoliticaUsa48HorasEChaveIgnoraCaixaEEspacos() {
        PoliticaCheckin politica = new PoliticaCheckin(Map.of("azul", 72));

        assertEquals(48, politica.horasAntes("LATAM"));
        assertEquals(48, politica.horasAntes(null));
        assertEquals(72, politica.horasAntes("  AZUL "));
        assertEquals(2, politica.diasAntes("LATAM"));
        assertEquals(3, politica.diasAntes("azul"));
    }

    @Test
    void politicaDaCompanhiaMudaAJanela() {
        service = new LembreteCheckinService(lembreteRepository, viagemRepository, clienteService, canal,
                new PoliticaCheckin(Map.of("azul", 72)));
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(3), "Azul"));

        assertEquals(1, service.processarDoDia(HOJE));
    }

    // ---- idempotencia e retentativas ----

    @Test
    void naoEnviaDeNovoQuandoJaFoiEnviado() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));
        when(lembreteRepository.findByViagemId(1L))
                .thenReturn(Optional.of(lembrete(1, StatusLembreteCheckin.ENVIADO, 1)));

        assertEquals(0, service.processarDoDia(HOJE));
        verify(canal, never()).enviar(any());
    }

    @Test
    void falhaEReprocessadaAteOLimiteDeTentativas() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        when(lembreteRepository.findByViagemId(1L))
                .thenReturn(Optional.of(lembrete(1, StatusLembreteCheckin.FALHA, LembreteCheckinService.MAX_TENTATIVAS - 1)));
        assertEquals(1, service.processarDoDia(HOJE));

        when(lembreteRepository.findByViagemId(1L))
                .thenReturn(Optional.of(lembrete(1, StatusLembreteCheckin.FALHA, LembreteCheckinService.MAX_TENTATIVAS)));
        assertEquals(0, service.processarDoDia(HOJE));
        verify(canal, times(1)).enviar(any());
    }

    // ---- cliente sem e-mail e falhas ----

    @Test
    void clienteSemEmailViraSemEmailENaoChamaOCanal() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente("  "));
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        assertEquals(0, service.processarDoDia(HOJE));

        ArgumentCaptor<LembreteCheckin> salvo = ArgumentCaptor.forClass(LembreteCheckin.class);
        verify(lembreteRepository).save(salvo.capture());
        assertEquals(StatusLembreteCheckin.SEM_EMAIL, salvo.getValue().getStatus());
        verify(canal, never()).enviar(any());
    }

    @Test
    void semEmailEReprocessadoQuandoOClienteGanhaEmail() {
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));
        when(lembreteRepository.findByViagemId(1L))
                .thenReturn(Optional.of(lembrete(1, StatusLembreteCheckin.SEM_EMAIL, 0)));

        assertEquals(1, service.processarDoDia(HOJE));
    }

    @Test
    void falhaDoCanalViraFalhaEContaTentativa() {
        doThrow(new EnvioIndisponivelException("fora do ar")).when(canal).enviar(any());
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        assertEquals(0, service.processarDoDia(HOJE));

        ArgumentCaptor<LembreteCheckin> salvo = ArgumentCaptor.forClass(LembreteCheckin.class);
        verify(lembreteRepository).save(salvo.capture());
        assertEquals(StatusLembreteCheckin.FALHA, salvo.getValue().getStatus());
        assertEquals(1, salvo.getValue().getTentativas());
    }

    @Test
    void canalNaoConfiguradoNaoGastaTentativas() {
        service = new LembreteCheckinService(lembreteRepository, viagemRepository, clienteService,
                new CanalEnvioNaoConfigurado(), new PoliticaCheckin());
        viagens(viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        assertEquals(0, service.processarDoDia(HOJE));

        ArgumentCaptor<LembreteCheckin> salvo = ArgumentCaptor.forClass(LembreteCheckin.class);
        verify(lembreteRepository).save(salvo.capture());
        assertEquals(StatusLembreteCheckin.FALHA, salvo.getValue().getStatus());
        assertEquals(0, salvo.getValue().getTentativas());
    }

    @Test
    void erroEmUmaViagemNaoImpedeAsOutras() {
        when(clienteService.buscarPorId(2L)).thenThrow(new RecursoNaoEncontradoException("Cliente não encontrado."));
        Viagem semCliente = viagem(1, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM");
        semCliente.setClienteId(2L);
        viagens(semCliente, viagem(2, ModalTransporte.AEREO, HOJE.plusDays(1), "LATAM"));

        assertEquals(1, service.processarDoDia(HOJE));
    }

    // ---- listar ----

    @Test
    void listarUsaOFiltroDeStatusQuandoInformado() {
        LembreteCheckin falha = lembrete(1, StatusLembreteCheckin.FALHA, 1);
        when(lembreteRepository.findByStatusOrderByUltimaTentativaEmDesc(StatusLembreteCheckin.FALHA))
                .thenReturn(List.of(falha));
        when(lembreteRepository.findAllByOrderByUltimaTentativaEmDesc()).thenReturn(List.of(falha, lembrete(2, StatusLembreteCheckin.ENVIADO, 1)));

        assertEquals(List.of(falha), service.listar(StatusLembreteCheckin.FALHA));
        assertTrue(service.listar(null).size() == 2);
    }
}
