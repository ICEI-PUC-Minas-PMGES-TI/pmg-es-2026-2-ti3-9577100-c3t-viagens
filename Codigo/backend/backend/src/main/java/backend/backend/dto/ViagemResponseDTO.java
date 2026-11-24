package backend.backend.dto;

import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusViagem;
import backend.backend.model.Viagem;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Representacao da viagem/reserva devolvida pela API, para nao expor a
 * entidade diretamente. O status nunca vem nulo. O fornecedorId e nulo
 * quando a viagem nao esta vinculada a um fornecedor cadastrado.
 */
public record ViagemResponseDTO(
        Long id,
        Long clienteId,
        String destino,
        LocalDate dataIda,
        LocalDate dataVolta,
        ModalTransporte modalTransporte,
        String companhia,
        String fornecedorNome,
        BigDecimal valor,
        LocalDateTime criadaEm,
        StatusViagem status,
        Long fornecedorId) {

    public static ViagemResponseDTO de(Viagem viagem) {
        return new ViagemResponseDTO(
                viagem.getId(),
                viagem.getClienteId(),
                viagem.getDestino(),
                viagem.getDataIda(),
                viagem.getDataVolta(),
                viagem.getModalTransporte(),
                viagem.getCompanhia(),
                viagem.getFornecedorNome(),
                viagem.getValor(),
                viagem.getCriadaEm(),
                viagem.getStatus(),
                viagem.getFornecedorId());
    }
}
