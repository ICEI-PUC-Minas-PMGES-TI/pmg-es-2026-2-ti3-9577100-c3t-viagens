package backend.backend.service;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.event.ViagemCadastradaEvent;
import org.springframework.context.ApplicationEventPublisher;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Fornecedor;
import backend.backend.model.Viagem;
import backend.backend.repository.FornecedorRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Autowired;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do cadastro de viagem/reserva feito pelo Atendente
 * (UC03 - Cadastrar Viagem/Reserva), incluindo consulta, edicao e cancelamento.
 *
 * O calculo automatico de comissao (UC09) ainda nao existe e nao e feito aqui. O fornecedor
 * pode ser vinculado por id (UC13) ou informado como texto livre. A emissao de voucher (UC06) e automatica:
 * o evento ViagemCadastradaEvent dispara a emissao depois do commit, quando ha transacao.
 * Falha ao emitir ou enviar o voucher nao desfaz o cadastro da viagem.
 *
 * Cadastro direto nao abre transacao de servico; a conversao de solicitacao abre a sua.
 * Edicao e cancelamento direto de viagens ainda nao possuem controle de concorrencia:
 * se uma edicao e um cancelamento chegarem ao mesmo tempo, vale a ultima gravacao, e a
 * edicao pode desfazer o cancelamento. A correcao e @Version na entidade (com default 0 na
 * coluna, por causa das linhas antigas) ou um lock; nao foi aplicada por nao ser testavel
 * sem o banco.
 */
@Service
public class ViagemService {

    private static final ZoneId FUSO_AGENCIA = ZoneId.of("America/Sao_Paulo");
    private static final BigDecimal VALOR_MAXIMO = new BigDecimal("9999999999.99");

    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_COMPANHIA = 120;
    private static final int TAMANHO_MAX_FORNECEDOR = 150;

    private final ViagemRepository viagemRepository;
    private final ClienteService clienteService;
    private final FornecedorRepository fornecedorRepository;
    private final ApplicationEventPublisher eventos;
    private final Clock clock;

    @Autowired
    public ViagemService(
            ViagemRepository viagemRepository,
            ClienteService clienteService,
            FornecedorRepository fornecedorRepository,
            ApplicationEventPublisher eventos) {
        this(viagemRepository, clienteService, fornecedorRepository, eventos, Clock.system(FUSO_AGENCIA));
    }

    // Relogio substituivel nos testes, mantendo a data comercial no fuso da agencia.
    ViagemService(ViagemRepository viagemRepository, ClienteService clienteService,
            FornecedorRepository fornecedorRepository, ApplicationEventPublisher eventos, Clock clock) {
        this.clock = clock.withZone(FUSO_AGENCIA);
        this.viagemRepository = viagemRepository;
        this.clienteService = clienteService;
        this.fornecedorRepository = fornecedorRepository;
        this.eventos = eventos;
    }

    public Viagem cadastrar(ViagemRequestDTO dto) {
        validar(dto, true);

        // Garante que o cliente selecionado existe (lanca 404 caso contrario).
        clienteService.buscarPorId(dto.clienteId());
        Fornecedor fornecedor = resolverFornecedor(dto.fornecedorId(), null);

        Viagem viagem = new Viagem();
        viagem.setClienteId(dto.clienteId());
        preencher(viagem, dto, fornecedor);
        viagem.setStatus(StatusViagem.CONFIRMADA);
        viagem.setCriadaEm(LocalDateTime.now(clock));

        Viagem salva = viagemRepository.save(viagem);

        // Com transacao, o listener emite somente depois do commit; sem ela, imediatamente.
        eventos.publishEvent(new ViagemCadastradaEvent(salva.getId()));

        return salva;
    }

    public List<Viagem> listar() {
        return viagemRepository.findAllByOrderByCriadaEmDesc();
    }

    public List<Viagem> listarPorCliente(Long clienteId) {
        if (clienteId == null || clienteId <= 0) {
            throw new ValidacaoException("clienteId", "Informe o cliente para consultar as viagens.");
        }
        return viagemRepository.findByClienteId(clienteId);
    }

    public Viagem buscarPorId(Long id) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe a viagem.");
        }
        return viagemRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
    }

    /**
     * Edita uma viagem. O cliente da viagem nao muda: clienteId pode vir nulo (mantem o atual),
     * mas se vier diferente do atual e rejeitado. Viagem cancelada nao pode ser editada.
     * A regra "ida nao pode ser anterior a hoje" so vale quando a data de ida foi alterada,
     * senao nao seria possivel corrigir outros campos de uma viagem que ja comecou.
     */
    public Viagem atualizar(Long id, ViagemRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        Viagem viagem = buscarPorId(id);

        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            throw new ValidacaoException("status", "Viagem cancelada não pode ser editada.");
        }
        if (dto.clienteId() != null && !dto.clienteId().equals(viagem.getClienteId())) {
            throw new ValidacaoException("clienteId", "O cliente da viagem não pode ser alterado.");
        }

        ViagemRequestDTO completo = new ViagemRequestDTO(
                viagem.getClienteId(),
                dto.destino(),
                dto.dataIda(),
                dto.dataVolta(),
                dto.modalTransporte(),
                dto.companhia(),
                dto.fornecedorNome(),
                dto.valor(),
                dto.fornecedorId());
        boolean idaMudou = !Objects.equals(dto.dataIda(), viagem.getDataIda());
        validar(completo, idaMudou);
        Fornecedor fornecedor = resolverFornecedor(dto.fornecedorId(), viagem.getFornecedorId());

        preencher(viagem, completo, fornecedor);

        // Ponto de extensao UC06: se os dados do voucher mudarem, reemitir/atualizar o voucher aqui.
        return viagemRepository.save(viagem);
    }

    /**
     * Cancela a viagem (o registro fica no historico do cliente com status CANCELADA).
     * Cancelar uma viagem ja cancelada e erro.
     */
    public Viagem cancelar(Long id) {
        Viagem viagem = buscarPorId(id);

        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            throw new ValidacaoException("status", "A viagem já está cancelada.");
        }

        viagem.setStatus(StatusViagem.CANCELADA);

        // O voucher e o lembrete de check-in ja ignoram viagens CANCELADAS (VoucherService e
        // LembreteCheckinService olham o status).
        return viagemRepository.save(viagem);
    }

    private Fornecedor resolverFornecedor(Long fornecedorId, Long vinculoAtual) {
        if (fornecedorId == null) {
            return null;
        }
        Fornecedor fornecedor = fornecedorRepository.findById(fornecedorId)
                .orElseThrow(() -> new ValidacaoException("fornecedorId", "Selecione um fornecedor válido."));
        if (!fornecedor.isAtivo() && !fornecedorId.equals(vinculoAtual)) {
            throw new ValidacaoException("fornecedorId", "Fornecedor inativo não pode ser vinculado a novas viagens.");
        }
        return fornecedor;
    }

    private void preencher(Viagem viagem, ViagemRequestDTO dto, Fornecedor fornecedor) {
        viagem.setDestino(dto.destino().trim());
        viagem.setDataIda(dto.dataIda());
        viagem.setDataVolta(dto.dataVolta());
        viagem.setModalTransporte(dto.modalTransporte());
        viagem.setCompanhia(dto.companhia().trim());
        if (fornecedor == null) {
            viagem.setFornecedorId(null);
            viagem.setFornecedorNome(dto.fornecedorNome().trim());
        } else {
            boolean mesmoVinculo = fornecedor.getId().equals(viagem.getFornecedorId())
                    && viagem.getFornecedorNome() != null
                    && !viagem.getFornecedorNome().isBlank();
            viagem.setFornecedorId(fornecedor.getId());
            if (!mesmoVinculo) {
                viagem.setFornecedorNome(fornecedor.getNome());
            }
        }
        viagem.setValor(dto.valor().setScale(2, RoundingMode.UNNECESSARY));
    }

    private void validar(ViagemRequestDTO dto, boolean verificarIdaNoPassado) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.clienteId() == null) {
            throw new ValidacaoException("clienteId", "Selecione o cliente da viagem.");
        }
        if (dto.clienteId() <= 0) {
            throw new ValidacaoException("clienteId", "Selecione um cliente válido.");
        }

        if (dto.destino() == null || dto.destino().isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino da viagem.");
        }
        if (dto.destino().trim().length() > TAMANHO_MAX_DESTINO) {
            throw new ValidacaoException("destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_DESTINO + " caracteres.");
        }

        if (dto.dataIda() == null) {
            throw new ValidacaoException("dataIda", "Informe a data de ida.");
        }
        if (dto.dataIda().getYear() < 1 || dto.dataIda().getYear() > 9999) {
            throw new ValidacaoException("dataIda", "Informe uma data de ida válida.");
        }
        if (dto.dataVolta() != null && (dto.dataVolta().getYear() < 1 || dto.dataVolta().getYear() > 9999)) {
            throw new ValidacaoException("dataVolta", "Informe uma data de volta válida.");
        }
        if (verificarIdaNoPassado && dto.dataIda().isBefore(LocalDate.now(clock))) {
            throw new ValidacaoException("dataIda", "A data de ida não pode ser anterior a hoje.");
        }

        if (dto.dataVolta() != null && !dto.dataVolta().isAfter(dto.dataIda())) {
            throw new ValidacaoException("dataVolta", "A data de volta deve ser posterior à data de ida.");
        }

        if (dto.modalTransporte() == null) {
            throw new ValidacaoException("modalTransporte", "Selecione o modal de transporte.");
        }

        if (dto.companhia() == null || dto.companhia().isBlank()) {
            throw new ValidacaoException("companhia", "Informe a companhia.");
        }
        if (dto.companhia().trim().length() > TAMANHO_MAX_COMPANHIA) {
            throw new ValidacaoException("companhia",
                    "A companhia deve ter no máximo " + TAMANHO_MAX_COMPANHIA + " caracteres.");
        }

        if (dto.fornecedorId() != null) {
            if (dto.fornecedorId() <= 0) {
                throw new ValidacaoException("fornecedorId", "Selecione um fornecedor válido.");
            }
        } else {
            if (dto.fornecedorNome() == null || dto.fornecedorNome().isBlank()) {
                throw new ValidacaoException("fornecedorNome", "Informe o fornecedor/consolidadora.");
            }
            if (dto.fornecedorNome().trim().length() > TAMANHO_MAX_FORNECEDOR) {
                throw new ValidacaoException("fornecedorNome",
                        "O fornecedor deve ter no máximo " + TAMANHO_MAX_FORNECEDOR + " caracteres.");
            }
        }

        if (dto.valor() == null) {
            throw new ValidacaoException("valor", "Informe o valor da viagem.");
        }
        if (dto.valor().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidacaoException("valor", "O valor da viagem deve ser maior que zero.");
        }
        if (dto.valor().stripTrailingZeros().scale() > 2) {
            throw new ValidacaoException("valor", "O valor deve ter no máximo duas casas decimais, sem fração de centavo.");
        }
        if (dto.valor().compareTo(VALOR_MAXIMO) > 0) {
            throw new ValidacaoException("valor", "O valor não pode ultrapassar R$ 9.999.999.999,99.");
        }
    }
}
