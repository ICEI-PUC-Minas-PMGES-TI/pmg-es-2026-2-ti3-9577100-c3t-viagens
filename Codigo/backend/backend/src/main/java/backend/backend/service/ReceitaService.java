package backend.backend.service;

import backend.backend.dto.ReceitaMensalDTO;
import backend.backend.dto.ReceitaResumoDTO;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.Viagem;
import backend.backend.repository.ViagemRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Receitas mensais e anuais do Painel Administrativo (UC08).
 *
 * A receita de uma viagem e reconhecida no mes e ano em que ela foi CADASTRADA (criadaEm),
 * nao na data da ida. Os valores sao somados com BigDecimal, sem double (RNF2), e saem com
 * 2 casas decimais.
 *
 * Le o ViagemRepository sem altera-lo e, como o DashboardService, faz as contas em memoria
 * (volume pequeno de uma agencia). Quando o status de viagem (CONFIRMADA/CANCELADA, UC03)
 * existir, viagens CANCELADAS devem deixar de contar: ver contaComoReceita.
 */
@Service
public class ReceitaService {

    private static final int ANO_MIN = 2000;
    private static final int ANO_MAX = 2100;
    private static final int ESCALA = 2;
    private static final String[] ROTULOS_MESES = {
        "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    };

    private final ViagemRepository viagemRepository;

    public ReceitaService(ViagemRepository viagemRepository) {
        this.viagemRepository = viagemRepository;
    }

    /**
     * @param ano ano consultado; nulo usa o ano atual
     */
    public ReceitaResumoDTO resumo(Integer ano) {
        int anoConsultado = ano != null ? ano : LocalDate.now().getYear();
        if (anoConsultado < ANO_MIN || anoConsultado > ANO_MAX) {
            throw new ValidacaoException("ano", "Informe um ano entre " + ANO_MIN + " e " + ANO_MAX + ".");
        }

        BigDecimal[] porMes = new BigDecimal[12];
        for (int i = 0; i < porMes.length; i++) {
            porMes[i] = BigDecimal.ZERO;
        }
        BigDecimal totalAnoAnterior = BigDecimal.ZERO;

        for (Viagem viagem : viagemRepository.findAll()) {
            if (!contaComoReceita(viagem) || viagem.getCriadaEm() == null || viagem.getValor() == null) {
                continue;
            }

            int anoDaViagem = viagem.getCriadaEm().getYear();
            if (anoDaViagem == anoConsultado) {
                int indice = viagem.getCriadaEm().getMonthValue() - 1;
                porMes[indice] = porMes[indice].add(viagem.getValor());
            } else if (anoDaViagem == anoConsultado - 1) {
                totalAnoAnterior = totalAnoAnterior.add(viagem.getValor());
            }
        }

        List<ReceitaMensalDTO> meses = new ArrayList<>();
        BigDecimal totalAno = BigDecimal.ZERO;
        for (int i = 0; i < porMes.length; i++) {
            totalAno = totalAno.add(porMes[i]);
            meses.add(new ReceitaMensalDTO(i + 1, ROTULOS_MESES[i], arredondar(porMes[i])));
        }

        return new ReceitaResumoDTO(anoConsultado, arredondar(totalAno), arredondar(totalAnoAnterior), meses);
    }

    /**
     * Ponto de extensao do UC03: hoje toda viagem conta. Depois que a viagem ganhar o status
     * (StatusViagem), trocar o corpo por:
     * return viagem.getStatus() != StatusViagem.CANCELADA;
     * (e importar backend.backend.enums.StatusViagem). Nao foi feito agora porque o status
     * ainda nao existe no projeto.
     */
    private boolean contaComoReceita(Viagem viagem) {
        return true;
    }

    private BigDecimal arredondar(BigDecimal valor) {
        return valor.setScale(ESCALA, RoundingMode.HALF_UP);
    }
}
