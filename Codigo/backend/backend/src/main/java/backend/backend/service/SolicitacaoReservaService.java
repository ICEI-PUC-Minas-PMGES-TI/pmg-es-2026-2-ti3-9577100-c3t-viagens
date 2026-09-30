package backend.backend.service;

import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.repository.SolicitacaoReservaRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;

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

    public SolicitacaoReservaService(SolicitacaoReservaRepository solicitacaoReservaRepository) {
        this.solicitacaoReservaRepository = solicitacaoReservaRepository;
    }

    public SolicitacaoReserva criarSolicitacao(SolicitacaoReservaRequestDTO dto) {
        validar(dto);

        SolicitacaoReserva solicitacao = new SolicitacaoReserva();
        solicitacao.setClienteId(dto.clienteId());
        solicitacao.setDestino(dto.destino().trim());
        solicitacao.setDataIda(dto.dataIda());
        solicitacao.setDataVolta(dto.dataVolta());
        solicitacao.setNumPassageiros(dto.numPassageiros());
        solicitacao.setObservacoes(normalizarObservacoes(dto.observacoes()));
        solicitacao.setStatus(StatusSolicitacao.PENDENTE);
        solicitacao.setCriadaEm(LocalDateTime.now());

        return solicitacaoReservaRepository.save(solicitacao);
    }

    public List<SolicitacaoReserva> listarPorCliente(Long clienteId) {
        if (clienteId == null) {
            throw new ValidacaoException(
                    "clienteId",
                    "Informe o cliente para consultar as solicitações.");
        }

        return solicitacaoReservaRepository.findByClienteId(clienteId);
    }

    public SolicitacaoReserva atualizar(Long id, SolicitacaoReservaRequestDTO dto) {
        if (id == null || id <= 0) {
            throw new ValidacaoException("id", "Informe uma solicitação válida.");
        }

        validar(dto);

        SolicitacaoReserva solicitacao = buscarPorId(id);
        solicitacao.setClienteId(dto.clienteId());
        solicitacao.setDestino(dto.destino().trim());
        solicitacao.setDataIda(dto.dataIda());
        solicitacao.setDataVolta(dto.dataVolta());
        solicitacao.setNumPassageiros(dto.numPassageiros());
        solicitacao.setObservacoes(normalizarObservacoes(dto.observacoes()));

        return solicitacaoReservaRepository.save(solicitacao);
    }

    public void excluir(Long id) {
        SolicitacaoReserva solicitacao = buscarPorId(id);
        solicitacaoReservaRepository.delete(solicitacao);
    }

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

        SolicitacaoReserva solicitacao = buscarPorId(id);
        solicitacao.setStatus(status);
        return solicitacaoReservaRepository.save(solicitacao);
    }

    private SolicitacaoReserva buscarPorId(Long id) {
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
        if (dto.numPassageiros() < MIN_PASSAGEIROS) {
            throw new ValidacaoException(
                    "numPassageiros",
                    "A viagem deve ter pelo menos 1 passageiro.");
        }
        if (dto.numPassageiros() > MAX_PASSAGEIROS) {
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
