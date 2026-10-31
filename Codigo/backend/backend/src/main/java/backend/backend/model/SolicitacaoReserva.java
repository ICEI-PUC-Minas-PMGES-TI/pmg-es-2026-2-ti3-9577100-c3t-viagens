package backend.backend.model;

import backend.backend.enums.StatusSolicitacao;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Solicitacao de reserva enviada pelo cliente pelo site.
 * O vinculo com o cliente e feito por FK simples (clienteId), sem import direto
 * da entidade Cliente, conforme o diagrama de classes do backend.
 */
@Entity
@Table(name = "solicitacao_reserva")
public class SolicitacaoReserva {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_id")
    private Long clienteId;

    @Column(name = "viagem_id", unique = true)
    private Long viagemId;

    @Column(nullable = false, length = 120)
    private String destino;

    @Column(name = "data_ida", nullable = false)
    private LocalDate dataIda;

    @Column(name = "data_volta")
    private LocalDate dataVolta;

    @Column(name = "num_passageiros", nullable = false)
    private Integer numPassageiros;

    @Column(length = 500)
    private String observacoes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusSolicitacao status;

    @Column(name = "criada_em")
    private LocalDateTime criadaEm;

    /**
     * Preenchidos so quando a solicitacao nasce de um pacote pronto. Sao colunas anulaveis e sem FK
     * de proposito: o nome e o preco ficam como estavam no pedido (o pacote pode ser editado ou
     * excluido depois sem alterar o que o cliente solicitou).
     */
    @Column(name = "pacote_id")
    private Long pacoteId;

    @Column(name = "pacote_nome", length = 120)
    private String pacoteNome;

    @Column(name = "pacote_valor_pessoa", precision = 12, scale = 2)
    private BigDecimal pacoteValorPessoa;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getClienteId() {
        return clienteId;
    }

    public void setClienteId(Long clienteId) {
        this.clienteId = clienteId;
    }

    public Long getViagemId() {
        return viagemId;
    }

    public void setViagemId(Long viagemId) {
        this.viagemId = viagemId;
    }

    public String getDestino() {
        return destino;
    }

    public void setDestino(String destino) {
        this.destino = destino;
    }

    public LocalDate getDataIda() {
        return dataIda;
    }

    public void setDataIda(LocalDate dataIda) {
        this.dataIda = dataIda;
    }

    public LocalDate getDataVolta() {
        return dataVolta;
    }

    public void setDataVolta(LocalDate dataVolta) {
        this.dataVolta = dataVolta;
    }

    public Integer getNumPassageiros() {
        return numPassageiros;
    }

    public void setNumPassageiros(Integer numPassageiros) {
        this.numPassageiros = numPassageiros;
    }

    public String getObservacoes() {
        return observacoes;
    }

    public void setObservacoes(String observacoes) {
        this.observacoes = observacoes;
    }

    public StatusSolicitacao getStatus() {
        return status;
    }

    public void setStatus(StatusSolicitacao status) {
        this.status = status;
    }

    public LocalDateTime getCriadaEm() {
        return criadaEm;
    }

    public void setCriadaEm(LocalDateTime criadaEm) {
        this.criadaEm = criadaEm;
    }

    public Long getPacoteId() {
        return pacoteId;
    }

    public void setPacoteId(Long pacoteId) {
        this.pacoteId = pacoteId;
    }

    public String getPacoteNome() {
        return pacoteNome;
    }

    public void setPacoteNome(String pacoteNome) {
        this.pacoteNome = pacoteNome;
    }

    public BigDecimal getPacoteValorPessoa() {
        return pacoteValorPessoa;
    }

    public void setPacoteValorPessoa(BigDecimal pacoteValorPessoa) {
        this.pacoteValorPessoa = pacoteValorPessoa;
    }
}