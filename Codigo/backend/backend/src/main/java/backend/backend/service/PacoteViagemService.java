package backend.backend.service;

import backend.backend.dto.PacoteViagemRequestDTO;
import backend.backend.dto.SolicitacaoPacoteRequestDTO;
import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.PacoteViagem;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.repository.PacoteViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio dos pacotes de viagem prontos: o Administrador cadastra, o cliente
 * consulta os disponiveis e solicita um deles.
 *
 * Solicitar um pacote nao cria viagem: gera uma SolicitacaoReserva PENDENTE (com destino,
 * datas e preco do pacote) que o atendente trata no fluxo normal de solicitacoes. Por isso
 * o cliente precisa estar identificado (clienteId), para a solicitacao aparecer na area dele.
 *
 * Um pacote esta disponivel quando esta ativo e a data final de disponibilidade (se houver)
 * nao passou. A data de ida escolhida pelo cliente precisa cair dentro da janela de
 * disponibilidade do pacote.
 */
@Service
public class PacoteViagemService {

    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final BigDecimal VALOR_MAXIMO = new BigDecimal("9999999999.99");

    private static final int TAMANHO_MAX_NOME = 120;
    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_COMPANHIA = 120;
    private static final int TAMANHO_MAX_FORNECEDOR = 150;
    private static final int TAMANHO_MAX_TEXTO = 2000;
    private static final int MIN_NOITES = 1;
    private static final int MAX_NOITES = 90;

    private final PacoteViagemRepository repository;
    private final SolicitacaoReservaService solicitacaoReservaService;
    private final Clock clock;

    @Autowired
    public PacoteViagemService(PacoteViagemRepository repository,
            SolicitacaoReservaService solicitacaoReservaService) {
        this(repository, solicitacaoReservaService, Clock.system(FUSO_AGENCIA));
    }

    // Relogio substituivel nos testes, mantendo a data comercial no fuso da agencia.
    PacoteViagemService(PacoteViagemRepository repository, SolicitacaoReservaService solicitacaoReservaService,
            Clock clock) {
        this.repository = repository;
        this.solicitacaoReservaService = solicitacaoReservaService;
        this.clock = clock.withZone(FUSO_AGENCIA);
    }

    public PacoteViagem cadastrar(PacoteViagemRequestDTO dto) {
        validar(dto);

        PacoteViagem pacote = new PacoteViagem();
        preencher(pacote, dto);
        pacote.setAtivo(dto.ativo() == null || dto.ativo());
        LocalDateTime agora = LocalDateTime.now(clock);
        pacote.setCriadoEm(agora);
        pacote.setAtualizadoEm(agora);
        return repository.save(pacote);
    }

    /** Edicao completa. ativo nulo mantem a situacao atual do pacote. */
    public PacoteViagem atualizar(Long id, PacoteViagemRequestDTO dto) {
        PacoteViagem pacote = buscarPorId(id);
        validar(dto);

        preencher(pacote, dto);
        if (dto.ativo() != null) {
            pacote.setAtivo(dto.ativo());
        }
        pacote.setAtualizadoEm(LocalDateTime.now(clock));
        return repository.save(pacote);
    }

    public PacoteViagem alterarAtivo(Long id, Boolean ativo) {
        if (ativo == null) {
            throw new ValidacaoException("ativo", "Informe se o pacote fica ativo ou inativo.");
        }
        PacoteViagem pacote = buscarPorId(id);
        pacote.setAtivo(ativo);
        pacote.setAtualizadoEm(LocalDateTime.now(clock));
        return repository.save(pacote);
    }

    /**
     * Exclui o pacote. Solicitacoes ja feitas nao sao afetadas: guardam nome e preco proprios
     * e o vinculo e so um numero, sem chave estrangeira.
     */
    public void excluir(Long id) {
        repository.delete(buscarPorId(id));
    }

    /** Todos os pacotes, inclusive inativos e vencidos (painel administrativo). */
    public List<PacoteViagem> listarTodos() {
        return repository.findAllByOrderByNomeAsc();
    }

    /** Pacotes que o cliente pode ver e solicitar hoje. */
    public List<PacoteViagem> listarDisponiveis() {
        LocalDate hoje = LocalDate.now(clock);
        return repository.findByAtivoTrueOrderByNomeAsc().stream()
                .filter(pacote -> !vencido(pacote, hoje))
                .toList();
    }

    public PacoteViagem buscarPorId(Long id) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe um pacote válido.");
        }
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Pacote de viagem não encontrado."));
    }

    /** Cliente solicita o pacote: cria a solicitacao de reserva PENDENTE vinculada a ele. */
    public SolicitacaoReserva solicitar(Long pacoteId, SolicitacaoPacoteRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }
        if (dto.clienteId() == null) {
            throw new ValidacaoException("clienteId", "Entre na sua conta para solicitar um pacote.");
        }

        PacoteViagem pacote = buscarPorId(pacoteId);
        LocalDate hoje = LocalDate.now(clock);
        if (!pacote.isAtivo() || vencido(pacote, hoje)) {
            throw new ValidacaoException("pacote", "Este pacote não está mais disponível.");
        }

        if (dto.dataIda() == null) {
            throw new ValidacaoException("dataIda", "Informe a data de ida.");
        }
        validarJanela(pacote, dto.dataIda());

        SolicitacaoReservaRequestDTO pedido = new SolicitacaoReservaRequestDTO(
                dto.clienteId(),
                pacote.getDestino(),
                dto.dataIda(),
                dto.dataIda().plusDays(pacote.getDuracaoNoites()),
                dto.numPassageiros(),
                dto.observacoes());

        return solicitacaoReservaService.criarSolicitacaoDePacote(
                pedido, pacote.getId(), pacote.getNome(), pacote.getValorPorPessoa());
    }

    private boolean vencido(PacoteViagem pacote, LocalDate hoje) {
        return pacote.getDisponivelAte() != null && pacote.getDisponivelAte().isBefore(hoje);
    }

    private void validarJanela(PacoteViagem pacote, LocalDate dataIda) {
        LocalDate de = pacote.getDisponivelDe();
        LocalDate ate = pacote.getDisponivelAte();
        boolean antes = de != null && dataIda.isBefore(de);
        boolean depois = ate != null && dataIda.isAfter(ate);
        if (!antes && !depois) {
            return;
        }

        String periodo;
        if (de != null && ate != null) {
            periodo = "entre " + FORMATO_DATA.format(de) + " e " + FORMATO_DATA.format(ate);
        } else if (de != null) {
            periodo = "a partir de " + FORMATO_DATA.format(de);
        } else {
            periodo = "até " + FORMATO_DATA.format(ate);
        }
        throw new ValidacaoException("dataIda", "Este pacote tem saídas " + periodo + ".");
    }

    private void preencher(PacoteViagem pacote, PacoteViagemRequestDTO dto) {
        pacote.setNome(dto.nome().trim());
        pacote.setDestino(dto.destino().trim());
        pacote.setDescricao(normalizar(dto.descricao()));
        pacote.setDuracaoNoites(dto.duracaoNoites().intValueExact());
        pacote.setModalTransporte(dto.modalTransporte());
        pacote.setCompanhia(normalizar(dto.companhia()));
        pacote.setFornecedorNome(normalizar(dto.fornecedorNome()));
        pacote.setValorPorPessoa(dto.valorPorPessoa().setScale(2, RoundingMode.UNNECESSARY));
        pacote.setItensIncluidos(normalizar(dto.itensIncluidos()));
        pacote.setDisponivelDe(dto.disponivelDe());
        pacote.setDisponivelAte(dto.disponivelAte());
    }

    private void validar(PacoteViagemRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        exigirTexto(dto.nome(), "nome", "Informe o nome do pacote.", TAMANHO_MAX_NOME, "O nome");
        exigirTexto(dto.destino(), "destino", "Informe o destino do pacote.", TAMANHO_MAX_DESTINO, "O destino");
        limitarTexto(dto.descricao(), "descricao", TAMANHO_MAX_TEXTO, "A descrição");
        limitarTexto(dto.itensIncluidos(), "itensIncluidos", TAMANHO_MAX_TEXTO, "Os itens inclusos");
        limitarTexto(dto.companhia(), "companhia", TAMANHO_MAX_COMPANHIA, "A companhia");
        limitarTexto(dto.fornecedorNome(), "fornecedorNome", TAMANHO_MAX_FORNECEDOR, "O fornecedor");

        if (dto.duracaoNoites() == null) {
            throw new ValidacaoException("duracaoNoites", "Informe a duração do pacote em noites.");
        }
        if (dto.duracaoNoites().stripTrailingZeros().scale() > 0) {
            throw new ValidacaoException("duracaoNoites", "Informe uma quantidade inteira de noites.");
        }
        if (dto.duracaoNoites().compareTo(BigDecimal.valueOf(MIN_NOITES)) < 0
                || dto.duracaoNoites().compareTo(BigDecimal.valueOf(MAX_NOITES)) > 0) {
            throw new ValidacaoException("duracaoNoites",
                    "A duração deve ficar entre " + MIN_NOITES + " e " + MAX_NOITES + " noites.");
        }

        if (dto.modalTransporte() == null) {
            throw new ValidacaoException("modalTransporte", "Selecione o modal de transporte.");
        }

        if (dto.valorPorPessoa() == null) {
            throw new ValidacaoException("valorPorPessoa", "Informe o valor por pessoa.");
        }
        if (dto.valorPorPessoa().signum() <= 0) {
            throw new ValidacaoException("valorPorPessoa", "O valor por pessoa deve ser maior que zero.");
        }
        if (dto.valorPorPessoa().stripTrailingZeros().scale() > 2) {
            throw new ValidacaoException("valorPorPessoa",
                    "O valor deve ter no máximo duas casas decimais, sem fração de centavo.");
        }
        if (dto.valorPorPessoa().compareTo(VALOR_MAXIMO) > 0) {
            throw new ValidacaoException("valorPorPessoa", "O valor não pode ultrapassar R$ 9.999.999.999,99.");
        }

        validarAno(dto.disponivelDe(), "disponivelDe", "Informe uma data inicial válida.");
        validarAno(dto.disponivelAte(), "disponivelAte", "Informe uma data final válida.");
        if (dto.disponivelDe() != null && dto.disponivelAte() != null
                && dto.disponivelAte().isBefore(dto.disponivelDe())) {
            throw new ValidacaoException("disponivelAte",
                    "A data final de disponibilidade não pode ser anterior à inicial.");
        }
    }

    private void validarAno(LocalDate data, String campo, String mensagem) {
        if (data != null && (data.getYear() < 1 || data.getYear() > 9999)) {
            throw new ValidacaoException(campo, mensagem);
        }
    }

    private void exigirTexto(String valor, String campo, String mensagemVazio, int maximo, String artigoRotulo) {
        if (valor == null || valor.isBlank()) {
            throw new ValidacaoException(campo, mensagemVazio);
        }
        limitarTexto(valor, campo, maximo, artigoRotulo);
    }

    private void limitarTexto(String valor, String campo, int maximo, String artigoRotulo) {
        if (valor != null && valor.trim().length() > maximo) {
            throw new ValidacaoException(campo, artigoRotulo + " deve ter no máximo " + maximo + " caracteres.");
        }
    }

    private String normalizar(String texto) {
        if (texto == null || texto.isBlank()) {
            return null;
        }
        return texto.trim();
    }
}