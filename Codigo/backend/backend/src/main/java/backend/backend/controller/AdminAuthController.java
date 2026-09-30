package backend.backend.controller;

import backend.backend.dto.AdminLoginResponseDTO;
import backend.backend.dto.LoginRequestDTO;
import backend.backend.service.AdminAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    public AdminAuthController(AdminAuthService adminAuthService) {
        this.adminAuthService = adminAuthService;
    }

    @PostMapping("/login")
    public ResponseEntity<AdminLoginResponseDTO> login(@RequestBody LoginRequestDTO dto) {
        return ResponseEntity.ok(adminAuthService.autenticar(dto.email(), dto.senha()));
    }
}
