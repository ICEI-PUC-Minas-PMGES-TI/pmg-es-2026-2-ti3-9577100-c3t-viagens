package backend.backend.controller;

import backend.backend.dto.FornecedorAtivoRequestDTO;
import backend.backend.dto.FornecedorRequestDTO;
import backend.backend.dto.FornecedorResponseDTO;
import backend.backend.dto.FornecedorResumoDTO;
import backend.backend.model.Fornecedor;
import backend.backend.service.FornecedorService;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/fornecedores")
public class FornecedorController {

    private final FornecedorService fornecedorService;

    public FornecedorController(FornecedorService fornecedorService) {
        this.fornecedorService = fornecedorService;
    }

    @GetMapping
    public ResponseEntity<List<FornecedorResponseDTO>> listar() {
        return ResponseEntity.ok(fornecedorService.listar().stream()
                .map(FornecedorResponseDTO::de)
                .toList());
    }

    @GetMapping("/similares")
    public ResponseEntity<List<FornecedorResumoDTO>> similares(
            @RequestParam(required = false) String nome,
            @RequestParam(required = false) Long ignorarId) {
        return ResponseEntity.ok(fornecedorService.similares(nome, ignorarId).stream()
                .map(FornecedorResumoDTO::de)
                .toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<FornecedorResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(FornecedorResponseDTO.de(fornecedorService.buscarPorId(id)));
    }

    @PostMapping
    public ResponseEntity<FornecedorResponseDTO> cadastrar(@RequestBody FornecedorRequestDTO dto) {
        Fornecedor fornecedor = fornecedorService.cadastrar(dto);

        return ResponseEntity.created(URI.create("/api/fornecedores/" + fornecedor.getId()))
                .body(FornecedorResponseDTO.de(fornecedor));
    }

    @PutMapping("/{id}")
    public ResponseEntity<FornecedorResponseDTO> atualizar(
            @PathVariable Long id, @RequestBody FornecedorRequestDTO dto) {
        return ResponseEntity.ok(FornecedorResponseDTO.de(fornecedorService.atualizar(id, dto)));
    }

    @PatchMapping("/{id}/ativo")
    public ResponseEntity<FornecedorResponseDTO> alterarAtivo(
            @PathVariable Long id, @RequestBody FornecedorAtivoRequestDTO dto) {
        Boolean ativo = dto == null ? null : dto.ativo();
        return ResponseEntity.ok(FornecedorResponseDTO.de(fornecedorService.alterarAtivo(id, ativo)));
    }
}
