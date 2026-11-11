package backend.backend.model;

import backend.backend.enums.ModalTransporte;
import backend.backend.enums.StatusViagem;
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
 * Viagem/reserva cadastrada pelo Atendente para um cliente ja cadastrado
 * (UC03 - Cadastrar Viagem/Reserva), diferente da SolicitacaoReserva (UC04),
 * que e o formulario publico de triagem preenchido pelo proprio cliente.
 *
 * O vinculo com o cliente e feito por FK simples (clienteId), sem import
 * direto da entidade Cliente, seguindo o mesmo padrao de SolicitacaoReserva.
 *
 * O fornecedor/consolidadora pode ser vinculado por id (fornecedorId, anulavel). O
 * fornecedorNome guarda o nome do fornecedor no momento do cadastro, ou o texto livre
 * informado quando nao ha vinculo, e continua preenchido nas viagens antigas.
 */
@Entity
@Table(name = "viagem")
public class Viagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cliente_id", nullable = false)
    private Long clienteId;

    @Column(nullable = false, length = 120)
    private String destino;

    @Column(name = "data_ida", nullable = false)
    private LocalDate dataIda;

    @Column(name = "data_volta")
    private LocalDate dataVolta;

    @Enumerated(EnumType.STRING)
    @Column(name = "modal_transporte", nullable = false, length = 20)
    private ModalTransporte modalTransporte;

    @Column(nullable = false, length = 120)
    private String companhia;

    @Column(name = "fornecedor_id")
    private Long fornecedorId;

    @Column(name = "fornecedor_nome", nullable = false, length = 150)
    private String fornecedorNome;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(name = "criada_em", nullable = false)
    private LocalDateTime criadaEm;

    /**
     * Situacao da viagem. A coluna aceita nulo de proposito: viagens gravadas antes deste
     * campo existir ficam com nulo (o ddl-auto=update nao consegue adicionar coluna NOT NULL
     * em tabela com linhas) e o getter trata nulo como CONFIRMADA.
     */
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private StatusViagem status;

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

    public ModalTransporte getModalTransporte() {
        return modalTransporte;
    }

    public void setModalTransporte(ModalTransporte modalTransporte) {
        this.modalTransporte = modalTransporte;
    }

    public String getCompanhia() {
        return companhia;
    }

    public void setCompanhia(String companhia) {
        this.companhia = companhia;
    }

    public Long getFornecedorId() {
        return fornecedorId;
    }

    public void setFornecedorId(Long fornecedorId) {
        this.fornecedorId = fornecedorId;
    }

    public String getFornecedorNome() {
        return fornecedorNome;
    }

    public void setFornecedorNome(String fornecedorNome) {
        this.fornecedorNome = fornecedorNome;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public LocalDateTime getCriadaEm() {
        return criadaEm;
    }

    public void setCriadaEm(LocalDateTime criadaEm) {
        this.criadaEm = criadaEm;
    }

    /** Nunca devolve nulo: viagem sem status gravado (dado antigo) conta como CONFIRMADA. */
    public StatusViagem getStatus() {
        return status == null ? StatusViagem.CONFIRMADA : status;
    }

    public void setStatus(StatusViagem status) {
        this.status = status;
    }
}
