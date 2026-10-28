package backend.backend.service;

import backend.backend.dto.ClienteFinanceiroDTO;
import backend.backend.dto.PagamentoRequestDTO;
import backend.backend.dto.PagamentoResponseDTO;
import backend.backend.dto.SolicitacaoReservaResponseDTO;
import backend.backend.dto.ViagemFinanceiroDTO;
import backend.backend.dto.ViagemResponseDTO;
import backend.backend.enums.StatusPagamento;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.model.Pagamento;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.model.Viagem;
import backend.backend.repository.ClienteRepository;
import backend.backend.repository.PagamentoRepository;
import backend.backend.repository.SolicitacaoReservaRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * Regras da tela Admin > Financeiro: lista de clientes com suas reservas e viagens e o
 * lancamento do pagamento de cada viagem (valor final, forma de pagamento, vencimento e status).
 *
 * Como o DashboardService, monta a lista em memoria (volume pequeno de uma agencia), com uma
 * consulta por tabela e sem consulta por cliente. Valores sao BigDecimal com 2 casas (RNF2).
 *
 * O lancamento e por viagem (no maximo um). Salvar cria o lancamento se nao existir e edita se
 * ja existir. Viagem CANCELADA so aceita lancamento com status CANCELADO. O ReceitaService nao
 * foi alterado: a receita continua sendo calculada pelo valor da viagem.
 */
@Service
public class FinanceiroService {

    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final BigDecimal VALOR_MAXIMO = new BigDecimal("9999999999.99");

    private final PagamentoRepository pagamentoRepository;
    private final ViagemRepository viagemRepository;
    private final ClienteRepository clienteRepository;
    private final SolicitacaoReservaRepository solicitacaoReservaRepository;
    private final Clock clock;

    @Autowired
    public FinanceiroService(
            PagamentoRepository pagamentoRepository,
            ViagemRepository viagemRepository,
            ClienteRepository clienteRepository,
            SolicitacaoReservaRepository solicitacaoReservaRepository) {
        this(pagamentoRepository, viagemRepository, clienteRepository, solicitacaoReservaRepository,
                Clock.system(FUSO_AGENCIA));
    }

    // Relogio substituivel nos testes, mantendo a data comercial no fuso da agencia.
    FinanceiroService(
            PagamentoRepository pagamentoRepository,
            ViagemRepository viagemRepository,
            ClienteRepository clienteRepository,
            SolicitacaoReservaRepository solicitacaoReservaRepository,
            Clock clock) {
        this.pagamentoRepository = pagamentoRepository;
        this.viagemRepository = viagemRepository;
        this.clienteRepository = clienteRepository;
        this.solicitacaoReservaRepository = solicitacaoReservaRepository;
        this.clock = clock.withZone(FUSO_AGENCIA);
    }

    /**
     * Clientes que tem ao menos uma reserva ou viagem, em ordem alfabetica. Clientes sem
     * nenhuma das duas nao entram, pois nao ha o que lancar no financeiro.
     */
    public List<ClienteFinanceiroDTO> listarClientes() {
        LocalDate hoje = LocalDate.now(clock);

        Map<Long, List<SolicitacaoReserva>> reservasPorCliente = solicitacaoReservaRepository.findAll().stream()
                .filter(reserva -> reserva.getClienteId() != null)
                .collect(Collectors.groupingBy(SolicitacaoReserva::getClienteId));
        Map<Long, List<Viagem>> viagensPorCliente = viagemRepository.findAll().stream()
                .collect(Collectors.groupingBy(Viagem::getClienteId));
        Map<Long, Pagamento> pagamentoPorViagem = pagamentoRepository.findAll().stream()
                .collect(Collectors.toMap(Pagamento::getViagemId, Function.identity()));

        return clienteRepository.findAll().stream()
                .filter(cliente -> reservasPorCliente.containsKey(cliente.getId())
                        || viagensPorCliente.containsKey(cliente.getId()))
                .sorted(Comparator.comparing(Cliente::getNome, String.CASE_INSENSITIVE_ORDER))
                .map(cliente -> montarCliente(
                        cliente,
                        reservasPorCliente.getOrDefault(cliente.getId(), List.of()),
                        viagensPorCliente.getOrDefault(cliente.getId(), List.of()),
                        pagamentoPorViagem,
                        hoje))
                .toList();
    }

    public PagamentoResponseDTO buscarPorViagem(Long viagemId) {
        validarId(viagemId);
        Pagamento pagamento = pagamentoRepository.findByViagemId(viagemId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Esta viagem ainda não tem lançamento financeiro."));
        return PagamentoResponseDTO.de(pagamento, LocalDate.now(clock));
    }

    /** Cria o lancamento financeiro da viagem ou, se ja existir, atualiza (modal da tela). */
    public PagamentoResponseDTO salvar(Long viagemId, PagamentoRequestDTO dto) {
        validarId(viagemId);
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        Viagem viagem = viagemRepository.findById(viagemId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
        validar(dto, viagem);

        LocalDateTime agora = LocalDateTime.now(clock);
        Pagamento pagamento = pagamentoRepository.findByViagemId(viagemId).orElse(null);
        if (pagamento == null) {
            pagamento = new Pagamento();
            pagamento.setViagemId(viagem.getId());
            pagamento.setClienteId(viagem.getClienteId());
            pagamento.setCriadoEm(agora);
        }
        pagamento.setValorFinal(dto.valorFinal().setScale(2, RoundingMode.UNNECESSARY));
        pagamento.setFormaPagamento(dto.formaPagamento());
        pagamento.setDataVencimento(dto.dataVencimento());
        pagamento.setStatus(dto.status());
        pagamento.setAtualizadoEm(agora);

        try {
            Pagamento salvo = pagamentoRepository.saveAndFlush(pagamento);
            return PagamentoResponseDTO.de(salvo, LocalDate.now(clock));
        } catch (DataIntegrityViolationException e) {
            // Dois salvamentos simultaneos da mesma viagem: a coluna viagem_id e unica.
            throw new ValidacaoException("viagemId",
                    "Esta viagem acabou de receber um lançamento financeiro. Recarregue a tela e tente novamente.");
        }
    }

    private ClienteFinanceiroDTO montarCliente(
            Cliente cliente,
            List<SolicitacaoReserva> reservas,
            List<Viagem> viagens,
            Map<Long, Pagamento> pagamentoPorViagem,
            LocalDate hoje) {
        List<SolicitacaoReservaResponseDTO> reservasDto = reservas.stream()
                .sorted(Comparator.comparing(SolicitacaoReserva::getCriadaEm,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(SolicitacaoReservaResponseDTO::de)
                .toList();

        List<ViagemFinanceiroDTO> viagensDto = viagens.stream()
                .sorted(Comparator.comparing(Viagem::getCriadaEm,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(viagem -> {
                    Pagamento pagamento = pagamentoPorViagem.get(viagem.getId());
                    return new ViagemFinanceiroDTO(
                            ViagemResponseDTO.de(viagem),
                            pagamento == null ? null : PagamentoResponseDTO.de(pagamento, hoje));
                })
                .toList();

        return new ClienteFinanceiroDTO(
                cliente.getId(),
                cliente.getNome(),
                cliente.getEmail(),
                cliente.getTelefone(),
                reservasDto,
                viagensDto);
    }

    private void validarId(Long viagemId) {
        if (viagemId == null || viagemId <= 0) {
            throw new ValidacaoException("viagemId", "Informe a viagem.");
        }
    }

    private void validar(PagamentoRequestDTO dto, Viagem viagem) {
        if (dto.valorFinal() == null) {
            throw new ValidacaoException("valorFinal", "Informe o valor final.");
        }
        if (dto.valorFinal().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidacaoException("valorFinal", "O valor final deve ser maior que zero.");
        }
        if (dto.valorFinal().stripTrailingZeros().scale() > 2) {
            throw new ValidacaoException("valorFinal",
                    "O valor deve ter no máximo duas casas decimais, sem fração de centavo.");
        }
        if (dto.valorFinal().compareTo(VALOR_MAXIMO) > 0) {
            throw new ValidacaoException("valorFinal", "O valor não pode ultrapassar R$ 9.999.999.999,99.");
        }

        if (dto.formaPagamento() == null) {
            throw new ValidacaoException("formaPagamento", "Selecione a forma de pagamento (PIX, Cartão ou Boleto).");
        }

        if (dto.dataVencimento() == null) {
            throw new ValidacaoException("dataVencimento", "Informe a data de vencimento.");
        }
        if (dto.dataVencimento().getYear() < 1 || dto.dataVencimento().getYear() > 9999) {
            throw new ValidacaoException("dataVencimento", "Informe uma data de vencimento válida.");
        }

        if (dto.status() == null) {
            throw new ValidacaoException("status", "Selecione o status do pagamento.");
        }
        if (viagem.getStatus() == StatusViagem.CANCELADA && dto.status() != StatusPagamento.CANCELADO) {
            throw new ValidacaoException("status",
                    "Viagem cancelada só pode ter o lançamento financeiro com status CANCELADO.");
        }
    }
}