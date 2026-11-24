package backend.backend.dto;

import backend.backend.enums.TipoAdmin;
import backend.backend.model.Administrador;
import java.time.LocalDateTime;

public record UsuarioInternoResponseDTO(
        Long id,
        String nome,
        String email,
        TipoAdmin tipo,
        boolean ativo,
        LocalDateTime dataCadastro) {

    public static UsuarioInternoResponseDTO de(Administrador administrador) {
        return new UsuarioInternoResponseDTO(
                administrador.getId(),
                administrador.getNome(),
                administrador.getEmail(),
                administrador.getTipo(),
                administrador.isAtivo(),
                administrador.getDataCadastro());
    }
}
