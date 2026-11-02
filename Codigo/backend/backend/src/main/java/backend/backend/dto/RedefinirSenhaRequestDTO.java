package backend.backend.dto;

/**
 * Dados do formulario "Esqueci minha senha".
 * O cliente prova quem e informando o e-mail e o CPF cadastrados (sem envio de e-mail).
 */
public record RedefinirSenhaRequestDTO(
        String email,
        String documento,
        String novaSenha) {
}