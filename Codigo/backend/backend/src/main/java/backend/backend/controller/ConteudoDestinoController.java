package backend.backend.controller;

import backend.backend.dto.ConteudoDestinoRequestDTO;
import backend.backend.dto.ConteudoDestinoResponseDTO;
import backend.backend.dto.ConteudoDestinoResumoDTO;
import backend.backend.exception.ErroResposta;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.service.ConteudoDestinoService;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Conteudo informativo de destinos (UC15).
 *
 * As consultas (GET) sao publicas por natureza: informacao para o cliente no site. O cadastro
 * (POST, PUT e DELETE) e do Administrador, mas /api/** ainda nao exige login, entao hoje
 * qualquer pessoa consegue criar, editar ou apagar conteudo. Quando houver autenticacao,
 * essas tres operacoes devem ficar restritas ao Administrador.
 */
@RestController
@RequestMapping("/api/conteudo-destinos")
public class ConteudoDestinoController {

    private final ConteudoDestinoService conteudoDestinoService;

    public ConteudoDestinoController(ConteudoDestinoService conteudoDestinoService) {
        this.conteudoDestinoService = conteudoDestinoService;
    }

    /** Lista so os nomes dos destinos que tem conteudo, em ordem alfabetica. */
    @GetMapping
    public ResponseEntity<List<ConteudoDestinoResumoDTO>> listar() {
        List<ConteudoDestinoResumoDTO> destinos = conteudoDestinoService.listar()
                .stream()
                .map(ConteudoDestinoResumoDTO::de)
                .toList();

        return ResponseEntity.ok(destinos);
    }

    /**
     * Consulta do cliente. Destino sem conteudo responde 404 e a mensagem ja traz a sugestao de
     * contato com a agencia.
     */
    @GetMapping("/busca")
    public ResponseEntity<ConteudoDestinoResponseDTO> buscar(@RequestParam String destino) {
        return ResponseEntity.ok(ConteudoDestinoResponseDTO.de(conteudoDestinoService.buscarPorDestino(destino)));
    }

    @PostMapping
    public ResponseEntity<ConteudoDestinoResponseDTO> cadastrar(@RequestBody ConteudoDestinoRequestDTO dto) {
        ConteudoDestino conteudo = conteudoDestinoService.cadastrar(dto);
        URI local = URI.create("/api/conteudo-destinos/" + conteudo.getId());

        return ResponseEntity.created(local).body(ConteudoDestinoResponseDTO.de(conteudo));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ConteudoDestinoResponseDTO> atualizar(
            @PathVariable Long id,
            @RequestBody ConteudoDestinoRequestDTO dto) {
        return ResponseEntity.ok(ConteudoDestinoResponseDTO.de(conteudoDestinoService.atualizar(id, dto)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        conteudoDestinoService.excluir(id);

        return ResponseEntity.noContent().build();
    }

    /**
     * O ApiExceptionHandler global ainda nao trata RecursoNaoEncontradoException (viraria 500).
     * Este tratamento local devolve 404 so para este controller; se o handler global passar a
     * tratar essa excecao, este metodo pode ser removido.
     */
    @ExceptionHandler(RecursoNaoEncontradoException.class)
    public ResponseEntity<ErroResposta> naoEncontrado(RecursoNaoEncontradoException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErroResposta(null, e.getMessage()));
    }
}
