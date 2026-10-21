package backend.backend.service.chatbot;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;

public final class ChatbotTexto {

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

    public static boolean casaTexto(String texto, String... padroes) {
        return casa(normalizar(texto), padroes);
    }
}
