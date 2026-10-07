package backend.backend.controller;

import backend.backend.dto.LembreteCheckinResponseDTO;
import backend.backend.enums.StatusLembreteCheckin;
import backend.backend.service.LembreteCheckinService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Consulta dos lembretes de check-in (UC11), para o Atendente ver os que falharam
 * (?status=FALHA) ou os clientes sem e-mail (?status=SEM_EMAIL) e contata-los manualmente.
 *
 * Como /api/** ainda nao exige login, esta lista esta aberta; ela nao traz dados pessoais,
 * so ids de viagem e situacao.
 */
@RestController
@RequestMapping("/api/lembretes-checkin")
public class LembreteCheckinController {

    private final LembreteCheckinService lembreteCheckinService;

    public LembreteCheckinController(LembreteCheckinService lembreteCheckinService) {
        this.lembreteCheckinService = lembreteCheckinService;
    }

    @GetMapping
    public ResponseEntity<List<LembreteCheckinResponseDTO>> listar(
            @RequestParam(required = false) StatusLembreteCheckin status) {
        List<LembreteCheckinResponseDTO> lembretes = lembreteCheckinService.listar(status)
                .stream()
                .map(LembreteCheckinResponseDTO::de)
                .toList();

        return ResponseEntity.ok(lembretes);
    }
}
