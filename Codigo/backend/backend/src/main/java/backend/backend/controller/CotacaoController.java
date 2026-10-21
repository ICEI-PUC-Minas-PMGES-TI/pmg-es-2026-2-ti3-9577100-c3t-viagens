package backend.backend.controller;

import backend.backend.dto.CotacaoConsultaRequestDTO;
import backend.backend.dto.CotacaoConsultaResponseDTO;
import backend.backend.service.CotacaoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Consulta de cotacao via API (UC05), usada pelo Atendente.
 * Responde 200 mesmo quando a API esta indisponivel ou sem tarifas: o campo
 * "status" da resposta diz qual fluxo do caso de uso aconteceu.
 */
@RestController
@RequestMapping("/api/cotacoes")
public class CotacaoController {

    private final CotacaoService cotacaoService;

    public CotacaoController(CotacaoService cotacaoService) {
        this.cotacaoService = cotacaoService;
    }

    @PostMapping("/consultar")
    public ResponseEntity<CotacaoConsultaResponseDTO> consultar(@RequestBody CotacaoConsultaRequestDTO dto) {
        return ResponseEntity.ok(cotacaoService.consultar(dto));
    }
}
