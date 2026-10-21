package backend.backend.service.chatbot;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;

/**
 * Utilidades para reconhecer o que o cliente escreveu, sem IA: so comparacao de texto.
 *
 * Tudo e comparado depois de normalizar (minusculas, sem acento, sem pontuacao) e por PALAVRA
 * inteira, nunca por pedaco: "visto" nao casa com "revisto". Um padrao terminado em "*" casa por
 * prefixo ("document*" casa documento, documentos, documentacao). Um padrao com espacos e uma
 * frase e casa com as palavras seguidas.
 *
 * Limite conhecido: negacao nao e tratada ("nao quero atendente" ainda casa com "atendente").
 */
public final class ChatbotTexto {

    private ChatbotTexto() {
    }

    /** Minusculas, sem acentos, so letras e digitos separados por um espaco. */
    public static String normalizar(String texto) {
        if (texto == null) {
            return "";
        }
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return semAcento.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{Nd}]+", " ").trim();
    }

    /** true se o texto (ja normalizado) casa com algum dos padroes. */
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
                // vale para palavra unica e para frase ("falar com atendente")
                return true;
            }
        }
        return false;
    }

    /** Atalho: normaliza e confere os padroes. */
    public static boolean casaTexto(String texto, String... padroes) {
        return casa(normalizar(texto), padroes);
    }
}
