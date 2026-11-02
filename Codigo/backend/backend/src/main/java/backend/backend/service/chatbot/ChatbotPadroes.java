package backend.backend.service.chatbot;

import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

public final class ChatbotPadroes {

    private ChatbotPadroes() {
    }

    private static final int MAX_DESTINOS_EM_CACHE = 500;
    private static final ConcurrentHashMap<String, Pattern> PADROES_DE_DESTINO = new ConcurrentHashMap<>();

    private static Pattern palavra(String regex) {
        return Pattern.compile("\\b(?:" + regex + ")\\b");
    }

    private static Pattern frase(String regex) {
        return Pattern.compile("^(?:" + regex + ")$");
    }

    public static final Pattern COTACAO = palavra(
            "[ck]ota{1,2}(?:c|s|ss)(?:a{1,2}o|oes)"
                    + "|[ck]ota(?:r|ndo)"
                    + "|or[cs]amentos?"
                    + "|or[cs]ar"
                    + "|reservar"
                    + "|(?:fazer|solicitar|pedir|quero|queria|desejo)\\s+(?:uma\\s+)?reservas?"
                    + "|nova\\s+reserva"
                    + "|fazer outra solicitacao");

    public static final Pattern ATENDENTE = palavra(
            "atend[ae]n?t[ei]s?"
                    + "|human[oa]s?"
                    + "|especialistas?"
                    + "|atendimento humano"
                    + "|falar com (?:alguem|uma pessoa|pessoa|a gente)");

    public static final Pattern SAUDACAO = palavra(
            "o{1,2}i{1,2}"
                    + "|o{1,2}l{1,2}a{1,2}"
                    + "|bom dia|boa tarde|boa noite"
                    + "|opa|hey");

    public static final Pattern VOO = palavra("voos?|malha aerea");

    public static final Pattern SITUACAO_DO_VOO = palavra(
            "e?status"
                    + "|situac(?:ao|oes)"
                    + "|atra[sz][a-z]{0,6}"
                    + "|horari[oa]s?"
                    + "|cancel(?:ou|aram|ad[oa]s?)"
                    + "|partiu|chegou|saiu"
                    + "|pontual(?:idade|mente)?");

    public static final Pattern ASSUNTO_DOCUMENTOS = palavra(
            "docs?"
                    + "|docu?m[ae]?ntos?"
                    + "|documentacao"
                    + "|requisitos?"
                    + "|exigencias?"
                    + "|passaportes?");

    public static final Pattern ASSUNTO_VISTOS = palavra("v[ie][sz]tos?");

    public static final Pattern ASSUNTO_DICAS = palavra("d[iy][ck]as?");

    public static final Pattern ASSUNTO_DESTINOS = palavra("destinos?");

    public static final Pattern ASSUNTO_GERAL = palavra(
            "destinos?"
                    + "|docs?|docu?m[ae]?ntos?|documentacao|requisitos?|exigencias?|passaportes?"
                    + "|v[ie][sz]tos?"
                    + "|d[iy][ck]as?");

    public static final Pattern AGRADECIMENTO_OU_CONFIRMACAO = palavra(
            "obrigad[oa]s?|brigad[oa]|valeu|vlw|si+m+|na+o+|ok|tudo bem|blz|beleza");

    public static final Pattern RESPOSTA_SIM = frase(
            "s+i+m+|confirmar|confirmo|confirmado|pode enviar|pode sim|enviar|envie");

    public static final Pattern RESPOSTA_NAO = frase("n+a+o+|nao quero|nao enviar");

    public static final Pattern SO_IDA = frase(
            "so ida|somente ida|apenas ida|sem volta|so a ida|nao volto|nao tem volta|nao quero volta");

    public static Pattern paraDestino(String nomeNormalizado) {
        if (PADROES_DE_DESTINO.size() > MAX_DESTINOS_EM_CACHE) {
            PADROES_DE_DESTINO.clear();
        }
        return PADROES_DE_DESTINO.computeIfAbsent(nomeNormalizado, ChatbotPadroes::compilarDestino);
    }

    private static Pattern compilarDestino(String nomeNormalizado) {
        StringBuilder regex = new StringBuilder("\\b");
        for (String parte : nomeNormalizado.split(" ")) {
            if (parte.isEmpty()) {
                continue;
            }
            if (regex.length() > 2) {
                regex.append("\\s+");
            }
            for (char letra : parte.toCharArray()) {
                regex.append(Pattern.quote(String.valueOf(letra))).append("{1,2}");
            }
        }
        return Pattern.compile(regex.append("\\b").toString());
    }
}
