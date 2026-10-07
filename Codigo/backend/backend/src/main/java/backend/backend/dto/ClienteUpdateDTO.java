package backend.backend.dto;

/**
 * Campos enviados na atualizacao do cadastro de um cliente.
 * senha e opcional: quando nula ou em branco, a senha atual e mantida.
 */
public record ClienteUpdateDTO(
        String nome,
        String email,
        String telefone,
        String senha,
        String documento,
        String preferencias) {
}