package backend.backend.dto;

import backend.backend.enums.ModalTransporte;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Campos enviados pelo Administrador ao cadastrar ou editar um pacote de viagem.
 * duracaoNoites e BigDecimal (como numPassageiros na solicitacao) para o servico poder
 * rejeitar fracao em vez de arredondar sem avisar. ativo nulo vale true no cadastro e
 * preserva o valor atual na edicao.
 */
public record PacoteViagemRequestDTO(
        String nome,
        String destino,
        String descricao,
        BigDecimal duracaoNoites,
        ModalTransporte modalTransporte,
        String companhia,
        String fornecedorNome,
        BigDecimal valorPorPessoa,
        String itensIncluidos,
        LocalDate disponivelDe,
        LocalDate disponivelAte,
        Boolean ativo) {
}