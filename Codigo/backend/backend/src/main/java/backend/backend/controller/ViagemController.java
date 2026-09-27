package backend.backend.controller;

import backend.backend.dto.ViagemRequestDTO;
import backend.backend.dto.ViagemResponseDTO;
import backend.backend.model.Viagem;
import backend.backend.service.ViagemService;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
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
}
