package backend.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Bytes da foto de capa de um destino. Fica numa tabela propria (a chave e o id do
 * ConteudoDestino) para que listar destinos nunca carregue imagens. O tipo da imagem e a data
 * do envio ficam no proprio ConteudoDestino. Coluna bytea no PostgreSQL (nao @Lob, que vira oid).
 */
@Entity
@Table(name = "foto_destino")
public class FotoDestino {

    @Id
    @Column(name = "conteudo_destino_id")
    private Long conteudoDestinoId;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false)
    private byte[] dados;

    public Long getConteudoDestinoId() {
        return conteudoDestinoId;
    }

    public void setConteudoDestinoId(Long conteudoDestinoId) {
        this.conteudoDestinoId = conteudoDestinoId;
    }

    public byte[] getDados() {
        return dados;
    }

    public void setDados(byte[] dados) {
        this.dados = dados;
    }
}