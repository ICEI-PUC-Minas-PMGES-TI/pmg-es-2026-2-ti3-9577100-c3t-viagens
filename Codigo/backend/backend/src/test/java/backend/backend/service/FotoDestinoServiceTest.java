package backend.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import backend.backend.exception.RecursoNaoEncontradoException;
import backend.backend.exception.ValidacaoException;
import backend.backend.model.ConteudoDestino;
import backend.backend.model.FotoDestino;
import backend.backend.repository.ConteudoDestinoRepository;
import backend.backend.repository.FotoDestinoRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Testes unitarios (sem Spring/banco) da foto de capa do destino. */
class FotoDestinoServiceTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0};
    private static final byte[] WEBP = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'};

    private ConteudoDestinoRepository conteudoRepository;
    private FotoDestinoRepository fotoRepository;
    private FotoDestinoService service;
    private ConteudoDestino conteudo;

    @BeforeEach
    void preparar() {
        conteudoRepository = mock(ConteudoDestinoRepository.class);
        fotoRepository = mock(FotoDestinoRepository.class);
        service = new FotoDestinoService(conteudoRepository, fotoRepository);

        conteudo = new ConteudoDestino();
        conteudo.setId(1L);
        conteudo.setDestino("Lisboa");
        when(conteudoRepository.findById(1L)).thenReturn(Optional.of(conteudo));
        when(conteudoRepository.save(any(ConteudoDestino.class))).thenAnswer(inv -> inv.getArgument(0));
        when(fotoRepository.findById(1L)).thenReturn(Optional.empty());
    }

    private String campoDoErro(Runnable acao) {
        return assertThrows(ValidacaoException.class, acao::run).getCampo();
    }

    @Test
    void aceitaJpegPngEWebpPeloConteudoDoArquivo() {
        assertEquals("image/jpeg", service.salvar(1L, JPEG).getFotoTipo());
        assertEquals("image/png", service.salvar(1L, PNG).getFotoTipo());
        assertEquals("image/webp", service.salvar(1L, WEBP).getFotoTipo());
    }

    @Test
    void salvarGravaBytesEMarcaOConteudoComFoto() {
        ConteudoDestino salvo = service.salvar(1L, JPEG);

        assertEquals(true, salvo.temFoto());
        assertNotNull(salvo.getFotoAtualizadaEm());
        verify(fotoRepository).save(any(FotoDestino.class));
    }

    @Test
    void rejeitaArquivoQueNaoEImagemSuportada() {
        byte[] texto = "<svg onload=alert(1)></svg>".getBytes();

        assertEquals("foto", campoDoErro(() -> service.salvar(1L, texto)));
        verify(fotoRepository, never()).save(any(FotoDestino.class));
    }

    @Test
    void rejeitaVazioEArquivoGrandeDemais() {
        assertEquals("foto", campoDoErro(() -> service.salvar(1L, new byte[0])));
        assertEquals("foto", campoDoErro(() -> service.salvar(1L, null)));

        byte[] grande = new byte[FotoDestinoService.TAMANHO_MAX_BYTES + 1];
        System.arraycopy(JPEG, 0, grande, 0, JPEG.length);
        assertEquals("foto", campoDoErro(() -> service.salvar(1L, grande)));
    }

    @Test
    void salvarEmDestinoInexistenteDa404() {
        when(conteudoRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RecursoNaoEncontradoException.class, () -> service.salvar(99L, JPEG));
    }

    @Test
    void removerLimpaOsDadosDaFoto() {
        conteudo.setFotoTipo("image/png");

        ConteudoDestino resultado = service.remover(1L);

        assertNull(resultado.getFotoTipo());
        assertNull(resultado.getFotoAtualizadaEm());
        verify(fotoRepository).deleteById(1L);
    }

    @Test
    void buscarSemFotoDa404() {
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscar(1L));
    }

    @Test
    void buscarDevolveTipoEBytes() {
        conteudo.setFotoTipo("image/jpeg");
        FotoDestino foto = new FotoDestino();
        foto.setConteudoDestinoId(1L);
        foto.setDados(JPEG);
        when(fotoRepository.findById(1L)).thenReturn(Optional.of(foto));

        FotoDestinoService.Foto resultado = service.buscar(1L);

        assertEquals("image/jpeg", resultado.tipo());
        assertEquals(JPEG.length, resultado.dados().length);
    }
}