package backend.backend.service;

import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.model.FotoDestino;
import backend.backend.repository.ConteudoDestinoRepository;
import backend.backend.repository.FotoDestinoRepository;
import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Foto de capa do destino (UC15), enviada pelo Administrador e exibida ao cliente.
 *
 * O tipo da imagem e descoberto pelos primeiros bytes do arquivo (JPEG, PNG ou WebP), nunca
 * pelo Content-Type nem pelo nome enviados pelo navegador, que o usuario controla. SVG fica de
 * fora de proposito: pode carregar scripts. Limite de 5 MB por foto.
 */
@Service
public class FotoDestinoService {

    static final int TAMANHO_MAX_BYTES = 5 * 1024 * 1024;
    static final String MSG_FORMATO = "Envie uma imagem JPG, PNG ou WebP.";
    static final String MSG_TAMANHO = "A foto deve ter no máximo 5 MB.";
    static final String MSG_SEM_FOTO = "Este destino não tem foto.";

    /** Foto pronta para ser devolvida pela API. */
    public record Foto(String tipo, byte[] dados) {
    }

    private final ConteudoDestinoRepository conteudoRepository;
    private final FotoDestinoRepository fotoRepository;

    public FotoDestinoService(ConteudoDestinoRepository conteudoRepository, FotoDestinoRepository fotoRepository) {
        this.conteudoRepository = conteudoRepository;
        this.fotoRepository = fotoRepository;
    }

    /** Grava ou substitui a foto do destino. */
    @Transactional
    public ConteudoDestino salvar(Long id, byte[] dados) {
        ConteudoDestino conteudo = buscarConteudo(id);

        if (dados == null || dados.length == 0) {
            throw new ValidacaoException("foto", "Selecione uma imagem.");
        }
        if (dados.length > TAMANHO_MAX_BYTES) {
            throw new ValidacaoException("foto", MSG_TAMANHO);
        }
        String tipo = detectarTipo(dados);
        if (tipo == null) {
            throw new ValidacaoException("foto", MSG_FORMATO);
        }

        FotoDestino foto = fotoRepository.findById(conteudo.getId()).orElseGet(FotoDestino::new);
        foto.setConteudoDestinoId(conteudo.getId());
        foto.setDados(dados);
        fotoRepository.save(foto);

        conteudo.setFotoTipo(tipo);
        conteudo.setFotoAtualizadaEm(LocalDateTime.now());
        return conteudoRepository.save(conteudo);
    }

    /** Remove a foto; se o destino ja estava sem foto, nao faz nada. */
    @Transactional
    public ConteudoDestino remover(Long id) {
        ConteudoDestino conteudo = buscarConteudo(id);

        fotoRepository.deleteById(conteudo.getId());
        conteudo.setFotoTipo(null);
        conteudo.setFotoAtualizadaEm(null);
        return conteudoRepository.save(conteudo);
    }

    @Transactional(readOnly = true)
    public Foto buscar(Long id) {
        ConteudoDestino conteudo = buscarConteudo(id);
        if (!conteudo.temFoto()) {
            throw new RecursoNaoEncontradoException(MSG_SEM_FOTO);
        }

        FotoDestino foto = fotoRepository.findById(conteudo.getId())
                .orElseThrow(() -> new RecursoNaoEncontradoException(MSG_SEM_FOTO));
        return new Foto(conteudo.getFotoTipo(), foto.getDados());
    }

    private ConteudoDestino buscarConteudo(Long id) {
        if (id == null) {
            throw new ValidacaoException("id", "Informe o destino.");
        }
        return conteudoRepository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Conteúdo do destino não encontrado."));
    }

    /** Assinaturas: JPEG (FF D8 FF), PNG (89 "PNG" 0D 0A 1A 0A) e WebP ("RIFF" ... "WEBP"). */
    static String detectarTipo(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G'
                && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) {
            return "image/png";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}