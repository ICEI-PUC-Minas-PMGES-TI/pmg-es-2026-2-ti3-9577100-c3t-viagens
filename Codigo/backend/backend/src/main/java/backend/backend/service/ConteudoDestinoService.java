package backend.backend.service;

import backend.backend.dto.ConteudoDestinoRequestDTO;
import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.repository.ConteudoDestinoRepository;
import backend.backend.repository.FotoDestinoRepository;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras de negocio do conteudo informativo de destinos (UC15).
 *
 * Os textos sao guardados como texto puro: so recebem strip, sem remover nem rejeitar
 * caracteres como "<" ou ">" (podem ser legitimos, ex.: "validade > 6 meses"). Quem exibe
 * deve mostra-los como texto, nunca como HTML.
 *
 * A unicidade do destino ignora maiusculas e vale tambem no banco, pela coluna destinoChave
 * (nome normalizado). A diferenca de acento nao e tratada: "Sao Paulo" e "São Paulo" sao
 * destinos diferentes.
 *
 * O PUT substitui os tres textos: o que vier vazio apaga o texto atual. Nao ha controle de
 * concorrencia; duas edicoes simultaneas valem a ultima gravacao.
 */
@Service
public class ConteudoDestinoService {

    private static final int TAMANHO_MAX_DESTINO = 120;
    private static final int TAMANHO_MAX_TEXTO = 4000;

    // Ja traz a sugestao de contato do fluxo "destino sem conteudo cadastrado".
    public static final String MSG_SEM_CONTEUDO =
            "Ainda não temos informações cadastradas para este destino. "
                    + "Entre em contato com a C3T Viagens para orientações.";
    static final String MSG_DUPLICADO = "Já existe conteúdo cadastrado para este destino. Edite o cadastro existente.";

    private final ConteudoDestinoRepository repository;
    private final FotoDestinoRepository fotoRepository;

    public ConteudoDestinoService(ConteudoDestinoRepository repository, FotoDestinoRepository fotoRepository) {
        this.repository = repository;
        this.fotoRepository = fotoRepository;
    }

    public ConteudoDestino cadastrar(ConteudoDestinoRequestDTO dto) {
        validar(dto);

        if (repository.findByDestinoChave(chave(normalizar(dto.destino()))).isPresent()) {
            throw new ValidacaoException("destino", MSG_DUPLICADO);
        }

        ConteudoDestino conteudo = new ConteudoDestino();
        preencher(conteudo, dto);
        return salvar(conteudo);
    }

    public List<ConteudoDestino> listar() {
        return repository.findAllByOrderByDestinoAsc();
    }

    /** Consulta do cliente: destino sem conteudo responde nao encontrado, com a sugestao de contato. */
    public ConteudoDestino buscarPorDestino(String destino) {
        if (destino == null || destino.isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino.");
        }
        String nome = normalizar(destino);
        if (nome.length() > TAMANHO_MAX_DESTINO) {
            throw new ValidacaoException("destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_DESTINO + " caracteres.");
        }
        return repository.findByDestinoChave(chave(nome))
                .orElseThrow(() -> new RecursoNaoEncontradoException(MSG_SEM_CONTEUDO));
    }

    public ConteudoDestino atualizar(Long id, ConteudoDestinoRequestDTO dto) {
        validar(dto);

        ConteudoDestino conteudo = buscarPorId(id);

        // Outro registro com a mesma chave (nome ignorando maiusculas) e duplicidade; o proprio nao.
        boolean duplicado = repository.findByDestinoChave(chave(normalizar(dto.destino())))
                .filter(outro -> !outro.getId().equals(conteudo.getId()))
                .isPresent();
        if (duplicado) {
            throw new ValidacaoException("destino", MSG_DUPLICADO);
        }

        preencher(conteudo, dto);
        return salvar(conteudo);
    }

    /** Apaga o conteudo e a foto de capa, na mesma transacao. */
    @Transactional
    public void excluir(Long id) {
        ConteudoDestino conteudo = buscarPorId(id);
        fotoRepository.deleteById(conteudo.getId());
        repository.delete(conteudo);
    }

    private ConteudoDestino buscarPorId(Long id) {
        if (id == null) {
            throw new ValidacaoException("id", "Informe o destino.");
        }
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Conteúdo do destino não encontrado."));
    }

    private void preencher(ConteudoDestino conteudo, ConteudoDestinoRequestDTO dto) {
        String destino = normalizar(dto.destino());
        conteudo.setDestino(destino);
        conteudo.setDestinoChave(chave(destino));
        conteudo.setRequisitosDocumentais(textoOuNulo(dto.requisitosDocumentais()));
        conteudo.setVistos(textoOuNulo(dto.vistos()));
        conteudo.setDicas(textoOuNulo(dto.dicas()));
        conteudo.setAtualizadoEm(LocalDateTime.now());
    }

    /**
     * A checagem de duplicidade acima e check-then-act: duas requisicoes simultaneas com o
     * mesmo destino (mesmo com maiusculas diferentes) podem passar por ela. A constraint unique
     * de destino_chave barra a segunda, e aqui essa violacao vira o mesmo erro de validacao em
     * vez de um 500.
     */
    private ConteudoDestino salvar(ConteudoDestino conteudo) {
        try {
            return repository.saveAndFlush(conteudo);
        } catch (DataIntegrityViolationException e) {
            throw new ValidacaoException("destino", MSG_DUPLICADO);
        }
    }

    /** strip (remove espacos Unicode das pontas) e forma NFC, para nao haver destinos "iguais" so na aparencia. */
    private String normalizar(String texto) {
        return Normalizer.normalize(texto.strip(), Normalizer.Form.NFC);
    }

    private String chave(String destinoNormalizado) {
        return destinoNormalizado.toLowerCase(Locale.ROOT);
    }

    private String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }

    private void validar(ConteudoDestinoRequestDTO dto) {
        if (dto == null) {
            throw new ValidacaoException(null, "Nenhum dado foi enviado.");
        }

        if (dto.destino() == null || dto.destino().isBlank()) {
            throw new ValidacaoException("destino", "Informe o destino.");
        }
        if (normalizar(dto.destino()).length() > TAMANHO_MAX_DESTINO) {
            throw new ValidacaoException("destino",
                    "O destino deve ter no máximo " + TAMANHO_MAX_DESTINO + " caracteres.");
        }

        validarTexto("requisitosDocumentais", "Os requisitos documentais", dto.requisitosDocumentais());
        validarTexto("vistos", "Os vistos", dto.vistos());
        validarTexto("dicas", "As dicas", dto.dicas());

        if (textoOuNulo(dto.requisitosDocumentais()) == null
                && textoOuNulo(dto.vistos()) == null
                && textoOuNulo(dto.dicas()) == null) {
            throw new ValidacaoException("requisitosDocumentais",
                    "Preencha ao menos um entre requisitos documentais, vistos e dicas.");
        }
    }

    private void validarTexto(String campo, String nome, String texto) {
        if (texto != null && texto.strip().length() > TAMANHO_MAX_TEXTO) {
            throw new ValidacaoException(campo, nome + " devem ter no máximo " + TAMANHO_MAX_TEXTO + " caracteres.");
        }
    }
}