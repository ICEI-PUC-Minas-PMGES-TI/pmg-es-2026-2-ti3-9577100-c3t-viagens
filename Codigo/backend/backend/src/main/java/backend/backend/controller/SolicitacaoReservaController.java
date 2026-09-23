package backend.backend.controller;

import backend.backend.dto.SolicitacaoReservaRequestDTO;
import backend.backend.dto.SolicitacaoReservaResponseDTO;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.service.SolicitacaoReservaService;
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
@RequestMapping("/api/solicitacoes-reserva")
public class SolicitacaoReservaController {

    private final SolicitacaoReservaService solicitacaoReservaService;

    public SolicitacaoReservaController(SolicitacaoReservaService solicitacaoReservaService) {
        this.solicitacaoReservaService = solicitacaoReservaService;
    }

    @PostMapping
    public ResponseEntity<SolicitacaoReservaResponseDTO> solicitar(@RequestBody SolicitacaoReservaRequestDTO dto) {
        SolicitacaoReserva solicitacao = solicitacaoReservaService.criarSolicitacao(dto);
        URI local = URI.create("/api/solicitacoes-reserva/" + solicitacao.getId());
        return ResponseEntity.created(local).body(SolicitacaoReservaResponseDTO.de(solicitacao));
    }

    @GetMapping
    public ResponseEntity<List<SolicitacaoReservaResponseDTO>> listarPorCliente(@RequestParam Long clienteId) {
        List<SolicitacaoReservaResponseDTO> solicitacoes = solicitacaoReservaService.listarPorCliente(clienteId)
                .stream()
                .map(SolicitacaoReservaResponseDTO::de)
                .toList();
        return ResponseEntity.ok(solicitacoes);
    }
}
