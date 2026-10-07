package backend.backend.service;

import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Politica de abertura do check-in por companhia aerea (UC11).
 *
 * CONFIRMAR COM A CLIENTE (Fernanda): a antecedencia real de cada companhia (LATAM, Azul,
 * GOL etc.). Nenhum valor foi inventado: o mapa abaixo comeca vazio e toda companhia usa o
 * padrao de 48 horas. Para cadastrar uma companhia, coloque no mapa o nome em minusculas e
 * as horas, por exemplo Map.of("latam", 48).
 *
 * A companhia e texto livre na viagem, entao a busca ignora maiusculas e espacos nas pontas.
 */
@Component
public class PoliticaCheckin {

    static final int HORAS_PADRAO = 48;

    // Chave: nome da companhia em minusculas, sem espacos nas pontas. Valor: horas de antecedencia.
    private static final Map<String, Integer> HORAS_POR_COMPANHIA = Map.of();

    private final Map<String, Integer> horasPorCompanhia;

    public PoliticaCheckin() {
        this(HORAS_POR_COMPANHIA);
    }

    // Visivel no pacote para os testes poderem informar um mapa proprio.
    PoliticaCheckin(Map<String, Integer> horasPorCompanhia) {
        this.horasPorCompanhia = horasPorCompanhia;
    }

    public int horasAntes(String companhia) {
        if (companhia == null) {
            return HORAS_PADRAO;
        }
        String chave = companhia.trim().toLowerCase(Locale.ROOT);
        return horasPorCompanhia.getOrDefault(chave, HORAS_PADRAO);
    }

    /** Dias antes da ida em que o check-in abre. A ida e uma data (sem hora), entao arredonda para cima. */
    public int diasAntes(String companhia) {
        return (horasAntes(companhia) + 23) / 24;
    }
}
