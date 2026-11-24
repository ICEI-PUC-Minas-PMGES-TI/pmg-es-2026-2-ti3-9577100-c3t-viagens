package backend.backend.controller;

import backend.backend.dto.ComissaoAjusteRequestDTO;
import backend.backend.dto.ComissaoCalculoRequestDTO;
import backend.backend.dto.ComissaoResponseDTO;
import backend.backend.service.ComissaoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/comissoes")
public class ComissaoController {

    private final ComissaoService comissaoService;

    public ComissaoController(ComissaoService comissaoService) {
        this.comissaoService = comissaoService;
    }

    @GetMapping("/viagem/{viagemId}")
    public ResponseEntity<ComissaoResponseDTO> consultar(@PathVariable Long viagemId) {
        return ResponseEntity.ok(comissaoService.consultar(viagemId));
    }

    @PostMapping("/viagem/{viagemId}/calcular")
    public ResponseEntity<ComissaoResponseDTO> calcular(
            @PathVariable Long viagemId,
            @RequestBody ComissaoCalculoRequestDTO dto) {
        return ResponseEntity.ok(comissaoService.calcular(viagemId, dto == null ? null : dto.responsavel()));
    }

    @PostMapping("/viagem/{viagemId}/ajuste")
    public ResponseEntity<ComissaoResponseDTO> ajustar(
            @PathVariable Long viagemId,
            @RequestBody ComissaoAjusteRequestDTO dto) {
        if (dto == null) {
            return ResponseEntity.ok(comissaoService.ajustar(viagemId, null, null, null));
        }
        return ResponseEntity.ok(comissaoService.ajustar(
                viagemId, dto.percentual(), dto.justificativa(), dto.responsavel()));
    }
}
