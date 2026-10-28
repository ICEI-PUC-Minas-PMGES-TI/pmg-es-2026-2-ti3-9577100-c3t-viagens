package backend.backend.controller;

import backend.backend.dto.ClienteInternoRequestDTO;
import backend.backend.dto.ClienteRequestDTO;
import backend.backend.dto.ClienteResponseDTO;
import backend.backend.dto.ClienteUpdateDTO;
import backend.backend.model.Cliente;
import backend.backend.service.ClienteService;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteService clienteService;

    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    @PostMapping
    public ResponseEntity<ClienteResponseDTO> cadastrar(@RequestBody ClienteRequestDTO dto) {
        Cliente cliente = clienteService.cadastrar(dto);
        URI local = URI.create("/api/clientes/" + cliente.getId());
        return ResponseEntity.created(local).body(ClienteResponseDTO.de(cliente));
    }

    @PostMapping("/interno")
    public ResponseEntity<ClienteResponseDTO> cadastrarInterno(@RequestBody ClienteInternoRequestDTO dto) {
        Cliente cliente = clienteService.cadastrarInterno(dto);
        URI local = URI.create("/api/clientes/" + cliente.getId());
        return ResponseEntity.created(local).body(ClienteResponseDTO.de(cliente));
    }

    @GetMapping
    public ResponseEntity<List<ClienteResponseDTO>> listar() {
        List<ClienteResponseDTO> clientes = clienteService.listar().stream()
                .map(ClienteResponseDTO::de)
                .toList();
        return ResponseEntity.ok(clientes);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClienteResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(ClienteResponseDTO.de(clienteService.buscarPorId(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClienteResponseDTO> atualizar(@PathVariable Long id, @RequestBody ClienteUpdateDTO dto) {
        return ResponseEntity.ok(ClienteResponseDTO.de(clienteService.atualizar(id, dto)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        clienteService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}