package backend.backend.service;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.event.ViagemCadastradaEvent;
import org.springframework.context.ApplicationEventPublisher;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Viagem;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do cadastro de viagem/reserva feito pelo Atendente
 * (UC03 - Cadastrar Viagem/Reserva), incluindo consulta, edicao e cancelamento.
 *
 * O calculo automatico de comissao (UC09) depende de modulos que ainda nao existem
 * (Fornecedores e Financeiro) e nao e feito aqui. A emissao de voucher (UC06) e automatica:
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

    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_COMPANHIA = 120;
    private static final int TAMANHO_MAX_FORNECEDOR = 150;

    private final ViagemRepository viagemRepository;
    private final ClienteService clienteService;
    private final ApplicationEventPublisher eventos;

    public ViagemService(
            ViagemRepository viagemRepository,
            ClienteService clienteService,
            ApplicationEventPublisher eventos) {
        this.viagemRepository = viagemRepository;
        this.clienteService = clienteService;
        this.eventos = eventos;
    }

    public Viagem cadastrar(ViagemRequestDTO dto) {
        validar(dto, true);

        // Garante que o cliente selecionado existe (lanca 404 caso contrario).
        clienteService.buscarPorId(dto.clienteId());

        Viagem viagem = new Viagem();
        viagem.setClienteId(dto.clienteId());
        preencher(viagem, dto);
        viagem.setStatus(StatusViagem.CONFIRMADA);
        viagem.setCriadaEm(LocalDateTime.now());

        Viagem salva = viagemRepository.save(viagem);

        // Com transacao, o listener emite somente depois do commit; sem ela, imediatamente.
        eventos.publishEvent(new ViagemCadastradaEvent(salva.getId()));

        return salva;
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

    public Viagem buscarPorId(Long id) {
        if (id == null) {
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
                dto.valor());
        boolean idaMudou = !Objects.equals(dto.dataIda(), viagem.getDataIda());
        validar(completo, idaMudou);

        preencher(viagem, completo);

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

    private void preencher(Viagem viagem, ViagemRequestDTO dto) {
        viagem.setDestino(dto.destino().trim());
        viagem.setDataIda(dto.dataIda());
        viagem.setDataVolta(dto.dataVolta());
        viagem.setModalTransporte(dto.modalTransporte());
        viagem.setCompanhia(dto.companhia().trim());
        viagem.setFornecedorNome(dto.fornecedorNome().trim());
        viagem.setValor(dto.valor());
    }

    private void validar(ViagemRequestDTO dto, boolean verificarIdaNoPassado) {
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
        if (verificarIdaNoPassado && dto.dataIda().isBefore(LocalDate.now())) {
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
