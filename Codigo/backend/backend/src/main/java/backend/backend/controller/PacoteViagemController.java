package backend.backend.controller;

import backend.backend.dto.PacoteAtivoRequestDTO;
import backend.backend.dto.PacoteViagemClienteDTO;
import backend.backend.dto.PacoteViagemRequestDTO;
import backend.backend.dto.PacoteViagemResponseDTO;
import backend.backend.dto.SolicitacaoPacoteRequestDTO;
import backend.backend.dto.SolicitacaoReservaResponseDTO;
import backend.backend.model.PacoteViagem;
import backend.backend.model.SolicitacaoReserva;
import backend.backend.service.PacoteViagemService;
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
import org.springframework.web.bind.annotation.RestController;

/**
 * Pacotes de viagem prontos.
 *
 * Cliente: GET /api/pacotes (so os disponiveis, sem dados internos) e
 * POST /api/pacotes/{id}/solicitacoes (gera uma solicitacao de reserva vinculada ao pacote).
 *
 * Administrador: tudo sob /api/pacotes/admin, mais POST/PUT/DELETE/PATCH. Como /api/** ainda
 * nao exige login, hoje qualquer pessoa consegue chamar essas rotas; quando houver
 * autenticacao, elas devem ficar restritas ao Administrador.
 */
@RestController
@RequestMapping("/api/pacotes")
public class PacoteViagemController {

    private final PacoteViagemService pacoteViagemService;

    public PacoteViagemController(PacoteViagemService pacoteViagemService) {
        this.pacoteViagemService = pacoteViagemService;
    }

    @GetMapping
    public ResponseEntity<List<PacoteViagemClienteDTO>> listarDisponiveis() {
        return ResponseEntity.ok(pacoteViagemService.listarDisponiveis().stream()
                .map(PacoteViagemClienteDTO::de)
                .toList());
    }

    @PostMapping("/{id}/solicitacoes")
    public ResponseEntity<SolicitacaoReservaResponseDTO> solicitar(
            @PathVariable Long id, @RequestBody SolicitacaoPacoteRequestDTO dto) {
        SolicitacaoReserva solicitacao = pacoteViagemService.solicitar(id, dto);

        return ResponseEntity.created(URI.create("/api/solicitacoes-reserva/" + solicitacao.getId()))
                .body(SolicitacaoReservaResponseDTO.de(solicitacao));
    }

    @GetMapping("/admin")
    public ResponseEntity<List<PacoteViagemResponseDTO>> listarTodos() {
        return ResponseEntity.ok(pacoteViagemService.listarTodos().stream()
                .map(PacoteViagemResponseDTO::de)
                .toList());
    }

    @GetMapping("/admin/{id}")
    public ResponseEntity<PacoteViagemResponseDTO> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(PacoteViagemResponseDTO.de(pacoteViagemService.buscarPorId(id)));
    }

    @PostMapping
    public ResponseEntity<PacoteViagemResponseDTO> cadastrar(@RequestBody PacoteViagemRequestDTO dto) {
        PacoteViagem pacote = pacoteViagemService.cadastrar(dto);

        return ResponseEntity.created(URI.create("/api/pacotes/admin/" + pacote.getId()))
                .body(PacoteViagemResponseDTO.de(pacote));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PacoteViagemResponseDTO> atualizar(
            @PathVariable Long id, @RequestBody PacoteViagemRequestDTO dto) {
        return ResponseEntity.ok(PacoteViagemResponseDTO.de(pacoteViagemService.atualizar(id, dto)));
    }

    /** Ativa ou inativa o pacote sem reenviar os demais campos. Corpo: { "ativo": true }. */
    @PatchMapping("/{id}/ativo")
    public ResponseEntity<PacoteViagemResponseDTO> alterarAtivo(
            @PathVariable Long id, @RequestBody PacoteAtivoRequestDTO dto) {
        Boolean ativo = dto == null ? null : dto.ativo();
        return ResponseEntity.ok(PacoteViagemResponseDTO.de(pacoteViagemService.alterarAtivo(id, ativo)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        pacoteViagemService.excluir(id);

        return ResponseEntity.noContent().build();
    }
}