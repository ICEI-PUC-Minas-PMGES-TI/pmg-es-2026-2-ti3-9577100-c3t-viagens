package backend.backend.controller;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.dto.ViagemResponseDTO;
import backend.backend.exception.ErroResposta;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.model.Viagem;
import backend.backend.service.ViagemService;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/viagens")
public class ViagemController {

    private final ViagemService viagemService;

    public ViagemController(ViagemService viagemService) {
        this.viagemService = viagemService;
    }

    @PostMapping
    public ResponseEntity<ViagemResponseDTO> cadastrar(@RequestBody ViagemRequestDTO dto) {
        Viagem viagem = viagemService.cadastrar(dto);
        URI local = URI.create("/api/viagens/" + viagem.getId());
        return ResponseEntity.created(local).body(ViagemResponseDTO.de(viagem));
    }

    @GetMapping
    public ResponseEntity<List<ViagemResponseDTO>> listar(@RequestParam(required = false) Long clienteId) {
        List<Viagem> viagens = clienteId != null
                ? viagemService.listarPorCliente(clienteId)
                : viagemService.listar();

        List<ViagemResponseDTO> resposta = viagens.stream().map(ViagemResponseDTO::de).toList();
        return ResponseEntity.ok(resposta);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ViagemResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(ViagemResponseDTO.de(viagemService.buscarPorId(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ViagemResponseDTO> atualizar(
            @PathVariable Long id,
            @RequestBody ViagemRequestDTO dto) {
        return ResponseEntity.ok(ViagemResponseDTO.de(viagemService.atualizar(id, dto)));
    }

    @PatchMapping("/{id}/cancelar")
    public ResponseEntity<ViagemResponseDTO> cancelar(@PathVariable Long id) {
        return ResponseEntity.ok(ViagemResponseDTO.de(viagemService.cancelar(id)));
    }

    /**
     * O ApiExceptionHandler global ainda nao trata RecursoNaoEncontradoException (viraria 500).
     * Este tratamento local devolve 404 so para este controller (inclusive no cadastro com
     * cliente inexistente); se o handler global passar a tratar essa excecao, pode ser removido.
     */
    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErroResposta> naoEncontrado(RecursoNaoEncontradoException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErroResposta(null, e.getMessage()));
    }
}
