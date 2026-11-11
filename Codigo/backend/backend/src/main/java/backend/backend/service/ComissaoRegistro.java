package backend.backend.service;

import backend.backend.enums.TipoHistoricoComissao;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Comissao;
import backend.backend.model.ComissaoHistorico;
import backend.backend.repository.ComissaoHistoricoRepository;
import backend.backend.repository.ComissaoRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class ComissaoRegistro {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final ComissaoRepository comissaoRepository;
    private final ComissaoHistoricoRepository historicoRepository;
    private final Clock clock;

    @Autowired
    public ComissaoRegistro(ComissaoRepository comissaoRepository, ComissaoHistoricoRepository historicoRepository) {
        this(comissaoRepository, historicoRepository, Clock.system(FUSO));
    }

    ComissaoRegistro(
            ComissaoRepository comissaoRepository,
            ComissaoHistoricoRepository historicoRepository,
            Clock clock) {
        this.comissaoRepository = comissaoRepository;
        this.historicoRepository = historicoRepository;
        this.clock = clock;
    }

    @Transactional
    public Comissao registrarCalculo(CalculoComissao calculo, String responsavel) {
        LocalDateTime agora = LocalDateTime.now(clock);
        Optional<Comissao> existente = comissaoRepository.findByViagemId(calculo.viagemId());
        Comissao comissao = existente.orElseGet(Comissao::new);
        if (existente.isEmpty()) {
            comissao.setViagemId(calculo.viagemId());
            comissao.setCalculadaEm(agora);
        }
        aplicar(comissao, calculo, agora);
        Comissao salva = comissaoRepository.saveAndFlush(comissao);
        TipoHistoricoComissao tipo = existente.isPresent() ? TipoHistoricoComissao.RECALCULO : TipoHistoricoComissao.CALCULO;
        historicoRepository.save(historico(salva, tipo, agora, responsavel));
        return salva;
    }

    @Transactional
    public Comissao registrarAjuste(CalculoComissao calculo, String responsavel) {
        LocalDateTime agora = LocalDateTime.now(clock);
        Comissao comissao = comissaoRepository.findByViagemId(calculo.viagemId())
                .orElseThrow(() -> new ValidacaoException("comissao", "Calcule a comissão antes de aplicar um ajuste."));
        aplicar(comissao, calculo, agora);
        Comissao salva = comissaoRepository.saveAndFlush(comissao);
        historicoRepository.save(historico(salva, TipoHistoricoComissao.AJUSTE, agora, responsavel));
        return salva;
    }

    private void aplicar(Comissao comissao, CalculoComissao calculo, LocalDateTime agora) {
        comissao.setFornecedorId(calculo.fornecedorId());
        comissao.setBaseCalculo(calculo.baseCalculo());
        comissao.setPercentualRegra(calculo.percentualRegra());
        comissao.setPercentualAplicado(calculo.percentualAplicado());
        comissao.setValor(calculo.valor());
        comissao.setPercentualAjuste(calculo.percentualAjuste());
        comissao.setJustificativa(calculo.justificativa());
        comissao.setAtualizadaEm(agora);
    }

    private ComissaoHistorico historico(
            Comissao comissao,
            TipoHistoricoComissao tipo,
            LocalDateTime agora,
            String responsavel) {
        ComissaoHistorico historico = new ComissaoHistorico();
        historico.setComissaoId(comissao.getId());
        historico.setRegistradoEm(agora);
        historico.setTipo(tipo);
        historico.setBaseCalculo(comissao.getBaseCalculo());
        historico.setPercentualRegra(comissao.getPercentualRegra());
        historico.setPercentualAjuste(comissao.getPercentualAjuste());
        historico.setPercentualAplicado(comissao.getPercentualAplicado());
        historico.setValor(comissao.getValor());
        historico.setJustificativa(comissao.getJustificativa());
        historico.setResponsavel(responsavel);
        return historico;
    }
}
