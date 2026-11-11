package backend.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "comissao")
public class Comissao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "viagem_id", nullable = false, unique = true)
    private Long viagemId;

    @Column(name = "fornecedor_id", nullable = false)
    private Long fornecedorId;

    @Column(name = "base_calculo", nullable = false, precision = 12, scale = 2)
    private BigDecimal baseCalculo;

    @Column(name = "percentual_regra", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentualRegra;

    @Column(name = "percentual_aplicado", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentualAplicado;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal valor;

    @Column(name = "percentual_ajuste", precision = 5, scale = 2)
    private BigDecimal percentualAjuste;

    @Column(length = 300)
    private String justificativa;

    @Column(name = "calculada_em", nullable = false)
    private LocalDateTime calculadaEm;

    @Column(name = "atualizada_em", nullable = false)
    private LocalDateTime atualizadaEm;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getViagemId() {
        return viagemId;
    }

    public void setViagemId(Long viagemId) {
        this.viagemId = viagemId;
    }

    public Long getFornecedorId() {
        return fornecedorId;
    }

    public void setFornecedorId(Long fornecedorId) {
        this.fornecedorId = fornecedorId;
    }

    public BigDecimal getBaseCalculo() {
        return baseCalculo;
    }

    public void setBaseCalculo(BigDecimal baseCalculo) {
        this.baseCalculo = baseCalculo;
    }

    public BigDecimal getPercentualRegra() {
        return percentualRegra;
    }

    public void setPercentualRegra(BigDecimal percentualRegra) {
        this.percentualRegra = percentualRegra;
    }

    public BigDecimal getPercentualAplicado() {
        return percentualAplicado;
    }

    public void setPercentualAplicado(BigDecimal percentualAplicado) {
        this.percentualAplicado = percentualAplicado;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public BigDecimal getPercentualAjuste() {
        return percentualAjuste;
    }

    public void setPercentualAjuste(BigDecimal percentualAjuste) {
        this.percentualAjuste = percentualAjuste;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public LocalDateTime getCalculadaEm() {
        return calculadaEm;
    }

    public void setCalculadaEm(LocalDateTime calculadaEm) {
        this.calculadaEm = calculadaEm;
    }

    public LocalDateTime getAtualizadaEm() {
        return atualizadaEm;
    }

    public void setAtualizadaEm(LocalDateTime atualizadaEm) {
        this.atualizadaEm = atualizadaEm;
    }
}
