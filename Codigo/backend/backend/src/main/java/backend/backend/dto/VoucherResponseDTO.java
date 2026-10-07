package backend.backend.dto;

import backend.backend.enums.StatusEnvioVoucher;
import backend.backend.model.Voucher;
import java.time.LocalDateTime;

/**
 * Representacao do voucher devolvida pela API. Nao inclui e-mail nem telefone do
 * cliente, nem o motivo detalhado da falha de envio. Tambem nao inclui o clienteId:
 * como a listagem por situacao do envio e aberta e o download so confere (id, clienteId),
 * devolver os dois juntos entregaria o acesso ao documento de qualquer cliente.
 */
public record VoucherResponseDTO(
        Long id,
        Long viagemId,
        String codigo,
        LocalDateTime geradoEm,
        StatusEnvioVoucher statusEnvio,
        int tentativas,
        LocalDateTime enviadoEm) {

    public static VoucherResponseDTO de(Voucher voucher) {
        return new VoucherResponseDTO(
                voucher.getId(),
                voucher.getViagemId(),
                voucher.getCodigo(),
                voucher.getGeradoEm(),
                voucher.getStatusEnvio(),
                voucher.getTentativas(),
                voucher.getEnviadoEm());
    }
}
