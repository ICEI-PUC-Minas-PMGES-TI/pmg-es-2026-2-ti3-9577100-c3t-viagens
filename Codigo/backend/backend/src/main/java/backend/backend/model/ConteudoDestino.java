package backend.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Conteudo informativo de um destino (UC15): requisitos documentais, vistos e dicas,
 * cadastrado pelo Administrador e consultado pelo cliente no site. E conteudo estatico e
 * pre-cadastrado (nao gerado por IA, conforme o Documento de Visao).
 *
 * Os textos sao guardados como texto puro. Quem exibe deve trata-los como texto (nunca como
 * HTML), principalmente se um dia forem reaproveitados em HTML gerado no servidor.
 * Colunas varchar de 4000 caracteres (nao @Lob, que no PostgreSQL vira oid).
 */
@Entity
@Table(name = "conteudo_destino")
public class ConteudoDestino {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String destino;

    /**
     * Versao normalizada do nome (minusculas, espacos das pontas removidos), unica no banco.
     * O unique do PostgreSQL diferencia maiusculas de minusculas, entao e esta coluna que
     * impede "Paris" e "paris" de existirem juntos, inclusive em cadastros simultaneos.
     */
    @Column(name = "destino_chave", nullable = false, unique = true, length = 120)
    private String destinoChave;

    @Column(name = "requisitos_documentais", length = 4000)
    private String requisitosDocumentais;

    @Column(length = 4000)
    private String vistos;

    @Column(length = 4000)
    private String dicas;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    /**
     * Tipo da foto de capa (image/jpeg, image/png ou image/webp); nulo quando o destino nao tem
     * foto. Os bytes ficam em FotoDestino, para a listagem nao carregar imagens.
     */
    @Column(name = "foto_tipo", length = 20)
    private String fotoTipo;

    /** Momento do ultimo envio da foto; vira a versao na URL, para o navegador nao exibir foto velha. */
    @Column(name = "foto_atualizada_em")
    private LocalDateTime fotoAtualizadaEm;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getDestino() {
        return destino;
    }

    public void setDestino(String destino) {
        this.destino = destino;
    }

    public String getDestinoChave() {
        return destinoChave;
    }

    public void setDestinoChave(String destinoChave) {
        this.destinoChave = destinoChave;
    }

    public String getRequisitosDocumentais() {
        return requisitosDocumentais;
    }

    public void setRequisitosDocumentais(String requisitosDocumentais) {
        this.requisitosDocumentais = requisitosDocumentais;
    }

    public String getVistos() {
        return vistos;
    }

    public void setVistos(String vistos) {
        this.vistos = vistos;
    }

    public String getDicas() {
        return dicas;
    }

    public void setDicas(String dicas) {
        this.dicas = dicas;
    }

    public LocalDateTime getAtualizadoEm() {
        return atualizadoEm;
    }

    public void setAtualizadoEm(LocalDateTime atualizadoEm) {
        this.atualizadoEm = atualizadoEm;
    }

    public String getFotoTipo() {
        return fotoTipo;
    }

    public void setFotoTipo(String fotoTipo) {
        this.fotoTipo = fotoTipo;
    }

    public LocalDateTime getFotoAtualizadaEm() {
        return fotoAtualizadaEm;
    }

    public void setFotoAtualizadaEm(LocalDateTime fotoAtualizadaEm) {
        this.fotoAtualizadaEm = fotoAtualizadaEm;
    }

    public boolean temFoto() {
        return fotoTipo != null;
    }
}