package backend.backend.controller;

import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.dto.SolicitacaoReservaResponseDTO;
import backend.backend.dto.ViagemRequestDTO;
import backend.backend.dto.ViagemResponseDTO;
import backend.backend.model.Viagem;
import backend.backend.enums.StatusSolicitacao;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.service.SolicitacaoReservaService;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/solicitacoes-reserva")
public class SolicitacaoReservaController {

    private final SolicitacaoReservaService solicitacaoReservaService;

    public SolicitacaoReservaController(SolicitacaoReservaService solicitacaoReservaService) {
        this.solicitacaoReservaService = solicitacaoReservaService;
    }

    @PostMapping
    public ResponseEntity<SolicitacaoReservaResponseDTO> solicitar(
            @RequestBody SolicitacaoReservaRequestDTO dto) {
        SolicitacaoReserva solicitacao = solicitacaoReservaService.criarSolicitacao(dto);
        URI local = URI.create("/api/solicitacoes-reserva/" + solicitacao.getId());

        return ResponseEntity.created(local)
                .body(SolicitacaoReservaResponseDTO.de(solicitacao));
    }

    @GetMapping
    public ResponseEntity<List<SolicitacaoReservaResponseDTO>> listarPorCliente(
            @RequestParam Long clienteId) {
        List<SolicitacaoReservaResponseDTO> solicitacoes =
                solicitacaoReservaService.listarPorCliente(clienteId)
                        .stream()
                        .map(SolicitacaoReservaResponseDTO::de)
                        .toList();

        return ResponseEntity.ok(solicitacoes);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SolicitacaoReservaResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(SolicitacaoReservaResponseDTO.de(solicitacaoReservaService.buscarPorId(id)));
    }

    @PostMapping("/{id}/confirmacao")
    public ResponseEntity<ViagemResponseDTO> confirmar(@PathVariable Long id, @RequestBody ViagemRequestDTO dto) {
        Viagem viagem = solicitacaoReservaService.confirmar(id, dto);
        return ResponseEntity.created(URI.create("/api/viagens/" + viagem.getId()))
                .body(ViagemResponseDTO.de(viagem));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SolicitacaoReservaResponseDTO> atualizar(
            @PathVariable Long id,
            @RequestBody SolicitacaoReservaRequestDTO dto) {
        SolicitacaoReserva solicitacao = solicitacaoReservaService.atualizar(id, dto);

        return ResponseEntity.ok(SolicitacaoReservaResponseDTO.de(solicitacao));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        solicitacaoReservaService.excluir(id);

        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<SolicitacaoReservaResponseDTO> atualizarStatus(
            @PathVariable Long id,
            @RequestBody StatusSolicitacao status) {
        SolicitacaoReserva solicitacao = solicitacaoReservaService.atualizarStatus(id, status);

        return ResponseEntity.ok(SolicitacaoReservaResponseDTO.de(solicitacao));
    }
}
