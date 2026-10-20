package backend.backend.service;

import backend.backend.dto.MensagemEnvioDTO;
import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusLembreteCheckin;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.CanalNaoConfiguradoException;
import backend.backend.model.Cliente;
import backend.backend.model.LembreteCheckin;
import backend.backend.model.Viagem;
import backend.backend.repository.LembreteCheckinRepository;
import backend.backend.repository.ViagemRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * Regras de negocio do lembrete de check-in (UC11). So viagens aereas.
 *
 * O processamento recebe a data de hoje por parametro (o agendador informa), o que facilita
 * os testes. A janela e "abertura <= hoje <= data de ida", e nao igualdade: assim uma viagem
 * cadastrada ja dentro da janela, ou um dia em que o agendador nao rodou, nao fica sem lembrete.
 *
 * RNF7: ENVIADO significa "entregue ao canal de envio". Nao existe fila de mensageria real, entao
 * a taxa de falha abaixo de 1% nao e medida; falhas ficam registradas por viagem (listaveis) e
 * o lote registra no log so as contagens, sem dados pessoais.
 */
@Service
public class LembreteCheckinService {

    private static final Logger LOG = LoggerFactory.getLogger(LembreteCheckinService.class);

    static final int MAX_TENTATIVAS = 3;
    private static final Pattern EMAIL_REGEX = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final LembreteCheckinRepository lembreteRepository;
    private final ViagemRepository viagemRepository;
    private final ClienteService clienteService;
    private final CanalEnvio canalEnvio;
    private final PoliticaCheckin politicaCheckin;

    public LembreteCheckinService(
            LembreteCheckinRepository lembreteRepository,
            ViagemRepository viagemRepository,
            ClienteService clienteService,
            CanalEnvio canalEnvio,
            PoliticaCheckin politicaCheckin) {
        this.lembreteRepository = lembreteRepository;
        this.viagemRepository = viagemRepository;
        this.clienteService = clienteService;
        this.canalEnvio = canalEnvio;
        this.politicaCheckin = politicaCheckin;
    }

    /**
     * Verifica as viagens aereas com check-in aberto e envia os lembretes pendentes.
     * Um erro numa viagem (cliente apagado, falha do canal) nao interrompe as demais.
     *
     * @return quantos lembretes foram enviados nesta execucao
     */
    public int processarDoDia(LocalDate hoje) {
        int enviados = 0;
        int falhas = 0;
        int semEmail = 0;

        for (Viagem viagem : viagemRepository.findAllByOrderByCriadaEmDesc()) {
            if (!checkinAberto(viagem, hoje)) {
                continue;
            }

            try {
                StatusLembreteCheckin resultado = processarViagem(viagem);
                if (resultado == StatusLembreteCheckin.ENVIADO) {
                    enviados++;
                } else if (resultado == StatusLembreteCheckin.FALHA) {
                    falhas++;
                } else if (resultado == StatusLembreteCheckin.SEM_EMAIL) {
                    semEmail++;
                }
            } catch (RuntimeException e) {
                falhas++;
                // So o id da viagem vai para o log, sem dados do cliente.
                LOG.warn("Erro ao processar o lembrete de check-in da viagem {}.", viagem.getId());
            }
        }

        if (falhas > 0 || semEmail > 0) {
            LOG.warn("Lembretes de check-in: {} enviados, {} com falha, {} sem e-mail. Veja /api/lembretes-checkin.",
                    enviados, falhas, semEmail);
        }
        return enviados;
    }

    /** Lista os lembretes para o Atendente, opcionalmente so de uma situacao (ex.: FALHA). */
    public List<LembreteCheckin> listar(StatusLembreteCheckin status) {
        if (status == null) {
            return lembreteRepository.findAllByOrderByUltimaTentativaEmDesc();
        }
        return lembreteRepository.findByStatusOrderByUltimaTentativaEmDesc(status);
    }

    private boolean checkinAberto(Viagem viagem, LocalDate hoje) {
        if (viagem.getModalTransporte() != ModalTransporte.AEREO || viagem.getDataIda() == null) {
            return false;
        }
        // Viagem cancelada nao recebe lembrete de check-in.
        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            return false;
        }
        if (viagem.getDataIda().isBefore(hoje)) {
            return false;
        }
        LocalDate abertura = viagem.getDataIda().minusDays(politicaCheckin.diasAntes(viagem.getCompanhia()));
        return !hoje.isBefore(abertura);
    }

    /** @return a situacao do lembrete apos a tentativa, ou null se nao havia nada a fazer */
    private StatusLembreteCheckin processarViagem(Viagem viagem) {
        LembreteCheckin lembrete = lembreteRepository.findByViagemId(viagem.getId()).orElse(null);

        if (lembrete != null) {
            if (lembrete.getStatus() == StatusLembreteCheckin.ENVIADO) {
                return null;
            }
            if (lembrete.getStatus() == StatusLembreteCheckin.FALHA && lembrete.getTentativas() >= MAX_TENTATIVAS) {
                return null;
            }
        } else {
            lembrete = new LembreteCheckin();
            lembrete.setViagemId(viagem.getId());
            lembrete.setTentativas(0);
        }

        Cliente cliente = clienteService.buscarPorId(viagem.getClienteId());
        lembrete.setUltimaTentativaEm(LocalDateTime.now());

        if (!emailValido(cliente.getEmail())) {
            lembrete.setStatus(StatusLembreteCheckin.SEM_EMAIL);
            salvar(lembrete);
            return StatusLembreteCheckin.SEM_EMAIL;
        }

        try {
            canalEnvio.enviar(montarMensagem(viagem, cliente));
            lembrete.setTentativas(lembrete.getTentativas() + 1);
            lembrete.setStatus(StatusLembreteCheckin.ENVIADO);
            lembrete.setEnviadoEm(LocalDateTime.now());
        } catch (CanalNaoConfiguradoException e) {
            // Sem canal real nao ha tentativa de verdade: nao gasta as tentativas, para o
            // lembrete ainda poder ser enviado quando um canal for configurado.
            lembrete.setStatus(StatusLembreteCheckin.FALHA);
        } catch (RuntimeException e) {
            lembrete.setTentativas(lembrete.getTentativas() + 1);
            lembrete.setStatus(StatusLembreteCheckin.FALHA);
        }

        salvar(lembrete);
        return lembrete.getStatus();
    }

    private void salvar(LembreteCheckin lembrete) {
        try {
            lembreteRepository.save(lembrete);
        } catch (DataIntegrityViolationException e) {
            // Outra execucao criou o registro desta viagem ao mesmo tempo; ela e quem envia.
            LOG.info("Lembrete da viagem {} ja registrado por outra execucao.", lembrete.getViagemId());
        }
    }

    private boolean emailValido(String email) {
        return email != null && !email.isBlank() && EMAIL_REGEX.matcher(email.trim()).matches();
    }

    private MensagemEnvioDTO montarMensagem(Viagem viagem, Cliente cliente) {
        String assunto = "Check-in aberto para a sua viagem a " + viagem.getDestino();
        // Texto neutro: a ida e so uma data, entao nao da para afirmar que o check-in ja abriu.
        String corpo = "Olá, " + cliente.getNome() + "! Está chegando a hora do check-in do seu voo para "
                + viagem.getDestino() + " (ida em " + viagem.getDataIda().format(FORMATO_DATA) + "). "
                + "Fique atento à abertura do check-in com a companhia " + viagem.getCompanhia() + ".";

        return new MensagemEnvioDTO(cliente.getEmail().trim(), assunto, corpo, null, null);
    }
}
