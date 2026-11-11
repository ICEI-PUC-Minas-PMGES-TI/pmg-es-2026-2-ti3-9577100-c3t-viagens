package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.dto.UsuarioInternoRequestDTO;
import backend.backend.dto.UsuarioInternoResponseDTO;
import backend.backend.enums.TipoAdmin;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Administrador;
import backend.backend.repository.AdministradorRepository;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdministradorServiceTest {

    private AdministradorRepository repository;
    private TokenAcessoService tokenAcessoService;
    private PasswordEncoder encoder;
    private AdministradorService service;
    private List<Administrador> banco;
    private long sequencia;

    @BeforeEach
    void preparar() {
        banco = new ArrayList<>();
        sequencia = 0;
        repository = mock(AdministradorRepository.class);
        tokenAcessoService = mock(TokenAcessoService.class);
        encoder = new BCryptPasswordEncoder(4);

        when(repository.findAll()).thenAnswer(invocacao -> new ArrayList<>(banco));
        when(repository.findById(anyLong())).thenAnswer(invocacao -> banco.stream()
                .filter(administrador -> administrador.getId().equals(invocacao.getArgument(0)))
                .findFirst());
        when(repository.findByEmail(anyString())).thenAnswer(invocacao -> banco.stream()
                .filter(administrador -> administrador.getEmail().equals(invocacao.getArgument(0)))
                .findFirst());
        when(repository.findAtivosPorTipoComBloqueio(any(TipoAdmin.class))).thenAnswer(invocacao -> banco.stream()
                .filter(administrador -> administrador.getTipo() == invocacao.getArgument(0))
                .filter(Administrador::isAtivo)
                .toList());
        when(repository.saveAndFlush(any(Administrador.class))).thenAnswer(invocacao -> {
            Administrador administrador = invocacao.getArgument(0);
            if (administrador.getId() == null) {
                administrador.setId(++sequencia);
                banco.add(administrador);
            }
            return administrador;
        });

        service = new AdministradorService(repository, encoder, tokenAcessoService);
    }

    private Administrador existente(String nome, String email, TipoAdmin tipo, boolean ativo) {
        Administrador administrador = new Administrador();
        administrador.setId(++sequencia);
        administrador.setNome(nome);
        administrador.setEmail(email);
        administrador.setTipo(tipo);
        administrador.setAtivo(ativo);
        administrador.setSenhaHash(encoder.encode("senha-antiga"));
        administrador.setDataCadastro(LocalDateTime.now());
        banco.add(administrador);
        return administrador;
    }

    private UsuarioInternoRequestDTO requisicao(String nome, String email, String tipo, String senha, Boolean ativo) {
        return new UsuarioInternoRequestDTO(nome, email, tipo, senha, ativo);
    }

    private UsuarioInternoRequestDTO cadastroValido() {
        return requisicao("Ana Souza", "ana@c3t.com", "ATENDENTE", "segredo1", null);
    }

    private ValidacaoException erroAoCadastrar(UsuarioInternoRequestDTO dto) {
        return assertThrows(ValidacaoException.class, () -> service.cadastrar(dto));
    }

    @Test
    void cadastraNormalizandoDadosEGuardandoSoOHashDaSenha() {
        UsuarioInternoResponseDTO criado = service.cadastrar(
                requisicao("  Ana Souza  ", "  ANA@C3T.com ", "atendente", "segredo1", null));

        assertEquals("Ana Souza", criado.nome());
        assertEquals("ana@c3t.com", criado.email());
        assertEquals(TipoAdmin.ATENDENTE, criado.tipo());
        assertTrue(criado.ativo());
        assertNotEquals("segredo1", banco.get(0).getSenhaHash());
        assertTrue(encoder.matches("segredo1", banco.get(0).getSenhaHash()));
    }

    @Test
    void cadastraComoDesativadoQuandoPedido() {
        UsuarioInternoResponseDTO criado = service.cadastrar(
                requisicao("Ana Souza", "ana@c3t.com", "ATENDENTE", "segredo1", false));

        assertFalse(criado.ativo());
    }

    @Test
    void exigeNomeEmailPerfilESenha() {
        assertEquals("nome", erroAoCadastrar(requisicao(" ", "ana@c3t.com", "ATENDENTE", "segredo1", null)).getCampo());
        assertEquals("email", erroAoCadastrar(requisicao("Ana", null, "ATENDENTE", "segredo1", null)).getCampo());
        assertEquals("tipo", erroAoCadastrar(requisicao("Ana", "ana@c3t.com", null, "segredo1", null)).getCampo());
        assertEquals("senha", erroAoCadastrar(requisicao("Ana", "ana@c3t.com", "ATENDENTE", null, null)).getCampo());
    }

    @Test
    void recusaEmailInvalidoENomeOuEmailLongos() {
        for (String email : List.of("ana", "ana@", "ana@c3t", "@c3t.com", "ana @c3t.com")) {
            assertEquals("email", erroAoCadastrar(requisicao("Ana", email, "ATENDENTE", "segredo1", null)).getCampo(), email);
        }
        assertEquals("nome", erroAoCadastrar(requisicao("x".repeat(151), "ana@c3t.com", "ATENDENTE", "segredo1", null)).getCampo());
        assertEquals("email", erroAoCadastrar(requisicao("Ana", "a".repeat(145) + "@c3t.com", "ATENDENTE", "segredo1", null)).getCampo());
    }

    @Test
    void recusaPerfilInvalido() {
        ValidacaoException erro = erroAoCadastrar(requisicao("Ana", "ana@c3t.com", "GERENTE", "segredo1", null));

        assertEquals("tipo", erro.getCampo());
        assertTrue(banco.isEmpty());
    }

    @Test
    void recusaSenhaCurtaEMuitoLonga() {
        assertEquals("senha", erroAoCadastrar(requisicao("Ana", "ana@c3t.com", "ATENDENTE", "12345", null)).getCampo());
        assertEquals("senha", erroAoCadastrar(requisicao("Ana", "ana@c3t.com", "ATENDENTE", "a".repeat(73), null)).getCampo());
        assertEquals("senha", erroAoCadastrar(requisicao("Ana", "ana@c3t.com", "ATENDENTE", "é".repeat(37), null)).getCampo());
        service.cadastrar(requisicao("Ana", "ana@c3t.com", "ATENDENTE", "a".repeat(72), null));
    }

    @Test
    void recusaEmailJaCadastradoIgnorandoMaiusculas() {
        existente("Bruno", "bruno@c3t.com", TipoAdmin.ATENDENTE, true);

        ValidacaoException erro = erroAoCadastrar(requisicao("Outro Bruno", "BRUNO@c3t.com", "ATENDENTE", "segredo1", null));

        assertEquals("email", erro.getCampo());
    }

    @Test
    void duplicidadeDetectadaSoNoBancoTambemViraErroDeEmail() {
        for (String mensagem : List.of(
                "ERROR: duplicate key value violates unique constraint \"uk_email\"\n  Detail: Key (email)=(ana@c3t.com) already exists.",
                "ERRO: duplicar valor da chave viola a restrição de unicidade \"uk_email\"\n  Detalhe: Chave (email)=(ana@c3t.com) já existe.")) {
            when(repository.saveAndFlush(any(Administrador.class)))
                    .thenThrow(new DataIntegrityViolationException("unique", new RuntimeException(mensagem)));

            assertEquals("email", erroAoCadastrar(cadastroValido()).getCampo());
        }
    }

    @Test
    void outraViolacaoDeIntegridadeNaoViraErroDeEmail() {
        DataIntegrityViolationException original = new DataIntegrityViolationException("integridade",
                new RuntimeException("ERROR: null value in column \"nome\" violates not-null constraint\n"
                        + "  Detail: Failing row contains (1, email@c3t.com, null)."));
        when(repository.saveAndFlush(any(Administrador.class))).thenThrow(original);

        DataIntegrityViolationException lancada = assertThrows(DataIntegrityViolationException.class,
                () -> service.cadastrar(cadastroValido()));

        assertSame(original, lancada);
    }

    @Test
    void listaOrdenadaPorNomeFiltrandoPorBuscaEPerfil() {
        existente("carla dias", "carla@c3t.com", TipoAdmin.ATENDENTE, false);
        existente("Ana Souza", "ana@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        existente("Bruno Lima", "bruno@c3t.com", TipoAdmin.ATENDENTE, true);

        assertEquals(List.of("Ana Souza", "Bruno Lima", "carla dias"),
                service.listar(null, null).stream().map(UsuarioInternoResponseDTO::nome).toList());
        assertEquals(List.of("Bruno Lima"),
                service.listar("BRUNO", null).stream().map(UsuarioInternoResponseDTO::nome).toList());
        assertEquals(List.of("Ana Souza"),
                service.listar("c3t.com", "administrador").stream().map(UsuarioInternoResponseDTO::nome).toList());
        assertEquals(2, service.listar("", "ATENDENTE").size());
        assertEquals("perfil", assertThrows(ValidacaoException.class, () -> service.listar(null, "GERENTE")).getCampo());
    }

    @Test
    void buscaPorIdEDaErroQuandoNaoExiste() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);

        assertEquals("Ana", service.buscar(ana.getId()).nome());
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscar(99L));
        assertThrows(RecursoNaoEncontradoException.class,
                () -> service.atualizar(99L, cadastroValido(), 1L));
    }

    @Test
    void atualizaDadosMantendoASenhaQuandoNaoInformada() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);
        String hashAntigo = ana.getSenhaHash();

        UsuarioInternoResponseDTO atualizado = service.atualizar(ana.getId(),
                requisicao("Ana Souza", "ANA.SOUZA@c3t.com", "ATENDENTE", "  ", null), 99L);

        assertEquals("Ana Souza", atualizado.nome());
        assertEquals("ana.souza@c3t.com", atualizado.email());
        assertEquals(hashAntigo, ana.getSenhaHash());
        verify(tokenAcessoService, never()).revogarTodos(anyLong());
    }

    @Test
    void trocarASenhaRevogaOsTokensDoUsuario() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);

        service.atualizar(ana.getId(), requisicao("Ana", "ana@c3t.com", "ATENDENTE", "novasenha", null), 99L);

        assertTrue(encoder.matches("novasenha", ana.getSenhaHash()));
        verify(tokenAcessoService).revogarTodos(ana.getId());
    }

    @Test
    void recusaSenhaCurtaNaEdicaoEEmailDeOutroUsuario() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);
        existente("Bruno", "bruno@c3t.com", TipoAdmin.ATENDENTE, true);

        assertEquals("senha", assertThrows(ValidacaoException.class, () -> service.atualizar(ana.getId(),
                requisicao("Ana", "ana@c3t.com", "ATENDENTE", "123", null), 99L)).getCampo());
        assertEquals("email", assertThrows(ValidacaoException.class, () -> service.atualizar(ana.getId(),
                requisicao("Ana", "bruno@c3t.com", "ATENDENTE", null, null), 99L)).getCampo());
    }

    @Test
    void desativarPelaEdicaoRevogaTokensEPreservaQuandoAtivoNaoVem() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);

        service.atualizar(ana.getId(), requisicao("Ana", "ana@c3t.com", "ATENDENTE", null, null), 99L);
        assertTrue(ana.isAtivo());

        UsuarioInternoResponseDTO atualizado = service.atualizar(ana.getId(),
                requisicao("Ana", "ana@c3t.com", "ATENDENTE", null, false), 99L);

        assertFalse(atualizado.ativo());
        verify(tokenAcessoService).revogarTodos(ana.getId());
    }

    @Test
    void naoDesativaASiMesmoNemPelaEdicao() {
        Administrador chefe = existente("Chefe", "chefe@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        existente("Outro", "outro@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        assertThrows(ValidacaoException.class, () -> service.desativar(chefe.getId(), chefe.getId()));
        assertThrows(ValidacaoException.class, () -> service.atualizar(chefe.getId(),
                requisicao("Chefe", "chefe@c3t.com", "ADMINISTRADOR", null, false), chefe.getId()));

        assertTrue(chefe.isAtivo());
        verify(tokenAcessoService, never()).revogarTodos(anyLong());
    }

    @Test
    void naoDesativaNemRebaixaOUltimoAdministradorAtivo() {
        Administrador unico = existente("Chefe", "chefe@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        existente("Antigo", "antigo@c3t.com", TipoAdmin.ADMINISTRADOR, false);
        existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);

        assertThrows(ValidacaoException.class, () -> service.desativar(unico.getId(), 99L));
        assertThrows(ValidacaoException.class, () -> service.atualizar(unico.getId(),
                requisicao("Chefe", "chefe@c3t.com", "ATENDENTE", null, null), 99L));

        assertTrue(unico.isAtivo());
        assertEquals(TipoAdmin.ADMINISTRADOR, unico.getTipo());
    }

    @Test
    void rebaixaEDesativaAdministradorQuandoHaOutroAtivo() {
        Administrador primeiro = existente("Primeiro", "primeiro@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        Administrador segundo = existente("Segundo", "segundo@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        service.atualizar(primeiro.getId(), requisicao("Primeiro", "primeiro@c3t.com", "ATENDENTE", null, null), segundo.getId());
        assertEquals(TipoAdmin.ATENDENTE, primeiro.getTipo());

        assertThrows(ValidacaoException.class, () -> service.desativar(segundo.getId(), 99L));
    }

    @Test
    void naoMudaOProprioPerfilNemSendoAdministradorComOutroAtivo() {
        Administrador primeiro = existente("Primeiro", "primeiro@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        existente("Segundo", "segundo@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        ValidacaoException erro = assertThrows(ValidacaoException.class, () -> service.atualizar(primeiro.getId(),
                requisicao("Primeiro", "primeiro@c3t.com", "ATENDENTE", null, null), primeiro.getId()));

        assertEquals("tipo", erro.getCampo());
        assertEquals(TipoAdmin.ADMINISTRADOR, primeiro.getTipo());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void administradorPodeEditarOutrosDadosDoProprioUsuarioMantendoOPerfil() {
        Administrador chefe = existente("Chefe", "chefe@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        UsuarioInternoResponseDTO atualizado = service.atualizar(chefe.getId(),
                requisicao("Chefe Geral", "chefe@c3t.com", "ADMINISTRADOR", null, null), chefe.getId());

        assertEquals("Chefe Geral", atualizado.nome());
        assertEquals(TipoAdmin.ADMINISTRADOR, atualizado.tipo());
    }

    @Test
    void checagemDoUltimoAdministradorUsaAConsultaComBloqueioAntesDeGravar() {
        Administrador primeiro = existente("Primeiro", "primeiro@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        Administrador segundo = existente("Segundo", "segundo@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        service.desativar(segundo.getId(), primeiro.getId());

        InOrder ordem = inOrder(repository);
        ordem.verify(repository).findAtivosPorTipoComBloqueio(TipoAdmin.ADMINISTRADOR);
        ordem.verify(repository).saveAndFlush(segundo);
        verify(repository, never()).findAll();
    }

    @Test
    void depoisDeDesativarUmAdministradorOOutroPassaAserOUltimo() {
        Administrador primeiro = existente("Primeiro", "primeiro@c3t.com", TipoAdmin.ADMINISTRADOR, true);
        Administrador segundo = existente("Segundo", "segundo@c3t.com", TipoAdmin.ADMINISTRADOR, true);

        service.desativar(segundo.getId(), primeiro.getId());

        assertThrows(ValidacaoException.class, () -> service.desativar(primeiro.getId(), 99L));
        assertTrue(primeiro.isAtivo());
    }

    @Test
    void desativaUsuarioRevogandoTodosOsTokens() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, true);

        UsuarioInternoResponseDTO resposta = service.desativar(ana.getId(), 99L);

        assertFalse(resposta.ativo());
        assertFalse(ana.isAtivo());
        verify(tokenAcessoService).revogarTodos(ana.getId());
    }

    @Test
    void desativarDeNovoNaoRepeteARevogacao() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, false);

        assertFalse(service.desativar(ana.getId(), 99L).ativo());

        verify(tokenAcessoService, never()).revogarTodos(anyLong());
    }

    @Test
    void ativaUsuarioDesativado() {
        Administrador ana = existente("Ana", "ana@c3t.com", TipoAdmin.ATENDENTE, false);

        assertTrue(service.ativar(ana.getId()).ativo());
        assertTrue(ana.isAtivo());
    }

    @Test
    void usuarioAntigoSemCampoAtivoContaComoAtivo() {
        Administrador antigo = new Administrador();
        antigo.setId(7L);
        antigo.setNome("Antigo");
        antigo.setEmail("antigo@c3t.com");
        antigo.setTipo(TipoAdmin.ADMINISTRADOR);
        banco.add(antigo);

        assertTrue(service.buscar(7L).ativo());
    }
}
