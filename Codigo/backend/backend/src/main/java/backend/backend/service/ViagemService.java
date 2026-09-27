package backend.backend.service;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Viagem;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do cadastro de viagem/reserva feito pelo Atendente
 * (UC03 - Cadastrar Viagem/Reserva).
 *
 * O calculo automatico de comissao (UC09) e a emissao de voucher (UC06), que
 * o fluxo principal do UC03 inclui, ainda dependem de modulos que nao existem
 * no backend (Fornecedores e Financeiro) e por isso nao sao feitos aqui.
 */
@Service
public class ViagemService {

    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_COMPANHIA = 120;
    private static final int TAMANHO_MAX_FORNECEDOR = 150;

    private final ViagemRepository viagemRepository;
    private final ClienteService clienteService;

    public ViagemService(ViagemRepository viagemRepository, ClienteService clienteService) {
        this.viagemRepository = viagemRepository;
        this.clienteService = clienteService;
    }

    public Viagem cadastrar(ViagemRequestDTO dto) {
        validar(dto);

        // Garante que o cliente selecionado existe (lanca 404 caso contrario).
        clienteService.buscarPorId(dto.clienteId());

        Viagem viagem = new Viagem();
        viagem.setClienteId(dto.clienteId());
        viagem.setDestino(dto.destino().trim());
        viagem.setDataIda(dto.dataIda());
        viagem.setDataVolta(dto.dataVolta());
        viagem.setModalTransporte(dto.modalTransporte());
        viagem.setCompanhia(dto.companhia().trim());
        viagem.setFornecedorNome(dto.fornecedorNome().trim());
        viagem.setValor(dto.valor());
        viagem.setCriadaEm(LocalDateTime.now());

        return viagemRepository.save(viagem);
    }

    public List<Viagem> listar() {
        return viagemRepository.findAllByOrderByCriadaEmDesc();
    }

    public List<Viagem> listarPorCliente(Long clienteId) {
        if (clienteId == null) {
            throw new ValidacaoException("clienteId", "Informe o cliente para consultar as viagens.");
        }
        return viagemRepository.findByClienteId(clienteId);
    }

    private void validar(ViagemRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.clienteId() == null) {
            throw new ValidacaoException("clienteId", "Selecione o cliente da viagem.");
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
        if (dto.dataIda().isBefore(LocalDate.now())) {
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

        if (dto.fornecedorNome() == null || dto.fornecedorNome().isBlank()) {
            throw new ValidacaoException("fornecedorNome", "Informe o fornecedor/consolidadora.");
        }
        if (dto.fornecedorNome().trim().length() > TAMANHO_MAX_FORNECEDOR) {
            throw new ValidacaoException("fornecedorNome",
                    "O fornecedor deve ter no máximo " + TAMANHO_MAX_FORNECEDOR + " caracteres.");
        }

        if (dto.valor() == null) {
            throw new ValidacaoException("valor", "Informe o valor da viagem.");
        }
        if (dto.valor().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidacaoException("valor", "O valor da viagem deve ser maior que zero.");
        }
    }
}
