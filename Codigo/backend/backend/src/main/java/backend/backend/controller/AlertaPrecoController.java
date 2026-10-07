package backend.backend.controller;

import backend.backend.dto.AlertaPrecoRequestDTO;
import backend.backend.dto.AlertaPrecoResponseDTO;
import backend.backend.exception.ErroResposta;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.model.AlertaPreco;
import backend.backend.service.AlertaPrecoService;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Alertas de preco do cliente (UC12).
 */
@RestController
@RequestMapping("/api/alertas-preco")
public class AlertaPrecoController {

    private final AlertaPrecoService alertaPrecoService;

    public AlertaPrecoController(AlertaPrecoService alertaPrecoService) {
        this.alertaPrecoService = alertaPrecoService;
    }

    @PostMapping
    public ResponseEntity<AlertaPrecoResponseDTO> criar(@RequestBody AlertaPrecoRequestDTO dto) {
        AlertaPreco alerta = alertaPrecoService.criar(dto);
        URI local = URI.create("/api/alertas-preco/" + alerta.getId());

        return ResponseEntity.created(local).body(AlertaPrecoResponseDTO.de(alerta));
    }

    @GetMapping
    public ResponseEntity<List<AlertaPrecoResponseDTO>> listarPorCliente(@RequestParam Long clienteId) {
        List<AlertaPrecoResponseDTO> alertas = alertaPrecoService.listarPorCliente(clienteId)
                .stream()
                .map(AlertaPrecoResponseDTO::de)
                .toList();

        return ResponseEntity.ok(alertas);
    }

    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<AlertaPrecoResponseDTO> cancelar(
            @PathVariable Long id,
            @RequestParam Long clienteId) {
        AlertaPreco alerta = alertaPrecoService.cancelar(id, clienteId);

        return ResponseEntity.ok(AlertaPrecoResponseDTO.de(alerta));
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
