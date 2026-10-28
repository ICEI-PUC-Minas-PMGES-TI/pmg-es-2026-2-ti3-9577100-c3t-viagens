package backend.backend.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;

import backend.backend.model.Cliente;
import java.lang.reflect.RecordComponent;
import java.util.Arrays;
import org.junit.jupiter.api.Test;

class ClienteResponseDTOTest {

    private Cliente clienteComCpf(String cpf) {
        Cliente cliente = new Cliente();
        cliente.setId(7L);
        cliente.setNome("Maria");
        cliente.setEmail("maria@email.com");
        cliente.setDocumento(cpf);
        return cliente;
    }

    @Test
    void devolveSoOsDoisUltimosDigitosDoCpf() {
        ClienteResponseDTO dto = ClienteResponseDTO.de(clienteComCpf("52998224725"));

        assertEquals("***.***.***-25", dto.documentoMascarado());
    }

    @Test
    void naoExpoeOCpfCompletoEmNenhumCampo() {
        ClienteResponseDTO dto = ClienteResponseDTO.de(clienteComCpf("11144477735"));

        assertFalse(dto.toString().contains("11144477735"));
        assertFalse(dto.toString().contains("1114447"));
        assertFalse(Arrays.stream(ClienteResponseDTO.class.getRecordComponents())
                .map(RecordComponent::getName)
                .anyMatch("documento"::equals));
    }

    @Test
    void cpfLegadoGuardadoComMascaraTambemSaiMascarado() {
        assertEquals("***.***.***-25", ClienteResponseDTO.de(clienteComCpf("529.982.247-25")).documentoMascarado());
    }

    @Test
    void semCpfCadastradoNaoDevolveMascara() {
        assertNull(ClienteResponseDTO.de(clienteComCpf(null)).documentoMascarado());
        assertNull(ClienteResponseDTO.de(clienteComCpf("  ")).documentoMascarado());
    }

    @Test
    void valorForaDoPadraoNuncaVazaOConteudo() {
        assertEquals("***.***.***-**", ClienteResponseDTO.mascararDocumento("12"));
        assertEquals("***.***.***-89", ClienteResponseDTO.mascararDocumento("123456789"));
    }
}
