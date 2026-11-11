package backend.backend.service;

import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.dto.ViagemRequestDTO;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.model.Viagem;
import backend.backend.repository.SolicitacaoReservaRepository;
import java.math.BigDecimal;
import java.util.Objects;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras de negocio da solicitacao de reserva.
 * As restricoes de cada campo seguem o template de interface de usuario
 * (telas 02 a 04 - triagem da cotacao).
 */
@Service
public class SolicitacaoReservaService {

    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_OBSERVACOES = 500;
    private static final int MIN_PASSAGEIROS = 1;
    private static final int MAX_PASSAGEIROS = 30;

    private final SolicitacaoReservaRepository solicitacaoReservaRepository;

    private final ClienteService clienteService;
    private final ViagemService viagemService;

    public SolicitacaoReservaService(SolicitacaoReservaRepository solicitacaoReservaRepository,
            ClienteService clienteService, ViagemService viagemService) {
        this.solicitacaoReservaRepository = solicitacaoReservaRepository;
        this.clienteService = clienteService;
        this.viagemService = viagemService;
    }

    public SolicitacaoReserva criarSolicitacao(SolicitacaoReservaRequestDTO dto) {
        return criar(dto, null, null, null);
    }

    /**
     * Mesma triagem do formulario publico, mas vinculada a um pacote pronto. Guarda o nome e o
     * preco por pessoa do pacote como estavam no pedido, para uma edicao ou exclusao posterior do
     * pacote nao alterar o que o cliente solicitou. As regras de validacao sao as da triagem.
     */
    public SolicitacaoReserva criarSolicitacaoDePacote(SolicitacaoReservaRequestDTO dto, Long pacoteId,
            String pacoteNome, BigDecimal valorPorPessoa) {
        return criar(dto, pacoteId, pacoteNome, valorPorPessoa);
    }

    private SolicitacaoReserva criar(SolicitacaoReservaRequestDTO dto, Long pacoteId, String pacoteNome,
            BigDecimal valorPorPessoa) {
        validar(dto);
        if (dto.clienteId() != null) {
            clienteService.buscarPorId(dto.clienteId());
        }

        SolicitacaoReserva solicitacao = new SolicitacaoReserva();
        solicitacao.setClienteId(dto.clienteId());
        solicitacao.setDestino(dto.destino().trim());
        solicitacao.setDataIda(dto.dataIda());
        solicitacao.setDataVolta(dto.dataVolta());
        solicitacao.setNumPassageiros(dto.numPassageiros().intValueExact());
        solicitacao.setObservacoes(normalizarObservacoes(dto.observacoes()));
        solicitacao.setStatus(StatusSolicitacao.PENDENTE);
        solicitacao.setCriadaEm(LocalDateTime.now());
        solicitacao.setPacoteId(pacoteId);
        solicitacao.setPacoteNome(pacoteNome);
        solicitacao.setPacoteValorPessoa(valorPorPessoa);

        return solicitacaoReservaRepository.save(solicitacao);
    }

    public List<SolicitacaoReserva> listarPorCliente(Long clienteId) {
        if (clienteId == null || clienteId <= 0) {
            throw new ValidacaoException(
                    "clienteId",
                    "Informe o cliente para consultar as solicitações.");
        }

        return solicitacaoReservaRepository.findByClienteId(clienteId);
    }

    @Transactional
    public SolicitacaoReserva atualizar(Long id, SolicitacaoReservaRequestDTO dto) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe uma solicitação válida.");
        }

        validar(dto);

        SolicitacaoReserva solicitacao = buscarParaAtualizar(id);
        exigirAberta(solicitacao);
        // Omissao/null preserva o vinculo; outro id nao pode transferir a solicitacao.
        if (dto.clienteId() != null && !Objects.equals(dto.clienteId(), solicitacao.getClienteId())) {
            throw new ValidacaoException("clienteId", "Não é permitido trocar o cliente da solicitação."
                    + " Solicitações públicas são vinculadas ao cadastrar a viagem.");
        }
        solicitacao.setDestino(dto.destino().trim());
        solicitacao.setDataIda(dto.dataIda());
        solicitacao.setDataVolta(dto.dataVolta());
        solicitacao.setNumPassageiros(dto.numPassageiros().intValueExact());
        solicitacao.setObservacoes(normalizarObservacoes(dto.observacoes()));

        return solicitacaoReservaRepository.save(solicitacao);
    }

    @Transactional
    public void excluir(Long id) {
        SolicitacaoReserva solicitacao = buscarParaAtualizar(id);
        exigirAberta(solicitacao);
        solicitacaoReservaRepository.delete(solicitacao);
    }

    @Transactional
    public SolicitacaoReserva atualizarStatus(Long id, StatusSolicitacao status) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe uma solicitação válida.");
        }
        if (status == null) {
            throw new ValidacaoException("status", "Informe o status da solicitação.");
        }
        if (status == StatusSolicitacao.PENDENTE) {
            throw new ValidacaoException(
                    "status",
                    "O status PENDENTE é definido automaticamente na criação da solicitação.");
        }

        SolicitacaoReserva solicitacao = buscarParaAtualizar(id);
        exigirAberta(solicitacao);
        if (status == StatusSolicitacao.CONFIRMADA) {
            throw new ValidacaoException("status", "Para confirmar, complete e cadastre a viagem da solicitação.");
        }
        if (status == StatusSolicitacao.EM_ANALISE && solicitacao.getStatus() != StatusSolicitacao.PENDENTE) {
            throw new ValidacaoException("status", "A solicitação já está em análise.");
        }
        solicitacao.setStatus(status);
        return solicitacaoReservaRepository.save(solicitacao);
    }

    /** Cria a viagem e encerra a triagem na mesma transacao. O voucher aguarda o commit. */
    @Transactional
    public Viagem confirmar(Long id, ViagemRequestDTO dto) {
        SolicitacaoReserva solicitacao = buscarParaAtualizar(id);
        exigirAberta(solicitacao);
        if (solicitacao.getStatus() != StatusSolicitacao.EM_ANALISE) {
            throw new ValidacaoException("status", "Coloque a solicitação em análise antes de confirmar.");
        }
        if (solicitacao.getViagemId() != null) {
            throw new ValidacaoException("status", "Esta solicitação já possui uma viagem vinculada.");
        }
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }
        if (solicitacao.getClienteId() != null
                && !Objects.equals(solicitacao.getClienteId(), dto.clienteId())) {
            throw new ValidacaoException("clienteId", "A viagem deve pertencer ao cliente da solicitação.");
        }

        Viagem viagem = viagemService.cadastrar(dto);
        solicitacao.setClienteId(viagem.getClienteId());
        solicitacao.setViagemId(viagem.getId());
        solicitacao.setStatus(StatusSolicitacao.CONFIRMADA);
        solicitacaoReservaRepository.save(solicitacao);
        return viagem;
    }

    private void exigirAberta(SolicitacaoReserva solicitacao) {
        if (solicitacao.getStatus() != StatusSolicitacao.PENDENTE
                && solicitacao.getStatus() != StatusSolicitacao.EM_ANALISE) {
            throw new ValidacaoException("status", "Solicitações confirmadas ou canceladas não podem ser alteradas ou excluídas.");
        }
    }

    private SolicitacaoReserva buscarParaAtualizar(Long id) {
        validarId(id);
        return solicitacaoReservaRepository.buscarParaAtualizar(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Solicitação de reserva não encontrada."));
    }

    private void validarId(Long id) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe uma solicitação válida.");
        }
    }

    public SolicitacaoReserva buscarPorId(Long id) {
        validarId(id);
        return solicitacaoReservaRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException(
                        "Solicitação de reserva não encontrada."));
    }

    private void validar(SolicitacaoReservaRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.clienteId() != null && dto.clienteId() <= 0) {
            throw new ValidacaoException("clienteId", "Cliente inválido.");
        }

        if (dto.destino() == null || dto.destino().isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino da viagem.");
        }
        if (dto.destino().trim().length() > TAMANHO_MAX_DESTINO) {
            throw new ValidacaoException(
                    "destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_DESTINO + " caracteres.");
        }

        if (dto.dataIda() == null) {
            throw new ValidacaoException("dataIda", "Informe a data de ida.");
        }
        if (dto.dataIda().isBefore(LocalDate.now())) {
            throw new ValidacaoException(
                    "dataIda",
                    "A data de ida não pode ser anterior a hoje.");
        }

        if (dto.dataVolta() != null && !dto.dataVolta().isAfter(dto.dataIda())) {
            throw new ValidacaoException(
                    "dataVolta",
                    "A data de volta deve ser posterior à data de ida.");
        }

        if (dto.numPassageiros() == null) {
            throw new ValidacaoException(
                    "numPassageiros",
                    "Informe a quantidade de passageiros.");
        }
        if (dto.numPassageiros().stripTrailingZeros().scale() > 0) {
            throw new ValidacaoException("numPassageiros", "Informe uma quantidade inteira de passageiros.");
        }
        if (dto.numPassageiros().compareTo(BigDecimal.valueOf(MIN_PASSAGEIROS)) < 0) {
            throw new ValidacaoException(
                    "numPassageiros",
                    "A viagem deve ter pelo menos 1 passageiro.");
        }
        if (dto.numPassageiros().compareTo(BigDecimal.valueOf(MAX_PASSAGEIROS)) > 0) {
            throw new ValidacaoException(
                    "numPassageiros",
                    "Para grupos acima de " + MAX_PASSAGEIROS
                            + " passageiros, fale com um especialista.");
        }

        if (dto.observacoes() != null
                && dto.observacoes().trim().length() > TAMANHO_MAX_OBSERVACOES) {
            throw new ValidacaoException(
                    "observacoes",
                    "As observações devem ter no máximo "
                            + TAMANHO_MAX_OBSERVACOES + " caracteres.");
        }
    }

    private String normalizarObservacoes(String observacoes) {
        if (observacoes == null || observacoes.isBlank()) {
            return null;
        }

        return observacoes.trim();
    }
}