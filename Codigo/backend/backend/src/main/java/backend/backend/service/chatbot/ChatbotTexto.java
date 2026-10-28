package backend.backend.service.chatbot;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;
import java.util.regex.Pattern;

public final class ChatbotTexto {

    private static final Pattern LETRAS_REPETIDAS = Pattern.compile("(\\p{L})\\1{2,}");
    private static final Pattern LETRAS_DOBRADAS = Pattern.compile("(\\p{L})\\1+");

    private ChatbotTexto() {
    }

    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{Nd}]+", " ").trim();
    }

    public static boolean casa(String textoNormalizado, String... padroes) {
        if (textoNormalizado == null || textoNormalizado.isEmpty()) {
            return false;
        }
        String[] palavras = textoNormalizado.split(" ");
        String comEspacos = " " + textoNormalizado + " ";
        for (String padrao : padroes) {
            if (padrao.endsWith("*")) {
                String prefixo = padrao.substring(0, padrao.length() - 1);
                if (Arrays.stream(palavras).anyMatch(p -> p.startsWith(prefixo))) {
                    return true;
                }
            } else if (comEspacos.contains(" " + padrao + " ")) {
                return true;
            }
        }
        return false;
    }

    public static boolean casa(String textoNormalizado, Pattern... padroes) {
        if (textoNormalizado == null || textoNormalizado.isEmpty()) {
            return false;
        }
        String reduzido = reduzirRepeticoes(textoNormalizado);
        String colapsado = colapsarRepeticoes(textoNormalizado);
        for (Pattern padrao : padroes) {
            if (padrao.matcher(reduzido).find() || padrao.matcher(colapsado).find()) {
                return true;
            }
        }
        return false;
    }

    public static boolean respostaInteira(String textoNormalizado, Pattern padrao) {
        if (textoNormalizado == null) {
            return false;
        }
        return padrao.matcher(reduzirRepeticoes(textoNormalizado)).matches()
                || padrao.matcher(colapsarRepeticoes(textoNormalizado)).matches();
    }

    static String reduzirRepeticoes(String texto) {
        return LETRAS_REPETIDAS.matcher(texto).replaceAll("$1$1");
    }

    static String colapsarRepeticoes(String texto) {
        return LETRAS_DOBRADAS.matcher(texto).replaceAll("$1");
    }

    public static boolean casaTexto(String texto, String... padroes) {
        return casa(normalizar(texto), padroes);
    }
}
