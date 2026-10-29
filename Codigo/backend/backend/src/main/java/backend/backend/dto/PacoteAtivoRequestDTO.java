package backend.backend.dto;

/** Corpo do PATCH que ativa ou inativa um pacote: { "ativo": true }. */
public record PacoteAtivoRequestDTO(Boolean ativo) {
}