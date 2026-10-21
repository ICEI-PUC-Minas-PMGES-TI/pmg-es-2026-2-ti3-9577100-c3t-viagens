package backend.backend.service;

import backend.backend.dto.MensagemEnvioDTO;
import backend.backend.event.ViagemCadastradaEvent;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import backend.backend.dto.VoucherDocumentoDTO;
import backend.backend.enums.StatusEnvioVoucher;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.CanalNaoConfiguradoException;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Cliente;
import backend.backend.model.Viagem;
import backend.backend.model.Voucher;
import backend.backend.repository.ViagemRepository;
import backend.backend.repository.VoucherRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

/**
 * Regras de negocio da emissao de voucher (UC06).
 *
 * Divergencias conscientes em relacao ao caso de uso:
 * - Reenvio automatico (fluxo "falha no envio"): a emissao tenta enviar uma unica vez; se
 *   falhar, o voucher fica FALHA e o Atendente reenvia manualmente (POST .../reenviar).
 * - "Cliente sem acesso a area do cliente": hoje todo cliente tem senha, entao esse fluxo
 *   nao acontece.
 * - WhatsApp nao existe; so ha o CanalEnvio (e-mail), ainda nao configurado.
 *
 * Seguranca: /api/** ainda nao exige login e o clienteId vem do chamador, logo pode ser
 * forjado. A conferencia do dono em baixar() so impede baixar pelo id sozinho; enquanto nao
 * houver autenticacao, quem informar o clienteId certo acessa o voucher (dados pessoais).
 * Por isso a resposta da API nao inclui o clienteId (senao a listagem por situacao entregaria
 * o par id + clienteId). O reenvio tem teto de tentativas, mas nao tem lock: duas chamadas
 * simultaneas podem enviar duas vezes; a correcao definitiva e autenticacao + @Version.
 *
 * Nao usa @Transactional de proposito (como ViagemService): o envio e uma chamada externa e
 * nao deve segurar uma transacao aberta.
 */
@Service
public class VoucherService {

    private static final Logger LOG = LoggerFactory.getLogger(VoucherService.class);

    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    // Teto de envios reais (com canal configurado) por voucher, para o reenvio nao virar spam.
    static final int MAX_TENTATIVAS = 5;
    private static final String ERRO_ENVIO = "Falha ao entregar a mensagem ao canal de envio.";

    private final VoucherRepository voucherRepository;
    private final ViagemRepository viagemRepository;
    private final ClienteService clienteService;
    private final CanalEnvio canalEnvio;

    public VoucherService(
            VoucherRepository voucherRepository,
            ViagemRepository viagemRepository,
            ClienteService clienteService,
            CanalEnvio canalEnvio) {
        this.voucherRepository = voucherRepository;
        this.viagemRepository = viagemRepository;
        this.clienteService = clienteService;
        this.canalEnvio = canalEnvio;
    }

    /**
     * Emite o voucher da viagem e tenta envia-lo. Idempotente: se a viagem ja tem voucher,
     * devolve o existente sem enviar de novo.
     */
    public Voucher emitir(Long viagemId) {
        if (viagemId == null) {
            throw new ValidacaoException("viagemId", "Informe a viagem do voucher.");
        }

        Viagem viagem = viagemRepository.findById(viagemId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
        exigirViagemAtiva(viagem);

        var existente = voucherRepository.findByViagemId(viagemId);
        if (existente.isPresent()) {
            return existente.get();
        }

        Cliente cliente = clienteService.buscarPorId(viagem.getClienteId());

        Voucher voucher = new Voucher();
        voucher.setViagemId(viagemId);
        voucher.setClienteId(viagem.getClienteId());
        voucher.setGeradoEm(LocalDateTime.now());
        voucher.setCodigo(gerarCodigo(voucher.getGeradoEm(), viagemId));
        voucher.setStatusEnvio(StatusEnvioVoucher.PENDENTE);
        voucher.setTentativas(0);

        try {
            voucher = voucherRepository.save(voucher);
        } catch (DataIntegrityViolationException e) {
            // Outra requisicao emitiu o voucher desta viagem ao mesmo tempo; usa o dela
            // (e e ela quem envia).
            return voucherRepository.findByViagemId(viagemId).orElseThrow(() -> e);
        }

        tentarEnviar(voucher, viagem, cliente);
        return voucher;
    }

    /**
     * Versao para ser chamada logo apos cadastrar a viagem (UC03 inclui UC06). Nunca lanca:
     * falha ao emitir o voucher nao pode desfazer nem quebrar o cadastro da viagem.
     */
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void aoCadastrarViagem(ViagemCadastradaEvent evento) {
        // Suspende recursos da transacao concluida; repositorios usam suas proprias transacoes.
        emitirAutomatico(evento.viagemId());
    }

    public void emitirAutomatico(Long viagemId) {
        try {
            emitir(viagemId);
        } catch (RuntimeException e) {
            // So o id da viagem vai para o log, sem dados do cliente.
            LOG.warn("Nao foi possivel emitir o voucher da viagem {}.", viagemId);
        }
    }

    /**
     * Lista vouchers por cliente (area do cliente) e/ou por situacao do envio (o Atendente
     * consulta os que ficaram em FALHA). Pelo menos um filtro e obrigatorio.
     */
    public List<Voucher> listar(Long clienteId, StatusEnvioVoucher statusEnvio) {
        if (clienteId == null && statusEnvio == null) {
            throw new ValidacaoException("clienteId", "Informe o cliente ou a situação do envio.");
        }

        if (clienteId != null) {
            List<Voucher> doCliente = voucherRepository.findByClienteIdOrderByGeradoEmDesc(clienteId);
            if (statusEnvio == null) {
                return doCliente;
            }
            return doCliente.stream().filter(v -> v.getStatusEnvio() == statusEnvio).toList();
        }

        return voucherRepository.findByStatusEnvioOrderByGeradoEmDesc(statusEnvio);
    }

    /**
     * Gera o documento para download na area do cliente. Voucher de outro cliente responde
     * como nao encontrado, para nao revelar que ele existe.
     */
    public VoucherDocumentoDTO baixar(Long id, Long clienteId) {
        if (clienteId == null) {
            throw new ValidacaoException("clienteId", "Informe o cliente do voucher.");
        }

        Voucher voucher = buscarPorId(id);
        if (!clienteId.equals(voucher.getClienteId())) {
            throw new RecursoNaoEncontradoException("Voucher não encontrado.");
        }

        Viagem viagem = viagemRepository.findById(voucher.getViagemId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
        exigirViagemAtiva(viagem);
        Cliente cliente = clienteService.buscarPorId(voucher.getClienteId());

        return new VoucherDocumentoDTO("voucher-" + voucher.getCodigo() + ".html", gerarHtml(voucher, viagem, cliente));
    }

    /**
     * Reenvia um voucher em FALHA (ou ainda PENDENTE). Voucher ja ENVIADO e devolvido como
     * esta, sem novo envio, para o endpoint nao servir de disparador de e-mail repetido.
     */
    public Voucher reenviar(Long id) {
        Voucher voucher = buscarPorId(id);

        Viagem viagem = viagemRepository.findById(voucher.getViagemId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
        exigirViagemAtiva(viagem);

        if (voucher.getStatusEnvio() == StatusEnvioVoucher.ENVIADO) {
            return voucher;
        }
        if (voucher.getTentativas() >= MAX_TENTATIVAS) {
            throw new ValidacaoException("status", "Limite de tentativas de envio atingido para este voucher.");
        }
        Cliente cliente = clienteService.buscarPorId(voucher.getClienteId());

        tentarEnviar(voucher, viagem, cliente);
        return voucher;
    }

    /** Viagem cancelada nao tem voucher valido: nao emite, nao entrega e nao reenvia. */
    private void exigirViagemAtiva(Viagem viagem) {
        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            throw new ValidacaoException("viagemId", "Viagem cancelada: não há voucher disponível.");
        }
    }

    private void tentarEnviar(Voucher voucher, Viagem viagem, Cliente cliente) {
        try {
            canalEnvio.enviar(montarMensagem(voucher, viagem, cliente));
            voucher.setTentativas(voucher.getTentativas() + 1);
            voucher.setStatusEnvio(StatusEnvioVoucher.ENVIADO);
            voucher.setEnviadoEm(LocalDateTime.now());
            voucher.setUltimoErro(null);
        } catch (CanalNaoConfiguradoException e) {
            // Sem canal real nao ha tentativa de verdade: nao gasta o limite de reenvios.
            voucher.setStatusEnvio(StatusEnvioVoucher.FALHA);
            voucher.setUltimoErro(ERRO_ENVIO);
        } catch (RuntimeException e) {
            voucher.setTentativas(voucher.getTentativas() + 1);
            // Motivo fixo: a mensagem da excecao do canal pode trazer dados pessoais.
            voucher.setStatusEnvio(StatusEnvioVoucher.FALHA);
            voucher.setUltimoErro(ERRO_ENVIO);
        }

        voucherRepository.save(voucher);
    }

    private MensagemEnvioDTO montarMensagem(Voucher voucher, Viagem viagem, Cliente cliente) {
        String assunto = "Seu voucher C3T Viagens - " + viagem.getDestino();
        String corpo = "Olá, " + cliente.getNome() + "! O voucher da sua viagem para "
                + viagem.getDestino() + " está em anexo e também disponível na sua área do cliente.";

        return new MensagemEnvioDTO(
                cliente.getEmail(),
                assunto,
                corpo,
                "voucher-" + voucher.getCodigo() + ".html",
                gerarHtml(voucher, viagem, cliente));
    }

    /** Codigo legivel e unico: C3T-AAAA-NNNN (ano da emissao e id da viagem com 4 digitos). */
    static String gerarCodigo(LocalDateTime geradoEm, Long viagemId) {
        return String.format("C3T-%d-%04d", geradoEm.getYear(), viagemId);
    }

    /**
     * Monta o HTML do voucher so com dados estaticos da reserva: nenhum status de voo (RNF1),
     * nem fornecedor ou CPF. Todo texto vindo de usuario e escapado.
     */
    static String gerarHtml(Voucher voucher, Viagem viagem, Cliente cliente) {
        String volta = viagem.getDataVolta() == null ? "—" : formatarData(viagem.getDataVolta());

        return "<!doctype html><html lang=\"pt-BR\"><head><meta charset=\"utf-8\">"
                + "<title>Voucher " + HtmlUtils.htmlEscape(voucher.getCodigo()) + "</title></head><body>"
                + "<h1>C3T Viagens - Voucher</h1>"
                + "<p><strong>Código:</strong> " + HtmlUtils.htmlEscape(voucher.getCodigo()) + "</p>"
                + "<p><strong>Passageiro:</strong> " + HtmlUtils.htmlEscape(cliente.getNome()) + "</p>"
                + "<p><strong>Destino:</strong> " + HtmlUtils.htmlEscape(viagem.getDestino()) + "</p>"
                + "<p><strong>Ida:</strong> " + formatarData(viagem.getDataIda()) + "</p>"
                + "<p><strong>Volta:</strong> " + volta + "</p>"
                + "<p><strong>Modal:</strong> " + HtmlUtils.htmlEscape(String.valueOf(viagem.getModalTransporte())) + "</p>"
                + "<p><strong>Companhia:</strong> " + HtmlUtils.htmlEscape(viagem.getCompanhia()) + "</p>"
                + "<p><strong>Valor:</strong> " + formatarValor(viagem.getValor()) + "</p>"
                + "</body></html>";
    }

    private static String formatarData(LocalDate data) {
        return data == null ? "—" : data.format(FORMATO_DATA);
    }

    private static String formatarValor(BigDecimal valor) {
        if (valor == null) {
            return "—";
        }
        return "R$ " + valor.setScale(2, RoundingMode.HALF_UP).toPlainString().replace('.', ',');
    }

    private Voucher buscarPorId(Long id) {
        if (id == null) {
            throw new ValidacaoException("id", "Informe o voucher.");
        }
        return voucherRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Voucher não encontrado."));
    }
}
