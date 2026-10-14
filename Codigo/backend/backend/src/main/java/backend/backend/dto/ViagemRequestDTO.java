package backend.backend.dto;

import backend.backend.enums.ModalTransporte;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Campos enviados pelo formulario de cadastro de viagem/reserva do Atendente
 * (tela Admin > Reservas > Nova viagem, UC03).
 */
public record ViagemRequestDTO(
        Long clienteId,
        String destino,      
        LocalDate dataIda,
        LocalDate dataVolta,
        ModalTransporte modalTransporte,
        String companhia,
        String fornecedorNome,
        BigDecimal valor) {
}
