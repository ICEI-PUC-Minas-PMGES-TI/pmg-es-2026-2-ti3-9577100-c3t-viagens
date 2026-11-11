package backend.backend.controller;

import backend.backend.dto.LoginRequestDTO;
import backend.backend.dto.LoginResponseDTO;
import backend.backend.dto.RedefinirSenhaRequestDTO;
import backend.backend.service.AuthService;
import backend.backend.service.RecuperacaoSenhaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final RecuperacaoSenhaService recuperacaoSenhaService;

    public AuthController(AuthService authService, RecuperacaoSenhaService recuperacaoSenhaService) {
        this.authService = authService;
        this.recuperacaoSenhaService = recuperacaoSenhaService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@RequestBody LoginRequestDTO dto) {
        return ResponseEntity.ok(authService.autenticar(dto.email(), dto.senha()));
    }

    /** "Esqueci minha senha": confere e-mail + CPF e define a nova senha (sem enviar e-mail). */
    @PostMapping("/redefinir-senha")
    public ResponseEntity<Void> redefinirSenha(@RequestBody RedefinirSenhaRequestDTO dto) {
        recuperacaoSenhaService.redefinir(dto.email(), dto.documento(), dto.novaSenha());
        return ResponseEntity.noContent().build();
    }
}