package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.enums.TipoAdmin;
import backend.backend.model.Administrador;
import backend.backend.model.TokenAcesso;
import backend.backend.repository.AdministradorRepository;
import backend.backend.repository.TokenAcessoRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TokenAcessoServiceTest {

    private static final Instant INICIO = Instant.parse("2026-11-10T12:00:00Z");

    private TokenAcessoRepository tokenRepository;
    private AdministradorRepository administradorRepository;
    private Map<String, TokenAcesso> tokens;
    private Administrador ana;
    private TokenAcessoService service;

    private static Clock relogioEm(Instant instante) {
        return Clock.fixed(instante, ZoneOffset.UTC);
    }

    @BeforeEach
    void preparar() {
        tokens = new HashMap<>();
        tokenRepository = mock(TokenAcessoRepository.class);
        administradorRepository = mock(AdministradorRepository.class);

        when(tokenRepository.save(any(TokenAcesso.class))).thenAnswer(invocacao -> {
            TokenAcesso registro = invocacao.getArgument(0);
            tokens.put(registro.getTokenHash(), registro);
            return registro;
        });
        when(tokenRepository.findByTokenHash(anyString()))
                .thenAnswer(invocacao -> Optional.ofNullable(tokens.get((String) invocacao.getArgument(0))));

        ana = new Administrador();
        ana.setId(5L);
        ana.setNome("Ana");
        ana.setEmail("ana@c3t.com");
        ana.setTipo(TipoAdmin.ATENDENTE);
        ana.setAtivo(true);
        when(administradorRepository.findById(5L)).thenReturn(Optional.of(ana));

        service = new TokenAcessoService(tokenRepository, administradorRepository, relogioEm(INICIO));
    }

    private TokenAcessoService servicoEm(Instant instante) {
        return new TokenAcessoService(tokenRepository, administradorRepository, relogioEm(instante));
    }

    @Test
    void emiteTokenOpacoEGuardaSoOHash() {
        String token = service.emitir(ana);

        assertEquals(43, token.length());
        assertTrue(token.matches("[A-Za-z0-9_-]+"));
        assertFalse(tokens.containsKey(token));
        TokenAcesso registro = tokens.values().iterator().next();
        assertEquals(64, registro.getTokenHash().length());
        assertNotEquals(token, registro.getTokenHash());
        assertEquals(TokenAcessoService.hash(token), registro.getTokenHash());
        assertEquals(5L, registro.getAdminId());
        assertFalse(registro.isRevogado());
    }

    @Test
    void construtorPadraoUsaORelogioEmUtc() {
        TokenAcessoService padrao = new TokenAcessoService(tokenRepository, administradorRepository);

        padrao.emitir(ana);

        TokenAcesso registro = tokens.values().iterator().next();
        LocalDateTime agoraUtc = LocalDateTime.now(ZoneOffset.UTC);
        assertTrue(Duration.between(registro.getCriadoEm(), agoraUtc).abs().getSeconds() < 5);
    }

    @Test
    void tokensEmitidosSaoDiferentes() {
        assertNotEquals(service.emitir(ana), service.emitir(ana));
        assertEquals(2, tokens.size());
    }

    @Test
    void tokenValeOitoHoras() {
        String token = service.emitir(ana);
        TokenAcesso registro = tokens.values().iterator().next();

        assertEquals(registro.getCriadoEm().plusHours(8), registro.getExpiraEm());
        assertTrue(servicoEm(INICIO.plusSeconds(8 * 3600 - 1)).validar(token).isPresent());
        assertTrue(servicoEm(INICIO.plusSeconds(8 * 3600 + 1)).validar(token).isEmpty());
    }

    @Test
    void validaTokenAtivoDevolvendoIdEPerfil() {
        String token = service.emitir(ana);

        AdminAutenticado autenticado = service.validar(token).orElseThrow();

        assertEquals(5L, autenticado.id());
        assertEquals(TipoAdmin.ATENDENTE, autenticado.tipo());
    }

    @Test
    void usaOPerfilAtualDoUsuarioEmCadaRequisicao() {
        String token = service.emitir(ana);
        ana.setTipo(TipoAdmin.ADMINISTRADOR);

        assertEquals(TipoAdmin.ADMINISTRADOR, service.validar(token).orElseThrow().tipo());
    }

    @Test
    void recusaTokenDesconhecidoVazioOuGrandeDemais() {
        service.emitir(ana);

        assertTrue(service.validar("outro-token").isEmpty());
        assertTrue(service.validar(null).isEmpty());
        assertTrue(service.validar("   ").isEmpty());
        assertTrue(service.validar("a".repeat(129)).isEmpty());
        verify(tokenRepository, never()).findByTokenHash(TokenAcessoService.hash("a".repeat(129)));
    }

    @Test
    void recusaTokenRevogado() {
        String token = service.emitir(ana);

        service.revogar(token);

        assertTrue(service.validar(token).isEmpty());
        assertTrue(tokens.values().iterator().next().isRevogado());
    }

    @Test
    void revogarTokenDesconhecidoNaoFazNada() {
        service.revogar("desconhecido");
        service.revogar(null);

        verify(tokenRepository, never()).save(any());
    }

    @Test
    void recusaTokenDeUsuarioDesativadoOuRemovido() {
        String token = service.emitir(ana);

        ana.setAtivo(false);
        assertTrue(service.validar(token).isEmpty());

        ana.setAtivo(true);
        assertTrue(service.validar(token).isPresent());

        when(administradorRepository.findById(5L)).thenReturn(Optional.empty());
        assertTrue(service.validar(token).isEmpty());
    }

    @Test
    void revogarTodosDelegaAoRepositorio() {
        service.revogarTodos(5L);

        verify(tokenRepository).revogarTodosDoAdmin(5L);
    }

    @Test
    void extraiOTokenDoCabecalhoBearer() {
        assertEquals(Optional.of("abc"), TokenAcessoService.extrairBearer("Bearer abc"));
        assertEquals(Optional.of("abc"), TokenAcessoService.extrairBearer("bearer   abc  "));
        assertEquals(Optional.empty(), TokenAcessoService.extrairBearer("Bearer "));
        assertEquals(Optional.empty(), TokenAcessoService.extrairBearer("Basic abc"));
        assertEquals(Optional.empty(), TokenAcessoService.extrairBearer("abc"));
        assertEquals(Optional.empty(), TokenAcessoService.extrairBearer(null));
    }
}
