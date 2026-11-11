package backend.backend.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import backend.backend.enums.ModalTransporte;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ViagemRequestDTOJsonTest {

    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void desserializaCorpoComFornecedorId() {
        String json = """
                {"clienteId":1,"destino":"Lisboa","dataIda":"2026-12-01","dataVolta":"2026-12-08",
                "modalTransporte":"AEREO","companhia":"TAP","fornecedorNome":"Texto","valor":5990.00,
                "fornecedorId":7}""";

        ViagemRequestDTO dto = mapper.readValue(json, ViagemRequestDTO.class);

        assertEquals(7L, dto.fornecedorId());
        assertEquals(1L, dto.clienteId());
        assertEquals("Lisboa", dto.destino());
        assertEquals(LocalDate.of(2026, 12, 1), dto.dataIda());
        assertEquals(ModalTransporte.AEREO, dto.modalTransporte());
        assertEquals(new BigDecimal("5990.00"), dto.valor());
    }

    @Test
    void desserializaCorpoSemFornecedorId() {
        String json = """
                {"clienteId":1,"destino":"Lisboa","dataIda":"2026-12-01","modalTransporte":"AEREO",
                "fornecedorNome":"CVC","valor":100}""";

        ViagemRequestDTO dto = mapper.readValue(json, ViagemRequestDTO.class);

        assertNull(dto.fornecedorId());
        assertEquals("CVC", dto.fornecedorNome());
        assertEquals(1L, dto.clienteId());
    }
}
