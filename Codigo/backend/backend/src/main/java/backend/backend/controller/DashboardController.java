package backend.backend.controller;

import backend.backend.dto.DashboardResumoDTO;
import backend.backend.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Dados para o dashboard principal do admin. Sem autenticacao de admin ainda
 * (o modulo GestaoAdministrativa do diagrama de classes nao existe no
 * backend) — mesma situacao provisoria das demais rotas em /api/**.
 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/resumo")
    public ResponseEntity<DashboardResumoDTO> resumo(@RequestParam(defaultValue = "6") int meses) {
        return ResponseEntity.ok(dashboardService.gerarResumo(meses));
    }
}
