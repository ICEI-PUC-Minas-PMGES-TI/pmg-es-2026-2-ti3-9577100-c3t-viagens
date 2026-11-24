package backend.backend.controller;

import backend.backend.dto.OpcoesRelatorioDTO;
import backend.backend.dto.RelatorioGerencialDTO;
import backend.backend.service.RelatorioService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/relatorios")
public class RelatorioController {

    private final RelatorioService relatorioService;

    public RelatorioController(RelatorioService relatorioService) {
        this.relatorioService = relatorioService;
    }

    @GetMapping("/gerencial")
    public ResponseEntity<RelatorioGerencialDTO> gerencial(
            @RequestParam(required = false) String inicio,
            @RequestParam(required = false) String fim,
            @RequestParam(required = false) String destino,
            @RequestParam(required = false) String fornecedor,
            @RequestParam(required = false) String modalidade) {
        return ResponseEntity.ok(relatorioService.gerar(inicio, fim, destino, fornecedor, modalidade));
    }

    @GetMapping("/opcoes")
    public ResponseEntity<OpcoesRelatorioDTO> opcoes() {
        return ResponseEntity.ok(relatorioService.opcoes());
    }
}
