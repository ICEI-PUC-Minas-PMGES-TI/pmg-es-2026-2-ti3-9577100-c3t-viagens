package backend.backend.service;

import backend.backend.dto.ComissaoHistoricoDTO;
import backend.backend.dto.ComissaoResponseDTO;
import backend.backend.enums.StatusViagem;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Comissao;
import backend.backend.model.Fornecedor;
import backend.backend.model.Viagem;
import backend.backend.repository.ComissaoHistoricoRepository;
import backend.backend.repository.ComissaoRepository;
import backend.backend.repository.FornecedorRepository;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

@Service
public class ComissaoService {

    static final String RESPONSAVEL_SISTEMA = "Sistema";

    private static final BigDecimal CEM = new BigDecimal("100");
    private static final int TAMANHO_MAX_RESPONSAVEL = 100;
    private static final int TAMANHO_MIN_JUSTIFICATIVA = 5;
    private static final int TAMANHO_MAX_JUSTIFICATIVA = 300;

    private static final String MSG_CANCELADA = "Viagem cancelada não tem comissão.";
    private static final String MSG_NAO_CALCULADA =
            "A comissão desta viagem ainda não foi calculada. Use Recalcular para calcular.";

    private final ViagemRepository viagemRepository;
    private final FornecedorRepository fornecedorRepository;
    private final ComissaoRepository comissaoRepository;
    private final ComissaoHistoricoRepository historicoRepository;
    private final ComissaoRegistro registro;

    @Autowired
    public ComissaoService(
            ViagemRepository viagemRepository,
            FornecedorRepository fornecedorRepository,
            ComissaoRepository comissaoRepository,
            ComissaoHistoricoRepository historicoRepository,
            ComissaoRegistro registro) {
        this.viagemRepository = viagemRepository;
        this.fornecedorRepository = fornecedorRepository;
        this.comissaoRepository = comissaoRepository;
        this.historicoRepository = historicoRepository;
        this.registro = registro;
    }

    public ComissaoResponseDTO consultar(Long viagemId) {
        exigirViagemInformada(viagemId);
        Viagem viagem = buscarViagem(viagemId);
        Fornecedor fornecedor = buscarFornecedor(viagem.getFornecedorId());
        boolean cancelada = viagem.getStatus() == StatusViagem.CANCELADA;

        Optional<Comissao> existente = comissaoRepository.findByViagemId(viagemId);
        if (existente.isPresent()) {
            Comissao comissao = existente.get();
            List<ComissaoHistoricoDTO> historico = historicoRepository
                    .findByComissaoIdOrderByRegistradoEmDescIdDesc(comissao.getId())
                    .stream()
                    .map(ComissaoHistoricoDTO::de)
                    .toList();
            return ComissaoResponseDTO.calculada(
                    viagem, fornecedor, comissao, cancelada, desatualizada(viagem, fornecedor, comissao), historico);
        }

        Pendencia pendencia = cancelada
                ? new Pendencia(null, MSG_CANCELADA)
                : pendenciaDe(viagem, fornecedor).orElse(new Pendencia(null, MSG_NAO_CALCULADA));
        return ComissaoResponseDTO.pendente(viagem, fornecedor, cancelada, pendencia.motivo(), pendencia.campo());
    }

    public ComissaoResponseDTO calcular(Long viagemId, String responsavel) {
        exigirViagemInformada(viagemId);
        String quem = validarResponsavel(responsavel);
        Viagem viagem = buscarViagem(viagemId);
        exigirViagemAtiva(viagem);
        Fornecedor fornecedor = buscarFornecedor(viagem.getFornecedorId());
        exigirSemPendencia(viagem, fornecedor);

        CalculoComissao calculo = montar(viagem, fornecedor, null, null);
        gravarComRetentativa(() -> registro.registrarCalculo(calculo, quem));
        return consultar(viagemId);
    }

    public void calcularAutomatico(Long viagemId) {
        Viagem viagem = buscarViagem(viagemId);
        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            return;
        }
        Fornecedor fornecedor = buscarFornecedor(viagem.getFornecedorId());
        if (pendenciaDe(viagem, fornecedor).isPresent()) {
            return;
        }
        if (comissaoRepository.findByViagemId(viagemId).isPresent()) {
            return;
        }
        CalculoComissao calculo = montar(viagem, fornecedor, null, null);
        gravarComRetentativa(() -> registro.registrarCalculo(calculo, RESPONSAVEL_SISTEMA));
    }

    public ComissaoResponseDTO ajustar(Long viagemId, BigDecimal percentual, String justificativa, String responsavel) {
        exigirViagemInformada(viagemId);
        String quem = validarResponsavel(responsavel);
        BigDecimal ajuste = validarPercentualDoAjuste(percentual);
        String motivo = validarJustificativa(justificativa);
        Viagem viagem = buscarViagem(viagemId);
        exigirViagemAtiva(viagem);
        if (comissaoRepository.findByViagemId(viagemId).isEmpty()) {
            throw new ValidacaoException("comissao", "Calcule a comissão antes de aplicar um ajuste.");
        }
        Fornecedor fornecedor = buscarFornecedor(viagem.getFornecedorId());
        exigirSemPendencia(viagem, fornecedor);

        registro.registrarAjuste(montar(viagem, fornecedor, ajuste, motivo), quem);
        return consultar(viagemId);
    }

    private CalculoComissao montar(
            Viagem viagem,
            Fornecedor fornecedor,
            BigDecimal percentualAjuste,
            String justificativa) {
        BigDecimal base = viagem.getValor().setScale(2, RoundingMode.HALF_UP);
        BigDecimal regra = fornecedor.getPercentualComissao().setScale(2, RoundingMode.HALF_UP);
        BigDecimal aplicado = percentualAjuste != null ? percentualAjuste : regra;
        return new CalculoComissao(
                viagem.getId(),
                fornecedor.getId(),
                base,
                regra,
                percentualAjuste,
                justificativa,
                aplicado,
                calcularValor(base, aplicado));
    }

    static BigDecimal calcularValor(BigDecimal base, BigDecimal percentual) {
        return base.multiply(percentual).divide(CEM, 2, RoundingMode.HALF_UP);
    }

    private void gravarComRetentativa(Runnable gravacao) {
        try {
            gravacao.run();
        } catch (DataIntegrityViolationException e) {
            if (!colisaoDeViagemUnica(e)) {
                throw e;
            }
            gravacao.run();
        }
    }

    static boolean colisaoDeViagemUnica(Throwable erro) {
        Throwable atual = erro;
        for (int profundidade = 0; atual != null && profundidade < 10; profundidade++) {
            String mensagem = atual.getMessage();
            if (mensagem != null) {
                String texto = mensagem.toLowerCase(Locale.ROOT);
                boolean citaViagem = texto.contains("viagem_id");
                boolean ehUnicidade = texto.contains("unique") || texto.contains("duplicate")
                        || texto.contains("already exists");
                if (citaViagem && ehUnicidade) {
                    return true;
                }
            }
            atual = atual.getCause() == atual ? null : atual.getCause();
        }
        return false;
    }

    private void exigirViagemInformada(Long viagemId) {
        if (viagemId == null || viagemId <= 0) {
            throw new ValidacaoException("viagemId", "Informe a viagem.");
        }
    }

    private Viagem buscarViagem(Long viagemId) {
        return viagemRepository.findById(viagemId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Viagem não encontrada."));
    }

    private Fornecedor buscarFornecedor(Long fornecedorId) {
        if (fornecedorId == null) {
            return null;
        }
        return fornecedorRepository.findById(fornecedorId).orElse(null);
    }

    private void exigirViagemAtiva(Viagem viagem) {
        if (viagem.getStatus() == StatusViagem.CANCELADA) {
            throw new ValidacaoException("viagemId", MSG_CANCELADA);
        }
    }

    private void exigirSemPendencia(Viagem viagem, Fornecedor fornecedor) {
        pendenciaDe(viagem, fornecedor).ifPresent(pendencia -> {
            throw new ValidacaoException(pendencia.campo(), pendencia.motivo());
        });
    }

    private Optional<Pendencia> pendenciaDe(Viagem viagem, Fornecedor fornecedor) {
        if (viagem.getFornecedorId() == null) {
            return Optional.of(new Pendencia("fornecedorId",
                    "A viagem não tem fornecedor cadastrado vinculado. Vincule um fornecedor para calcular a comissão."));
        }
        if (fornecedor == null) {
            return Optional.of(new Pendencia("fornecedorId", "O fornecedor vinculado à viagem não foi encontrado."));
        }
        if (viagem.getValor() == null || viagem.getValor().signum() <= 0) {
            return Optional.of(new Pendencia("valor", "A viagem não possui um valor válido para calcular a comissão."));
        }
        BigDecimal percentual = fornecedor.getPercentualComissao();
        if (percentual == null || percentual.signum() < 0 || percentual.compareTo(CEM) > 0) {
            return Optional.of(new Pendencia("percentualComissao",
                    "O fornecedor não tem um percentual de comissão válido, entre 0 e 100."));
        }
        return Optional.empty();
    }

    private boolean desatualizada(Viagem viagem, Fornecedor fornecedor, Comissao comissao) {
        if (!Objects.equals(viagem.getFornecedorId(), comissao.getFornecedorId())) {
            return true;
        }
        if (viagem.getValor() == null || comissao.getBaseCalculo().compareTo(viagem.getValor()) != 0) {
            return true;
        }
        return fornecedor == null
                || fornecedor.getPercentualComissao() == null
                || comissao.getPercentualRegra().compareTo(fornecedor.getPercentualComissao()) != 0;
    }

    private String validarResponsavel(String responsavel) {
        String texto = responsavel == null ? "" : responsavel.trim();
        if (texto.isEmpty()) {
            throw new ValidacaoException("responsavel", "Informe o responsável.");
        }
        if (texto.length() > TAMANHO_MAX_RESPONSAVEL) {
            throw new ValidacaoException("responsavel",
                    "O responsável deve ter no máximo " + TAMANHO_MAX_RESPONSAVEL + " caracteres.");
        }
        return texto;
    }

    private BigDecimal validarPercentualDoAjuste(BigDecimal percentual) {
        if (percentual == null) {
            throw new ValidacaoException("percentual", "Informe o percentual do ajuste.");
        }
        if (percentual.signum() < 0 || percentual.compareTo(CEM) > 0) {
            throw new ValidacaoException("percentual", "O percentual deve estar entre 0 e 100.");
        }
        if (percentual.stripTrailingZeros().scale() > 2) {
            throw new ValidacaoException("percentual", "O percentual deve ter no máximo duas casas decimais.");
        }
        return percentual.setScale(2, RoundingMode.HALF_UP);
    }

    private String validarJustificativa(String justificativa) {
        String texto = justificativa == null ? "" : justificativa.trim();
        if (texto.isEmpty()) {
            throw new ValidacaoException("justificativa", "Informe a justificativa do ajuste.");
        }
        if (texto.length() < TAMANHO_MIN_JUSTIFICATIVA) {
            throw new ValidacaoException("justificativa",
                    "A justificativa deve ter ao menos " + TAMANHO_MIN_JUSTIFICATIVA + " caracteres.");
        }
        if (texto.length() > TAMANHO_MAX_JUSTIFICATIVA) {
            throw new ValidacaoException("justificativa",
                    "A justificativa deve ter no máximo " + TAMANHO_MAX_JUSTIFICATIVA + " caracteres.");
        }
        return texto;
    }

    private record Pendencia(String campo, String motivo) {
    }
}
