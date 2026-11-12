package backend.backend.dto;

import java.util.List;

public record OpcoesRelatorioDTO(
        List<String> destinos,
        List<String> fornecedores,
        List<Modalidade> modalidades) {

    public record Modalidade(String valor, String rotulo) {
    }
}
