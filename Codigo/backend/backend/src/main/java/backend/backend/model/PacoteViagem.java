package backend.backend.model;

import backend.backend.enums.ModalTransporte;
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
 * Pacote de viagem pronto, cadastrado pelo Administrador e solicitado pelo cliente na area dele.
 *
 * O pacote nao e uma reserva: ao solicitar, o cliente gera uma SolicitacaoReserva comum
 * (vinculada por pacoteId), que segue o fluxo normal de atendimento (em analise, confirmacao
 * com cadastro da viagem e emissao do voucher).
 *
 * A duracao e em noites: a data de volta da solicitacao e a data de ida mais a duracao.
 * disponivelDe/disponivelAte limitam a data de ida que o cliente pode escolher (ambas opcionais).
 * Fornecedor e dado interno: nao e exposto ao cliente (ver PacoteViagemClienteDTO).
 * Textos guardados como texto puro; quem exibe deve trata-los como texto, nunca como HTML.
 */
@Entity
@Table(name = "pacote_viagem")
public class PacoteViagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(nullable = false, length = 120)
    private String destino;

    @Column(length = 2000)
    private String descricao;

    @Column(name = "duracao_noites", nullable = false)
    private Integer duracaoNoites;

    @Enumerated(EnumType.STRING)
    @Column(name = "modal_transporte", nullable = false, length = 20)
    private ModalTransporte modalTransporte;

    @Column(length = 120)
    private String companhia;

    @Column(name = "fornecedor_nome", length = 150)
    private String fornecedorNome;

    /** Preco por passageiro; o valor estimado da solicitacao e este valor vezes os passageiros. */
    @Column(name = "valor_por_pessoa", nullable = false, precision = 12, scale = 2)
    private BigDecimal valorPorPessoa;

    @Column(name = "itens_incluidos", length = 2000)
    private String itensIncluidos;

    @Column(name = "disponivel_de")
    private LocalDate disponivelDe;

    @Column(name = "disponivel_ate")
    private LocalDate disponivelAte;

    /** Pacote inativo some para o cliente, mas continua cadastrado para o admin. */
    @Column(nullable = false)
    private boolean ativo = true;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "atualizado_em", nullable = false)
    private LocalDateTime atualizadoEm;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getDestino() {
        return destino;
    }

    public void setDestino(String destino) {
        this.destino = destino;
    }

    public String getDescricao() {
        return descricao;
    }

    public void setDescricao(String descricao) {
        this.descricao = descricao;
    }

    public Integer getDuracaoNoites() {
        return duracaoNoites;
    }

    public void setDuracaoNoites(Integer duracaoNoites) {
        this.duracaoNoites = duracaoNoites;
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

    public String getFornecedorNome() {
        return fornecedorNome;
    }

    public void setFornecedorNome(String fornecedorNome) {
        this.fornecedorNome = fornecedorNome;
    }

    public BigDecimal getValorPorPessoa() {
        return valorPorPessoa;
    }

    public void setValorPorPessoa(BigDecimal valorPorPessoa) {
        this.valorPorPessoa = valorPorPessoa;
    }

    public String getItensIncluidos() {
        return itensIncluidos;
    }

    public void setItensIncluidos(String itensIncluidos) {
        this.itensIncluidos = itensIncluidos;
    }

    public LocalDate getDisponivelDe() {
        return disponivelDe;
    }

    public void setDisponivelDe(LocalDate disponivelDe) {
        this.disponivelDe = disponivelDe;
    }

    public LocalDate getDisponivelAte() {
        return disponivelAte;
    }

    public void setDisponivelAte(LocalDate disponivelAte) {
        this.disponivelAte = disponivelAte;
    }

    public boolean isAtivo() {
        return ativo;
    }

    public void setAtivo(boolean ativo) {
        this.ativo = ativo;
    }

    public LocalDateTime getCriadoEm() {
        return criadoEm;
    }

    public void setCriadoEm(LocalDateTime criadoEm) {
        this.criadoEm = criadoEm;
    }

    public LocalDateTime getAtualizadoEm() {
        return atualizadoEm;
    }

    public void setAtualizadoEm(LocalDateTime atualizadoEm) {
        this.atualizadoEm = atualizadoEm;
    }
}