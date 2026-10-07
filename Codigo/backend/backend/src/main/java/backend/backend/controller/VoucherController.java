package backend.backend.controller;

import backend.backend.dto.VoucherDocumentoDTO;
import backend.backend.dto.VoucherRequestDTO;
import backend.backend.dto.VoucherResponseDTO;
import backend.backend.enums.StatusEnvioVoucher;
import backend.backend.exception.ErroResposta;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.model.Voucher;
import backend.backend.service.VoucherService;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Vouchers de viagem (UC06).
 *
 * ATENCAO: /api/** ainda nao exige login e o clienteId vem do chamador. Como os ids de voucher
 * sao sequenciais, qualquer pessoa que informe o clienteId certo baixa o voucher (dados pessoais)
 * e qualquer pessoa pode pedir o reenvio. Isso so se resolve com autenticacao: o clienteId deve
 * passar a vir do usuario logado e o reenvio ficar restrito ao Atendente.
 */
@RestController
@RequestMapping("/api/vouchers")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    /** Emissao pelo Atendente. Idempotente: se a viagem ja tem voucher, devolve o existente. */
    @PostMapping
    public ResponseEntity<VoucherResponseDTO> emitir(@RequestBody VoucherRequestDTO dto) {
        Voucher voucher = voucherService.emitir(dto == null ? null : dto.viagemId());
        URI local = URI.create("/api/vouchers/" + voucher.getId());

        return ResponseEntity.created(local).body(VoucherResponseDTO.de(voucher));
    }

    /**
     * Area do cliente: ?clienteId=. Atendente: ?statusEnvio=FALHA para ver os que nao foram
     * enviados. Pelo menos um dos dois filtros e obrigatorio.
     */
    @GetMapping
    public ResponseEntity<List<VoucherResponseDTO>> listar(
            @RequestParam(required = false) Long clienteId,
            @RequestParam(required = false) StatusEnvioVoucher statusEnvio) {
        List<VoucherResponseDTO> vouchers = voucherService.listar(clienteId, statusEnvio)
                .stream()
                .map(VoucherResponseDTO::de)
                .toList();

        return ResponseEntity.ok(vouchers);
    }

    @GetMapping("/{id}/documento")
    public ResponseEntity<String> baixar(@PathVariable Long id, @RequestParam Long clienteId) {
        VoucherDocumentoDTO documento = voucherService.baixar(id, clienteId);

        return ResponseEntity.ok()
                .contentType(new MediaType("text", "html", java.nio.charset.StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + documento.nomeArquivo() + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(documento.html());
    }

    @PostMapping("/{id}/reenviar")
    public ResponseEntity<VoucherResponseDTO> reenviar(@PathVariable Long id) {
        return ResponseEntity.ok(VoucherResponseDTO.de(voucherService.reenviar(id)));
    }

    /**
     * O ApiExceptionHandler global ainda nao trata RecursoNaoEncontradoException (viraria 500).
     * Este tratamento local devolve 404 so para este controller; se o handler global passar a
     * tratar essa excecao, este metodo pode ser removido.
     */
    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErroResposta> naoEncontrado(RecursoNaoEncontradoException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErroResposta(null, e.getMessage()));
    }
}
