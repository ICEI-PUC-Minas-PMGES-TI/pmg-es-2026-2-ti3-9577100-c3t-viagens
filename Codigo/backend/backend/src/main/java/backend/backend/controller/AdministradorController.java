package backend.backend.controller;

import backend.backend.dto.UsuarioInternoRequestDTO;
import backend.backend.dto.UsuarioInternoResponseDTO;
import backend.backend.service.AdminAutenticado;
import backend.backend.service.AdministradorService;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RequestMapping("/api/admin/usuarios")
public class AdministradorController {

    private final AdministradorService administradorService;

    public AdministradorController(AdministradorService administradorService) {
        this.administradorService = administradorService;
    }

    @GetMapping
    public ResponseEntity<List<UsuarioInternoResponseDTO>> listar(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) String perfil) {
        return ResponseEntity.ok(administradorService.listar(busca, perfil));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioInternoResponseDTO> buscar(@PathVariable Long id) {
        return ResponseEntity.ok(administradorService.buscar(id));
    }

    @PostMapping
    public ResponseEntity<UsuarioInternoResponseDTO> cadastrar(@RequestBody UsuarioInternoRequestDTO dto) {
        UsuarioInternoResponseDTO criado = administradorService.cadastrar(dto);
        return ResponseEntity.created(URI.create("/api/admin/usuarios/" + criado.id())).body(criado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<UsuarioInternoResponseDTO> atualizar(
            @PathVariable Long id,
            @RequestBody UsuarioInternoRequestDTO dto,
            @AuthenticationPrincipal AdminAutenticado solicitante) {
        return ResponseEntity.ok(administradorService.atualizar(id, dto, idDe(solicitante)));
    }

    @PatchMapping("/{id}/desativar")
    public ResponseEntity<UsuarioInternoResponseDTO> desativar(
            @PathVariable Long id,
            @AuthenticationPrincipal AdminAutenticado solicitante) {
        return ResponseEntity.ok(administradorService.desativar(id, idDe(solicitante)));
    }

    @PatchMapping("/{id}/ativar")
    public ResponseEntity<UsuarioInternoResponseDTO> ativar(@PathVariable Long id) {
        return ResponseEntity.ok(administradorService.ativar(id));
    }

    private Long idDe(AdminAutenticado solicitante) {
        return solicitante == null ? null : solicitante.id();
    }
}
