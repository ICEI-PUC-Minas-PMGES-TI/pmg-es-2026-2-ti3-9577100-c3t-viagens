package backend.backend.controller;

import backend.backend.dto.ReceitaResumoDTO;
import backend.backend.service.ReceitaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Receitas do Painel Administrativo (UC08).
 *
 * ATENCAO: sao dados financeiros e /api/** ainda nao exige login (como o resto do dashboard),
 * entao este endpoint esta aberto a qualquer pessoa. Quando houver autenticacao, deve ficar
 * restrito ao Administrador.
 */
@RestController
@RequestMapping("/api/receitas")
public class ReceitaController {

    private final ReceitaService receitaService;

    public ReceitaController(ReceitaService receitaService) {
        this.receitaService = receitaService;
    }

    /** Sem o parametro ano, usa o ano atual. */
    @GetMapping("/resumo")
    public ResponseEntity<ReceitaResumoDTO> resumo(@RequestParam(required = false) Integer ano) {
        return ResponseEntity.ok(receitaService.resumo(ano));
    }
}
