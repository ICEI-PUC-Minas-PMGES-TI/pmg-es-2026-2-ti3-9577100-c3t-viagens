package backend.backend.controller;

import backend.backend.dto.ClienteFinanceiroDTO;
import backend.backend.dto.PagamentoRequestDTO;
import backend.backend.dto.PagamentoResponseDTO;
import backend.backend.service.FinanceiroService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Tela Admin > Financeiro.
 *
 * ATENCAO: sao dados financeiros e /api/** ainda nao exige login (como ReceitaController),
 * entao estes endpoints estao abertos a qualquer pessoa. Quando houver autenticacao, devem
 * ficar restritos ao Administrador.
 */
@RestController
@RequestMapping("/api/financeiro")
public class FinanceiroController {

    private final FinanceiroService financeiroService;

    public FinanceiroController(FinanceiroService financeiroService) {
        this.financeiroService = financeiroService;
    }

    /** Lista de clientes com reservas e viagens (cada viagem com o pagamento, se houver). */
    @GetMapping("/clientes")
    public ResponseEntity<List<ClienteFinanceiroDTO>> listarClientes() {
        return ResponseEntity.ok(financeiroService.listarClientes());
    }

    /** Pagamento da viagem, para preencher o modal na edicao. 404 se ainda nao houver. */
    @GetMapping("/viagens/{viagemId}/pagamento")
    public ResponseEntity<PagamentoResponseDTO> buscar(@PathVariable Long viagemId) {
        return ResponseEntity.ok(financeiroService.buscarPorViagem(viagemId));
    }

    /** Salva o modal: cria o lancamento da viagem ou atualiza o existente. */
    @PutMapping("/viagens/{viagemId}/pagamento")
    public ResponseEntity<PagamentoResponseDTO> salvar(
            @PathVariable Long viagemId,
            @RequestBody PagamentoRequestDTO dto) {
        return ResponseEntity.ok(financeiroService.salvar(viagemId, dto));
    }
}