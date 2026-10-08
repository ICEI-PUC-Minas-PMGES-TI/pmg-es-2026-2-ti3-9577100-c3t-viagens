package backend.backend.service;

import backend.backend.dto.AlertaPrecoRequestDTO;
import backend.backend.enums.StatusAlertaPreco;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.AlertaPreco;
import backend.backend.repository.AlertaPrecoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do alerta de preco (UC12).
 *
 * O monitoramento periodico de tarifas depende da API de uma consolidadora, que
 * ainda nao existe (ver CotacaoProvider). Por isso nada chama avaliar() em producao
 * por enquanto: o metodo ja esta pronto e testado para quando houver tarifas reais.
 * Tambem nao ha envio de e-mail/WhatsApp: "notificar" aqui e so a mudanca de status.
 *
 * Como /api/** ainda nao exige login, o clienteId vem do proprio chamador e pode
 * ser forjado. Conferir o dono em cancelar() so impede cancelar pelo id sozinho; nao
 * protege contra quem informa o clienteId de outro cliente (vale tambem para a
 * listagem). Quando houver token, o clienteId deve vir do usuario autenticado.
 */
@Service
public class AlertaPrecoService {

    private static final int TAMANHO_MAX_LOCAL = 120;
    private static final int VALIDADE_MAX_DIAS = 365;
    private static final int CASAS_DECIMAIS = 2;
    // Cabe na coluna valor_meta (precision 12, scale 2).
    private static final BigDecimal VALOR_MAX = new BigDecimal("9999999999.99");

    private final AlertaPrecoRepository alertaPrecoRepository;
    private final ClienteService clienteService;

    public AlertaPrecoService(AlertaPrecoRepository alertaPrecoRepository, ClienteService clienteService) {
        this.alertaPrecoRepository = alertaPrecoRepository;
        this.clienteService = clienteService;
    }

    public AlertaPreco criar(AlertaPrecoRequestDTO dto) {
        validar(dto);

        // Garante que o cliente existe (lanca 404 caso contrario).
        clienteService.buscarPorId(dto.clienteId());

        AlertaPreco alerta = new AlertaPreco();
        alerta.setClienteId(dto.clienteId());
        alerta.setOrigem(dto.origem().trim());
        alerta.setDestino(dto.destino().trim());
        // Ja validado (no maximo 2 casas); so normaliza a escala para 2 (RNF2).
        alerta.setValorMeta(dto.valorMeta().setScale(CASAS_DECIMAIS, RoundingMode.UNNECESSARY));
        alerta.setValidade(dto.validade());
        alerta.setStatus(StatusAlertaPreco.ATIVO);
        alerta.setCriadoEm(LocalDateTime.now());

        return alertaPrecoRepository.save(alerta);
    }

    /**
     * Lista os alertas do cliente, expirando antes os que ja passaram da validade
     * (fluxo "meta nunca atingida"). Sem agendador, a expiracao acontece na consulta.
     */
    public List<AlertaPreco> listarPorCliente(Long clienteId) {
        if (clienteId == null) {
            throw new ValidacaoException("clienteId", "Informe o cliente para consultar os alertas.");
        }

        List<AlertaPreco> alertas = alertaPrecoRepository.findByClienteIdOrderByCriadoEmDesc(clienteId);
        List<AlertaPreco> expirados = alertas.stream().filter(this::expirarSeVencido).toList();
        if (!expirados.isEmpty()) {
            alertaPrecoRepository.saveAll(expirados);
        }

        return alertas;
    }

    /**
     * Cancela o alerta (fluxo "cliente cancela o alerta"). O registro fica como
     * CANCELADO para preservar o historico. Alerta de outro cliente responde como
     * nao encontrado, para nao revelar que ele existe.
     */
    public AlertaPreco cancelar(Long id, Long clienteId) {
        AlertaPreco alerta = buscarDoCliente(id, clienteId);

        if (expirarSeVencido(alerta)) {
            alertaPrecoRepository.save(alerta);
        }

        if (alerta.getStatus() != StatusAlertaPreco.ATIVO) {
            throw new ValidacaoException("status", "Somente alertas ativos podem ser cancelados.");
        }

        alerta.setStatus(StatusAlertaPreco.CANCELADO);
        return alertaPrecoRepository.save(alerta);
    }

    /**
     * Compara a tarifa atual do trecho com a meta do alerta. Se o alerta esta ativo,
     * dentro da validade e a tarifa e menor ou igual a meta, ele passa a ATINGIDO.
     *
     * @return true se o alerta foi atingido nesta avaliacao
     */
    public boolean avaliar(AlertaPreco alerta, BigDecimal tarifaAtual) {
        if (alerta == null || tarifaAtual == null) {
            return false;
        }

        if (expirarSeVencido(alerta)) {
            alertaPrecoRepository.save(alerta);
            return false;
        }

        if (alerta.getStatus() != StatusAlertaPreco.ATIVO) {
            return false;
        }

        // compareTo (nao equals): 100.0 e 100.00 sao o mesmo valor.
        if (tarifaAtual.compareTo(alerta.getValorMeta()) <= 0) {
            alerta.setStatus(StatusAlertaPreco.ATINGIDO);
            alertaPrecoRepository.save(alerta);
            return true;
        }

        return false;
    }

    /** Marca como EXPIRADO um alerta ATIVO vencido. Nao grava; devolve se houve mudanca. */
    private boolean expirarSeVencido(AlertaPreco alerta) {
        if (alerta.getStatus() == StatusAlertaPreco.ATIVO && alerta.getValidade().isBefore(LocalDate.now())) {
            alerta.setStatus(StatusAlertaPreco.EXPIRADO);
            return true;
        }
        return false;
    }

    private AlertaPreco buscarDoCliente(Long id, Long clienteId) {
        if (id == null) {
            throw new ValidacaoException("id", "Informe o alerta.");
        }
        if (clienteId == null) {
            throw new ValidacaoException("clienteId", "Informe o cliente do alerta.");
        }
        return alertaPrecoRepository.findById(id)
                .filter(alerta -> clienteId.equals(alerta.getClienteId()))
                .orElseThrow(() -> new RecursoNaoEncontradoException("Alerta de preço não encontrado."));
    }

    private void validar(AlertaPrecoRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.clienteId() == null) {
            throw new ValidacaoException("clienteId", "Identifique o cliente do alerta.");
        }

        if (dto.origem() == null || dto.origem().isBlank()) {
            throw new ValidacaoException("origem", "Informe a origem.");
        }
        if (dto.origem().trim().length() > TAMANHO_MAX_LOCAL) {
            throw new ValidacaoException("origem",
                    "A origem deve ter no máximo " + TAMANHO_MAX_LOCAL + " caracteres.");
        }

        if (dto.destino() == null || dto.destino().isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino.");
        }
        if (dto.destino().trim().length() > TAMANHO_MAX_LOCAL) {
            throw new ValidacaoException("destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_LOCAL + " caracteres.");
        }
        if (dto.origem().trim().equalsIgnoreCase(dto.destino().trim())) {
            throw new ValidacaoException("destino", "O destino deve ser diferente da origem.");
        }

        if (dto.valorMeta() == null) {
            throw new ValidacaoException("valorMeta", "Informe o valor-meta.");
        }
        if (dto.valorMeta().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ValidacaoException("valorMeta", "O valor-meta deve ser maior que zero.");
        }
        if (dto.valorMeta().stripTrailingZeros().scale() > CASAS_DECIMAIS) {
            throw new ValidacaoException("valorMeta", "O valor-meta deve ter no máximo 2 casas decimais.");
        }
        if (dto.valorMeta().compareTo(VALOR_MAX) > 0) {
            throw new ValidacaoException("valorMeta", "O valor-meta informado é alto demais.");
        }

        if (dto.validade() == null) {
            throw new ValidacaoException("validade", "Informe até quando o alerta é válido.");
        }
        if (dto.validade().isBefore(LocalDate.now())) {
            throw new ValidacaoException("validade", "A validade não pode ser anterior a hoje.");
        }
        if (dto.validade().isAfter(LocalDate.now().plusDays(VALIDADE_MAX_DIAS))) {
            throw new ValidacaoException("validade",
                    "A validade deve ser de no máximo " + VALIDADE_MAX_DIAS + " dias.");
        }
    }
}
